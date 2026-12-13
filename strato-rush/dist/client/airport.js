import * as T from './three.module.min.js'
const {abs,min,max,sin,cos}=Math
export const strip=(x,z)=>abs(x)<42&&z>=350&&z<=1450
export function airfieldHeight(x,z,y){
 let a=max(abs(x)-365-32*sin(z*.012)-28*cos(z*.019),abs(z-1320)-1150-60*sin(x*.014),0)
 return y+(7-y)*max(0,1-a/330)
}
export function touchdown(x,z,speed,pitch,bank,yaw,gear){
 if(!strip(x,z))return 'Outside runway'
 if(!gear)return 'Lower gear with G'
 if(speed>61)return 'Too fast'
 if(abs(bank)>.24||cos(yaw)<.965)return 'Level wings and align'
 if(speed*sin(pitch)<-7)return 'Hard landing'
 return 'Rollout'
}
export function airport(scene){
 const field=new T.Group();scene.add(field)
 let blocks=[],bulbs=[]
 function box(x,y,z,a,b,c,color,lit=false){(lit?bulbs:blocks).push([x,y,z,a,b,c,color])}
 box(0,7.24,900,86,.48,1100,0x30363e)
 box(145,7.22,890,204,.44,500,0x777f84)
 for(let s of [-1,1]){
 box(s*39,7.51,900,1,.07,1098,0xf5f5de)
 for(let j=0;j<46;j++)box(s*42,8,360+j*24,2.1,1.3,2.1,0xffe6ae,true)
 for(let j=0;j<6;j++)box(s*(6+5*j),7.51,1410,3,.08,41,0xffffff)
 for(let j=0;j<8;j++)box(s*(2+5*j),8,1448,2,1,2,0x53ff96,true)
 for(let j=0;j<7;j++)box(s*(3+j*1.6),8,1480+40*j,2.6,1.1,3,0xffb342,true)
 }
 for(let i=0;i<24;i++)box(0,7.53,395+i*41,2,.08,23,0xffffff)
 for(let i=0;i<5;i++){
 let z=705+87*i
 box(194,21,z,74,28,68,0xc8c5ba);box(194,36,z,78,3,72,0x375574)
 box(156,19,z,3,24,56,0x293748);box(155,30,z,2,1,53,0xffebbe,true)
 box(116,7.54,z,85,.08,1,0xffc034)}
 box(102,35,1130,15,56,15,0xbac5c8);box(102,63,1130,31,4,31,0x253c54)
 box(102,70,1130,28,10,28,0x396b81);box(102,76,1130,32,2,32,0xe5e9ed)
 box(102,83,1130,1,14,1,0x192937);box(102,91,1130,2,2,2,0xff3529,true)
 for(let i=-2;i<=2;i++)box(102+i*5,70,1144.2,4.3,6,1,0xffe0a6,true)
 for(let i=0;i<5;i++){
 let z=705+87*i
 for(let j=-2;j<=2;j++)box(154,26,z+j*10,1,3,7,0xffda99,true)
 box(94,11,z,1,8,1,0x455063);box(94,15,z,3,2,3,0xffedbb,true)
 }
 for(let j=0;j<10;j++)box(0,7.52,1510+j*26,4,.05,10,0xf4f3df)
 for(let j=0;j<8;j++)for(let s of [-1,1])box(s*22,7.55,1310-j*100,6,.1,16,0xf4f3df)
 box(87,7.19,1340,90,.38,32,0x545e63)
 box(86,7.41,1340,87,.05,1,0xffb900)
 box(37,7.54,1340,14,.05,1,0xffb900)
 for(let i=0;i<12;i++){let a=i*Math.PI/24;box(32*(1-sin(a)),7.54,1308+32*cos(a),1.7,.09,1.7,0xffb900)}
 for(let list of [blocks,bulbs]){
 let m=new T.InstancedMesh(new T.BoxGeometry(),list===blocks?new T.MeshLambertMaterial():new T.MeshBasicMaterial(),list.length)
 list.forEach(([x,y,z,w,h,d,col],i)=>{m.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));m.setColorAt(i,new T.Color(col))})
 field.add(m)}
 return field
}
import {gearPose} from './gear.js'
export function fittings(plane){
 let gear=new T.Group();plane.add(gear)
 const metal=new T.MeshStandardMaterial({color:0x768796,metalness:.65,roughness:.31}),rubber=new T.MeshLambertMaterial({color:0x121823}),black=new T.MeshLambertMaterial({color:0x213548})
 function add(parent,geo,material,x,y,z){let m=new T.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m}
 const tire=new T.TorusGeometry(.29,.115,7,16),rod=new T.CylinderGeometry(.063,.088,1.58,7),hub=new T.CylinderGeometry(.19,.19,.24,10)
 for(let x of [-1.5,0,1.5]){
 let z=x?.45:-2.95
 add(gear,rod,metal,x,-.85,z)
 add(gear,tire,rubber,x,-1.6,z).rotation.y=Math.PI/2
 add(gear,hub,metal,x,-1.6,z).rotation.z=Math.PI/2}
 let extension=0
 return (down,heli,dt)=>{
  extension=dt===undefined?Number(down):Math.min(1,Math.max(0,extension+(down?1:-1)*dt*.9))
  const native=gearPose(plane.children.find(m=>m.userData.nativeGear&&m.visible),extension)
  gear.visible=!native&&extension>.025&&!heli
  gear.rotation.x=-(1-extension)*1.35;gear.scale.y=Math.max(.02,extension)
  gear.position.y=(1-extension)*.3
 }
}
export function career($,storage){
 let state={credits:0,wins:0,mods:[0,0,0]}
 try{let d=JSON.parse((storage??localStorage).getItem('rush-career'));if(d&&d.mods?.length===3)state=d}catch{}
 function save(){try{(storage??localStorage).setItem('rush-career',JSON.stringify(state))}catch{};refresh()}
 function refresh(){
 $('wallet').textContent=state.credits+' CR · '+state.wins+(state.wins===1?' finish':' finishes')
 $('balance').textContent=state.credits+' CR'
 state.mods.forEach((level,i)=>{let button=$('mod'+i),cost=100*(level+1);button.disabled=level>=3||cost>state.credits;button.textContent=level===3?'MAX':'Lv '+level+' · '+cost+' CR'})}
 for(let i=0;i<3;i++)$('mod'+i).onclick=()=>{let cost=100*(state.mods[i]+1);if(state.credits<cost||state.mods[i]>=3)return;state.credits-=cost;state.mods[i]++;save()}
 refresh()
 return {mods:state.mods,award(value){state.credits+=value;state.wins++;save()}}
}
