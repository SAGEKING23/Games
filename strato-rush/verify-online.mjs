import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
const peers=new Map(),configs=[]
class Link extends EventEmitter{
 constructor(){super();this.dataChannel={bufferedAmount:0};this.open=false}
 send(d){const data=structuredClone(d);setTimeout(()=>{if(this.other.open)this.other.emit('data',data)},1)}
 close(){if(!this.open)return;this.open=false;this.emit('close');this.other.close()}
}
class MockPeer extends EventEmitter{
 constructor(id,options){
  super();this.id=id;this.links=[];configs.push(options)
  queueMicrotask(()=>{
   if(peers.has(id))return this.emit('error',{type:'unavailable-id'})
   peers.set(id,this);this.emit('open',id)
  })
 }
 connect(id,opt){
  const a=new Link(),b=new Link()
  a.other=b;b.other=a;b.metadata=opt.metadata
  queueMicrotask(()=>{
   const target=peers.get(id)
   if(!target)return this.emit('error',{type:'peer-unavailable'})
   this.links.push(a);target.links.push(b)
   target.emit('connection',b);a.open=b.open=true;b.emit('open');a.emit('open')
  })
  return a
 }
 destroy(){
  if(peers.get(this.id)===this)peers.delete(this.id)
  for(const link of this.links)link.close()
 }
}
globalThis.window={Peer:MockPeer}
const {connect}=await import('./dist/client/network.js')
const pause=ms=>new Promise(r=>setTimeout(r,ms))
async function until(test){for(let i=0;i<120;i++){if(test())return;await pause(20)}throw Error('Timed out')}
function client(config){
 const c={}
 c.conn=connect({name:'Test',jet:0,network:'online',create:true,rule:'Battle',size:1,...config},
 (state,id,code,net)=>Object.assign(c,{state,id,code,net}),msg=>{c.error=msg},MockPeer)
 return c
}
for(const size of [1,2,4,6,10]){
 for(const rule of ['Battle','Dogfight']){
  const users=Array.from({length:size*2},()=>client({quick:true,size,rule}))
  await until(()=>users.every(c=>c.state?.stage==='live'))
  assert.equal(users.filter(c=>c.net.host).length,1)
  assert.equal(new Set(users.map(c=>c.id)).size,users.length)
  for(const c of users)assert.equal(c.state.players.length,users.length)
  if(size===1){
   const next=[client({quick:true,size,rule}),client({quick:true,size,rule})]
   await until(()=>next.every(c=>c.state?.stage==='live'))
   assert.notEqual(next[0].code,users[0].code)
   next.reverse().forEach(c=>c.conn.stop())
  }
  users.reverse().forEach(c=>c.conn.stop())
  assert.equal(peers.size,0)
  console.log('Simulated online',rule,size+'v'+size,'passed')
 }
}
const h=client({})
await until(()=>h.code)
assert.match(h.code,/^[A-F0-9]{8}$/)
const g=client({create:false,code:h.code})
await until(()=>g.state?.players.length===2)
assert.equal(g.state.stage,'lobby')
h.conn.launch()
await until(()=>g.state.stage==='live')
assert(g.net.latency>0)
h.conn.stop();assert.match(g.error,/Host left/)
assert(configs.every(c=>!c.config&&c.secure))
const wifi=client({network:'wifi'})
await until(()=>wifi.code)
assert.deepEqual(configs.at(-1).config.iceServers,[])
wifi.conn.stop()
console.log('Private invite, launch, latency, host departure and Wi-Fi isolation passed')
