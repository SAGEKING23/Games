import * as T from './three.module.min.js'
import {north} from './routes.js'
export function link(scene){
 const bridge=new T.Group();scene.add(bridge)
 const geo=new T.BoxGeometry(),mat=new T.MeshLambertMaterial(),matrix=new T.Matrix4(),color=new T.Color(),parts=[]
 function add(x,y,z,w,h,d,c){parts.push([x,y,z,w,h,d,c])}
 add(-1050,11,-4050,24,2.5,3900,0x3d4954)
 for(let j=0;j<39;j++){
 let z=-2150-j*100
 add(-1050,4,z,18,12,7,0x89959e)
 add(-1050,12.32,z,.65,.1,34,0xffdf95)
 for(let s of [-1,1])add(-1050+s*11,13,z,1,2,100,0xb7c6ce)}
 for(let j=0;j<3;j++){
 let z=-3050-j*1000
 for(let s of [-1,1]){
 let x=-1050+s*11
 add(x,56,z,4,110,6,0xb44b27)
 for(let i=1;i<=5;i++)for(let side of [-1,1]){
 let rise=60+7*i,run=side*28*i
 parts.push([x,13+rise/2,z+run/2,.78,Math.hypot(rise,run),.78,0xe9e6ca,Math.atan2(run,rise)])}
 }
 add(-1050,102,z,24,5,5,0xb44b27)}
 const batch=new T.InstancedMesh(geo,mat,parts.length)
 parts.forEach(([x,y,z,w,h,d,c,a=0],i)=>{matrix.makeRotationX(a).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);batch.setMatrixAt(i,matrix);batch.setColorAt(i,color.set(c))});bridge.add(batch)
 const cars=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),64);bridge.add(cars);cars.frustumCulled=false
 for(let i=0;i<64;i++)cars.setColorAt(i,color.set([0xe6331b,0x93bcd5,0xf3efe7,0xf6c432][i%4]))
 return (p,t,reduced)=>{bridge.visible=Math.abs(p.z+4050)<(reduced?2950:4300)&&Math.abs(p.x+1050)<3400
 cars.visible=!reduced||Math.abs(p.x+1050)<850
 if(!bridge.visible||!cars.visible)return
 for(let i=0;i<64;i++){let s=i%2?1:-1
 cars.setMatrixAt(i,matrix.makeScale(3,2.3,7).setPosition(-1050+s*4,13.55,-4050+s*((i*163+t*26)%(north-1500)-1950)))}
 cars.instanceMatrix.needsUpdate=true}
}
