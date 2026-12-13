import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './dist/server/index.js'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('drizzle/0000_pilots.sql','utf8'))
const DB={
 prepare(s){const stmt=sql.prepare(s);let args=[]
 return {bind(...vars){args=vars;return this},first(){return stmt.get(...args)},run(){return {meta:stmt.run(...args)}},all(){return {results:stmt.all(...args)}}}},
 batch(list){return list.map(stmt=>stmt.all())}
}
const send=async(user,body,path='pilot',origin='https://game.test')=>{
 if(user&&body&&path==='pilot'&&!body.accountKey)body={...body,accountKey:(await send(user)).scope}
 const headers={'Content-Type':'application/json',Origin:origin}
 if(user)headers['oai-authenticated-user-id']=user
 const req=new Request('https://game.test/api/'+path,{headers,...body&&{method:'POST',body:JSON.stringify(body)}})
 const res=await worker.fetch(req,{DB})
 return {...await res.json(),status:res.status}
}
const data={'rush-career':{wins:2,credits:300,mods:[0,1,0]},'rush-online':{matches:2,wins:1,kills:3,xp:130},'rush-times':{'Test course':101.3},'rush-league':{health:[90,86],results:[{pts:100,seconds:11.1}]},'rush-passport-1':{maps:[0],medals:[1,2],level:1},'rush-freight':{best:[null,null,null],runs:[1,0,0]}}
const create={rev:0,name:'NightSky',data}
assert.equal((await send(null,create)).status,401)
assert.equal((await send('a',create,'pilot','https://elsewhere.test')).status,403)
assert.equal((await send('a',create)).rev,1)
assert.equal((await send('b')).profile,null)
assert.equal((await send('b',{...create,name:'nightsky'})).status,409)
assert.equal((await send('b',{...create,name:'OtherPilot'})).rev,1)
assert.equal((await send('a',{...create,rev:1})).rev,2)
assert.equal((await send('a',{...create,rev:1})).conflict,true)
assert.deepEqual((await send('a')).profile.data,data)
assert.equal((await send('b')).profile.rev,1)
assert.equal((await send('b',{...create,rev:1,accountKey:(await send('a')).scope})).conflict,true)
const pulse=async(user,c)=> (await send(user,{device:c.repeat(32),active:true},'online')).total
assert.equal(await pulse(null,'1'),1)
assert.equal(await pulse(null,'1'),1)
assert.equal(await pulse('a','2'),2)
assert.equal(await pulse('a','3'),2)
assert.equal(await pulse('b','4'),3)
sql.exec('UPDATE presence SET seen=seen-46000')
assert.equal(await pulse(null,'1'),1)
console.log('Account isolation, same-origin requests, revisions, duplicate names, saves and presence passed')

// Test locally signed fixtures without Google's network or a user's credentials.
const origin='https://game.test'
async function auth(action,body={},cookie='',extra={}){
 const req=new Request(origin+'/api/'+action,{headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,...extra},...body!==null&&{method:'POST',body:JSON.stringify(body)}})
 const res=await worker.fetch(req,{DB})
 return {code:res.status,body:await res.json(),cookies:res.headers.getSetCookie()}
}
const challenge=await auth('google/challenge')
const challengeCookie=challenge.cookies[0].split(';')[0]
assert.match(challenge.cookies[0],/Secure; HttpOnly; SameSite=Lax/)
const algorithm={name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'}
const pair=await crypto.subtle.generateKey(algorithm,true,['sign','verify'])
const key={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'test',use:'sig'}
const realFetch=globalThis.fetch
globalThis.fetch=async u=>{
 assert.equal(u,'https://www.googleapis.com/oauth2/v3/certs')
 return Response.json({keys:[key]})
}
const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url')
const iat=Math.floor(Date.now()/1000)
async function fixture(patch={}){
 const payload=encode({iss:'https://accounts.google.com',iat,exp:iat+3600,aud:challenge.body.clientID,sub:'test-123',nonce:challenge.body.nonce,...patch})
 const msg=encode({alg:'RS256',kid:'test'})+'.'+payload
 return msg+'.'+Buffer.from(await crypto.subtle.sign(algorithm,pair.privateKey,Buffer.from(msg))).toString('base64url')
}
for(const patch of [{aud:'other'},{nonce:'wrong'},{iss:'wrong'},{exp:iat-100},{sub:''}]){
 assert.equal((await auth('google/signin',{credential:await fixture(patch)},challengeCookie)).code,401)
}
const credential=await fixture()
assert.equal((await auth('google/signin',{credential})).code,400)
assert.equal((await auth('google/signin',{credential:credential.slice(0,-5)+'AAAAA'},challengeCookie)).code,401)
const login=await auth('google/signin',{credential},challengeCookie)
assert.equal(login.code,200)
assert.match(login.cookies[1],/HttpOnly/)
const cookie=login.cookies[1].split(';')[0]
const session=await auth('pilot',null,cookie)
assert.equal(session.body.provider,'Google')
assert.equal(session.body.profile,null)
assert.equal((await auth('pilot',{...create,accountKey:session.body.scope,name:'GooglePilot'},cookie)).code,200)
assert.equal((await auth('pilot',null,cookie)).body.profile.name,'GooglePilot')
assert.equal((await send('a')).profile.name,'NightSky')
assert.match((await auth('google/signout',{},cookie)).cookies[0],/Max-Age=0/)
globalThis.fetch=realFetch
console.log('Google identity fixtures, provider isolation, cloud save, rejected tokens and sign-out passed')
