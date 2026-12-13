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
 let barrel=null,phase=0,south=0
 let roll=0,rate=0,path=0,power=0,turn=0,slip=0,separation=0,beta=0,heave=0,rotor=0
 return {
 get inRoll(){return !!barrel},
 startRoll(dir,spec,speed,clearance){
  if(barrel||spec.heli||clearance<65||speed<spec.cruise*.8||separation>.18)return false
  const duration=(spec.role==='Transport'?5.4:3.25*Math.sqrt(4.3/spec.response))*
   max(.92,min(1.18,Math.sqrt(spec.cruise/speed)))
  // Cap centripetal acceleration as speed rises. The centreline remains steerable.
  const radius=min(speed*duration*.042,(spec.role==='Transport'?19:47)*(duration/(3*Math.PI))**2)
  barrel={dir:dir<0?-1:1,duration,radius,t:0}
  return true
 },
 reset(angle=0){barrel=null;phase=south=0;roll=rate=power=turn=slip=separation=beta=heave=rotor=0;path=angle},
 advance(dt,spec,speed,bank,pitch,x,y,thrust,turbo,assist,env={}){
  const {altitude=0,wind=0,gear=false,course=false,agl=500,gust=0,updraft=0,hoverLift=0}=env
  const heading=env.heading??0,windZ=env.windZ??0
  const density=exp(-max(0,altitude)/9600)
  const ratio=speed/spec.cruise,fast=spec.role==='Sprint',heavy=spec.role==='Transport'
  // Sample shorter eddies more frequently as the airframe covers distance.
  const pressure=density*ratio*ratio
  phase=(phase+dt*(2.8+speed*.071))%(200*Math.PI)
  const cross=wind*cos(heading)+windZ*sin(heading)
  const buffet=assist||spec.heli?0:min(1.65,max(0,pressure-1)*.55+min(.28,Math.abs(cross)*.015))*(heavy?.54:1)
  const ripple=buffet*(sin(phase)+.47*sin(2.31*phase))
  const crossGust=gust+.86*ripple
  const verticalGust=updraft+buffet*(.84*sin(phase*1.31)+.38*cos(phase*2.53))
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
  heave=damp(heave,verticalGust,2.7*inertia,dt)
  beta=damp(beta,(crossGust*.008-roll*.019)*inertia+(assist?0:cross*.00085),3.6,dt)
  const a=spec.response*2.1*authority,b=(5+spec.response*.78)*authority
  const rollLimit=(assist?1:1/(1+.12*max(0,pressure-1)))*(heavy?.76:spec.heli?1.4:spec.response*.49)*authority
  roll+=dt*((x-bank+beta*.31+ripple*.009)*a*a-1.85*a*roll)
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
  // Integrate a smooth helical offset in the plane normal to the flight path.
  // Never pass the display rotation through the coordinated turn tangent.
  let spin=0,side=0,rise=0,rollG=0,aileron=0
  if(barrel){
   const m=barrel,u=m.t/m.duration
   m.t=min(m.duration,m.t+dt)
   const v=m.t/m.duration,theta=t=>2*Math.PI*t*t*(3-2*t)
   const from=theta(u),to=theta(v),omega=12*Math.PI*v*(1-v)/m.duration
   spin=m.dir*to
   side=m.dir*m.radius*(sin(to)-sin(from))/dt
   rise=m.radius*(cos(from)-cos(to))/dt
   rollG=m.radius*omega*omega/9.81
   aileron=m.dir*4*v*(1-v)
   if(v===1){barrel=null;spin=0}
  }
  const gLoad=load*(cos(path)+(path-oldPath)*speed/(9.81*dt))
  const coordinated=9.81*Math.tan(bank)/max(22,speed*cos(path))
  const arcade=sin(bank)*spec.turn*1.2*max(.6,min(1.22,1/max(.01,ratio)))*authority
  turn=damp(turn,course||spec.heli||assist?arcade:coordinated*(1-stall)+beta*.21,spec.response*1.6,dt)
  const spool=assist?12:heavy?1.25:spec.response*.58
  power=damp(power||speed,thrust,spool,dt)
  const groundEffect=1-.32*max(0,1-agl/12)
  const induced=max(0,gLoad*gLoad-1)*.79*groundEffect/max(.5,ratio*ratio*density)
  const drag=rollG*.86+induced+(gear&&!assist?ratio*ratio*4:0)+stall*4+
    (assist?0:density*ratio*ratio*(separation*12+aoa*aoa*7+beta*beta*15+Math.max(0,ratio-1)**2*2.8))
  const limit=(turbo?19:9)*density*spec.response/4
  const drive=assist?(power-speed)*.81:max(-16,min(limit,(power-speed)*.39*(.42+.58*ratio)))
  speed=max(18,speed+dt*(drive-9.81*sin(path)-drag))
  slip=damp(slip,wind,1.6+spec.response*.16,dt)
  south=damp(south,windZ,1.6+spec.response*.16,dt)
  rotor=damp(rotor,hoverLift*(1+.12*max(0,1-agl/15)),3.8,dt)
  const lateral=crossGust+speed*beta
  const axial=Math.sqrt(max(0,speed*speed-side*side-rise*rise))
  const forward=axial*cos(path)-rise*sin(path)
  const climb=axial*sin(path)+rise*cos(path)
  const nose=Math.atan2(side,max(1,forward))
  const tilt=Math.asin(max(-1,min(1,climb/max(1,speed))))-path
  return {spin,side,forward,nose,tilt,aileron,pressure,buffet,cross,windSouth:south+lateral*sin(heading),
   bank,pitch,path,speed,turn:turn*dt,stall,gLoad:gLoad+rollG,drift:slip+lateral*cos(heading),climb,aoa,power,rotor,beta,separation,heave}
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
