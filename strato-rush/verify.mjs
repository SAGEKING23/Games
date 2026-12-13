import * as T from './dist/client/three.module.min.js'
import {opponents,specs} from './dist/client/flight.js'
import assert from 'node:assert/strict'
const {sin,cos}=Math
let checks=0
for(let zone=0;zone<3;zone++){
 const route=z=>450*sin(z*.0013+zone)*sin(z*.00082)
 const racers=opponents(new T.Scene(),route)
 for(let i=0;i<12;i++){
 const z=-390-655*i,g=new T.Vector3(i?route(z):0,420+sin(i*.91)*116,z)
 for(let p of racers.fleet){
 let lo=0,hi=115
 for(let j=0;j<28;j++){
 let t=(lo+hi)/2,d=p.offset+t*p.pace+24*sin(t*.38+p.offset)*Math.min(t/3,1)
 if(d<-z)lo=t;else hi=t
 }
 racers.update(hi,true,g);assert(p.model.visible);assert(p.model.position.distanceTo(g)<82);checks++
 }}
 assert.equal(racers.update(0,true,new T.Vector3()),4)
 assert.equal(racers.update(65,true,new T.Vector3(0,420,-7600)),1)
}
assert(specs.every(s=>s.boost>s.cruise))
console.log(checks,'gate crossings passed')
import {airfieldHeight,touchdown,career} from './dist/client/airport.js'
for(let z=350;z<=1450;z+=10)for(let x=-42;x<=42;x++)assert.equal(airfieldHeight(x,z,1120),7)
assert.equal(touchdown(0,1280,52,-.1,0,0,true),'Rollout')
for(let bad of [[50,1280,52,-.1,0,0,true],[0,1280,52,-.1,0,0,false],[0,1280,92,-.1,0,0,true],[0,1280,52,-.3,0,0,true]])assert.notEqual(touchdown(...bad),'Rollout')
let elements={};let $=id=>elements[id]??={}
let profile=career($);profile.award(120);$('mod0').onclick();assert.equal(profile.mods[0],1);assert.equal($('balance').textContent,'20 CR');$('mod1').onclick();assert.equal(profile.mods[1],0)
console.log('Airport and progression checks passed')
import {league} from './dist/client/league.js'
import {grade} from './dist/client/city.js'
import {build} from './dist/client/terrain.js'
let memo=new Map(),storage={getItem:k=>memo.get(k),setItem:(k,v)=>memo.set(k,v)}
let cup=league(storage)
assert.equal(cup.complete(2,0,1,68),0)
assert.equal(cup.hit(1,35),65)
assert.equal(league(storage).state.health[1],65)
cup.repair(1);assert.equal(cup.state.health[1],100)
assert.equal(cup.complete(0,3,4,23),100)
cup=league(storage)
assert.equal(cup.complete(1,1,1,92),99)
assert.equal(cup.complete(2,0,2,85),85)
assert.equal(cup.state.points,284)
cup.restart();assert.equal(cup.state.cups,1);assert.equal(cup.state.round,0)
for(let i=0;i<3;i++){
 let a=build(-1,-1,i),b=build(0,-1,i)
 for(let j=0;j<49;j++)assert.equal(a.position[(j*49+48)*3+1],b.position[j*49*3+1])
 for(let arr of Object.values(a))assert(arr.every(Number.isFinite))
}
assert.equal(grade(-1000,-1200,1000),12)
console.log('Championship progress, damage, repairs and tile boundaries passed')
import {jobs,taxi,north} from './dist/client/routes.js'
let orders=jobs(storage)
for(let zone=0;zone<3;zone++){
 for(let i=0;i<3;i++){
 let job=orders.offer(zone,specs[i]);assert.equal(job.type,i)
 assert.equal(orders.complete(zone,job,65,100,.1),job.base+80)
 }
 assert.equal(jobs(storage).log.runs[zone],3)
 let patch=build(0,-2,zone)
 for(let i=0;i<patch.position.length;i+=3){
 let [x,y,z]=patch.position.slice(i,i+3)
 if(Math.abs(x)<42&&z-3600+north<1450)assert.equal(y,7)
 }}
