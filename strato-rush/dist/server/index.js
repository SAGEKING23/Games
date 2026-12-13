const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('')
const keys=['rush-career','rush-fleet-v8','rush-view','rush-times','rush-league','rush-passport-1','rush-freight','rush-online']
const valid=o=>typeof o==='number'?Number.isFinite(o)&&Math.abs(o)<=1e10:o===null||typeof o==='object'&&Object.keys(o).length<=500&&Object.values(o).every(valid)
function validSave(data){
 if(!data||typeof data!=='object'||Array.isArray(data)||!Object.keys(data).every(k=>keys.includes(k))||!valid(data))return false
 const c=data['rush-career'],l=data['rush-league'],b=data['rush-passport-1'],f=data['rush-freight']
 return (!c||Array.isArray(c.mods)&&c.mods.length===3)&&(!l||Array.isArray(l.health)&&Array.isArray(l.results)&&l.results.every(r=>r&&Number.isFinite(r.pts)))&&(!b||Array.isArray(b.medals)&&Array.isArray(b.maps))&&(!f||Array.isArray(f.runs)&&Array.isArray(f.best))
}
// Google Identity Services supplies a short-lived signed ID credential.
// The server never receives an OAuth client secret or requests Google API access.
const clientID='128246920583-1ie1lmo01iaod8f8ar6rgqbtnr9dkfvn.apps.googleusercontent.com'
const credentialCookie='__Host-rush-google'
const challengeCookie='__Host-rush-nonce'
const readCookie=(req,key)=>(req.headers.get('Cookie')||'').split(/;\s*/).find(c=>c.startsWith(key+'='))?.slice(key.length+1)
const cookie=(key,value,age)=>key+'='+value+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax'
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0))
const decode=s=>JSON.parse(new TextDecoder().decode(bytes(s)))
let keysUntil=0,googleKeys=[],loadingKeys
async function publicKeys(){
 if(Date.now()<keysUntil)return googleKeys
 if(!loadingKeys)loadingKeys=(async()=>{
  const res=await fetch('https://www.googleapis.com/oauth2/v3/certs',{redirect:'error',signal:AbortSignal.timeout(4000)})
  if(!res.ok)throw Error('Key service unavailable')
  const ttl=Number(res.headers.get('Cache-Control')?.match(/max-age=(\d+)/i)?.[1]||300)
  const payload=await res.json()
  if(!Array.isArray(payload.keys)||!payload.keys.length)throw Error('No public keys')
  googleKeys=payload.keys;keysUntil=Date.now()+Math.min(21600,ttl)*1000
  return googleKeys
 })().finally(()=>{loadingKeys=null})
 return loadingKeys
}
async function verifyGoogle(token,nonce){
 if(typeof token!=='string'||token.length>3750||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(token))return null
 const [head,body,sig]=token.split('.')
 let h,c
 try{h=decode(head);c=decode(body)}catch{return null}
 const now=Math.floor(Date.now()/1000)
 if(h?.alg!=='RS256'||typeof h.kid!=='string'||!c||c.aud!==clientID||
  !['accounts.google.com','https://accounts.google.com'].includes(c.iss)||
  (c.azp&&c.azp!==clientID)||typeof c.sub!=='string'||!c.sub||c.sub.length>255||
  !Number.isSafeInteger(c.exp)||c.exp<=now||!Number.isSafeInteger(c.iat)||c.iat>now+60||
  c.exp<=c.iat||c.exp-c.iat>7200||(nonce!==undefined&&nonce!==c.nonce))return null
 const jwk=(await publicKeys()).find(k=>k.kid===h.kid&&k.kty==='RSA'&&k.alg==='RS256'&&k.use==='sig')
 if(!jwk)return null
 try{
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(sig),new TextEncoder().encode(head+'.'+body)))return null
  return {owner:'google:'+c.sub,ttl:c.exp-now}
 }catch{return null}
}
async function googleAction(req,url){
 if(req.method!=='POST'||req.headers.get('Origin')!==url.origin||req.headers.get('Content-Type')!=='application/json')return json({error:'Invalid request'},403)
 if(url.pathname==='/api/google/signout'){
  const response=json({ok:true})
  response.headers.append('Set-Cookie',cookie(credentialCookie,'',0))
  return response
 }
 if(url.pathname==='/api/google/challenge'){
  const nonce=crypto.randomUUID()
  const response=json({clientID,nonce})
  response.headers.append('Set-Cookie',cookie(challengeCookie,nonce,900))
  return response
 }
 if(url.pathname!=='/api/google/signin')return json({},404)
 const nonce=readCookie(req,challengeCookie)
 if(!nonce||Number(req.headers.get('Content-Length'))>4200)return json({error:'Reopen your profile and try again.'},400)
 const payload=await req.json().catch(()=>null)
 const identity=await verifyGoogle(payload?.credential,nonce)
 if(!identity)return json({error:'Google could not verify this sign-in. Reopen your profile and try again.'},401)
 const response=json({ok:true})
 response.headers.append('Set-Cookie',cookie(challengeCookie,'',0))
 response.headers.append('Set-Cookie',cookie(credentialCookie,payload.credential,identity.ttl))
 return response
}

