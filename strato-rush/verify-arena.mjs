import assert from 'node:assert/strict'
import {room} from './dist/client/arena.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
for(const rule of ['Battle','Dogfight']){
 const g=room(1,rule);g.join('A','Sky',0);g.join('B','Ace',1)
 g.input('B',{start:true},0);assert.equal(g.state(0).stage,'lobby')
 g.input('A',{start:true},0)
 const send=(t,fire)=>g.input('A',{life:1,pose:[0,1350,-380,0,0,0],fire},t)
 send(3100,2);send(3101,2)
 assert.equal(g.state(3200).players[1].hp,48)
 send(4400,2)
 assert.deepEqual(g.state(4500).scores,[1,0])
 assert.equal(g.state(4500).players[0].k,1)
 if(rule==='Battle'){
  assert.equal(g.state(8100).players[1].life,2)
  assert.equal(g.state(301000).winner,'Azure wins')
 }else assert.equal(g.state(4500).winner,'Azure wins')
}
const child=spawn(process.execPath,['dist/client/lan.cjs'],{env:{...process.env,PORT:18671}})
try{
 await once(child.stdout,'data')
 const base='http://127.0.0.1:18671'
 const send=async d=>(await fetch(base+'/match',{method:'POST',body:JSON.stringify(d),headers:{'Content-Type':'application/json',Origin:base}})).json()
 assert((await (await fetch(base)).text()).includes('window.offlineRush=true'))
 for(const size of [1,2,4,6,10])for(const rule of ['Battle','Dogfight']){
  const host=await send({create:true,jet:0,name:'Sky',size,rule})
  assert(host.key)
  const {code}=host
  const users=[host,...await Promise.all(Array.from({length:size*2-1},(_,i)=>send({join:true,name:'Pilot'+i,jet:i%11,code})))]
  assert((await send({join:true,name:'Extra',jet:1,code})).error)
  const go=await send({code,key:host.key,input:{start:true}})
  assert.equal(go.state.stage,'live')
  assert.equal(go.state.players.filter(p=>p.team===1).length,size)
  for(let n=0;n<5;n++)await Promise.all(users.map(async u=>{
   const a=go.state.players.find(p=>p.id===u.id)
   const r=await send({code,key:u.key,input:{life:1,pose:a.pose,fire:1}})
   assert.equal(r.state.players.length,2*size)
   assert.equal(r.id,u.id)
  }))
  const end=await Promise.all(users.filter(u=>go.state.players.find(p=>p.id===u.id).team).map(u=>send({code,key:u.key,input:{life:1,crash:true}})))
  const final=await send({code,key:host.key})
  assert.equal(final.state.scores[0],size)
  assert.equal(final.state.stage,rule==='Battle'?'live':'over')
  console.log(rule,size+'v'+size,'passed')
 }
 globalThis.window={offlineRush:true,addEventListener(){}}
 const realFetch=globalThis.fetch
 globalThis.fetch=(u,o)=>realFetch(new URL(u,base),o)
 const {connect}=await import('./dist/client/network.js')
 await new Promise((resolve,reject)=>{
  let guest,ready=false,live=false
  const timeout=setTimeout(()=>reject(Error('Lobby timeout')),6000)
  const host=connect({create:true,jet:0,name:'Blue',rule:'Dogfight',size:1},(s,id,code)=>{
   if(!guest)guest=connect({join:true,code,jet:1,name:'Red'},(v,i)=>{
    if(v.stage==='live')guest.send({life:1,crash:true})
   },reject)
   if(!ready&&s.players.length===2){host.launch();ready=true}
   if(s.stage==='live')live=true
   if(s.stage==='over'){
    assert(live&&s.winner==='Azure wins')
    clearTimeout(timeout);guest.stop();host.stop();resolve()
   }
  },reject)
 })
 console.log('LAN client transport paired, launched and scored a round')
}finally{child.kill()}
