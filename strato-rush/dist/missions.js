export const tiers=[
 {name:'Cadet',wind:.42,boost:1.35,radius:135,time:1.6,pay:.8,damage:.55,info:'Light wind, wide gates and faster boost recovery.'},
 {name:'Pilot',wind:1,boost:1,radius:100,time:1.22,pay:1,damage:1,info:'Standard wind, recovery and mission limits.'},
 {name:'Ace',wind:1.32,boost:.82,radius:76,time:1.05,pay:1.5,damage:1.35,info:'Strong gusts, narrow gates and shorter deadlines.'}
]
export const challenges=[
 {name:'Sky survey',badge:'Surveyor',pay:160,info:'Climb 90 m, then hold altitude with wings level for 14 seconds.'},
 {name:'Cloud ladder',badge:'High flier',pay:260,info:'Climb 450 m through six ascending rings before time runs out.'},
 {name:'Courier dash',badge:'Express',pay:310,info:'Clear six rings against the clock. Use boost on the straight.'},
 {name:'Switchback',badge:'Pathfinder',pay:380,info:'Bank through six offset rings. Follow the gold marker.'}
]
export const badges=[...challenges.map(c=>[c.badge,c.name]),['First wings','Complete any flight objective'],['Runway pro','Complete a landing'],['Lifeline','Complete a crew rescue'],['Freighter','Deliver a cargo load'],['Pacesetter','Win a gate race'],['Ace','Finish an Ace mission'],['Full set','Clear all four missions'],['Globetrotter','Finish in three worlds']]
export function passport(store){
 const key='rush-passport-1'
 let data={}
 try{data=JSON.parse(store?.getItem(key))||{}}catch{}
 const medals=new Set(data.medals),maps=new Set(data.maps)
 let level=tiers[data.level]?data.level:1
 function save(){try{store?.setItem(key,JSON.stringify({medals:[...medals],maps:[...maps],level}))}catch{}}
 return {medals,get tier(){return tiers[level]},setTier(i){if(tiers[i]){level=i;save()}},
 complete(mode,world,first){
  const earned=[]
  function grant(i){if(!medals.has(i)){medals.add(i);earned.push(badges[i][0])}}
  maps.add(world)
  if(mode>=7&&mode<=10)grant(mode-7)
  grant(4)
  if(mode===3||mode===6)grant(5)
  if(mode===5)grant(6)
  if(mode===4)grant(7)
  if(mode===0&&first)grant(8)
  if(level===2&&mode>=7)grant(9)
  if(challenges.every((_,i)=>medals.has(i)))grant(10)
  if(maps.size>=3)grant(11)
  save()
  return earned
 }}
}
export function routeMission(mode,tier,start,yaw,speed,terrain){
 const index=mode-7,description=challenges[index],radius=tier.radius
 const dx=Math.sin(yaw),dz=-Math.cos(yaw)
 const rings=[]
 let altitude=start.y
 for(let distance=0;distance<=4700;distance+=80){
  for(const side of [-190,0,190]){
   altitude=Math.max(altitude,terrain(start.x+dx*distance-dz*side,start.z+dz*distance+dx*side)+270)
  }
 }
 altitude=Math.min(3300,Math.round(altitude/10)*10)
 for(let i=0;i<6&&index;i++){
  const distance=650+i*790,side=index===3?[0,95,-65,100,-60,0][i]:0
  rings.push({x:start.x+dx*distance-dz*side,z:start.z+dz*distance+dx*side,y:altitude+(index===1?75*(i+1):0),name:'Ring '+(i+1)})
 }
 const limit=Math.ceil((index?4600/speed:30)*tier.time*(index===2?.9:index===3?1.5:1.2))
 let stage=0,hold=0,remaining=limit
 const tolerance=Math.round(radius*.42),target=altitude+90
 return {description,radius,altitude,rings,limit,
  get point(){return rings[stage]},get stage(){return stage},
  get progress(){return index?stage/6:hold/14},
  get objective(){return (index?'Ring '+(stage+1)+'/6 · '+rings[stage]?.y+' m':target+' ± '+tolerance+' m · '+hold.toFixed(1)+'/14 s')+' · '+Math.ceil(remaining)+' s'},
  step(dt,p,bank){
   remaining-=dt
   if(remaining<0)return 'Time expired'
   if(!index){
    hold=Math.abs(p.y-target)<=tolerance&&Math.abs(bank)<.21?hold+dt:0
    if(hold>=14-1e-8)return 'win'
   }else{
    const g=rings[stage],x=p.x-g.x,z=p.z-g.z
    if(x*dx+z*dz>=0){
     if(Math.hypot(x*dz-z*dx,p.y-g.y)>radius)return 'Missed ring '+(stage+1)
     return ++stage===6?'win':'ring'
    }
   }
  }}
}
