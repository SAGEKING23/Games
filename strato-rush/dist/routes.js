export const north=5400
const routes=[
 ['Kestrel Quay','Northhaven','Island mail','Glassware','Express parcel'],
 ['Ember Point','Copper Bay','Survey equipment','Ceramics','Express freight'],
 ['Frost Base','Glacier Port','Weather instruments','Ice cores','Priority mail']
]
export function jobs(storage){
 let log={runs:[0,0,0],best:[null,null,null],earned:0}
 try{let saved=JSON.parse(storage.getItem('rush-freight'));if(saved?.runs?.length===3)log=saved}catch{}
 return {
 get log(){return log},
 offer(zone,air){
 let type=log.runs[zone]%3,route=routes[zone]
 let target=Math.ceil(3300/air.cruise)+64+zone*5
 return {origin:route[0],dest:route[1],cargo:route[type+2],type,target,base:160+zone*25+type*30,
 bonus:type===0?'Finish with full hull':type===1?'Keep bank under 30°':'Finish within '+target+' s'}
 },
 complete(zone,order,seconds,health,maxBank){
 let extra=[health===100,maxBank<Math.PI/6,seconds<=order.target][order.type]
 let pay=order.base+(extra?80:0)
 log.runs[zone]++;log.earned+=pay
 log.best[zone]=Math.min(seconds,log.best[zone]??Infinity)
 try{storage.setItem('rush-freight',JSON.stringify(log))}catch{}
 return pay
 }}
}
export function taxi(s,dt,power,brake,turn,lift){
 const {sin,cos,PI,min,max}=Math
 if(s.phase==='Taxi'){
 s.speed=max(0,min(14,s.speed+dt*(brake?-12:power?5:-3)))
 s.distance+=s.speed*dt
 let a=min(PI/2,max(0,s.distance-53)/32)
 s.x=max(0,53-s.distance)+32*(1-sin(a));s.z=1340-32*(1-cos(a));s.yaw=a-PI/2
 if(a>=PI/2)s.phase='Takeoff'
 }else{
 s.speed=max(0,min(82,s.speed+dt*(brake?-14:power?7:-4)))
 s.yaw+=dt*(turn*.24-s.yaw*1.8)
 s.x+=s.speed*sin(s.yaw)*dt;s.z-=s.speed*cos(s.yaw)*dt
 if(Math.abs(s.x)>40||s.z<350)s.phase='Overrun'
 else if(s.speed>=47&&lift>.25)s.phase='Climb'
 }
}
export function flightGuide(s,p,down,braking,rolling,speed){
 if(rolling)return braking?'Braking · '+Math.round(p.z+north-350)+' m left':'Touchdown · B to brake'
 if(s.phase==='Taxi')return braking?'Release brakes with B':'Hold Shift or Boost to taxi'
 if(s.phase==='Takeoff')return braking?'Release brakes with B':speed<47?'Hold power · Lift off at 170 km/h':'Pull up with W or ↑ now'
 if(s.phase==='Climb')return down?'G · Retract gear and climb to 180 m':'Climb to 180 m · W or ↑'
 if(s.phase==='Approach')return !down?'G · Lower gear for landing':Math.abs(p.x)>29?(p.x>0?'Steer left':'Steer right'):'Approach aligned · Brake after touchdown'
 if(Math.abs(p.x)>80)return p.x>0?'Steer left toward runway':'Steer right toward runway'
 if(p.y>310)return 'Descend below 310 m · S or ↓'
 return 'Fly north · '+Math.max(0,Math.round(p.z+north-1450))+' m to runway'
}
