import * as T from './three.module.min.js'

function airport(name,key,lat,lon,msl,lines){
 const strips=lines.map(([id,a,b,c,d,width])=>{
  const k=111320*Math.cos(lat*Math.PI/180),x=(b-lon)*k,z=(lat-a)*111320
  const dx=(d-b)*k,dz=(a-c)*111320,length=Math.hypot(dx,dz)
  return {id,x,z,width,length,yaw:Math.atan2(dx,-dz),u:dx/length,v:dz/length,
    along:p=>((p.x-x)*dx+(p.z-z)*dz)/length,
    across:p=>((p.z-z)*dx-(p.x-x)*dz)/length}
 })
 const r=strips[0]
 return {name,key,lat,lon,strips,start:[r.x-r.u*1950,msl+360,r.z-r.v*1950,r.yaw],
  sites:strips.map(s=>['RWY '+s.id,s.x,s.z])}
}
export const airports=[
 airport('Cape Town International','cpt',-33.974,18.604,46,[
 ['01/19',-33.9877529,18.6088978,-33.9598415,18.6000522,61],
 ['16/34',-33.9613826,18.5974707,-33.9722636,18.6104342,46]]),
 airport('O.R. Tambo International','jnb',-26.137,28.245,1694,[
 ['03R/21L',-26.1646989,28.2481368,-26.1351764,28.2572764,60],
 ['03L/21R',-26.1464361,28.2343324,-26.1118466,28.2450415,60]]),
 airport('Wonderboom','pry',-25.655,28.22,1248,[
 ['29/11',-25.6538285,28.2310091,-25.6530742,28.2127571,30],
 ['24/06',-25.6540627,28.2245703,-25.6621728,28.2162438,22]])
]
export function airfield(desc,grid,ground,group){
 const strips=desc.strips||[],height=Math.round(ground(0,0))
 const p={x:0,z:0}
 function distance(x,z){
  p.x=x;p.z=z
  let d=Infinity
  for(const s of strips){
   const a=s.along(p)
   d=Math.min(d,Math.max(Math.abs(s.across(p))-s.width/2,-a,a-s.length))
  }
  return d
 }
 if(strips.length)for(let i=0;i<grid.length;i++){
  const d=distance((i%513-256)*16200/512,(Math.floor(i/513)-256)*16200/512)
  if(d<245)grid[i]=Math.round(height+(grid[i]-height)*Math.max(0,(d-95)/150))
 }
 const meshes=[]
 for(const s of strips){
  function slab(a,b,width,length,color,level){
   const m=new T.Mesh(new T.PlaneGeometry(width,length).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color}))
   m.position.set(s.x+s.u*a-s.v*b,height+level,s.z+s.v*a+s.u*b)
   m.rotation.y=-s.yaw;group.add(m);meshes.push(m)
  }
  slab(s.length/2,0,s.width,s.length,0x373c41,.6)
  const marks=[]
  for(let a=110;a<s.length-90;a+=60)marks.push([a,0,1.6,30])
  for(const sign of [-1,1]){
   marks.push([s.length/2,sign*s.width*.47,1,s.length])
   for(let i=1;i<=5;i++)for(const a of [42,s.length-42])marks.push([a,sign*i*s.width*.079,s.width*.045,46])
   for(const a of [260,s.length-260])marks.push([a,sign*s.width*.28,s.width*.105,56])
  }
  const paint=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xfff7de}),marks.length)
  const o=new T.Object3D()
  marks.forEach(([a,b,w,l],i)=>{
   o.position.set(s.x+s.u*a-s.v*b,height+.88,s.z+s.v*a+s.u*b)
   o.rotation.y=-s.yaw;o.scale.set(w,.1,l);o.updateMatrix();paint.setMatrixAt(i,o.matrix)
  })
  group.add(paint);meshes.push(paint)
 }
 return {height,distance,dispose(){for(const m of meshes){m.dispose?.();m.geometry.dispose();m.material.dispose()}}}
}