for(let fps of [15,30,60,120]){
 let a={phase:'Taxi',distance:0,speed:0}
 for(let i=0;i<fps*25&&a.phase!=='Climb';i++)taxi(a,1/fps,true,false,0,1)
 assert.equal(a.phase,'Climb');assert(a.z>350);assert(Math.abs(a.x)<1)
 let b={phase:'Taxi',distance:0,speed:0}
 for(let i=0;i<fps*30&&b.phase!=='Overrun';i++)taxi(b,1/fps,true,false,0,0)
 assert.equal(b.phase,'Overrun')
}
console.log('Taxi, takeoff, runway overrun, northern fields and 9 cargo assignments passed')
import {governor,meter,pack} from './dist/client/performance.js'
let scale=governor()
assert.equal(scale(1,18),.7)
assert.equal(scale(.4,10),.4)
for(let i=0;i<3;i++)assert.equal(scale(.4,60),.4)
assert.equal(scale(.4,60),.45)
let testMeter=meter(),stats
for(let i=0;i<50;i++)stats=testMeter.add(.02,3,{calls:21,triangles:101})
assert.equal(Math.round(stats.fps),50)
assert.equal(stats.slow,20)
assert.equal(stats.calls,21)
let group=new T.Group()
for(let x of [-3,3]){
 let part=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:x<0?0xff0000:0x00ff00}))
 part.position.x=x;group.add(part)
}
let combined=pack(group,false)
assert.equal(group.children.length,1)
combined.geometry.computeBoundingBox()
assert.equal(combined.geometry.boundingBox.min.x,-3.5)
assert.equal(combined.geometry.boundingBox.max.x,3.5)
assert.equal(combined.geometry.index.count,72)
assert.equal(combined.geometry.attributes.color.getY(24),1)
console.log('Adaptive resolution, timing and mesh batching passed')

import {dynamics,chaseRig,patrol} from './dist/client/motion.js'
for(let zone=0;zone<3;zone++){
 const fine=build(-1,-1,zone).position,far=build(0,-1,zone,4).position
 assert.equal(far.length,169*3)
 for(let k=0;k<=12;k++)assert.equal(fine[(k*4*49+48)*3+1],far[k*39+1])
}
function flightTest(spec,hz){
 const f=dynamics()
 let state={speed:spec.cruise,pitch:0,bank:0},heading=0
 for(let j=0;j<hz*4;j++){
  state=f.advance(1/hz,spec,state.speed,state.bank,state.pitch,j<hz?.85:0,j<hz?.3:0,spec.cruise,false,false)
  heading+=state.turn
  if(j===hz-1)assert(state.speed<spec.cruise&&state.pitch>.28&&state.bank>(spec.role==='Transport'?.7:.82))
 }
 assert(Math.abs(state.bank)<.001&&Math.abs(state.pitch)<.001)
 return heading
}
for(let s of specs)assert(Math.abs(flightTest(s,60)-flightTest(s,120))<.015)
const drone=new T.Group(),fly=patrol(),origin=new T.Vector3()
let priorV=new T.Vector3()
for(let j=0;j<=1200;j++){
 const prev=drone.position.clone()
 fly(drone,origin,2,j?1/60:0,false,12)
 if(!j)continue
 const velocity=drone.position.clone().sub(prev).multiplyScalar(60)
 assert(velocity.length()<62.001&&velocity.distanceTo(priorV)*60<57.001)
 priorV=velocity
}
function cameraTest(hz){
 const camera=new T.PerspectiveCamera(),q=new T.Quaternion(),rig=chaseRig()
 rig.update(camera,origin,q,0,0,8)
 q.setFromAxisAngle(new T.Vector3(0,1,0),1)
 for(let j=0;j<hz/10;j++)rig.update(camera,origin,q,1/hz,1,8)
 assert(camera.position.x>7&&camera.position.x<13)
 return camera.position
}
assert(cameraTest(30).distanceTo(cameraTest(120))<.0001)
console.log('Mixed terrain edges, flight response, drone limits and camera damping passed')

