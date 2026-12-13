import * as T from './three.module.min.js'
const {sin,cos,PI,atan2}=Math
export {fleet as specs,selectAircraft as hangar} from './fleet.js'
export function opponents(scene,route){
 const colors=[0x24adff,0xffc21c,0x66ffae],names=['Azure','Sol','Ivy']
 let fleet=colors.map((color,i)=>{
 let model=new T.Group();scene.add(model)
 return {model,name:names[i],pace:[91,82,74][i],lane:[-30,31,2][i],offset:[48,63,108][i]}
 })
 function path(d,p){
 let t=(d-390)/655,f=Math.min(1,Math.max(0,(d-390)/655)),blend=f*f*(3-2*f)
 return new T.Vector3(route(-d)*blend+p.lane+sin(d*.004+p.lane)*7,420+sin(Math.max(0,t)*.91)*116+p.lane*.36+(p.lane===2?27:0),-d)
 }
 function update(time,active,player){
 let place=1
 for(let p of fleet){
 let d=p.offset+time*p.pace+24*sin(time*.38+p.offset)*Math.min(time/3,1)
 let m=p.model;m.visible=active&&Math.abs(d+player.z)<1800&&d<8200
 if(d>-player.z)place++
 if(!m.visible)continue
 let a=path(d,p),b=path(d+15,p),c=path(d+120,p)
 m.position.copy(a);m.rotation.set(atan2(b.y-a.y,15),-atan2(b.x-a.x,15),Math.atan((b.x-a.x)/15-(c.x-b.x)/105)*3,'YXZ')
 }
 return place
 }
 return {fleet,update}
}
