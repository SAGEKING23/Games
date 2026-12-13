import {displays,menuCard} from './display.js'
import {localWeather} from './weather.js'
let report=null,strip=null
import {propulsion,soundscape} from './systems.js'
import {regions,landscapeZA,rescueStep} from './regions.js'
let throttle=1,area=null,mapRequest=0,task=null,mapStatus='',telemetry={}
import {silhouettes} from './fleet.js'
import {chaseRig,dynamics,patrol} from './motion.js'
const rig=chaseRig(),flight=dynamics(),orbit=new T.Quaternion()
import {pack,precipitation,skyPass,gpuMeter,governor,meter} from './performance.js'
import {north,jobs,taxi,flightGuide} from './routes.js'
import {link} from './link.js'
import {makeShowroom} from './showroom.js'
import {build,heightAt} from './terrain.js'
import {district} from './city.js'
import {league,rounds} from './league.js'
import {airport,airfieldHeight,touchdown,fittings,career} from './airport.js'
import {daylight,thunder} from './avionics.js'
import {hangar,opponents} from './flight.js'
import {landscape,volume} from './scenery.js'
const decorate=landscape()
let view=1,aim, cockpit=true,place=4,locked=false,details=0
import * as T from './three.module.min.js'
const $=id=>document.getElementById(id),V=T.Vector3,pi=Math.PI,{sin,cos,abs,max,min,floor,sqrt}=Math,clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t
const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:false,powerPreference:'high-performance',stencil:false}),scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.2,23000),ctx=$('overlay').getContext('2d')
renderer.info.autoReset=false
const gpu=gpuMeter(renderer.getContext()),profile=meter(),rain=precipitation(scene)
let autoScale=governor(),lastReport='',hudDue=0,overlayDirty=true
const nodes=new Map()
const direction=new T.Vector3()


function label(id,text){
 let el=nodes.get(id)
 if(!el){el=$(id);nodes.set(id,el)}
 if(el.textContent!==String(text))el.textContent=text
}
let w,h,res=1,seed=91,zone=0,clock=0,wet=.22,wind=0,mode=0,playing=false,paused=false,elapsed=0,index=0,score=0,boost=1,yaw=0,pitch=0,bank=0,speed=90,flash=0,toast=0,fireDelay=0,fps=0
function resize(){w=innerWidth;h=innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(Math.max(1,floor(w*res)),Math.max(1,floor(h*res)),false)
 const overlay=$('overlay'),ratio=Math.min(1,Math.max(.65,res)),W=Math.round(w*ratio),H=Math.round(h*ratio)
 if(overlay.width!==W||overlay.height!==H){overlay.width=W;overlay.height=H}
 ctx.setTransform(W/w,0,0,H/h,0,0);overlayDirty=true}
onresize=()=>{resize();if(playing&&paused)renderer.render(scene,camera)};resize()
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
let noise=new Float32Array(65536).map(rand)
function n(x,y){let a=floor(x),b=floor(y),u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v);let i=a+b*257;return mix(mix(noise[i&65535],noise[i+1&65535],u),mix(noise[i+257&65535],noise[i+258&65535],u),v)}
const hemi=new T.HemisphereLight(0xfffaff,0x879bb1,1.8),sun=new T.DirectionalLight(0xffedd1,2.25);sun.position.set(-5,6,3);scene.add(sun,hemi)
scene.fog=new T.FogExp2(0xadd7ea,.00019)
const sky=new T.Mesh(new T.SphereGeometry(18500,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{storm:{value:0}},vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 v;uniform float storm;void main(){vec3 d=normalize(v);float t=pow(clamp(d.y*1.55,0.,1.),.56);vec3 c=mix(vec3(.81,.91,.97),vec3(.035,.34,.68),t);float s=max(dot(d,normalize(vec3(-.65,.43,-1.))),0.);c+=vec3(1.,.89,.61)*(.32*pow(s,12.)+.8*pow(s,280.));gl_FragColor=vec4(mix(c,vec3(.22,.31,.40),storm*.8),1.);}`}))
scene.add(sky);const clearSky=sky.material.clone(),clouds=volume(sky),cloudSky=sky.material
const route=(z)=>450*sin(z*.0013+zone)*sin(z*.00082)
function texture(size,draw){let c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const grain=texture(512,(c,s)=>{let p=c.createImageData(s,s);for(let i=0;i<s*s;i++){let x=i%s,y=i>>9,v=115+rand()*70+n(x/4,y/4)*55+n(x/21,y/21)*45;p.data.set([v,v,v,255],i*4)}c.putImageData(p,0,0)})
const rock=new T.MeshLambertMaterial({map:grain,vertexColors:true,side:T.FrontSide}),tiles=new Map(),size=1800
rock.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 float flecks=texture2D(map,vMapUv*4.7).r;
 float strata=texture2D(map,vMapUv.yx*vec2(1.3,9.0)).r;
 diffuseColor.rgb*=clamp(.49+.44*flecks+.34*strata,.63,1.28);
 `)
}
function tile(X,Z,data,stride){
const old=tiles.get(X+','+Z)
if(old){scene.remove(old);old.geometry.setIndex(null);old.geometry.dispose()}
let g=new T.BufferGeometry()
for(let [key,arr] of Object.entries(data))g.setAttribute(key,new T.BufferAttribute(arr,key==='uv'?2:3))
let m=new T.Mesh(g,rock);m.userData.stride=stride;m.position.set(X*size,0,Z*size);m.updateMatrix();m.matrixAutoUpdate=false;scene.add(m);tiles.set(X+','+Z,m)
}
const pos=new V(0,420,0)
// Maintain common edge elevations across terrain LODs.
const levels=[1,2,4,8].map(stride=>{
let ids=[]
for(let j=0;j<48;j+=stride)for(let i=0;i<48;i+=stride){let a=j*49+i,b=a+stride,c=a+49*stride,d=c+stride;ids.push(a,c,b,b,c,d)}
return new T.Uint16BufferAttribute(ids,1)})
const distant=[1,2].map(step=>{
 const ids=[]
 for(let j=0;j<12;j+=step)for(let i=0;i<12;i+=step){
  let a=j*13+i,b=a+step,c=a+13*step;ids.push(a,c,b,b,c,c+step)
 }
 return new T.Uint16BufferAttribute(ids,1)
})
function wanted(x,z,stride){
 const radius=max(abs(x-cx),abs(z-cz))
 const old=tiles.get(x+','+z)
 return radius<=4&&(!old||old.userData.stride>stride)&&stride===(radius<=2?1:4)
}
let worker,center='',queue=[],busy=false,cx=0,cz=0
function pump(){
 if(zone>=3||!queue.length||busy)return
 const [x,z,priority,stride]=queue.shift()
 if(!wanted(x,z,stride))return pump()
 if(!worker){tile(x,z,build(x,z,zone,stride),stride);return}
 busy=true;worker.postMessage([x,z,zone,stride])
}
try{
 worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
 worker.onmessage=({data:{x,z,world,stride,data}})=>{
 busy=false
 if(world===zone&&wanted(x,z,stride))tile(x,z,data,stride)
 pump()
 }
 worker.onerror=()=>{worker.terminate();worker=null;busy=false;center=''}
}catch{}
function stream(all=false){
 if(zone>=3)return
 cx=Math.round(pos.x/size);cz=Math.round(pos.z/size)
 const key=cx+','+cz+','+zone
 if(!all&&center===key){if(!worker)pump();return}
 center=key;queue=[]
 for(let [id,m] of tiles)if(abs(m.position.x/size-cx)>4||abs(m.position.z/size-cz)>4){scene.remove(m);m.children.forEach(o=>o.dispose());m.geometry.setIndex(null);m.geometry.dispose();tiles.delete(id)}
 for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
 let x=cx+i,z=cz+j
 const stride=max(abs(i),abs(j))<=2?1:4
 if(wanted(x,z,stride))queue.push([x,z,i*i+j*j+.6*(j*cos(yaw)-i*sin(yaw)),stride])
 }
 queue.sort((a,b)=>a[2]-b[2]);pump()
}
const sea=new T.Mesh(new T.PlaneGeometry(32000,32000).rotateX(-pi/2),new T.ShaderMaterial({uniforms:{time:{value:0},fog:{value:0},map:{value:grain}},vertexShader:`varying vec3 v;void main(){v=position+modelMatrix[3].xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 v;uniform float time,fog;uniform sampler2D map;void main(){vec2 uv=v.xz;vec3 d=normalize(v-cameraPosition);float t=time;
vec2 base=uv*.00032;
float depth=texture2D(map,base).r;
float swell=texture2D(map,uv*vec2(.0012,.006)+vec2(.003,-.006)*t).r-.72;
float ripple=texture2D(map,uv*vec2(.0025,.027)+swell*.03+vec2(-.008,.011)*t).r-.72;
float detail=texture2D(map,uv.yx*vec2(.062,.015)-t*.019).r-.72;
vec3 norm=normalize(vec3(.31*ripple+.17*detail,1.,.46*swell+.39*ripple));
float fresnel=pow(1.-max(0.,dot(-d,norm)),4.);
vec3 refl=reflect(d,norm);
float shine=max(dot(refl,normalize(vec3(-.65,.43,-1.))),0.);
vec3 c=mix(vec3(.014,.24,.36),vec3(.02,.64,.66),smoothstep(.54,.98,depth));
c=mix(c,vec3(.56,.78,.91),fresnel*.74);
c+=vec3(1.,.91,.72)*(.23*pow(shine,23.)+1.25*pow(shine,380.));
c+=ripple*.13+detail*.08+.18*smoothstep(.32,.47,swell+ripple);
float dist=length(v-cameraPosition)*fog;gl_FragColor=vec4(mix(c,vec3(.68,.84,.92),1.-exp(-dist*dist)),1.);}`}))
scene.add(sea)
// Integrate noisy density through a sphere at startup. Reuse lit slices in drifting 3D banks.
function puff(k){return texture(128,(c,s)=>{let img=c.createImageData(s,s)
for(let i=0;i<s*s;i++){let x=(i%s)/64-1,y=(i>>7)/64-1,A=0,L=0
for(let j=-12;j<=12;j++){let z=j/12,r=1-x*x-y*y-z*z;if(r<.02)continue
let u=x+z*.4+k*9,v=y-z*.35,t=n(u*4,v*4)*.42+n(u*11,v*11)*.2+n(u*32,v*32)*.105
let a=clamp((r+t-.54)*.65),l=clamp(.68-y*.58-x*.22-z*.27+t*.52);L+=(1-A)*a*l;A+=(1-A)*a;if(A>.996)break}
let l=L/(A||1);img.data.set([120+139*l,154+103*l,191+67*l,A*255],i*4)}c.putImageData(img,0,0)})}
let mats=[0,1,2,3].map(k=>new T.SpriteMaterial({map:puff(k),transparent:true,depthWrite:false,fog:false})),banks=[]
for(let i=0;i<68;i++){let group=new T.Group(),x=(rand()-.5)*15500,z=(rand()-.5)*15500,y=900+rand()*1600
group.position.set(x,y,z);group.userData={y};banks.push(group)
for(let j=0;j<17;j++){let m=new T.Sprite(mats[j%4]),a=rand()-.5,b=rand()-.5,s=650+rand()*950;m.position.set(a*2200,rand()*600-abs(a)*850,b*1350);m.scale.set(s,s*(.54+rand()*.4),1);group.add(m)}}
const puffGeo=new T.PlaneGeometry(1,1),cloudMatrix=new T.Matrix4(),cloudPoint=new V(),cloudScale=new V()
const draws=mats.map(m=>{
 let draw=new T.InstancedMesh(puffGeo,new T.MeshBasicMaterial({map:m.map,transparent:true,depthWrite:false,fog:false}),340)
 draw.frustumCulled=false;scene.add(draw);return draw})