import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
assert.equal(new Set(specs.map(s=>s.id)).size,17)
assert.equal(specs.filter(s=>s.heli).length,3)
for(const s of specs){
 const data=gunzipSync(readFileSync(new URL('./dist/client/fleet/'+s.id+'.bin',import.meta.url)))
 let offset=data.indexOf(10)+1
 const groups=JSON.parse(data.subarray(0,offset).toString())
 assert.equal(groups.some(row=>row[4].some(Boolean)),s.heli)
 for(const [n,count,size] of groups){
  offset+=10*n
  assert(count>0&&count%3===0)
  for(let i=0;i<count;i++)assert(data.readUInt32LE(offset+4*i)<n)
  offset+=4*count
  if(size)assert.equal(data.toString('ascii',offset+8,offset+12),'WEBP')
  offset+=size
 }
 assert.equal(offset,data.length)
 if(s.heli){
  const result=dynamics().advance(1/60,s,0,0,0,0,0,40,false,true)
  assert.equal(result.pitch,0);assert.equal(result.path,0)
 }
}
const savedFleet=league(storage)
savedFleet.hit(16,20)
assert.equal(league(storage).state.health[16],80)
assert.equal(league(storage).state.health[1],100)
console.log('17 aircraft, geometry, WebP payloads, rotor groups and hull persistence passed')

import {regions,landscapeZA,rescueStep} from './dist/client/regions.js'
const network=globalThis.fetch,loadTexture=T.TextureLoader.prototype.loadAsync
globalThis.fetch=async path=>new Response(readFileSync(new URL('./dist/client/'+path,import.meta.url)))
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const game=readFileSync(new URL('./dist/client/game.js',import.meta.url),'utf8')
const testApproach=new Function('area','T','dynamics','spec','down','stop','wind',`
"use strict"
const rank={wind:1,boost:1},sortie=null,strip=area.desc.strips[0],mode=6,ground=area.ground,aircraft=()=>spec,flight=dynamics(),direction=new T.Vector3(),pos=new T.Vector3(strip.x-1950*strip.u,area.field.height+150,strip.z-1950*strip.v)
const {max,min,cos,sin,abs}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,keys={},mods=[0,0,0],health=()=>100,beep=()=>{},switches=()=>{},finish=ok=>{result=ok?'ok':reason}
let rolling=false,report=null,telemetry={},trip=null,elapsed=0,bank=0,pitch=0,speed=70,yaw=strip.yaw,dx=0,dy=0,task=null,clock=0,wet=.2,locked=false,braking=false,boost=1,throttle=1,prevZ,damageTimer=0,fireDelay=0,result=null,reason=''
${game.slice(game.indexOf('function step(dt)'),game.indexOf('function screen(v)'))}
for(let i=0;i<7000&&result===null;i++){if(rolling&&stop)braking=true;clock+=1/60;step(1/60)}
return result
`)
for(const desc of regions){
 const map=await landscapeZA(desc)
 if(desc.strips){
  for(const spec of specs)assert.equal(testApproach(map,T,dynamics,spec,true,true,7),'ok',desc.name+' '+spec.id)
  assert.equal(testApproach(map,T,dynamics,specs[0],false,true,0),'Gear up')
  const r=desc.strips[0]
  for(let a=-1950;a<=r.length;a+=10){
   const x=r.x+r.u*a,z=r.z+r.v*a
   assert(Math.abs(r.across({x,z}))<.001)
   assert(map.obstacle(x,z)<=map.field.height+.01+Math.max(0,-a*.067),desc.name+' '+a+' '+map.obstacle(x,z)+' '+map.field.height)
  }
  map.update(new T.Vector3(),false,1);map.update(new T.Vector3(),true,2);map.dispose()
  continue
 }
 const [x,z,u,v]=desc.rescue
 assert(map.obstacle(desc.start[0],desc.start[2])<desc.start[1]-200)
 assert(map.group.children.length>64)
 const alt=map.obstacle(x,z)+56
 for(let j=0;j<200;j++){
  const t=j/200
  assert(alt>map.obstacle(x,z+380*t)+4)
  assert(alt>map.obstacle(x+t*(u-x),z+t*(v-z))+4)
 }
 map.update(new T.Vector3(),true);map.dispose()
}
globalThis.fetch=network;T.TextureLoader.prototype.loadAsync=loadTexture
const mission={stage:0,hold:0}
for(const bad of [[0,40,40,true],[0,40,0,false],[0,85,0,true],[100,42,0,true]])assert(!rescueStep(mission,4,...bad))
for(let i=0;i<2;i++){
 assert(!rescueStep(mission,2,30,55,0,true))
 assert(rescueStep(mission,1,30,55,0,true))
}
assert.equal(mission.stage,2)
function measure(spec,v,altitude,bank=0){
 const f=dynamics()
 return f.advance(1/60,spec,v,bank,0,bank,0,v,false,false,{altitude})
}
assert(measure(specs[0],100,0,.7).turn>measure(specs[0],180,0,.7).turn)
assert(measure(specs[0],48,3000).stall>measure(specs[0],48,0).stall)
assert(measure(specs[0],45,0,.9).stall>measure(specs[0],45,0).stall)
console.log('6 real terrain grids, route clearance, hover objectives and density response passed')
import {localWeather} from './dist/client/weather.js'
const sample={temperature_2m:19,wind_speed_10m:36,wind_direction_10m:90,cloud_cover:71,precipitation:.25,weather_code:61,time:'2026-12-12T12:00'}
const now=Date.parse(sample.time+'Z')
globalThis.fetch=async()=>Response.json({current:sample})
const live=localWeather(regions[0],now)
await new Promise(resolve=>setTimeout(resolve,10))
assert.equal(live.x,-10);assert.equal(live.rain,.5)
assert.equal(localWeather(regions[0],now+10000),live)
globalThis.fetch=async()=>{throw Error('test offline')}
const offline=localWeather(regions[1],now)
await new Promise(resolve=>setTimeout(resolve,10))
assert.equal(offline.status,'Simulated')
globalThis.fetch=network
console.log('51 assisted landings, gear failures, weather cache and offline fallback passed')

