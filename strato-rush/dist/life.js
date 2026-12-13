import * as T from './three.module.min.js'
export function populate(group,ground,field,[trees,roads]){
 const batches=[],o=new T.Object3D(),color=new T.Color()
 function batch(geo,n){
  const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),n)
  group.add(m);batches.push(m);return m
 }
 const groves=new Map()
 for(let i=0;i<trees.length;i+=2){
  const x=trees[i],z=trees[i+1],y=ground(x,z)
  if(y<1||field.distance(x,z)<45)continue
  const key=Math.floor(x/1100)*32+Math.floor(z/1100)
  if(!groves.has(key))groves.set(key,[])
  groves.get(key).push([x,y,z])
 }
 const crown=new T.IcosahedronGeometry(1)
 for(const points of groves.values()){
  const m=batch(crown,points.length)
  points.forEach(([x,y,z],i)=>{
   const r=3+(i*71%17)*.23,h=r*(1.1+i%5*.18)
   o.position.set(x,y+h*.7,z);o.scale.set(r,h,r*.91);o.rotation.y=i*13.2;o.updateMatrix()
   m.setMatrixAt(i,o.matrix);m.setColorAt(i,color.set([0x345335,0x526832,0x46613a,0x284832,0x63733b][i%5]))
  })
  m.computeBoundingSphere()
 }
 const cars=batch(new T.BoxGeometry(),1500)
 cars.frustumCulled=false;cars.instanceMatrix.setUsage(T.DynamicDrawUsage)
 for(let i=0;i<1500;i++)cars.setColorAt(i,color.set([0xfffcda,0x28445d,0xa83323,0xeceded,0x555751][i%5]))
 const paths=roads.map(([speed,...p],id)=>{
  let length=0
  const segments=[]
  for(let i=2;i<p.length;i+=2){
   const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,l=Math.hypot(dx,dz)
   if(!l)continue
   segments.push({x,z,u:dx/l,v:dz/l,start:length,end:length+l,yaw:Math.atan2(dx,dz)})
   length+=l
  }
  return {segments,length,speed,id}
 })
 let last=-1
 return {update(p,low,t,refresh){
  if(refresh)for(const m of batches){
   if(m===cars)continue
   const c=m.boundingSphere.center,d=(p.x-c.x)**2+(p.z-c.z)**2
   m.visible=d<(low?2400:4700)**2
   m.count=Math.ceil(m.instanceMatrix.count*Math.min(1,(low?850:2100)**2/(d+1)))
  }
  if(t-last<(low?.065:.025)&&!refresh)return
  last=t
  let count=0
  for(const {segments,length,speed,id} of paths){
   if(!length)continue
   const n=Math.min(12,Math.ceil(length/105))
   for(let j=0;j<n;j++){
    const a=(t*speed+(j/n+id*.237)*length)%length
    let k=0
    while(k<segments.length-1&&segments[k].end<a)k++
    const s=segments[k],x=s.x+s.u*(a-s.start),z=s.z+s.v*(a-s.start)
    if((x-p.x)**2+(z-p.z)**2>(low?1100:2500)**2||field.distance(x,z)<5)continue
    o.position.set(x,ground(x,z)+1.3,z);o.rotation.y=s.yaw;o.scale.set(2.3,1.95,j%5?5:9);o.updateMatrix()
    cars.setMatrixAt(count++,o.matrix)
    if(count>=1500)break
   }
   if(count>=1500)break
  }
  cars.count=count;cars.instanceMatrix.needsUpdate=true
 },dispose(){for(const m of batches){m.dispose();m.material.dispose()}crown.dispose();cars.geometry.dispose()}}
}