// Interpolate lighting per vertex on the adaptive fallback.
const liteGround=new T.MeshBasicMaterial({vertexColors:true,map:grain})
const liteSea=new T.MeshBasicMaterial({color:0x168596,map:grain})
const liteSky=new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,depthWrite:false,fog:false})
const skyColors=[],skyPoints=sky.geometry.attributes.position
for(let i=0;i<skyPoints.count;i++){
 const v=clamp(skyPoints.getY(i)/8500)
 const c=new T.Color(0xc7e8f7).lerp(new T.Color(0x2266a6),sqrt(v));skyColors.push(c.r,c.g,c.b)
}
sky.geometry.setAttribute('color',new T.Float32BufferAttribute(skyColors,3))
const richSea=sea.material
const seaGrain=grain.clone();seaGrain.repeat.set(42,213);liteSea.map=seaGrain
const plane=new T.Group();scene.add(plane)
function mesh(g,color,x=0,y=0,z=0,parent=plane){let m=new T.Mesh(g,typeof color=='number'?new T.MeshStandardMaterial({color,metalness:.22,roughness:.33}):color);parent.add(m);m.position.set(x,y,z);return m}
let gates=[],bots=[],sparks=[]
const bright=c=>new T.MeshBasicMaterial({color:c})
for(let i=0;i<12;i++){
let gate=new T.Group();scene.add(gate);gates.push(gate)
if(i){let bot=new T.Group();scene.add(bot);bots.push(bot);continue}
mesh(new T.TorusGeometry(83,4.4,6,64),bright(0xffb300),0,0,0,gate)
mesh(new T.TorusGeometry(79,.95,4,64),bright(0xfffcbd),0,0,2,gate)
for(let j=0;j<8;j++){let m=mesh(new T.TorusGeometry(83,4.6,6,4,.19),bright(0xffed54),0,0,0,gate);m.rotation.z=j*pi/4-.095}
let bot=new T.Group();scene.add(bot);bots.push(bot)
}
// Identical course objects share buffer storage and shader state.
for(const list of [gates]){
 const master=pack(list[0],list===bots)
 for(const group of list.slice(1)){
  group.children.forEach(m=>{m.geometry.dispose();m.material.dispose()})
  group.clear();group.add(master.clone())
 }
}
const scenery=new T.Group();scene.add(scenery)
let city=district(scenery,zone)
let store;try{store=localStorage}catch{}
import {stance} from './gear.js'
import {passport,routeMission,challenges} from './missions.js'
import {dispatch} from './dispatch.js'
const book=passport(store)
let rank=book.tier,sortie=null
const series=league(store),season=series.state
let eventRun=false,damageTimer=0,launchAction='start'
const craftId=()=>$('air').selectedIndex,health=()=>season.health[craftId()]
function condition(){
 let pct=health()
 $('hull').textContent='Hull '+pct+'%'
 $('hull').classList.toggle('warn',pct<65)
 $('integrity').textContent=pct+'%';$('healthRow').style.setProperty('--health',pct+'%')
 $('repair').disabled=playing||pct===100
 $('repair').textContent=playing?'Land or exit first':pct===100?'Ready':'Repair free'
}
function hit(n){
 series.hit(craftId(),Math.round(n*rank.damage));condition()
 if(health()===0){reason='Airframe lost';finish(false);return true}
 message('Damage · Hull '+health()+'%');return false
}
$('repair').onclick=()=>{if(!playing){series.repair(craftId());condition();menuCard(aircraft(),health());message('Airframe repaired · Hull 100%',3)}}
$('air').addEventListener('change',condition)
function standings(){
 $('points').textContent=season.points+' / 300 PT'
 $('stages').replaceChildren()
 rounds.forEach((r,i)=>{
 let el=document.createElement('section'),result=season.results[i]
 el.className=result?'done':i===season.round?'current':''
 el.innerHTML='<small>'+('0'+(i+1))+' · '+$('isle').options[r.zone].text+' · '+(result?result.pts+' PT':season.round===i?'NEXT':'LOCKED')+'</small><div style="margin-top:5px;font-weight:bold">'+r.name+'</div><p>'+r.goal+(result?' · '+timer(result.seconds):'')+'</p>'
 $('stages').append(el)
 })
 $('cupstatus').textContent=season.round===3?'Series complete · '+season.cups+' championships finished':'Event '+(season.round+1)+' of 3 · Progress saves on this device'
 $('enter').textContent=season.round===3?'New season':'Start event'
}
$('cup').onclick=()=>{paused=true;standings();$('series').showModal()}
$('series').onclose=()=>{paused=false;last=performance.now()}
$('leave').onclick=()=>$('series').close()
$('enter').onclick=()=>{
 if(season.round===3){series.restart();standings();return}
 const r=rounds[season.round];$('series').close()
 mode=r.mode
 if(zone!==r.zone){$('isle').selectedIndex=r.zone;$('isle').onchange()}
 eventRun=true;start()
}
let down=false,braking=false,rolling=false,reason='',sunTime=0,stormTime=0,lightning=0,night=0
const careerData=career($),mods=careerData.mods,field=airport(scene),fit=fittings(plane),light=daylight([cloudSky,clearSky],sea)
const skyBuffer=skyPass(renderer,sky,cloudSky)
const freight=jobs(store),road=link(scenery),destination=airport(scene),localPos=new V()
destination.position.z=-north
let otherCity=district(scenery,zone%3,-north),trip=null,order=null,rollOffset=0
function refreshDistrict(){
 otherCity.dispose();otherCity=district(scenery,zone%3,-north)
}
function switches(){
 $('gear').classList.toggle('on',down);$('brake').classList.toggle('on',braking)
 $('gear').textContent=down?'G · Gear down':'G · Gear up'
 $('brake').textContent=aircraft().heli&&(mode<3||mode===5)?(braking?'B · Resume':'B · Hover'):braking?'B · Braking':'B · Brake'
}
$('gear').onclick=()=>{if(playing&&!rolling&&trip?.phase!=='Taxi'&&trip?.phase!=='Takeoff'){down=!down;switches()}}
$('brake').onclick=()=>{if(playing){braking=!braking;switches()}}
$('view').onclick=()=>$('cam').click()
const hudDraw=displays()
const effects=propulsion(scene,plane),aircraft=hangar(plane), rivals=opponents(scene,route)
silhouettes(bots,rivals.fleet).catch(console.error)
const tour=makeShowroom(renderer,plane,aircraft,fit,$,season)
$('tour').onclick=()=>{$('panel').close();tour.open()}
$('equip').onclick=()=>{tour.close();setup()}
$('cargo').onclick=()=>{
 paused=true
 const count=freight.log.runs.reduce((a,b)=>a+b,0)
 $('delivery').textContent=count+(count===1?' delivery · ':' deliveries · ')+freight.log.earned+' CR earned'
 $('offers').replaceChildren()
 for(let z=0;z<3;z++){
 let job=freight.offer(z,aircraft()),entry=document.createElement('section')
 entry.innerHTML='<small class="accent">'+$('isle').options[z].text+' · '+job.base+' CR</small><div class="row"><b>'+job.origin+' to '+job.dest+'</b><button>Fly route</button></div><p>'+job.cargo+' · '+job.bonus+' for +80 CR</p><small>'+(freight.log.best[z]?'Best '+timer(freight.log.best[z]):'First delivery')+'</small>'
 entry.querySelector('button').onclick=()=>{$('contracts').close();mode=4;if(zone!==z){$('isle').selectedIndex=z;$('isle').onchange()}start()}
 $('offers').append(entry)
 }
 $('contracts').showModal()
}
$('contracts').onclose=()=>{paused=false;last=performance.now()}
$('returnFlights').onclick=()=>$('contracts').close()
$('customize').onclick=()=>tour.open()
const views=['Chase','Cockpit','First person']
function setView(v){
 view=v;cockpit=v!==0;rig.reset();document.body.classList.toggle('interior',v===1)
 $('canopy').hidden=v!==1
 $('view').textContent='C · '+views[v]
 $('cam').title='Change camera · '+views[v]+' (C)'
 $('cam').setAttribute('aria-label',$('cam').title)
 try{store?.setItem('rush-view',String(v))}catch{}
}
let initialView=1
try{const saved=store?.getItem('rush-view');if(['0','1','2'].includes(saved))initialView=Number(saved)}catch{}
setView(initialView)
$('cam').onclick=()=>{setView((view+1)%3);message(views[view]+' view',1.5)}
$('toggleHUD').onclick=()=>{const off=document.body.classList.toggle('clean');$('toggleHUD').setAttribute('aria-pressed',String(!off))}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>$(b.dataset.open).click())
$('flyNow').onclick=()=>$('go').click()
$('free').onclick=()=>{mode=2;setup();start()}
$('records').onclick=()=>{
 const rows=[['Championships',season.cups],['Season points',season.points],['Cargo deliveries',freight.log.runs.reduce((a,b)=>a+b,0)],...freight.log.best.map((v,i)=>[$('isle').options[i].text+' · Cargo',v?timer(v):'—'])]
 let best={}
 try{best=JSON.parse(store?.getItem('rush-times')||'{}')}catch{}
 for(const [key,time] of Object.entries(best))if(typeof time==='number')rows.push([key,timer(time)])
 $('entries').replaceChildren(...rows.map(([k,v])=>{const row=document.createElement('section'),value=document.createElement('b');row.textContent=k;value.textContent=v;row.append(value);return row}))
 $('log').showModal()
}
dispatch($,book,id=>{
 eventRun=false
 mode=id
 setup()
 start()
})
const areaMenu=$('area')
areaMenu.innerHTML=$('isle').innerHTML
areaMenu.onchange=()=>{$('isle').selectedIndex=areaMenu.selectedIndex;$('isle').onchange()}
function mapMode(delta){
 if(mode>=7)mode=2
 mode=zone>=3?(mode===2?(regions[zone-3].strips?6:5):2):(mode+delta+5)%5
 if(mode===5&&!aircraft().heli){
  $('air').value='7';$('air').dispatchEvent(new Event('change'))
 }
 setup()
}
async function loadArea(){
 const id=++mapRequest
 if(area){scene.remove(area.group);area.dispose();area=null}
 scenery.visible=zone<3
 $('credit').hidden=zone<3
 areaMenu.selectedIndex=zone
 if(zone<3){mapStatus='';return}
 mapStatus='Loading map…'
 try{
  const next=await landscapeZA(regions[zone-3])
  if(id!==mapRequest){next.dispose();return}
  area=next;scene.add(area.group);mapStatus='';setup()
 }catch(error){if(id===mapRequest){mapStatus='Map unavailable · Select another area';console.error(error)}}
}
function setup(){
menuCard(aircraft(),health())
strip=null;task=null;sortie=null;telemetry={};throttle=1
flight.reset();rig.reset()
launchAction='start';damageTimer=0;condition();rollOffset=0
 $('cargo').hidden=false
 trip=mode===4?{phase:'Taxi',speed:0,yaw:-pi/2,x:85,z:1340,distance:0,maxBank:0}:null
 order=trip?freight.offer(zone,aircraft()):null
 $('dispatch').textContent=order?order.cargo:''
 $('fast').textContent=trip?'Power':'Boost'
 $('fire').hidden=mode>=2
$('cup').hidden=false
$('cup').textContent=season.round===3?'Cup · '+season.points+' PT':'Championship · '+(season.round+1)+'/3'
down=braking=rolling=false;reason='';switches();$('guide').hidden=true
$('hint').textContent=mode===3?'G   Gear   ·   A / D   Align   ·   B   Brake on touchdown':'C   View   ·   WASD   Fly   ·   Shift   Boost   ·   Space   Fire'
locked=false;aim=null;flash=fireDelay=0;sparks.length=0;place=4

pos.set(0,mode===3?111:420,mode===3?2300:0);elapsed=yaw=pitch=bank=index=score=0;speed=aircraft().cruise;boost=1
gates.forEach((g,i)=>{let z=-390-i*655;g.position.set(route(z)*(i?1:0),420+sin(i*.91)*116,z);g.visible=mode===0;g.rotation.y=0;g.scale.setScalar(1);bots[i].visible=mode<2;bots[i].userData.dead=false;bots[i].userData.fly=patrol();bots[i].userData.fly(bots[i],g.position,i,0,mode===0,0)})
if(aircraft().heli&&(mode<3||mode===5))$('hint').textContent='B   Hover / resume   ·   W / S   Climb / descend   ·   A / D   Turn'
if(trip){speed=0;pos.set(85,9.48,1340);yaw=-pi/2;down=true;switches();$('hint').textContent='Shift   Power   ·   W   Lift off   ·   G   Gear   ·   B   Brake'}
$('mode').textContent=['Gate race','Drone hunt','Free flight','Landing challenge','Cargo flight'][mode];$('msg').textContent='';$('go').textContent='LAUNCH MISSION';$('region').textContent=$('isle').value
if(zone>=3){
 $('cargo').hidden=$('cup').hidden=true
 $('hint').textContent=mode===5?'B   Hover   ·   W / S   Height   ·   Hold inside each marker for 3 s':aircraft().heli?'B   Hover   ·   W / S   Climb / descend   ·   C   Cockpit':'WASD   Fly   ·   Q / E   Power   ·   C   Cockpit   ·   Shift   Boost'
 $('mode').textContent=mode===5?'Helicopter rescue':'Free flight'
 const desc=regions[zone-3]
 const [x,y,z,a]=desc.start
 pos.set(x,y,z);yaw=a
 if(mode===6){
  strip=desc.strips[0]
  $('mode').textContent='Land · RWY '+strip.id.split('/')[0]
  $('hint').textContent='Assisted descent   ·   G   Lower gear   ·   A / D   Align   ·   B   Brake after landing'
  if(area)pos.y=area.field.height+150
  speed=70
 }
 if(mode===5){
  const [u,v,r,t]=desc.rescue
  const markers=[[u,v],[r,t]].map(([xx,zz])=>new V(xx,Math.max(0,area?.obstacle(xx,zz)||0)+40,zz))
  pos.copy(markers[0]);pos.z+=380;pos.y+=16
  task={stage:0,hold:0,markers}
  if(!aircraft().heli)$('hint').textContent='Choose a helicopter in Hangar'
 }
 $('go').textContent=mapStatus||'LAUNCH MISSION'
}
if(mode>=7){
 $('mode').textContent=challenges[mode-7].name
 $('hint').textContent=challenges[mode-7].info
}
}
let keys={},dx=0,dy=0,ac,engine,gain,mute=true
function audio(){if(!ac){ac=new AudioContext();gain=ac.createGain();gain.gain.value=0;gain.connect(ac.destination);engine=soundscape(ac,gain)}ac.resume()}
function beep(f,d=.17){if(mute||!ac)return;let o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*1.65,ac.currentTime+d);g.gain.value=.075;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
function speaker(){$('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M2 9h5l6-5v16l-6-5H2z"/><path fill="none" stroke="white" stroke-width="2" d="'+(mute?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')+'"/></svg>'}
speaker();$('sound').onclick=()=>{mute=!mute;speaker();syncButtons();if(!mute)audio()}
function setFlightActive(active){
 playing=active
 document.body.classList.toggle('flying',active)
 for(const id of ['air','area','isle','paint','weather','day']){
  const control=$(id)
  control.disabled=active
  control.title=active?'Change in the main menu before launch':''
 }
 $('controls').hidden=!active
 $('hangar').hidden=$('launch').hidden=active
}
function start(){
 if(zone>=3&&!area){if(mapStatus.startsWith('Map unavailable'))loadArea();message(mapStatus);return}
 if(mode===5&&!aircraft().heli){message('Choose a helicopter in Hangar',4);tour.open();return}
 if(!aircraft.ready()){message("Select a loaded aircraft in Hangar",3);return}
 profile.clear();hudDue=0;last=performance.now();$('msg').textContent='';toast=0;document.activeElement?.blur()
 if(!$('quality').selectedIndex&&fps>0&&fps<25&&res>.65){res=.65;resize()}
 if(!health()){lobby();message('Repair in Settings before flying',5);return}
 rank=book.tier
 setup()
 if(mode>=7){
  sortie=routeMission(mode,rank,pos,yaw,aircraft().cruise,(x,z)=>area?area.obstacle(x,z):ground(x,z))
  pos.y=sortie.altitude
  sortie.rings.forEach((p,i)=>{
   gates[i].position.copy(p)
   gates[i].rotation.y=-yaw
   gates[i].scale.setScalar(sortie.radius/82)
  })
  message(sortie.description.info,4)
 }
 $('cargo').hidden=true;$('cup').hidden=true;
 if(eventRun)message(rounds[season.round].name,2)
 setFlightActive(true);beep(400)}
function lobby(){document.body.classList.remove("clean");$("toggleHUD").setAttribute("aria-pressed","true");eventRun=false;setFlightActive(false);setup()}
function message(s,t=1.5){$('msg').textContent=s;toast=t}
function timer(t){return [floor(t/60),floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':')+'.'+String(floor(t*100)%100).padStart(2,'0')}
function finish(win){let landed=rolling;let result=win?(mode===0?'Place '+rivals.update(elapsed,true,pos)+'/4 · ':'Completed in ')+timer(elapsed):(reason||'Crashed')+' · '+timer(elapsed)
if(win){
 try{const best=JSON.parse(store.getItem('rush-times')||'{}'),k=$('isle').value+' · '+$('mode').textContent+' · '+rank.name;best[k]=min(best[k]||Infinity,elapsed);store.setItem('rush-times',JSON.stringify(best))}catch{}
 let award=sortie?sortie.description.pay:task?350:trip?freight.complete(zone,order,elapsed,health(),trip.maxBank):landed?120:mode===1?220:300-40*(rivals.update(elapsed,true,pos)-1);award=Math.round(award*rank.pay);careerData.award(award);result=(landed?'Landed · '+timer(elapsed):result)+' · +'+award+' CR'
 const earned=book.complete(rolling&&mode===2?3:mode,zone,mode===0&&rivals.update(elapsed,true,pos)===1)
 if(earned.length)result+=' · ★ '+earned.join(' + ')
}
if(!win&&health()>0){series.hit(craftId(),Math.round(35*rank.damage));result+=' · Hull '+health()+'%'}
let completed=win&&eventRun
if(completed){let pts=series.complete(zone,mode,rivals.update(elapsed,true,pos),elapsed);result+=' · +'+pts+' PT'}
let retry=eventRun&&!win
beep(win?660:68,.5);lobby();message(result,999)
launchAction=completed?'standings':retry?'retry':'start'
if(retry||completed)$('go').textContent=completed?'STANDINGS':'RETRY EVENT'
else $('go').textContent='FLY AGAIN'}
const upgrades=$('panel').querySelector('details')
function syncButtons(){
 for(const b of document.querySelectorAll('[data-copy]')){
  const origin=$(b.dataset.copy)
  b.innerHTML=origin.innerHTML
  if(b.id!=='more')b.title=origin.title||origin.getAttribute('aria-label')
  b.setAttribute('aria-label',b.title)
  if(origin.id==='toggleHUD')b.setAttribute('aria-pressed',!document.body.classList.contains('clean'))
 }
}
function openUpgrades(){
 upgrades.open=!upgrades.open
 if(upgrades.open)upgrades.scrollIntoView({block:'nearest'})
}
for(const b of document.querySelectorAll('[data-copy]'))b.onclick=()=>{
 if(b.id==='more')return openUpgrades()
 if(b.dataset.copy==='settings')$('exitBay').click()
 $(b.dataset.copy).click()
 syncButtons()
}
$('exitBay').onclick=()=>{tour.close();setup()}
$('testFlight').onclick=()=>{$('equip').click();$('free').click()}
$('modsTab').onclick=()=>{$('exitBay').click();menu();openUpgrades()}
$('continueFlight').onclick=()=>$('back').click()
syncButtons()
function menu(){$('tour').hidden=playing;condition();if(paused){$('panel').close();return}syncButtons();upgrades.open=false;$('deckRows').scrollTop=0;$('fpsCopy').textContent=$('monitor').checked?$('perf').textContent:'';paused=true;keys={};dx=dy=0;$('title').textContent=playing?'PAUSED':'FLIGHT DECK';$('back').textContent=playing?'Resume':'Done';$('stats').textContent=(lastReport||'Collecting frame timings…')+' · '+Math.round(wind*3.6)+' km/h crosswind';$('panel').showModal();$('deckRows').scrollTop=0}
$('panel').onclose=()=>{profile.clear();paused=false;last=performance.now()}
$('settings').onclick=$('pause').onclick=$('back').onclick=menu
$('reset').onclick=()=>{$('panel').close();lobby()}
$('go').onclick=()=>{
 if(launchAction==='standings')return $('cup').click()
 eventRun=launchAction==='retry';start()
};$('prev').onclick=()=>mapMode(-1);$('next').onclick=()=>mapMode(1)
$('monitor').onchange=()=>{$('perf').hidden=!$('monitor').checked;$('fpsCopy').textContent=$('monitor').checked?$('perf').textContent:''}
$('quality').onchange=()=>{autoScale=governor();profile.clear();res=[1,.65,1.25,.88][$('quality').selectedIndex];resize();if(playing&&paused)renderer.render(scene,camera)}
$('isle').onchange=()=>{
 if(playing){
  $('isle').selectedIndex=areaMenu.selectedIndex=zone
  return
 }
 zone=$('isle').selectedIndex;if(mode<7){if(zone>=3)mode=2;else if(mode>=5)mode=0};loadArea();city.dispose();city=district(scenery,zone%3);refreshDistrict();for(let m of tiles.values()){scene.remove(m);m.children.forEach(o=>o.dispose());m.geometry.setIndex(null);m.geometry.dispose()}tiles.clear();lobby();stream(true);$('back').textContent='Done';$('title').textContent='FLIGHT DECK';$('tour').hidden=false}
onkeydown=e=>{if(tour.active){if(e.code==='Escape')$('exitBay').click();if(e.code==='ArrowLeft')$('earlier').click();if(e.code==='ArrowRight')$('later').click();return}if(paused||document.querySelector("dialog[open]")||e.target.tagName==="SELECT"||e.code==="Enter"&&e.target.tagName==="BUTTON")return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=1;if(e.code=='Escape'||e.code=='KeyP'){e.preventDefault();menu()};if(e.code=='KeyG')$('gear').click();if(e.code=='KeyB')$('brake').click();if(e.code==='KeyH'&&playing)$('toggleHUD').click();if(e.code=='KeyC')$('cam').click();if(e.code=='KeyR'){if(playing)start();else $('go').click()};if(!playing&&e.code=='Enter')$('go').click()}
onkeyup=e=>keys[e.code]=0;onblur=()=>{keys={};if(playing&&!paused)menu()}
for(let [id,key] of [['fast','ShiftLeft'],['fire','Space']]){let el=$(id);el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);keys[key]=1};el.onlostpointercapture=()=>keys[key]=0}
$('stick').onpointerdown=e=>{$('stick').setPointerCapture(e.pointerId);stick(e)}
function stick(e){let r=$('stick').getBoundingClientRect();dx=clamp((e.clientX-r.left-60)/42,-1,1);dy=clamp((r.top+60-e.clientY)/42,-1,1);$('stick').firstChild.style.transform='translate('+dx*36+'px,'+(-dy*36)+'px)'}
$('stick').onpointermove=e=>{if(e.buttons)stick(e)};$('stick').onlostpointercapture=()=>{dx=dy=0;$('stick').firstChild.style.transform=''}
$('air').addEventListener('change',()=>{if(!playing)setup()})
$('isle').selectedIndex=3;$('isle').onchange()
let lastHeading=-1,forward=new V(),up=new V(),last=performance.now(),prevZ=0
function ground(x,z){
if(area)return area.ground(x,z)
let X=Math.round(x/size),Z=Math.round(z/size),m=tiles.get(X+','+Z)
if(!m||m.userData.stride!==1)return heightAt(x,z,zone)
let a=(x/size-X+.5)*48,b=(z/size-Z+.5)*48,i=floor(a)+49*floor(b),u=a%1,v=b%1,p=m.geometry.attributes.position
return u+v<=1?p.getY(i)*(1-u-v)+p.getY(i+1)*u+p.getY(i+49)*v:p.getY(i+50)*(u+v-1)+p.getY(i+1)*(1-v)+p.getY(i+49)*(1-u)
}
function step(dt){
elapsed+=dt;let turn=dx+Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),lift=dy+Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))
const spec=aircraft()
if(trip&&!rolling){
 if(trip.phase==='Taxi'||trip.phase==='Takeoff'){
 taxi(trip,dt,keys.ShiftLeft||keys.ShiftRight,braking,turn,lift)
 pos.set(trip.x,9.48,trip.z);yaw=trip.yaw;speed=trip.speed
 if(trip.phase==='Overrun'){reason='Runway excursion';return finish(false)}
 if(trip.phase==='Climb'){pitch=.24;flight.reset(pitch);pos.y=10;beep(490)}
 return
 }
 trip.maxBank=max(trip.maxBank,abs(bank))
 if(trip.phase==='Climb'&&pos.y>=175)trip.phase='Cruise'
 if(pos.z+north<3100)trip.phase='Approach'
 if(pos.z+north<350){reason='Missed destination';return finish(false)}
}
if(rolling&&strip){
 speed=max(0,speed-dt*(braking?10:.5))
 pos.x+=strip.u*speed*dt;pos.z+=strip.v*speed*dt
 if(strip.along(pos)>strip.length){reason='Runway overrun';return finish(false)}
 if(!speed)return finish(true)
 return
}
if(rolling){
 speed=max(0,speed-dt*(braking?12:.65));pos.z-=speed*dt;pos.y=9.48;bank=pitch=yaw=0
 if(pos.z+rollOffset<350){reason='Runway overrun';return finish(false)}
 if(speed===0)return finish(true)
 return
}
const approach=!!strip||mode===3&&pos.z>350||trip?.phase==='Approach'
const climb=trip?.phase==='Climb'
if(trip)turn=clamp(turn,-1,1)