import {cockpitArt, layouts} from './dist/client/cockpits.js'
assert.equal(new Set(specs.map(s=>JSON.stringify(layouts[s.id]))).size,17)
let depth=0
const mock=new Proxy({
 save(){depth++},restore(){assert(depth>0);depth--},
 createLinearGradient(){return {addColorStop(){}}}
},{get:(o,k)=>o[k]??((...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a))})})
const panel=cockpitArt({getContext:()=>mock},mock)
for(const spec of specs){
 for(const [width,height] of [[1344,756],[390,844]]){
  panel(spec,width,height,spec.cruise,450,.5,.1,2,{climb:8,gLoad:1.1},115)
  assert.equal(depth,0)
 }
}
console.log('17 unique instrument layouts passed drawing checks at two screen sizes')

import {tiers,passport,routeMission} from './dist/client/missions.js'
import {separateGear,gearPose,stance} from './dist/client/gear.js'
import {volume} from './dist/client/scenery.js'
for(const id of Object.keys(stance)){
 const bytes=gunzipSync(readFileSync(new URL('./dist/client/fleet/'+id+'.bin',import.meta.url)))
 let cursor=bytes.indexOf(10)+1
 const model=new T.Group()
 let total=0
 for(const [n,count,size] of JSON.parse(bytes.subarray(0,cursor).toString())){
  const g=new T.BufferGeometry()
  cursor+=n*10
  g.setIndex(Array.from({length:count},(_,i)=>bytes.readUInt32LE(cursor+i*4)))
  total+=count;cursor+=count*4+size
  model.add(new T.Mesh(g))
 }
 separateGear(model,id)
 const legs=model.children.filter(m=>m.name==='undercarriage')
 assert(legs.length>0&&legs.length<model.children.length)
 assert.equal(model.children.reduce((sum,o)=>sum+o.geometry.index.count,0),total)
 for(const level of [0,.5,1]){
  assert(gearPose(model,level))
  assert(legs.every(m=>m.visible===!!level&&m.scale.y<=1))
  assert(model.children.filter(m=>!legs.includes(m)).every(m=>m.visible))
 }
}
const logbook=passport(storage)
logbook.setTier(2)
for(const tier of tiers){
 for(let mode=7;mode<=10;mode++){
  const origin=new T.Vector3(0,500,0)
  const m=routeMission(mode,tier,origin,0,100,()=>20)
  if(mode===7){
   assert(!m.step(2,origin,0));assert.equal(m.progress,0);origin.y+=90
   assert(!m.step(10,origin,0));assert(!m.step(2,origin,.6));assert.equal(m.progress,0)
   assert.equal(m.step(14,origin,0),'win')
  }else{
   for(const [i,g] of m.rings.entries())assert.equal(m.step(6,g,0),i===5?'win':'ring')
   assert.equal(routeMission(mode,tier,origin,0,100,()=>20).step(1,{x:300,y:500,z:-700},0),'Missed ring 1')
  }
  assert.equal(m.progress,1)
  const late=routeMission(mode,tier,origin,0,100,()=>20)
  assert.equal(late.step(late.limit+1,origin,0),'Time expired')
  logbook.complete(mode,mode-7,false)
  assert.deepEqual(logbook.complete(mode,mode-7,false),[])
 }
}
const reloadBook=passport(storage)
assert.equal(reloadBook.tier,tiers[2])
for(const id of [0,1,2,3,4,9,10,11])assert(reloadBook.medals.has(id))
const dome={material:{uniforms:{},fragmentShader:'void main(){}'}}
const cloudField=volume(dome)
let overcast=0,fair=0
for(let z=-5000;z<5000;z+=100){
 const p={x:300,y:1480,z}
 fair+=cloudField(0,0,.02,8,p,0)
 overcast+=cloudField(0,0,1,32,p,0)
 assert.equal(cloudField(0,0,1,32,p,1600),0)
}
assert(overcast>40&&overcast>fair*3)
console.log('Native gear, cloud density, mission tiers, failures and badge persistence passed')
for(const desc of regions){
 const [x,y,z,yaw]=desc.start
 const path=routeMission(10,tiers[2],{x,y,z},yaw,100,()=>y-300)
 assert(path.rings.every(p=>Math.abs(p.x)<7750&&Math.abs(p.z)<7750))
 for(const g of path.rings){
  const p={...g,x:g.x+.1*Math.sin(yaw),z:g.z-.1*Math.cos(yaw)}
  assert(['ring','win'].includes(path.step(7,p,0)))
 }
 assert.equal(path.progress,1)
}
for(const spec of specs){
 const f=dynamics()
 let state={speed:spec.cruise,pitch:0,bank:0}
 let altitude=850
 const survey=routeMission(7,tiers[1],{x:0,y:altitude,z:0},0,state.speed,()=>0)
 let result
 for(let tick=0;tick<120*40&&!result;tick++){
  const demand=Math.min(.2,Math.max(-.2,(940-altitude)*.006))
  state=f.advance(1/120,spec,state.speed,state.bank,state.pitch,0,demand,spec.cruise,false,spec.heli,{altitude})
  altitude+=state.climb/120
  result=survey.step(1/120,{y:altitude},state.bank)
 }
 assert.equal(result,'win',spec.name)
}
console.log('All SA mission routes fit the map and all 17 aircraft can climb and complete Sky Survey')

