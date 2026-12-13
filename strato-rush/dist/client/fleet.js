import {aircraftFinish} from './finishes.js'
import {separateGear} from './gear.js'
import {rigWings} from './systems.js'
import * as T from './three.module.min.js'

// Gameplay tuning in world units. File IDs stay stable when showroom order changes.
export const fleet=[
 [14,'Su-57 Felon','All-rounder',100,176,.8,4.3],
 [16,'SR-72','Sprint',119,212,.62,3.2],
 [10,'Rafale C F3','Agility',95,171,.99,5.25],
 [11,'J-31 Gyrfalcon','Agility',98,177,.93,4.9],
 [2,'F-14 Tomcat','Sprint',106,193,.73,3.8],
 [8,'F-15 Eagle','Sprint',110,198,.77,4.2],
 [12,'Su-30MKK','All-rounder',101,185,.81,4],
 [13,'Su-34 Fullback','Endurance',94,169,.71,3.7],
 [3,'J-8F','Sprint',108,196,.7,3.55],
 [5,'Kfir C','Agility',96,174,.94,4.9],
 [0,'A-10C Thunderbolt II','Endurance',83,149,.78,4.2],
 [15,'Fighter Plane','Classic',88,152,.92,4.9],
 [6,'Light Carpet Bomber','Classic',81,144,.8,4],
 [1,'C-17B Globemaster III','Transport',82,151,.6,3.15],
 [7,'MD 500','Rotorcraft',69,129,1.11,5.4],
 [4,'Ka-52 Alligator','Rotorcraft',74,136,1.04,4.85],
 [9,'Mi-28NM Havoc','Rotorcraft',72,132,.98,4.5]
].map(([id,name,role,cruise,boost,turn,response])=>({id,name,role,cruise,boost,turn,response,heli:role==='Rotorcraft'}))

async function resource(name){
 const r=await fetch(new URL('./fleet/'+name+'.bin',import.meta.url))
 if(!r.ok)throw Error('Aircraft unavailable')
 return r
}
function numbers(buf,offset,count){
 return new Int16Array(buf.slice(offset,offset+2*count))
}
export async function loadModel(id){
 const r=await resource(id)
 const buf=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const end=new Uint8Array(buf).indexOf(10)
 const items=JSON.parse(new TextDecoder().decode(buf.slice(0,end)))
 let offset=end+1
 const root=new T.Group()
 await Promise.all(items.map(async ([n,count,bytes,color,pivot])=>{
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(numbers(buf,offset,n*3),a=>a/3000),3))
  offset+=6*n
  geo.setAttribute('uv',new T.Float16BufferAttribute(new Uint16Array(buf.slice(offset,offset+n*4)),2))
  offset+=4*n
  geo.setIndex(new T.BufferAttribute(new Uint32Array(buf.slice(offset,offset+count*4)),1))
  offset+=4*count
  geo.computeVertexNormals()
  const material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.68,metalness:.11})
  material.color.fromArray(color)
  material.userData.base=color
  const mesh=new T.Mesh(geo,material)
  if(pivot.some(Boolean)){mesh.position.fromArray(pivot);mesh.name='rotor'}
  root.add(mesh)
  if(bytes){
   const blob=new Blob([buf.slice(offset,offset+bytes)],{type:'image/webp'})
   offset+=bytes
   const url=URL.createObjectURL(blob)
   try{
    const map=await new T.TextureLoader().loadAsync(url)
    map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
    material.map=map;material.alphaTest=.38
   }finally{URL.revokeObjectURL(url)}
  }
 }))
 if(offset!==buf.byteLength)throw Error('Malformed aircraft')
 separateGear(root,id)
 return root
}
export function spin(group,dt){
 for(const m of group.children)if(m.name==='rotor')m.rotation.y+=dt*18
}
function release(group){
 for(const map of new Set(group.children.map(m=>m.material.map)))map?.dispose()
 for(const m of group.children){m.geometry.dispose();m.material.dispose()}
}
export function selectAircraft(plane,renderer,storage){
 const el=id=>document.getElementById(id),air=el('air'),paint=el('paint')
 air.replaceChildren(...fleet.map(s=>new Option(s.name,String(s.id))))
 let spec,current,controls,paintSheet,sequence=0,ready=false
 try{
  const saved=JSON.parse((storage??localStorage).getItem('rush-fleet-v8'))
  if(saved&&fleet.some(s=>s.id===saved.id)){air.value=saved.id;paint.selectedIndex=saved.paint||0}
 }catch{}
 function tint(){
  for(const m of current?.children||[]){
   const c=m.material.color.fromArray(m.material.userData.base)
   if(paint.selectedIndex)c.multiply(new T.Color(0xffffff).lerp(new T.Color(paint.value),.62))
  }
  try{(storage??localStorage).setItem('rush-fleet-v8',JSON.stringify({id:spec.id,paint:paint.selectedIndex}))}catch{}
 }
 function status(value){
  el('profile').textContent=spec.name+' / '+(value||Math.round(spec.cruise*3.6)+' km/h')
  el('loading').textContent=value
  el('equip').disabled=el('go').disabled=!ready
 }
 async function update(){
  const request=++sequence
  spec=fleet[air.selectedIndex];ready=false;status('Loading…')
  if(current)current.visible=false
  try{
   const group=await loadModel(spec.id)
   if(request!==sequence){release(group);return}
   if(current){plane.remove(current);release(current)}
   current=group;controls=rigWings(group,spec)
   paintSheet=aircraftFinish(group,spec.id,renderer)
   paintSheet(el('quality').selectedIndex===2)
   plane.add(current);tint();ready=true;status('')
   air.dispatchEvent(new Event('modelready'))
  }catch(e){
   if(request!==sequence)return
   console.error(e);status('Load failed · Choose another')
   el('equip').disabled=false
  }
 }
 air.onchange=update;paint.onchange=tint;update()
 const active=()=>spec
 active.ready=()=>ready
 active.setQuality=high=>paintSheet?.(high)
 active.animate=(dt,roll,pitch)=>{
  if(current)spin(current,dt)
  if(controls){
   const k=1-Math.exp(-dt*10)
   controls.value.x+=(roll*.23-controls.value.x)*k
   controls.value.y+=(pitch*.21-controls.value.y)*k
  }
 }
 return active
}

export async function silhouettes(bots,racers){
 await Promise.all([10,11,14,16].map(async(id,i)=>{
  const buf=await (await resource('ai'+id)).arrayBuffer()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(buf),a=>a/3000),3))
  geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({color:[0x45bcff,0xffc21c,0x66ffae,0xed4228][i],side:T.DoubleSide,roughness:.6,emissive:i===3?0x501306:0x000000})
  for(const group of i===3?bots:[racers[i].model]){
   const mesh=new T.Mesh(geo,mat)
   if(i===3)mesh.scale.set(2.6,1.8,1.6)
   group.add(mesh)
  }
 }))
}