async function api(req,db,url){
 if(url.pathname.startsWith('/api/google/'))return googleAction(req,url)
 const token=readCookie(req,credentialCookie)
 const google=token?await verifyGoogle(token):null
 if(token&&!google){
  const response=json({error:'Google sign-in expired. Sign in again to sync.'},401)
  response.headers.append('Set-Cookie',cookie(credentialCookie,'',0))
  return response
 }
 const user=google?.owner||req.headers.get('oai-authenticated-user-id')
 if(req.method==='GET'&&url.pathname==='/api/pilot'){
  if(!user)return json({account:false})
  const row=await db.prepare('SELECT callsign,progress,revision,changed FROM pilots WHERE owner=?').bind(user).first()
  return json({account:true,provider:google?'Google':'ChatGPT',scope:(await hash(user)).slice(0,24),profile:row?{name:row.callsign,data:JSON.parse(row.progress),rev:row.revision,changed:row.changed}:null})
 }
 if(req.method!=='POST'||req.headers.get('Origin')!==url.origin||req.headers.get('Content-Type')!=='application/json')return json({error:'Invalid request'},403)
 if(Number(req.headers.get('Content-Length'))>49152)return json({error:'Too large'},413)
 const raw=await req.text()
 if(raw.length>49152)return json({error:'Too large'},413)
 let body
 try{body=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
 if(!body||typeof body!=='object')return json({error:'Invalid data'},400)
 const now=Date.now()
 if(url.pathname==='/api/online'){
  if(!/^[a-f0-9]{32}$/.test(body.device))return json({error:'Invalid device'},400)
  const id=await hash(user?'user/'+user:'guest/'+body.device)
  const cutoff=now-45000
  const queries=[db.prepare('DELETE FROM presence WHERE seen < ?').bind(cutoff)]
  if(body.active===true)queries.push(db.prepare('INSERT INTO presence (pilot,seen) VALUES (?,?) ON CONFLICT(pilot) DO UPDATE SET seen=excluded.seen').bind(id,now))
  queries.push(db.prepare('SELECT COUNT(*) AS total FROM presence WHERE seen>=?').bind(cutoff))
  return json({total:(await db.batch(queries)).at(-1).results[0].total})
 }
 if(url.pathname!=='/api/pilot')return json({},404)
 if(!user)return json({error:'Sign in again to save'},401)
 if(body.accountKey!==(await hash(user)).slice(0,24))return json({error:'Account changed. Reload to continue.',conflict:true},409)
 const {name,data,rev}=body
 if(typeof name!=='string'||!/^[A-Za-z0-9_-]{3,14}$/.test(name)||!Number.isSafeInteger(rev)||rev<0||!validSave(data))return json({error:'Invalid callsign or save'},400)
 let result
 try{
  result=rev===0?await db.prepare('INSERT INTO pilots(owner,callsign,progress,revision,changed) VALUES(?,?,?,1,?) ON CONFLICT(owner) DO NOTHING').bind(user,name,JSON.stringify(data),now).run():
  await db.prepare('UPDATE pilots SET callsign=?,progress=?,revision=revision+1,changed=? WHERE owner=? AND revision=?').bind(name,JSON.stringify(data),now,user,rev).run()
 }catch(e){
  if(String(e).includes('UNIQUE'))return json({error:'That username is taken. Choose another.'},409)
  throw e
 }
 return result.meta.changes?json({rev:rev+1,changed:now}):json({conflict:true,error:'Newer save found. Reload to use it.'},409)
}
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(!url.pathname.startsWith('/api/'))return env.ASSETS?env.ASSETS.fetch(req):new Response('Not found',{status:404})
 try{return await api(req,env.DB,url)}catch{return json({error:'Sync unavailable. Your local save is safe.'},503)}
}}
