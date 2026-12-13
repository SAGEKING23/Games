import * as T from './three.module.min.js'
const {sin,cos,exp,min,max}=Math
const damp=(a,b,k,t)=>a+(b-a)*(1-exp(-k*t))
export function chaseRig(){
 const q=new T.Quaternion(),v=new T.Vector3()
 let fresh=true,zoom=0
 return {reset(){fresh=true;zoom=0},update(camera,pos,target,dt,boost,k){
  if(fresh)q.copy(target)
  q.slerp(target,1-exp(-k*dt));fresh=false
  zoom=damp(zoom,boost*2.6,4,dt)
  camera.position.copy(pos).add(v.set(0,5.7,max(18,16/camera.aspect)+zoom).applyQuaternion(q))
  camera.up.set(0,1,0).applyQuaternion(q)
  camera.lookAt(v.set(0,1,-26).applyQuaternion(q).add(pos))
 }}
}
// Simplified point-mass flight with automatic trim and speed hold.
// The per-airframe coefficients are gameplay tuning, not certified performance data.
export function dynamics(){
 let roll=0,rate=0,path=0,power=0,turn=0,slip=0,separation=0,beta=0,heave=0,rotor=0
 return {reset(angle=0){roll=rate=power=turn=slip=separation=beta=heave=rotor=0;path=angle},
 advance(dt,spec,speed,bank,pitch,x,y,thrust,turbo,assist,env={}){
  const {altitude=0,wind=0,gear=false,course=false,agl=500,gust=0,updraft=0,hoverLift=0}=env
  const density=exp(-max(0,altitude)/9600)
  const ratio=speed/spec.cruise,fast=spec.role==='Sprint',heavy=spec.role==='Transport'
  const vmin=spec.cruise*(heavy?.52:fast?.505:spec.role==='Classic'?.37:.455)
  const q=density*(speed/vmin)**2
  // Separation builds faster than it clears. At low dynamic pressure the
  // wing needs more incidence to carry the aircraft through a bank.
  const aoa=pitch-path+Math.atan2(heave,speed)
  const critical=heavy?.235:fast?.32:.285
  const excess=max(0,Math.abs(aoa)-critical)
  const flow=assist||spec.heli?0:min(1,excess*3.8)
  separation=damp(separation,flow,flow>separation?5.6:2.8,dt)
  const authority=assist?1:max(.32,min(1,Math.sqrt(q)*.75)*(1-.38*separation))
  const inertia=heavy?.52:spec.heli?1.1:spec.response/4.5
  heave=damp(heave,updraft,2.7*inertia,dt)
  beta=damp(beta,(gust*.008-roll*.019)*inertia,3.6,dt)
  const a=spec.response*2.1*authority,b=(5+spec.response*.78)*authority
  const rollLimit=(heavy?.76:spec.heli?1.4:spec.response*.49)*authority
  roll+=dt*((x-bank+beta*.31)*a*a-1.85*a*roll)
  roll=max(-rollLimit,min(rollLimit,roll))
  bank+=dt*roll
  const load=1/max(.32,cos(bank)),liftLimit=q*(gear?1.22:1)*(1-.64*separation)
  const stall=assist||spec.heli?0:max(.46*separation,1-liftLimit/load)
  const pitchDemand=y-.46*stall
  rate+=dt*((pitchDemand-pitch)*b*b-1.95*b*rate)
  const rateLimit=assist?2:max(.23,spec.response*.22*authority)
  pitch+=dt*max(-rateLimit,min(rateLimit,rate))
  const oldPath=path
  if(assist||spec.heli)path=damp(path,pitch,18,dt)
  else{
   const request=Math.sin(aoa*2)*1.55*speed/9.81
   const normal=max(-1.15,min(liftLimit,heavy?2.1:spec.role==='Classic'?2.8:5.6,(request+cos(path))*load))
   path+=dt*9.81*(normal*cos(bank)-cos(path))/max(18,speed)
   path=max(-1.14,min(.98,path))
  }
  const gLoad=load*(cos(path)+(path-oldPath)*speed/(9.81*dt))
  const coordinated=9.81*Math.tan(bank)/max(22,speed*cos(path))
  const arcade=sin(bank)*spec.turn*1.2*max(.6,min(1.22,1/max(.01,ratio)))*authority
  turn=damp(turn,course||spec.heli||assist?arcade:coordinated*(1-stall)+beta*.21,spec.response*1.6,dt)
  const spool=assist?12:heavy?1.25:spec.response*.58
  power=damp(power||speed,thrust,spool,dt)
  const groundEffect=1-.32*max(0,1-agl/12)
  const induced=max(0,gLoad*gLoad-1)*.79*groundEffect/max(.5,ratio*ratio*density)
  const drag=induced+(gear&&!assist?ratio*ratio*4:0)+stall*4+
    (assist?0:density*ratio*ratio*(separation*12+aoa*aoa*7+beta*beta*15+Math.max(0,ratio-1)**2*2.8))
  const limit=(turbo?19:9)*density*spec.response/4
  const drive=assist?(power-speed)*.81:max(-16,min(limit,(power-speed)*.39*(.42+.58*ratio)))
  speed=max(18,speed+dt*(drive-9.81*sin(path)-drag))
  slip=damp(slip,wind+gust,1.6+spec.response*.16,dt)
  rotor=damp(rotor,hoverLift*(1+.12*max(0,1-agl/15)),3.8,dt)
  return {bank,pitch,path,speed,turn:turn*dt,stall,gLoad,drift:slip+speed*beta,climb:speed*sin(path),aoa,power,rotor,beta,separation,heave}
 }}
}
export function patrol(){
 const velocity=new T.Vector3(),accel=new T.Vector3()
 let time=0
 return (m,g,i,dt,race,wind)=>{
  time+=dt
  const t=time*(.62+.055*(i%4))+i
  accel.set(g.x+sin(t)*64+(race?116:0),g.y+cos(t*1.8)*23,g.z-115+sin(t*2)*34)
  if(!dt){m.position.copy(accel);m.rotation.set(0,0,0);return}
  accel.sub(m.position).multiplyScalar(6).addScaledVector(velocity,-3.7)
  accel.x+=wind*.55
  velocity.addScaledVector(accel.clampLength(0,57),dt).clampLength(0,62)
  m.position.addScaledVector(velocity,dt)
  m.rotation.set(damp(m.rotation.x,accel.z*.009,5,dt),damp(m.rotation.y,velocity.x*.01,4,dt),damp(m.rotation.z,-accel.x*.012,6,dt),'YXZ')
 }
}