import {gridIndex,refine} from './dist/client/surface.js'
import {layout} from './dist/client/finishes.js'
for(const n of [12,96,128])for(const k of n===12?[1,2]:[1,2,4,8]){
 const ids=gridIndex(n,k).array,row=n+1
 const used=new Set(ids)
 for(let i=0;i<=n;i++)for(const j of [i,n*row+i,i*row,i*row+n])assert(used.has(j))
 let area=0
 for(let i=0;i<ids.length;i+=3){
  const a=ids[i],b=ids[i+1],c=ids[i+2]
  assert(Math.max(a,b,c)<row*row)
  const twice=(c%row-a%row)*(Math.floor(b/row)-Math.floor(a/row))-(b%row-a%row)*(Math.floor(c/row)-Math.floor(a/row))
  assert(twice>0)
  area+=twice
 }
 assert.equal(area,n*n*2)
}
for(let zone=0;zone<3;zone++){
 const near=build(-1,-1,zone,.5).position,far=build(0,-1,zone,4).position
 assert.equal(near.length,97*97*3)
 for(let i=0;i<=96;i++){
  const j=Math.floor(i/8),a=far[j*39+1],b=far[Math.min(12,j+1)*39+1]
  assert(Math.abs(near[(i*97+96)*3+1]-(a+(b-a)*(i%8)/8))<.001)
 }
}
const sourceDEM=Float32Array.from({length:513**2},(_,i)=>100*Math.sin(i*.02))
const denseDEM=refine(sourceDEM)
assert(denseDEM.every(Number.isFinite))
for(let i=0;i<sourceDEM.length;i++)assert.equal(denseDEM[2050*Math.floor(i/513)+2*(i%513)],sourceDEM[i])
for(const size of [2048,4096]){
 const slots=layout([1024,512,512,256,128,1].map(width=>({width,height:width})),size)
 assert.equal(slots.length,6)
 for(const a of slots){
  assert(a.x>=0&&a.y>=0&&a.w>0&&a.h>0&&a.x+a.w<=size&&a.y+a.h<=size)
  for(const b of slots)if(a!==b)assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y)
 }
}
console.log('Terrain LOD coverage, mixed-resolution seams, DEM preservation and 2K/4K paint packing passed')

