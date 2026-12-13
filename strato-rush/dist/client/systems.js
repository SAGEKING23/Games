import * as T from './three.module.min.js'
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))

// Infer a trailing-edge strip from each imported wing. Deflect only thin outboard sections.
export function rigWings(group,spec){
 if(spec.heli)return
 const bounds=new T.Box3().setFromObject(group),span=Math.max(bounds.max.x,-bounds.min.x)
 const edge=new Float32Array(64).fill(-20),center=new Float32Array(64)
 const slot=x=>Math.min(63,Math.floor(Math.abs(x)/span*64))
 for(const m of group.children){
  const p=m.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   const index=slot(p.getX(i)),z=p.getZ(i)
   if(z>edge[index]&&Math.abs(p.getY(i))<1.25){edge[index]=z;center[index]=p.getY(i)}
  }
 }
 const controls={value:new T.Vector2()}
 for(const m of group.children){
  const p=m.geometry.attributes.position,weight=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),j=slot(x),z=p.getZ(i)
   if(j<13||j>61||Math.abs(p.getY(i)-center[j])>.35)continue
   const hinge=clamp(1-(edge[j]-z)/.64)
   weight[2*i]=j>32?Math.sign(x)*hinge:0
   weight[2*i+1]=j<=32&&z>2?hinge:0
  }
  m.geometry.setAttribute('hinge',new T.BufferAttribute(weight,2))
  m.material.onBeforeCompile=s=>{
   s.uniforms.deflection=controls
   s.vertexShader='attribute vec2 hinge; uniform vec2 deflection;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.y += dot(hinge,deflection);')
  }
 }
 return controls
}
export function propulsion(scene,plane){
 const flare=new T.Group();plane.add(flare)
 const glow=new T.MeshBasicMaterial({color:0x68bbff,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const geo=new T.ConeGeometry(.32,1,12).rotateX(Math.PI/2)
 for(const s of [-1,1])flare.add(new T.Mesh(geo,glow))
 const trails=[-1,1].map(sign=>{
  const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(36*3),3)
  g.setAttribute('position',p)
  const m=new T.Line(g,new T.LineBasicMaterial({color:0xe0f7ff,transparent:true,depthWrite:false}))
  scene.add(m);m.frustumCulled=false
  return {sign,p,m,tip:new T.Vector3(),count:0}
 })
 return (spec,state,wet,active,dt,clock)=>{
  const boost=active&&state.turbo
  flare.visible=boost&&!spec.heli&&!['Classic','Transport'].includes(spec.role)
  const width=[1.6,0,1.19,.48,0,0,0,0,.74,0,.51,.6,1.03,1.04,1,0,1.55][spec.id]
  const length=2.2+.33*Math.sin(clock*46)
  flare.children.forEach((m,i)=>{
   m.visible=i===0||width>0;m.position.set((i?1:-1)*width,spec.id===0?.65:0,(spec.id===0?3.45:6.32)+length/2)
   m.scale.z=length
  })
  glow.opacity=.7+.15*Math.sin(clock*22)
  for(const {sign,p,m,tip} of trails){
   const intensity=active&&!spec.heli?clamp((Math.abs(state.gLoad||1)-1.15)*.47+wet*.37+(state.buffet||0)*.32+(boost?.27:0)-.19):0
   if(!intensity||dt>.16){m.visible=false;continue}
   tip.set(sign*([7,7,7.6,3.3,0,4,7,0,5.4,0,5.2,5.3,5.1,4.7,5.7,7,3.9][spec.id]),0,1.3).applyQuaternion(plane.quaternion).add(plane.position)
   if(!m.visible)for(let j=0;j<p.count;j++)p.setXYZ(j,tip.x,tip.y,tip.z)
   p.array.copyWithin(3,0,-3);p.setXYZ(0,tip.x,tip.y,tip.z);p.needsUpdate=true
   m.visible=true;m.material.opacity=intensity*.55
  }
 }
}

export function soundscape(ac,master){
 const base=ac.createOscillator(),tone=ac.createOscillator(),filter=ac.createBiquadFilter(),mix=ac.createGain()
 const air=ac.createBufferSource(),airGain=ac.createGain(),noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 air.buffer=noise;air.loop=true;filter.type='lowpass'
 air.connect(airGain).connect(filter);base.connect(filter);tone.connect(mix).connect(filter);filter.connect(master)
 tone.type='sine';base.type='sawtooth';mix.gain.value=.43
 base.start();tone.start();air.start()
 let last=-1
 return (spec,speed,boost,buffet=0,heave=0)=>{
  const r=clamp(speed/spec.cruise,0,2),t=ac.currentTime
  if(last!==spec.id){last=spec.id;base.type=spec.heli?'square':spec.role==='Classic'?'triangle':'sawtooth'}
  const f=spec.heli?17+spec.id*.44+r*3:spec.role==='Classic'?38+r*30:24+spec.id*1.7+r*31
  base.frequency.setTargetAtTime(f,t,.14)
  tone.frequency.setTargetAtTime(f*(spec.heli?4:spec.role==='Classic'?2:4.03+spec.response),t,.18)
  filter.frequency.setTargetAtTime(220+380*r+(boost?900:0),t,.22)
  airGain.gain.setTargetAtTime(buffet*(.8+.11*Math.min(4,Math.abs(heave)))+(spec.heli?.54:1.4)*r+(boost?1.5:0),t,.17)
 }
}
