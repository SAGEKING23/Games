import {spin,fleet} from './fleet.js'
import * as T from './three.module.min.js'
export function makeShowroom(renderer,plane,aircraft,fit,$){
 const room=new T.Scene(),eye=new T.PerspectiveCamera(36,1,.1,150)
 room.background=new T.Color(0x0c2033);room.fog=new T.FogExp2(0x102338,.024)
 const hemi=new T.HemisphereLight(0xffffff,0x647fa8,2.25);room.add(hemi)
 for(let [x,y,z,color] of [[6,9,-5,0xfff0dc],[-6,4,8,0x87ddff]]){
 let light=new T.DirectionalLight(color,2.4);light.position.set(x,y,z);room.add(light)}
 let floor=new T.Mesh(new T.CylinderGeometry(9,9.4,.35,96),new T.MeshStandardMaterial({color:0x334d62,metalness:.28}));floor.position.y=-2.2;room.add(floor)
 const grid=new T.GridHelper(100,80,0x3b6381,0x284257);grid.position.y=-2.44;room.add(grid)
 for(let r of [7.8,8.1]){
 let ring=new T.Mesh(new T.RingGeometry(r,r+.06,96),new T.MeshBasicMaterial({color:r<8?0xffda31:0x79cbde}))
 ring.rotation.x=-Math.PI/2;ring.position.y=-2;room.add(ring)}
 let angle=2.37,elevation=.43,drag=null,zoom=1,active=false,model
 const pad=$('spin')
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 pad.onpointermove=e=>{if(!drag)return;angle-=(e.clientX-drag[0])*.009;elevation=T.MathUtils.clamp(elevation+(e.clientY-drag[1])*.007,.05,1.45);drag=[e.clientX,e.clientY]}
 pad.onlostpointercapture=()=>drag=null
 pad.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom+e.deltaY*.0007,.68,1.45)}
 function refresh(){
 const id=$('air').selectedIndex,s=aircraft()
 fit(false,s.heli);if(model)room.remove(model)
 model=plane.clone();model.position.set(0,.6,0);model.rotation.set(0,0,0);model.visible=true;room.add(model)
 $('count').textContent='STRATO RUSH   /   '+String(id+1).padStart(2,'0')+' OF '+fleet.length+'   /   '+s.role
 cards.forEach((b,i)=>b.setAttribute('aria-pressed',i===id))
 const bar=$('lineup')
 bar.scrollLeft=cards[id].offsetLeft-bar.offsetLeft-(bar.clientWidth-cards[id].offsetWidth)/2
 $('modelName').textContent=s.name
 $('modelStats').textContent=Math.round(s.cruise*3.6)+' km/h cruise   ·   '+Math.round(s.boost*3.6)+' km/h base boost   ·   '+(s.heli?'B to hover':Math.round(s.turn*90)+' handling')
 $('finishName').textContent=$('paint').selectedOptions[0].text
 }
 const cards=fleet.map((s,i)=>{
 const b=document.createElement('button'),img=document.createElement('img')
 img.src='./fleet/'+s.id+'.png';img.alt='';b.title=s.name;b.setAttribute('aria-label',s.name);b.append(img)
 b.onclick=()=>{if(i!==$('air').selectedIndex||!aircraft.ready())choose('air',i-$('air').selectedIndex)}
 $('lineup').append(b);return b
 })
 $('air').addEventListener('modelready',()=>{if(active)refresh()})
 function choose(id,delta){let el=$(id);el.selectedIndex=(el.selectedIndex+delta+el.length)%el.length;el.dispatchEvent(new Event('change'));refresh()}
 $('earlier').onclick=()=>choose('air',-1);$('later').onclick=()=>choose('air',1);$('repaint').onclick=()=>choose('paint',1)
 function open(){active=true;$('studio').hidden=false;$('hud').hidden=true;$('overlay').hidden=true;refresh()}
 function close(){active=false;$('studio').hidden=true;$('hud').hidden=false;$('overlay').hidden=false}
 function draw(dt){
 if(!drag)angle+=dt*.14
 if(model)for(const part of model.children)spin(part,dt*.18)
 eye.aspect=innerWidth/innerHeight;eye.updateProjectionMatrix()
 const d=Math.max(26,28/eye.aspect)*zoom
 eye.position.set(Math.sin(angle)*d*Math.cos(elevation),d*Math.sin(elevation),Math.cos(angle)*d*Math.cos(elevation))
 eye.lookAt(0,-.65,0);renderer.render(room,eye)
 }
 return {get active(){return active},open,close,draw}
}
