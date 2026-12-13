// This state machine runs once, on the room owner or local LAN server.
export function room(size,rule){
 if(![1,2,4,6,10].includes(size)||!['Battle','Dogfight'].includes(rule))throw Error('Invalid match')
 const pilots=new Map(),scores=[0,0],goal=Math.max(5,size*3)
 let stage='lobby',end=0,winner='',serial=0,owner=null
 function join(id,name,jet){
  if(stage!=='lobby'||pilots.size>=2*size)throw Error('Room full or already flying')
  if(!Number.isInteger(jet)||jet<0||jet>10)throw Error('Choose a fighter jet')
  if(pilots.has(id))throw Error('Already joined')
  const order=Array.from({length:2*size},(_,i)=>i).find(i=>![...pilots.values()].some(p=>p.slot===i))
  const p={id:++serial,slot:order,team:order%2,name:String(name).replace(/[^a-z0-9 _-]/gi,'').trim().slice(0,14)||'Pilot',jet,k:0,d:0,hp:100,life:0,readyAt:0,shot:0,hit:0,kind:0,next:0,energy:100}
  pilots.set(id,p);if(!owner)owner=id
  return p.id
 }
 function spawn(p,t){
  const dir=p.team?-1:1
  p.pose=[(Math.floor(p.slot/2)-(size-1)/2)*86,1350+Math.floor(p.slot/4)*28,dir*780,p.team?Math.PI:0,0,0]
  p.hp=p.energy=100;p.life++;p.readyAt=t+1700;p.next=t;p.last=t
 }
 function finish(w){stage='over';winner=w===-1?'Draw':(w?'Ember':'Azure')+' wins'}
 function check(t){
  if(stage!=='live')return
  const a=[0,0]
  for(const p of pilots.values())if(p.hp||rule==='Battle')a[p.team]++
  if(!a[0]||!a[1])finish(!a[0]&&!a[1]?-1:a[0]?0:1)
  else if(Math.max(...scores)>=goal||t>=end){
   const count=rule==='Dogfight'?a:scores
   finish(count[0]===count[1]?-1:count[0]>count[1]?0:1)
  }
 }
 function remove(id){pilots.delete(id);if(id===owner)owner=null;check(Date.now())}
 function lose(p,t){
  p.hp=0;p.d++;p.readyAt=t+3500;scores[1-p.team]++;check(t)
 }
 function input(id,data,t=Date.now()){
  const p=pilots.get(id)
  if(!p||!data)return
  if(data.start&&owner===id&&stage==='lobby'&&pilots.size===size*2){
   stage='live';end=t+300000;for(const q of pilots.values())spawn(q,t)
  }
  if(stage!=='live'||!p.hp||data.life!==p.life)return
  if(data.crash){lose(p,t);return}
  const a=data.pose
  if(!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite)||a.some(n=>Math.abs(n)>10000))return
  const dt=Math.max(0,t-p.last)
  if(Math.hypot(...a.slice(0,3).map((n,i)=>n-p.pose[i]))>90+dt*.4)return
  p.energy=Math.min(100,p.energy+dt*.019);p.last=t;p.pose=a
  if(!data.fire||t<p.next||t<p.readyAt)return
  const burst=data.fire===2,cost=burst?48:7
  if(p.energy<cost)return
  p.energy-=cost;p.next=t+(burst?1150:160);p.kind=burst?2:1;p.shot++;p.hit=0
  const [x,y,z,h,v]=a
  let target=null,best=burst?.976:.993
  for(const q of pilots.values()){
   if(p.team===q.team||!q.hp||t<q.readyAt)continue
   const dx=q.pose[0]-x,dy=q.pose[1]-y,dz=q.pose[2]-z,r=Math.hypot(dx,dy,dz)
   if(!r||r>(burst?530:1150))continue
   const aim=((dx*Math.sin(h)-dz*Math.cos(h))*Math.cos(v)+dy*Math.sin(v))/r
   if(aim>best){best=aim;target=q}
  }
  if(target){
   p.hit=target.id;target.hp=Math.max(0,target.hp-(burst?52:15))
   if(!target.hp){p.k++;lose(target,t)}
  }
 }
 function state(t=Date.now()){
  check(t)
  const players=[]
  for(const p of pilots.values()){
   if(stage==='live'&&rule==='Battle'&&!p.hp&&t>=p.readyAt)spawn(p,t)
   const {next,last,readyAt,...rest}=p
   players.push({...rest,energy:Math.round(p.energy),wait:Math.max(0,readyAt-t)})
  }
  return {stage,rule,size,goal,winner,scores:[...scores],players,left:Math.max(0,Math.ceil((end-t)/1000))}
 }
 return {join,input,state,remove}
}
