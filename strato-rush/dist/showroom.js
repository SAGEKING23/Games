import {stance} from './gear.js'
import {spin,fleet} from './fleet.js'
import * as T from './three.module.min.js'
export function makeShowroom(renderer,plane,aircraft,fit,$,season){
 const room=new T.Scene(),eye=new T.PerspectiveCamera(28,1,.1,150)
 const photo=new T.TextureLoader().load('./bay.webp')
 photo.colorSpace=T.SRGBColorSpace
 room.background=photo
 room.add(new T.HemisphereLight(0xe1f1ff,0x99908a,1.42))
 for(const [x,y,z,color,power] of [[4,6,5,0xfff0dc,3.1],[-6,3,-6,0xdaecff,.7]]){
  const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);room.add(light)
 }
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(128,128,0,128,128,128)
 fade.addColorStop(0,'#071121e0');fade.addColorStop(.68,'#0b152795');fade.addColorStop(1,'#07112100')
 ctx.fillStyle=fade;ctx.fillRect(0,0,256,256)
 const shadows=new T.Group(),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 function shade(w,h,x,z){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  mesh.rotation.x=-Math.PI/2;mesh.position.set(x,-2,z);shadows.add(mesh)
 }
 shade(6,18,-.7,-.4);shade(14,7,-.9,1.1)
 for(const x of [-1.5,0,1.5])shade(1.9,2.2,x,x?.45:-2.95)
 room.add(shadows)
 let angle=3.96,elevation=.21,drag=null,zoom=1,active=false,model,lastDegree
 const pad=$('spin')
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 pad.onpointermove=e=>{if(!drag)return;angle-=(e.clientX-drag[0])*.009;elevation=T.MathUtils.clamp(elevation+(e.clientY-drag[1])*.007,.05,1.45);drag=[e.clientX,e.clientY]}
 pad.onlostpointercapture=()=>drag=null
 pad.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom+e.deltaY*.0007,.68,1.45)}
 function refresh(){
 const id=$('air').selectedIndex,s=aircraft()
 fit(true,s.heli)
 if(model)room.remove(model)
 model=plane.clone();model.position.set(0,0,0);model.rotation.set(0,0,0);model.visible=aircraft.ready()
 // Keep the parked preview independent of engine effects and flight gear animation.
 model.children[1].visible=false
 const gear=model.children[0]
 for(const hub of gear.children)if(hub.geometry.type==='CylinderGeometry'){
  if(hub.geometry.parameters.radiusTop>.1)hub.scale.set(1.21,1.08,1.21)
  else hub.scale.set(1.35,1,1.35)
 }
 for(const wheel of gear.children)if(wheel.geometry.type==='TorusGeometry')wheel.scale.set(1,1,1.6)
 if(stance[s.id])model.position.y=stance[s.id]-2
 shadows.visible=model.visible
 shadows.children.slice(2).forEach(m=>m.visible=!s.heli&&!stance[s.id])
 if(model.visible&&s.heli)model.position.y=-2-new T.Box3().setFromObject(model.children.at(-1)).min.y
 room.add(model)
 $('count').textContent=s.role+' · '+(s.heli?'Helicopter':s.role==='Transport'?'Heavy airlift':'Fixed wing')
 $('seasonScore').textContent=season.points
 $('funds').textContent=$('balance').textContent.split(' ')[0]
 $('modelName').textContent=$('modelTag').textContent=s.name
 $('readyText').textContent=aircraft.ready()?(season.health[id]?'Ready for deployment':'Repair required'):''
 $('plan').src='./fleet/'+s.id+'.webp'
 $('testFlight').disabled=!aircraft.ready()||!season.health[id]
 $('modelStats').replaceChildren()
 for(const [label,value,max,units] of [['Speed',Math.round(s.cruise*3.6),450,' km/h'],['Agility',Math.round(s.turn/1.11*100),100,'%'],['Boost',Math.round(s.boost*3.6),770,' km/h'],['Armor',season.health[id],100,'%']]){
  const div=document.createElement('div')
  div.innerHTML=label+'<section><i style="--level:'+value/max*100+'%"></i><b>'+value+units+'</b></section>'
  $('modelStats').append(div)
 }
 cards.forEach((b,i)=>b.setAttribute('aria-pressed',i===id))
 const bar=$('lineup')
 if(!$('studio').classList.contains('all'))bar.scrollLeft=cards[id].offsetLeft-(bar.clientWidth-cards[id].offsetWidth)/2
 $('finishName').textContent=$('paint').selectedOptions[0].text
 }
 const cards=fleet.map((s,i)=>{
 const b=document.createElement('button'),img=document.createElement('img')
 img.src='./fleet/'+s.id+'.webp';img.alt='';b.title=s.name;b.setAttribute('aria-label',s.name);b.append(img,s.name)
 b.onclick=()=>{grid(false);if(i!==$('air').selectedIndex||!aircraft.ready())choose('air',i-$('air').selectedIndex)}
 $('lineup').append(b);return b
 })
 $('air').addEventListener('modelready',()=>{if(active)refresh()})
 function choose(id,delta){let el=$(id);el.selectedIndex=(el.selectedIndex+delta+el.length)%el.length;el.dispatchEvent(new Event('change'));refresh()}
 $('earlier').onclick=()=>choose('air',-1);$('later').onclick=()=>choose('air',1);$('repaint').onclick=()=>choose('paint',1)
 function grid(all){
  $('studio').classList.toggle('all',all)
  $('bayTab').setAttribute('aria-pressed',!all)
  $('fleetTab').setAttribute('aria-pressed',all)
  if(!all){const card=cards[$('air').selectedIndex],bar=$('lineup');bar.scrollLeft=card.offsetLeft-(bar.clientWidth-card.offsetWidth)/2}
 }
 $('fleetTab').onclick=()=>grid(true)
 $('bayTab').onclick=()=>grid(false)
 function open(){active=true;$('studio').hidden=false;$('hud').hidden=true;$('overlay').hidden=true;grid(false);refresh()}
 function close(){active=false;$('studio').hidden=true;$('hud').hidden=false;$('overlay').hidden=false}
 function draw(dt){
  if(model)for(const part of model.children)spin(part,dt*.18)
  const w=innerWidth,h=innerHeight,r=w/h,portrait=r<.95
  photo.repeat.set(Math.min(1,r/(16/9)),Math.min(1,16/9/r))
  photo.offset.set((1-photo.repeat.x)*.55,(1-photo.repeat.y)*.5)
  eye.setViewOffset(w,h,-w*(portrait?0:.048),-h*(portrait?-.065:.048),w,h)
  const d=Math.max(17,(portrait?32:56)/r)*zoom
  eye.position.set(Math.sin(angle)*d*Math.cos(elevation),d*Math.sin(elevation),Math.cos(angle)*d*Math.cos(elevation))
  eye.lookAt(0,0,0)
  const deg=(Math.round(angle*180/Math.PI)%360+360)%360
  if(lastDegree!==deg){
   lastDegree=deg
   $('azimuth').firstElementChild.textContent=deg+'°'
   $('azimuth').lastElementChild.innerHTML=[-30,0,30].map(i=>'<span>'+String((deg+i+360)%360).padStart(3,'0')+'</span>').join('')
  }
  renderer.render(room,eye)
 }
 return {get active(){return active},open,close,draw}
}