const rollTarget=clamp(turn,-1,1)*(approach?.35:1.05)
const turbulence=wet*wet*rank.wind*(approach||trip?.phase||spec.heli&&braking?0.16:1)
const gust=turbulence*(sin(elapsed*1.8+pos.z*.003)*3.7+sin(elapsed*4.61+pos.x*.006)*1.6)
const updraft=turbulence*(sin(pos.z*.008+elapsed*.8)*4+sin(elapsed*3.13+pos.x*.005)*1.7)
const desired=strip?area.field.height+3+(260-strip.along(pos))*.067:9.45+(pos.z+(trip?north:0)-1280)*.1
const pitchTarget=climb?clamp(.23+lift*.16,.07,.36):trip&&!approach?clamp((205-pos.y)*.006+lift*.34,-.44,.44):approach?clamp((strip?-.067:-.1)+(desired-pos.y)*.014+lift*.13,trip?-.41:-.23,.15):clamp(lift,-1,1)*.77+gust*.003-.055*bank*bank
if(boost>=.27)locked=false
let turbo=(keys.ShiftLeft||keys.ShiftRight)&&!locked&&!braking&&!down&&!approach
boost=clamp(boost+dt*(turbo?-.24:.095*rank.boost*(1+.1*mods[2])*(.5+.5*health()/100)))
if(boost===0)locked=true
const hover=spec.heli&&braking&&(mode<3||mode===5)
if((mode===2||sortie)&&!spec.heli)throttle=clamp(throttle+dt*.32*(Number(!!keys.KeyE)-Number(!!keys.KeyQ)),.32,1)
let thrust=strip?(down?54:73):braking?40:down?49:turbo?spec.boost*(1+.05*mods[0])*(.78+.22*health()/100):spec.cruise*throttle
const previousSpeed=speed
const state=flight.advance(dt,spec,speed,bank,pitch,hover?rollTarget*.22:rollTarget,hover?0:pitchTarget,thrust,turbo,approach||trip||spec.heli,{altitude:pos.y,wind:wind*rank.wind,gust,updraft,hoverLift:hover?clamp(lift,-1,1)*16:0,gear:down,course:mode<2,agl:pos.y-ground(pos.x,pos.z)})
telemetry=state;state.turbo=!!turbo;state.rollInput=clamp(turn,-1,1);state.pitchInput=clamp(lift,-1,1)
bank=state.bank;pitch=state.pitch;speed=state.speed;yaw+=state.turn*(1+.05*mods[1])
if(strip)yaw=mix(yaw,strip.yaw+clamp(-strip.across(pos)*.004,-.18,.18),dt*1.65)
else if(approach||trip)yaw=mix(yaw,trip?clamp(-pos.x*.003,-.26,.26):0,dt*1.35)
let path=state.path
let vertical=state.heave*.42
if(spec.heli&&(mode<3||mode===5)){
 const blend=clamp(1-previousSpeed/45)
 if(hover){
  speed=max(0,previousSpeed-dt*26)
  yaw+=clamp(turn,-1,1)*dt*1.25*blend
  pitch=mix(pitch,0,dt*6)
  vertical=state.rotor*blend
  path*=1-blend
 }else if(speed<35)speed=previousSpeed+dt*18
}
prevZ=pos.z;pos.addScaledVector(direction.set(sin(yaw)*cos(path),sin(path),-cos(yaw)*cos(path)),speed*dt);state.climb=vertical+speed*sin(path);pos.y+=vertical*dt;pos.x+=state.drift*dt*(hover?clamp(speed/40):approach?.12:trip?.55:1);pos.y=min(4000,pos.y)
if(report?.status==='Live'&&!hover&&!approach)pos.z+=report.z*dt*rank.wind
if(strip){
 const a=strip.along(pos)
 if(a>strip.length){reason='Missed approach';return finish(false)}
 if(pos.y<=area.field.height+3){
  if(a<0||abs(strip.across(pos))>strip.width*.46)reason='Off runway'
  else if(!down)reason='Gear up'
  else if(abs(bank)>.16||abs(yaw-strip.yaw)>.19||state.climb< -6||speed>65)reason='Unstable landing'
  if(reason)return finish(false)
  rolling=true;braking=false;switches();pos.y=area.field.height+3;pitch=bank=0;yaw=strip.yaw;beep(340);return
 }
}
let offset=pos.z<-2000?north:0
if(!area&&(mode===3||mode===2||trip&&offset)&&pos.y<=9.48&&pos.z+offset>340&&pos.z+offset<2400&&abs(pos.x)<335){
 rollOffset=offset
 let outcome=touchdown(pos.x,pos.z+offset,speed,pitch,bank,yaw,down)
 if(outcome!=='Rollout'){reason=outcome;return finish(false)}
 rolling=true;pos.y=9.48;pitch=bank=yaw=0;beep(340);return
}
if(area&&max(abs(pos.x),abs(pos.z))>7750){
 yaw=Math.atan2(-pos.x,pos.z);pos.x*=.92;pos.z*=.92;pos.y=max(pos.y,area.obstacle(pos.x,pos.z)+80);bank=pitch=0;flight.reset();rig.reset();message('Map edge · Returning inland',2)
}
if(area?pos.y<=area.obstacle(pos.x,pos.z)+2:(city.collision(pos)||otherCity.collision(pos))){reason=area?'Terrain or building collision':'Building collision';return finish(false)}
if(mode<2)bots.forEach((m,i)=>{if(!m.userData.dead)m.userData.fly(m,gates[i].position,i,dt,mode===0,wind)})
if(task){
 const v=task.markers[task.stage]
 if(rescueStep(task,dt,Math.hypot(pos.x-v.x,pos.z-v.z),pos.y-v.y+40,speed,hover)){
  if(task.stage===2)return finish(true)
  message('Crew aboard · Fly to the drop zone',3);beep(680)
 }
}
damageTimer-=dt
if(mode<2&&damageTimer<=0){
 for(let m of bots)if(m.visible&&!m.userData.dead&&pos.distanceToSquared(m.position)<196){
 damageTimer=1.5;if(hit(20))return;break
 }}