import {bakeField,radiance,lighting} from './dist/client/radiance.js'
import {ocean} from './dist/client/ocean.js'
import {daylight} from './dist/client/avionics.js'
const gridData=new Uint16Array(433*433*4)
const fieldHeight=(i,j)=>T.DataUtils.fromHalfFloat(gridData[4*(433*j+i)])
const probeArea={ground:(x,z)=>x*.01+z*.02-4,albedo:new T.Texture()}
bakeField(gridData,probeArea,null,0,0)
assert.equal(fieldHeight(216,216),-4)
assert.equal(fieldHeight(0,0),-247)
assert.equal(fieldHeight(432,432),239)
const testTiles=new Map()
for(const stride of [.5,4]){
 const geom=new T.BufferGeometry()
 const buffers=build(1,-2,1,stride)
 for(const key of ['position','color'])geom.setAttribute(key,new T.BufferAttribute(buffers[key],3))
 const m=new T.Mesh(geom);m.position.set(1800,0,-3600);testTiles.set('1,-2',m)
 bakeField(gridData,null,testTiles,1800,-3600)
 assert(Math.abs(fieldHeight(216,216)-geom.attributes.position.getY((geom.attributes.position.count-1)/2))<1)
 assert.equal(fieldHeight(10,10),0)
}
const oceanMesh=ocean(new T.Texture())
daylight([],oceanMesh)(1,0,0)
assert(oceanMesh.material.uniforms.day.value>.95)
assert(oceanMesh.geometry.attributes.position.count===257**2)
let passes=0,output=null
const testLighting=radiance({setRenderTarget(t){output=t},render(s){
 assert.notEqual(output.texture,s.children[0].material.uniforms.previous.value)
 passes++
}})
const runLight=mode=>testLighting(probeArea,null,0,0,3,0,mode,{position:new T.Vector3(1,1,-1),intensity:2})
for(const mode of [0,1,2]){
 passes=0
 for(let i=0;i<52;i++)runLight(mode)
 assert.equal(passes,[0,12,48][mode])
 assert.equal(output,null)
 assert.equal(lighting.traceLevel.value,mode)
}
const detailFile=readFileSync(new URL('./dist/client/biomes.png',import.meta.url))
assert.equal(detailFile.readUInt32BE(16),2048)
assert.equal(detailFile.readUInt32BE(20),2048)
console.log('Ocean geometry, daylight, 2K materials, survey and streamed light fields, GI accumulation and mode switches passed')

// Assisted barrel rolls must follow the same arc across display rates.
for(const spec of specs){
 const f=dynamics(),v=spec.cruise
 assert(!f.startRoll(1,spec,v,20))
 assert(!f.startRoll(1,spec,v*.5,500))
 if(spec.heli){assert(!f.startRoll(1,spec,v,500));continue}
 for(const dir of [-1,1])for(const hz of [30,60,120]){
  f.reset()
  assert(f.startRoll(dir,spec,v,500))
  assert(!f.startRoll(-dir,spec,v,500))
  let x=0,y=0,peak=0,angle=0,s={bank:0,pitch:0,speed:v}
  for(let i=0;i<7*hz&&f.inRoll;i++){
   s=f.advance(1/hz,spec,s.speed,s.bank,s.pitch,0,0,v,false,false)
   assert(Number.isFinite(s.forward)&&s.forward>0)
   x+=s.side/hz;y+=s.climb/hz
   peak=Math.max(peak,y);angle=Math.max(angle,s.spin*dir)
   if(i===1)assert(x*dir>0)
  }
  assert(!f.inRoll&&s.spin===0&&angle>6.27&&peak>7&&s.speed<v)
  assert(Math.abs(x)<.01&&Math.abs(y)<.01)
 }
}
const airSample=(speed,heading,wind,windZ)=>{
 const f=dynamics()
 let state
 for(let i=0;i<360;i++)state=f.advance(1/120,specs[0],speed,0,0,0,0,speed,false,false,{heading,wind,windZ})
 return state
}
const calm=airSample(100,0,0,0),fastAir=airSample(170,0,0,0)
assert(fastAir.buffet>calm.buffet&&fastAir.pressure>calm.pressure)
assert(airSample(100,0,10,0).drift>9)
assert(airSample(100,Math.PI/2,0,-10).windSouth< -9)
console.log('Both roll directions, 14 fixed-wing aircraft, three frame rates, wind axes and pressure response passed')
