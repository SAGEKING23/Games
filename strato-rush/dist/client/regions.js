import {refine,gridIndex,terrainMaterial} from './surface.js'
import {airfield,airports} from './airfields.js'
import {populate} from './life.js'
import * as T from './three.module.min.js'
export const regions=[
 {name:'Cape Town',key:'cape',lat:-33.945,lon:18.419,start:[-200,850,-3600,Math.PI],sites:[['Table Mountain',605,2430],["Lion’s Head",-2757,-1109],['Signal Hill',-1393,-3117],['DHL Stadium',-728,-4484],['City Bowl',-164,-1800]],rescue:[-4410,-3520,-4200,-4540,0]},
 {name:'Johannesburg',key:'joburg',lat:-26.185,lon:28.045,start:[-300,2200,3870,0],sites:[['Constitution Hill',-115,575],['Braamfontein',-886,813],['Hillbrow',333,340],['Johannesburg Stadium',1700,856],['Melville',-3852,-1096]],rescue:[-3550,-750,-3840,-1740,0]},
 {name:'Pretoria',key:'pretoria',lat:-25.752,lon:28.202,start:[-1300,1810,3400,0],sites:[['Pretoria Central',-1206,-18],['Loftus Versfeld',2016,48],['Hatfield',4116,-130],['Sunnyside',1025,612],['Pretoria Art Museum',1105,-469]],rescue:[1760,750,2030,-260,0]},...airports
]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),step=16200/512
export function elevation(grid,x,z){
 const factor=grid.length===1025**2?2:1,row=512*factor+1
 const a=clamp((x/step+256)*factor,0,row-1.001),b=clamp((z/step+256)*factor,0,row-1.001)
 const i=Math.floor(a)+row*Math.floor(b),u=a%1,v=b%1
 return u+v<=1?grid[i]*(1-u-v)+grid[i+1]*u+grid[i+row]*v:grid[i+row+1]*(u+v-1)+grid[i+1]*(1-v)+grid[i+row]*(1-u)
}
export function rescueStep(task,dt,d,above,speed,hover){
 const ok=hover&&speed<5&&d<85&&above>=12&&above<=68
 task.hold=ok?task.hold+dt:0
 if(task.hold>=3){task.hold=0;task.stage++;return true}
 return false
}
async function binary(path){
 const r=await fetch(path)
 if(!r.ok)throw Error(path)
 return new Int16Array(await r.arrayBuffer())
}
export async function landscapeZA(desc){
 const path='./za/'+desc.key
 const [grid,blocks,map,life]=await Promise.all([binary(path+'.dem.bin'),binary(path+'.city.bin'),new T.TextureLoader().loadAsync(path+'.webp'),fetch(path+'.life.json').then(r=>r.json())])
 if(grid.length!==513**2||blocks.length%6)throw Error('Map incomplete')
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 // Keep printed map detail on the instruments, independent of the terrain sampler.
 let chart=null
 if(typeof Image!=='undefined' && ['cape','cpt','pretoria','pry'].includes(desc.key)){
  chart=new Image()
  chart.src=path+'.chart.webp'
 }
 let heights=grid
 const group=new T.Group(),mat=terrainMaterial(map),ground=(x,z)=>elevation(heights,x,z)
 const field=airfield(desc,grid,ground,group)
 heights=refine(grid)
 const habitat=populate(group,ground,field,life)
 const land=[],cities=[],cells=new Map(),solids=new Map()
 const indices=[1,2,4,8].map(k=>gridIndex(128,k))
 const normal=new T.Vector3()
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  const geo=new T.PlaneGeometry(2025,2025,128,128).rotateX(-Math.PI/2)
  const x=(i-3.5)*2025,z=(j-3.5)*2025
  const shade=new Float32Array(129*129*3)
  for(let k=0;k<129*129;k++){
   const u=i*128+k%129,v=j*128+Math.floor(k/129),id=u+1025*v
   const y=heights[id],l=heights[id-(u?1:0)],r=heights[id+(u<1024?1:0)]
   const a=heights[id-(v?1025:0)],b=heights[id+(v<1024?1025:0)]
   geo.attributes.position.setY(k,y);geo.attributes.uv.setXY(k,u/1024,1-v/1024)
   normal.set(l-r,step,a-b).normalize().toArray(geo.attributes.normal.array,3*k)
   // Sample the adjacent slopes to darken concave terrain.
   const occlusion=clamp((l+r+a+b-4*y)*.019,0,.23)
   shade.fill(1.18-occlusion,3*k,3*k+3)
  }
  geo.setAttribute('color',new T.BufferAttribute(shade,3))
  geo.setIndex(indices[1])
  const m=new T.Mesh(geo,mat);m.position.set(x,0,z);land.push(m);group.add(m)
 }
 const geo=new T.BoxGeometry(),wall=new T.MeshLambertMaterial({color:0xffffff})
 wall.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 block;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n block=(instanceMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 block;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 q=vec2((block.x+block.z)*.32,block.y*.3);
   float glass=step(.31,fract(q.y))*step(.28,fract(q.x))*step(.4,abs(normalize(cross(dFdx(block),dFdy(block))).x)+abs(normalize(cross(dFdx(block),dFdy(block))).z));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.38,.52,.61),glass*(1.-smoothstep(200.,1200.,length(cameraPosition-block))));
  `)
 }
 const key=(x,z)=>Math.floor(x/128)+','+Math.floor(z/128)
 for(let i=0;i<blocks.length;i+=6){
  const [x,z,w,d,h,a]=blocks.subarray(i,i+6),y=ground(x,z)
  if(y<0||field.distance(x,z)<Math.hypot(w,d)*.5+12)continue
  const c=Math.floor(x/1024)+','+Math.floor(z/1024)
  if(!cells.has(c))cells.set(c,[])
  cells.get(c).push([x,y,z,w,d,h,a/1000])
  const radius=Math.hypot(w,d)/2+3
  for(let u=x-radius;u<=x+radius+128;u+=128)for(let v=z-radius;v<=z+radius+128;v+=128){
   const id=key(u,v)
   if(!solids.has(id))solids.set(id,[])
   solids.get(id).push([x,z,w*.5,d*.5,y+h,Math.cos(a/1000),Math.sin(a/1000)])
  }
 }
 const o=new T.Object3D(),color=new T.Color()
 for(const list of cells.values()){
  list.sort((a,b)=>b[5]-a[5])
  const batch=new T.InstancedMesh(geo,wall,list.length)
  list.forEach(([x,y,z,w,d,h,a],i)=>{
   o.position.set(x,y+h/2-3,z);o.scale.set(w,h+6,d);o.rotation.y=-a;o.updateMatrix()
   batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,color.set([0xd2cebe,0xb8b5ad,0xbfb9b0,0x9d9189,0xdad4c9,0xad8972][i%6]))
  })
  batch.computeBoundingSphere();cities.push(batch);group.add(batch)
 }
 function obstacle(x,z){
  let y=Math.max(0,ground(x,z))
  for(const [u,v,w,d,top,c,s] of solids.get(key(x,z))||[]){
   if(Math.abs((x-u)*c+(z-v)*s)<w+2&&Math.abs((z-v)*c-(x-u)*s)<d+2)y=Math.max(y,top)
  }
  return y
 }
 let lastX=Infinity,lastZ=Infinity,lastLow,lastHigh
 return {group,ground,obstacle,desc,field,albedo:map,get image(){return chart?.naturalWidth?chart:map.image},update(p,low,t=0,high=false){
  const refresh=lastHigh!==high||lastLow!==low||(p.x-lastX)**2+(p.z-lastZ)**2>3600
  habitat.update(p,low,t,refresh)
  if(!refresh)return
  lastX=p.x;lastZ=p.z;lastLow=low;lastHigh=high
  for(const m of land){
   const d=Math.hypot(m.position.x-p.x,m.position.z-p.z)
   m.visible=d<(low?6450:11000)
   const next=indices[d<(low?0:high?3450:2300)?0:d<(low?1550:high?5700:3800)?1:d<(low?3200:6800)?2:3]
   if(m.geometry.index!==next)m.geometry.setIndex(next)
  }
  for(const m of cities){
   const c=m.boundingSphere.center,d=Math.hypot(c.x-p.x,c.z-p.z)
   m.visible=d<(low?2250:5200)
   m.count=Math.min(m.instanceMatrix.count,Math.ceil((low?105:500)*Math.min(1,1300000/(d*d+1))))
  }
 },dispose(){
  habitat.dispose();field.dispose()
  for(const m of land)m.geometry.dispose()
  for(const m of cities)m.dispose()
  geo.dispose();wall.dispose();mat.dispose();map.dispose()
 }}
}

// North-up moving map. Use the matching chart or decoded surface map and draw only a small crop.
export function navigation(ctx,map,p,yaw,task,w,h){
 if(w<720||h<510)return
 const r=Math.min(82,Math.round(h*.089)),scale=r/1750
 ctx.save();ctx.translate(w-r-w*.035,h*.16+r)
 ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.clip()
 ctx.fillStyle='#132f43';ctx.fillRect(-r,-r,r*2,r*2)
 const image=map.image,px=image.width/16200
 ctx.globalAlpha=.9
 ctx.drawImage(image,(p.x+8100-1750)*px,(p.z+8100-1750)*px,3500*px,3500*px,-r,-r,r*2,r*2)
 ctx.globalAlpha=1;ctx.strokeStyle='#ffffff70';ctx.lineWidth=1
 ctx.beginPath();ctx.arc(0,0,r*.5,0,Math.PI*2);ctx.stroke()
 ctx.strokeStyle='#d0efff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r-1,0,Math.PI*2);ctx.stroke()
 ctx.textAlign='center';ctx.font='bold 11px monospace';ctx.fillStyle='#061625';ctx.fillRect(-9,-r,18,17)
 ctx.fillStyle='white';ctx.fillText('N',0,14-r)
 if(task){
  const v=task.markers[task.stage],x=(v.x-p.x)*scale,z=(v.z-p.z)*scale
  ctx.strokeStyle='#ffda31';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x,z);ctx.stroke()
  ctx.beginPath();ctx.arc(x,z,5,0,Math.PI*2);ctx.fillStyle='#ffda31';ctx.fill();ctx.strokeStyle='#071d2c';ctx.stroke()
 }
 ctx.rotate(yaw);ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,8);ctx.lineTo(0,5);ctx.lineTo(-7,8);ctx.closePath()
 ctx.strokeStyle='#03121c';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fff';ctx.fill();ctx.restore()
}