if(pos.y<max(0,ground(pos.x,pos.z))+2)return finish(false)
if(sortie){
 const outcome=sortie.step(dt,pos,bank)
 if(outcome==='win')return finish(true)
 if(outcome==='ring'){beep(550);message('Ring cleared',.65)}
 else if(outcome){reason=outcome;return finish(false)}
}
if(mode===0){let g=gates[index],v=g.position
if(prevZ>=v.z&&pos.z<v.z){
if(pos.distanceTo(v)<82){g.visible=false;beep(550);index++;if(index===12)return finish(true);message('Gate cleared',.7)}
else{elapsed+=5;let clip=pos.distanceTo(v)<94;if(clip&&hit(15))return;message(clip?'Gate strike · −15% · +5 s':'Missed gate · +5 s');pos.copy(v);pos.z+=284;yaw=pitch=bank=0;flight.reset();rig.reset()}
}}
fireDelay-=dt
if(mode<2&&keys.Space&&fireDelay<=0){fireDelay=.15;flash=.09;beep(140,.09)
if(aim&&aim.visible){aim.visible=false;aim.userData.dead=true;score++;beep(820);for(let j=0;j<28;j++)sparks.push({p:aim.position.clone(),v:new V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(85),t:.7});message('Drone down',.65);if(mode===1&&score===12)return finish(true)}}
}
function screen(v){let p=direction.copy(v).project(camera);return [(1+p.x)*w*.5,(1-p.y)*h*.5,p.z<1&&p.z>0]}
function line(x,y,X,Y,color,width=2){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
const look=new V(),camTilt=new T.Euler(),darkFog=new T.Color(0x08142e),viewFrustum=new T.Frustum(),viewTransform=new T.Matrix4(),sphere=new T.Sphere()
function draw(dt){
renderer.info.reset()
let choice=$('weather').selectedIndex
report=choice===4?localWeather(regions[zone-3]):null
const live=report?.status==='Live'
wet=live?Math.max(report.cover,report.rain):choice>0&&choice<4?[.02,.5,1][choice-1]:.05+.95*(.5-.5*cos((playing?elapsed:0)*.032+.72))
wind=live?report.x:wet*14*sin(clock*.21)
let storm=live?Math.max(report.cover*.36,report.rain,report.thunder?.85:0):clamp((wet-.53)*2.1);cloudSky.uniforms.storm.value=clearSky.uniforms.storm.value=storm;sun.intensity=2.25-storm*1.95;hemi.intensity=1.85-storm*.8
scene.fog.density=.000165+storm*.00035;scene.fog.color.set(0xadd7ea).lerp(new T.Color(0x526779),storm)
if(playing)sunTime+=dt
stormTime=(live?report.thunder:storm>.45)?stormTime+dt:0
if(stormTime>7.6){stormTime=0;lightning=.42;if(ac&&!mute)thunder(ac)}
lightning=max(0,lightning-dt*.95)
let day=light($('day').selectedIndex,sunTime,lightning);night=1-day
sun.intensity*=.1+.9*day;hemi.intensity*=.22+.78*day;hemi.intensity+=lightning*3
sun.color.setRGB(1,.68+.25*day,.47+.33*day)
scene.fog.color.lerp(darkFog,night)
destination.visible=zone<3&&abs(pos.z+north-900)<3800&&abs(pos.x)<4000
field.visible=zone<3&&abs(pos.z-900)<4200&&abs(pos.x)<4000
fit(down,aircraft().heli,dt)
if(playing)for(let remaining=dt;remaining>1e-8&&playing;remaining-=1/120)step(min(1/120,remaining))
stream()
const high=$('quality').selectedIndex===2,low=res<.76
const reduced=low&&(fps<22||$('quality').selectedIndex===1)
if(reduced){
 field.visible=field.visible&&abs(pos.z-900)<2200
 destination.visible=destination.visible&&abs(pos.z+north-900)<2400
}
if(zone<3){city.update(pos,clock,night,low,reduced);otherCity.update(pos,clock,night,low,reduced);road(pos,clock,reduced)}
else if(area){area.update(pos,low,clock);scene.fog.density=.000136+storm*.00027}
const cheap=low&&(fps<36||$('quality').selectedIndex===1)
sky.material=cloudSky
sea.material=cheap?liteSea:richSea
if(cheap){
 let lum=(.14+.86*day)*(1-.54*storm)+lightning
 liteSky.color.setScalar(lum);liteGround.color.setScalar(lum*1.1)
 liteSea.color.setRGB(.02*lum,.42*lum,.58*lum)
 seaGrain.offset.set(pos.x*42/32000+.003*clock,-pos.z*213/32000+.004*clock)
}
const baseMSL=area?Math.max(0,area.field?.height??(regions[zone-3].start[1]-600)):0
const vapor=clouds(dt,wind,wet,high?32:low?8:17,pos,baseMSL,live?report.z:0)
scene.fog.density+=vapor*.0048
sun.intensity*=1-.68*vapor
place=rivals.update(elapsed,mode===0,pos)
if(zone<3)label('place',mode===0?(playing?'Place '+place+' / 4':'3 rivals'):mode===1?'Moving targets':trip?order.dest:mode===3?'Assisted descent':'')
details=0
for(let m of tiles.values()){
let d=Math.hypot(m.position.x-pos.x,m.position.z-pos.z)
m.material=cheap?liteGround:rock
m.visible=d<(reduced?3600:low?4700:7400)-storm*(reduced?850:low?1500:3700)
if(!m.visible)continue
if(m.userData.stride===4){m.geometry.setIndex(distant[d<4900?0:1]);continue}
if(d<(low?1500:2750)&&!m.userData.populated&&details<1){decorate(m,zone);m.userData.populated=true;details++}
for(let batch of m.children)batch.visible=d<(reduced?780:low?1350:high?2750:2300)

let detail=d<(low?1340:1900)?0:d<(low?1900:3200)?1:d<(low?2700:4900)?2:3
if(reduced&&pos.y>125)detail=d<1450?1:d<2200?2:3
if(m.geometry.index!==levels[detail])m.geometry.setIndex(levels[detail])}
gates.forEach((g,i)=>g.visible=sortie?i>=sortie.stage&&i<Math.min(sortie.stage+2,sortie.rings.length):mode===0&&i>=index&&i<index+3)
plane.position.copy(pos)
if(rolling||trip?.phase==='Taxi'||trip?.phase==='Takeoff'){
 const runway=strip?area.field.height:7
 plane.position.y=runway+(stance[aircraft().id]||2)
}
plane.rotation.set(pitch,-yaw,playing?-bank:mode>=3?0:-.135+sin(clock*.6)*.03,'YXZ')
forward.set(0,0,-1).applyQuaternion(plane.quaternion);up.set(0,1,0).applyEuler(camTilt.set(pitch,-yaw,-bank*.2,'YXZ'))
plane.visible=!cockpit
if(cockpit){camera.position.copy(pos).addScaledVector(up,1.35);camera.quaternion.copy(plane.quaternion)}
else rig.update(camera,pos,orbit.setFromEuler(camTilt),dt,clamp((speed-aircraft().cruise)/70),[8,14,5][$('follow').selectedIndex])
camera.updateMatrixWorld()
viewFrustum.setFromProjectionMatrix(viewTransform.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
aircraft.animate(dt,telemetry.rollInput||0,telemetry.pitchInput||0)
effects(aircraft(),telemetry,wet,playing&&!cockpit,dt,clock);sky.renderOrder=10;sky.position.copy(camera.position);sea.position.set(pos.x,0,pos.z);richSea.uniforms.time.value=clock;richSea.uniforms.fog.value=scene.fog.density
draws.forEach(m=>{m.count=0;m.material.color.setScalar((1-storm*.76)*(.11+.89*day));m.material.opacity=.95})
let inside=vapor*.48
banks.forEach((g,i)=>{let p=g.position;p.x+=dt*(6+wind);for(let key of ['x','z']){if(p[key]-pos[key]>7750)p[key]-=15500;if(p[key]-pos[key]<-7750)p[key]+=15500}
p.y=baseMSL+g.userData.y-620*wet;g.visible=i<wet*(reduced?4:10);if(!g.visible)return
let d=p.distanceTo(pos);if(low&&d>(reduced?4300:5100)){g.visible=false;return}if(d<1200)inside=max(inside,clamp(1-Math.hypot((p.x-pos.x)/1080,(p.y-pos.y)/480,(p.z-pos.z)/850)))
if(cloudPoint.subVectors(p,pos).dot(forward)<(reduced?d*.3:-2100))return
for(let j=0;j<(reduced?2:d>4900?3:cheap?3:low?5:10);j++){
 let m=g.children[j],batch=draws[j%4]
 cloudMatrix.compose(cloudPoint.addVectors(m.position,p),camera.quaternion,cloudScale.set(m.scale.x,m.scale.y,1))
 sphere.center.copy(cloudPoint);sphere.radius=.72*m.scale.x
 if(viewFrustum.intersectsSphere(sphere))batch.setMatrixAt(batch.count++,cloudMatrix)
}})
for(let m of draws){m.visible=m.count>0;if(m.visible){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true}}
aim=null;let nearest=Infinity,target=null
bots.forEach((m,i)=>{
let d=m.position.distanceTo(pos);m.visible=mode<2&&!m.userData.dead&&d<(low?1100:1750)
if(mode===1&&!m.userData.dead&&d<nearest){nearest=d;target=m}
if(m.visible&&d<950&&direction.subVectors(m.position,pos).normalize().dot(forward)>.992)aim=m})
if(sky.material===cloudSky)skyBuffer(camera,high,clock,low)
rain(clock,live?report.rain:storm,wind,res)
renderer.render(scene,camera)
if(overlayDirty)ctx.clearRect(0,0,w,h)
overlayDirty=zone>=3||!!inside||storm>.4&&lightning>.18||playing&&(cockpit||mode<2)||mode<2
if(inside){ctx.fillStyle='rgba('+Math.round(214*day)+','+Math.round(231*day)+','+Math.round(220*day+23)+','+inside*.87+')';ctx.fillRect(0,0,w,h)}
if(storm>.4&&lightning>.18){
let x=.72*w
for(let i=0;i<11;i++){let next=x+sin(i*43)*h*.036;line(x,i*h*.034,next,(i+1)*h*.034,'#e8f6ff',2);x=next}}
const noGuide=!playing||!(strip||mode===3||rolling||trip||task||sortie)
if($('guide').hidden!==noGuide)$('guide').hidden=noGuide
if(sortie)label('guide',rank.name+' · '+sortie.objective+(mode===7&&abs(bank)>.21?' · Level wings':''))
else if(!task&&!$('guide').hidden)label('guide',strip?(rolling?(braking?'Braking · '+Math.round(strip.length-strip.along(pos))+' m left':'Touchdown · Press B to brake'):!down?'Press G to lower gear':abs(strip.across(pos))>8?(strip.across(pos)>0?'Steer left':'Steer right'):'Aligned · Brake on touchdown'):trip?flightGuide(trip,pos,down,braking,rolling,speed):rolling?(braking?'Braking · '+Math.round(pos.z+rollOffset-350)+' m remaining':'Touchdown · Press B to brake'):!down?'Press G to lower gear':abs(pos.x)>32?(pos.x>0?'Steer left':'Steer right'):'Aligned · Brake after touchdown')

if(playing&&mode===0){ctx.textAlign='center';ctx.font='bold 12px Arial'
for(let p of rivals.fleet)if(p.model.visible){let [x,y,ok]=screen(p.model.position)
if(ok&&y>60&&y<.8*h){ctx.fillStyle='#092336bf';ctx.fillRect(x-25,y-32,50,18);ctx.fillStyle='white';ctx.fillText(p.name,x,y-19)}}}
if(playing&&mode<2){let [cx,cy]=screen(look.copy(pos).addScaledVector(forward,500))
if(!cockpit){
ctx.strokeStyle=aim?'#ffcf26':'#fff';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(cx,cy,13,0,pi*2);ctx.stroke();ctx.fillStyle='white';ctx.fillRect(cx-2,cy-2,4,4)
for(let s of [-1,1])line(cx+10*s,cy,cx+23*s,cy,'white')
}
for(let m of bots)if(m.visible){let [x,y,ok]=screen(m.position);if(!ok)continue;ctx.strokeStyle=m===aim?'#ffda31':'#ff5441';ctx.strokeRect(x-15,y-15,30,30)}
if(flash>0){let [x,y]=aim?screen(aim.position):[cx,cy];for(let s of [-1,1])line(w/2+s*h*.17,h*.67,x,y,'#ffef93',3);flash-=dt}
for(let a of sparks){a.p.addScaledVector(a.v,dt);a.t-=dt;let [x,y,ok]=screen(a.p);if(ok){ctx.fillStyle='#ffb72b';ctx.fillRect(x,y,6*a.t,6*a.t)}}sparks=sparks.filter(a=>a.t>0)
}
if(zone>=3&&area){
 ctx.save();ctx.textAlign='center';ctx.font='bold 12px Arial'
 const used=[]
 for(const [name,x,z] of area.desc.sites){
  const d=Math.hypot(x-pos.x,z-pos.z)
  if(d>6400||task||sortie||cockpit&&mode===2)continue
  const [u,v,on]=screen(look.set(x,area.obstacle(x,z)+60,z))
  if((abs(u-w/2)<w*.24&&v>h*.56)||!on||u<80||u>w-80||v<100||v>h*.8||used.some(([a,b])=>abs(a-u)<180&&abs(b-v)<32))continue
  used.push([u,v]);const text=name+'  '+(d/1000).toFixed(1)+' km',width=ctx.measureText(text).width+18
  ctx.fillStyle='#071f33cc';ctx.fillRect(u-width/2,v-36,width,22);ctx.fillStyle='#fff';ctx.fillText(text,u,v-21)
  line(u,v-14,u,v,'#ffda31',2)
 }
 if(task){
  const p=task.markers[task.stage],dist=Math.hypot(pos.x-p.x,pos.z-p.z),height=pos.y-p.y+40
  const [x,y,on]=screen(p)
  const color=task.hold?'#72ffbb':'#ffda31'
  if(on){ctx.beginPath();ctx.arc(x,y,clamp(11500/max(dist,1),14,62),0,2*pi);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke()}
  const diff=Math.atan2(p.x-pos.x,pos.z-p.z)-yaw
  const how=dist>85&&dist<speed*speed/52+80&&!braking?'B · Start hover':dist>85?(cos(diff)>.98?'Ahead':sin(diff)>0?'Turn right':'Turn left'):speed>=5||!braking?'B · Hover':height>68?'S · Descend':height<12?'W · Climb':'Hold '+task.hold.toFixed(1)+' / 3 s'
  $('guide').hidden=!playing;label('guide',(task.stage?'Drop zone':'Pickup')+' · '+Math.round(dist)+' m · '+how)
 }
 ctx.restore()
}
let goal=sortie?.point?gates[sortie.stage]:mode===0?gates[index]:target
if(goal){let [x,y,ok]=screen(goal.position),d=pos.distanceTo(goal.position)
if(!ok||x<30||x>w-30||y<40||y>h-40){let delta=goal.position.clone().sub(pos),a=Math.atan2(delta.x,-delta.z)-yaw;x=w*(sin(a)>0?.91:.09);y=h*.45;ctx.font='bold 28px Arial';ctx.fillStyle='#ffda31';ctx.fillText(sin(a)>0?'▶':'◀',x,y)}
else if(d>135){y-=mode===0?h*95/d:38;ctx.font='bold italic 15px Arial';ctx.textAlign='center';ctx.fillStyle='#112637bb';ctx.fillRect(x-34,y-17,68,23);ctx.fillStyle='#fff';ctx.fillText(Math.round(d)+' M',x,y)}}
if(playing&&toast<=0){
 const edge=area?7750-max(abs(pos.x),abs(pos.z)):Infinity
 label('msg',telemetry.stall>.04?'STALL · Lower nose and add power':edge<1100?'Map edge · '+Math.round(edge)+' m':'')
}
if(toast>0&&(toast-=dt)<=0)$('msg').textContent=''
if(playing){
 let point=goal?{x:goal.position.x,z:goal.position.z,name:mode===0?'Gate '+(index+1):'Drone'}:null
 if(sortie)point=sortie.point
 if(task)point={...task.markers[task.stage],name:task.stage?'Drop zone':'Pickup'}
 if(strip)point={x:strip.x,z:strip.z,name:'RWY '+strip.id.split('/')[0]}
 if(mode===3||trip)point={x:0,z:1280-(trip?north:0),name:trip?order.dest:'Runway 36'}
 const sector=$('isle').value.split(' · ')[0]
 if(mode===2&&area){
  let d=Infinity
  for(const [name,x,z] of area.desc.sites){const dx=x-pos.x,dz=z-pos.z,dist=Math.hypot(dx,dz),facing=(dx*sin(yaw)-dz*cos(yaw))/max(1,dist),a=dist+6500*(1-facing);if(a<d){point={name,x,z};d=a}}
 }
 const objective=sortie?sortie.objective:['Pass gate '+(index+1)+' / 12 · P'+place,'Drones '+score+' / 12','Explore '+sector,'Land on runway 36',trip?.phase||'Deliver cargo',task?.stage?'Return crew':'Pick up crew',rolling?'Brake to stop':'Land on '+point?.name][mode]
 const level=sortie?sortie.progress:mode===0?index/12:mode===1?score/12:task?(task.stage+task.hold/3)/2:strip?1+strip.along(pos)/1950:boost
 hudDraw({w,h,spec:aircraft(),speed,alt:pos.y,bank,pitch,yaw,telemetry,boost,pos,area,ground,goal:point,objective,modeName:$('mode').textContent,sector,health:health(),clock,view,level,lock:locked,throttle})
}
if(clock<hudDue)return
hudDue=clock+.05
if(zone>=3)label('place',mapStatus||Math.round(pos.y-max(0,ground(pos.x,pos.z)))+' M AGL')

if(playing&&!task)label('dispatch',trip?order.cargo:(telemetry.gLoad??1).toFixed(1)+' G   ·   '+Math.round(telemetry.climb||0)+' m/s'+(mode===2&&!aircraft().heli?'   ·   '+Math.round(throttle*100)+'% PWR':''))
if(!playing){speed=trip?0:aircraft().cruise;label('speed',Math.round(speed*3.6))}
if(playing)label('speed',Math.round(speed*3.6));label('alt',Math.round(pos.y));$('height').style.width=clamp(pos.y/900)*100+'%';$('fuel').style.width=boost*100+'%';label('boost','Boost  '+Math.round(boost*100)+'%');label('time',timer(elapsed));label('progress',task?(task.stage?'RETURN':'RESCUE'):mode===0?'GATE '+String(index+1).padStart(2,'0')+' / 12':mode===1?'DRONES '+score+' / 12':trip?(rolling?'ROLLOUT':trip.phase.toUpperCase()):strip?'RWY '+strip.id.split('/')[0]:mode===3?'RUNWAY 36':'FREE FLIGHT')
label('wx',live?'Live · '+report.temperature+'°C · '+report.speed+' KM/H':(choice===4?(report?.status||'Simulated')+' · ':'')+(storm>.45?'Storm':storm>.25?'Rain':wet>.26?'Cloudy':'Fair')+'  ·  '+Math.round(abs(wind*3.6))+' KM/H')
let deg=(yaw*180/pi%360+360)%360;label('hd',''+String(Math.round(deg)%360).padStart(3,'0')+'°')
if(lastHeading===Math.round(deg))return;lastHeading=Math.round(deg);$('tape').innerHTML=Array.from({length:9},(_,i)=>{let k=Math.round(deg/15)+i-4,a=(k+24)%24;return '<span style="left:calc(50% + '+(k*15-deg)*4.4+'px)">'+(['N','NE','E','SE','S','SW','W','NW'][a/3]||a*15)+'</span>'}).join('')
}
function loop(now){let raw=max(0,(now-last)/1000);last=now;if(gain){gain.gain.value=mute||paused||!playing?0:.027;engine(aircraft(),speed,telemetry.turbo)}
if(tour.active){plane.visible=true;tour.draw(min(raw,.1));requestAnimationFrame(loop);return}
if(!playing){
 if(toast>0&&(toast-=raw)<=0)$('msg').textContent=''
 const title=mapStatus||(!aircraft.ready()?$('loading').textContent:'')
 if(title||$('go').textContent.startsWith('Loading')||$('go').textContent==='LAUNCH MISSION'){
  const v=title||'LAUNCH MISSION'
  if($('go').firstElementChild?.textContent!==v){const word=document.createElement('span');word.textContent=v;$('go').replaceChildren(word)}
 }
 requestAnimationFrame(loop);return
}
if(!paused&&!document.hidden){
 const before=performance.now(),dt=min(raw,.45)
 gpu.begin($('monitor').checked)
 clock+=dt;draw(dt)
 const timing=gpu.end()
 const report=raw>0&&profile.add(raw,performance.now()-before,renderer.info.render)
 if(report){
  fps=Math.round(report.fps)
  lastReport=report.fps.toFixed(1)+' FPS · '+Math.round(res*100)+'% resolution · '+report.frame.toFixed(1)+' ms/frame · '+report.slow.toFixed(1)+' ms p95 · '+report.calls+' draws · '+report.triangles.toLocaleString()+' triangles · '+report.work.toFixed(1)+' ms JS'+($('monitor').checked?' · '+timing:'')
  if($('monitor').checked)label('perf',report.fps.toFixed(1)+' FPS   '+report.frame.toFixed(1)+' ms   '+Math.round(res*100)+'%')
  if(!$('quality').selectedIndex&&playing){
   const next=autoScale(res,report.fps)
   if(next!==res){res=next;resize()}
  }
 }
}
requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>{
 last=performance.now();profile.clear()
 if(document.hidden&&playing&&!paused)menu()
})
requestAnimationFrame(loop)
