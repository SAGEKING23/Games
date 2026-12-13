import {room} from './arena.mjs'
export const local=!!window.offlineRush
export function connect(config,update,fail,PeerClass){
 let closed=false,peer,wire,code=config.code,key,id,server,timer,latest={},starting=false,last=Date.now()
 const links=new Map(),quick=!!config.quick
 let host=config.create,slot=0,joined=false,started=false,latency=0
 function stop(){
  if(closed)return
  closed=true;clearInterval(timer)
  if(local&&key)post({code,key,leave:true}).catch(()=>{})
  peer?.destroy()
 }
 function error(msg){if(!closed){stop();fail(msg)}}
 function receive(data){
  if(closed)return
  if(data.error)return error(data.error)
  last=Date.now();id=data.id;code=data.code;key=data.key
  update(data.state,id,code,{host,latency})
 }
 const post=async body=>{
  const r=await fetch('/match',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(6000),keepalive:!!body.leave})
  if(!r.ok)throw Error('Local host unavailable')
  return r.json()
 }
 function sample(){
  const data={...latest,start:starting}
  starting=false;latest.fire=0
  return data
 }
 async function poll(){
  try{
   const d=await post(config)
   receive(d)
   while(!closed){
    await new Promise(r=>setTimeout(r,latest.pose?60:220))
    if(!closed)receive(await post({code,key,input:sample()}))
   }
  }catch{error('LAN host unavailable. Check the address and Wi-Fi.')}
 }
 async function online(){
  try{
   if(!PeerClass){await import('./peer.min.js');PeerClass=window.Peer}
   if(closed)return
   const rand=()=>crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8,'0').toUpperCase()
   const internet=config.network==='online'
   // Online uses the bundled PeerJS STUN and TURN configuration. Wi-Fi uses host candidates only.
   const options=internet?{debug:0,secure:true}:{debug:0,secure:true,config:{iceServers:[]}}
   const prefix=internet?'strato-net-v1-':'strato-s18-'
   if(host&&!quick)code=rand()
   function bind(asHost){
    if(closed)return
    host=asHost
    if(quick)code='queue-'+config.rule+'-'+config.size+'-'+slot
    const old=peer
    const current=new PeerClass(host?prefix+code:prefix+'guest-'+rand()+rand(),options)
    peer=current;wire=null;old?.destroy()
    const stale=()=>closed||peer!==current
    current.on('error',e=>{
     if(stale())return
     // Only one queue owner can reserve a given mode, size and slot.
     if(quick&&asHost&&!server&&e.type==='unavailable-id')return bind(false)
     if(quick&&!asHost&&!joined&&e.type==='peer-unavailable')return bind(true)
     if(asHost&&server&&['peer-unavailable','webrtc','connection-closed'].includes(e.type))return
     error(e.type==='peer-unavailable'?'Room not found. Check the code and connection mode.':'Pairing failed. Check your internet connection and try again.')
    })
    current.on('open',()=>{
     if(stale())return
     if(host){
      server=room(config.size,config.rule);id=server.join('host',config.name,config.jet)
      current.on('connection',c=>{
       c.on('open',()=>{
        if(stale())return c.close()
        try{
         const pid=server.join(c,c.metadata.name,c.metadata.jet)
         const client={pid,seen:Date.now(),stamp:0}
         links.set(c,client)
         c.on('data',d=>{
          if(!d||typeof d!=='object')return
          client.seen=Date.now();client.stamp=Number.isFinite(d.stamp)?d.stamp:0
          server.input(c,d)
         })
         const drop=()=>{if(links.delete(c))server.remove(c)}
         c.on('close',drop);c.on('error',drop)
        }catch{c.send({busy:true,error:'Room full or in progress'});setTimeout(()=>c.close(),500)}
       })
      })
     }else{
      wire=current.connect(prefix+code,{metadata:{name:config.name,jet:config.jet},serialization:'json',reliable:true})
      wire.on('data',d=>{
       if(stale())return
       if(quick&&!joined&&d?.busy&&slot<15){slot++;return bind(true)}
       if(d?.error)return error(String(d.error).slice(0,90))
       const s=d?.state
       if(!s||!['live','lobby','over'].includes(s.stage)||!Array.isArray(s.players)||s.players.length>20||
         !s.players.every(p=>p&&Number.isInteger(p.id)&&[0,1].includes(p.team)&&typeof p.name==='string'&&p.name.length<=14&&
           (s.stage!=='live'||Array.isArray(p.pose)&&p.pose.length===6&&p.pose.every(Number.isFinite))))return error('Invalid match update.')
       if(d.stamp)latency=Math.max(0,Math.min(9999,Date.now()-d.stamp))
       joined=true;receive(d)
      })
      wire.on('close',()=>{if(!stale())error('Host left the match.')})
      wire.on('error',()=>{if(!stale())error('Connection lost.')})
     }
    })
   }
   bind(host)
   let tick=0
   timer=setInterval(()=>{
    if(Date.now()-last>22000)return error('Connection timed out. Check the network or try another host.')
    if(server){
     for(const [c,client] of links)if(Date.now()-client.seen>16000){links.delete(c);server.remove(c);c.close()}
     const input=sample()
     if(quick&&!started&&links.size===config.size*2-1)input.start=true
     server.input('host',input)
     const state=server.state()
     if(state.stage==='live')started=true
     if(state.stage==='lobby'&&++tick%4)return
     for(const [c,client] of links)if(c.open&&c.dataChannel.bufferedAmount<65000)c.send({state,id:client.pid,code,stamp:client.stamp})
     receive({state,id,code})
    }else if(wire?.open&&wire.dataChannel.bufferedAmount<16000)wire.send({...sample(),stamp:Date.now()})
   },66)
  }catch{error('Pairing unavailable. Try the LAN kit.')}
 }
 if(local)poll();else online()
 return {stop,launch(){starting=true},send(d){latest={...d,fire:d.fire||latest.fire}}}
}
