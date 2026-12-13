import {cockpitArt} from './cockpits.js'
const el=id=>document.getElementById(id),gold='#ffda62',blue='#a6f1ff',rad=Math.PI/180
const fmt=x=>Math.round(x).toLocaleString('en-US')
function html(id,v){const e=el(id);if(e.dataset.value!==v){e.innerHTML=v;e.dataset.value=v}}
function stats(values){return values.map(([name,value])=>'<div>'+name+'<span>'+value+'</span></div>').join('')}
export function menuCard(s,health){
 const wallet=el('wallet').textContent.split(' · '),wins=parseInt(wallet[1])||0
 el('coins').textContent=wallet[0];el('rank').textContent='RANK '+(1+Math.floor(wins/5))
 el('rank').style.setProperty('--earned',(wins%5+1)*20+'%')
 el('craftName').textContent=s.name
 el('sil').src='./fleet/'+s.id+'.webp'
 html('specs',stats([['Class',s.role],['Cruise',fmt(s.cruise*3.6)+' km/h'],['Boost',fmt(s.boost*3.6)+' km/h'],['Hull',health+'%']]))
}
export function displays(){
 const canvas=el('instruments'),c=canvas.getContext('2d'),art=cockpitArt(el('canopy'),c),m=el('radar').getContext('2d')
 let due=0
 const line=(x,y,X,Y,col,t=1.5)=>{c.strokeStyle=col;c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 function text(t,x,y,color,size){
  c.fillStyle=color;c.font=size+'px Flight,Arial';c.fillText(t,x,y)
 }
 function scale(right,val,small,thrust,vs){
  c.save()
  const s=right?-1:1
  c.translate(right?canvas.width:0,canvas.height*.45)
  c.scale(small,small)
  line(98*s,-105,98*s,105,blue)
  text(right?'ALTITUDE':'AIRSPEED',s*60,-125,'white',15)
  const interval=right?50:10
  for(let i=-7;i<=7;i++){
   const v=Math.floor(val/interval)+i,y=(val/interval-v)*17
   if(Math.abs(y)>105||v<0)continue
   line(98*s,y,(v%2?92:86)*s,y,blue)
   if(v%2===0&&Math.abs(y)>24)text(fmt(v*interval),62*s,y+5,blue,15)
  }
  c.fillStyle='#061829b0';c.strokeStyle=gold;c.lineWidth=1.6
  c.beginPath();c.roundRect(right?-89:23,-21,66,42,5);c.fill();c.stroke()
  line(90*s,-9,98*s,0,gold);line(90*s,9,98*s,0,gold)
  text(fmt(val),56*s,1,gold,21);text(right?'M':'KM/H',56*s,15,gold,12)
  if(canvas.width>580){
   if(right){
    line(-131,-62,-131,62,blue)
    for(let i=-5;i<=5;i++)line(-137,i*12,-131,i*12,blue)
    const y=Math.min(60,Math.max(-60,-vs*1.2))
    text('◀',-119,y+4,gold,12);text((vs>0?'+':'')+Math.round(vs),-159,-2,'white',17);text('M/S',-159,14,gold,12)
   }else{
    text('MACH',124,-6,blue,12);text((val/1235).toFixed(2),124,12,'white',16)
    c.fillStyle='#10263580';c.strokeStyle=blue;c.beginPath();c.roundRect(149,-65,15,130,3);c.fill();c.stroke()
    c.fillStyle=gold;c.fillRect(152,62-1.24*thrust,9,1.24*thrust)
    text('THR',189,-6,blue,13);text(thrust+'%',189,12,'white',16)
   }
  }
  c.restore()
 }
 function map(pos,yaw,area,goal,ground){
  m.clearRect(0,0,300,280);m.save();m.translate(150,140)
  if(area){
   const px=area.image.width/16200
   m.globalAlpha=.48;m.drawImage(area.image,(pos.x+6100)*px,(pos.z+6100)*px,4000*px,4000*px,-150,-140,300,280);m.globalAlpha=1
  }else{
   for(let i=-15;i<15;i++)for(let j=-14;j<14;j++){
    const h=ground(pos.x+i*133,pos.z+j*143)
    m.fillStyle=h<=0?'#164355':h<60?'#556857':h<160?'#456358':'#776749';m.fillRect(i*10,j*10,10,10)
   }
  }
  m.strokeStyle='#9bdfff44';m.lineWidth=1.5
  for(let i=-150;i<=150;i+=30){m.beginPath();m.moveTo(i,-140);m.lineTo(i,140);m.moveTo(-150,i);m.lineTo(150,i);m.stroke()}
  for(let r=52;r<145;r+=44){m.beginPath();m.arc(0,0,r,0,Math.PI*2);m.stroke()}
  m.font='bold 19px Arial';m.fillStyle='white';m.fillText('N',-138,-112)
  if(goal){
   let dx=(goal.x-pos.x)*.075,dy=(goal.z-pos.z)*.07,f=Math.max(1,Math.abs(dx)/132,Math.abs(dy)/121)
   m.beginPath();m.moveTo(0,0);m.lineTo(dx/f,dy/f);m.setLineDash([7,7]);m.lineWidth=3;m.strokeStyle=gold;m.stroke()
   m.save();m.translate(dx/f,dy/f);m.rotate(Math.PI/4);m.setLineDash([]);m.strokeRect(-9,-9,18,18);m.restore()
  }
  m.rotate(yaw);m.beginPath();m.moveTo(0,-23);m.lineTo(15,16);m.lineTo(0,8);m.lineTo(-15,16);m.closePath();m.fillStyle=blue;m.fill()
  m.restore()
 }
 return function draw({w,h,spec,speed,alt,bank,pitch,yaw,telemetry:t,boost,pos,area,ground,goal,objective,modeName,sector,health,clock,view,level,lock,throttle}){
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  c.clearRect(0,0,w,h)
  const agl=alt-Math.max(0,ground(pos.x,pos.z))
  if(view===1)art(spec,w,h,speed,alt,bank,pitch,yaw,t,agl)
  if(document.body.classList.contains("clean"))return
  const size=Math.max(.56,Math.min(h/740,w/1150)),v=speed*3.6,vs=t.climb||0,power=Math.max(0,Math.min(100,Math.round(100*(t.power??spec.cruise*throttle)/spec.cruise)))
  c.save();c.textAlign='center';c.shadowColor='#062235';c.shadowBlur=3
  scale(false,v,size,power,vs);scale(true,alt,size,power,vs)
  if(view){
   c.translate(w/2,h/2);c.scale(size,size)
   c.save();c.rotate(bank)
   for(let i=-60;i<=60;i+=5){
    const y=(pitch/rad-i)*h/57/size
    if(Math.abs(y)>(view===1?146:192))continue
    for(const s of [-1,1]){
     line(24*s,y,(i?66:96)*s,y,i?gold:blue)
     text((i>0?'+':'')+i,(i?85:110)*s,y+5,i?gold:blue,16)
    }
   }
   c.restore()
   for(let a of [-1,1])for(let b of [-1,1]){
    line(a*37,b*36,a*37,b*23,gold,2);line(a*37,b*36,a*24,b*36,gold,2)
   }
   c.strokeStyle=blue;c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.stroke()
   line(0,-10,0,-22,blue);line(-21,0,-9,0,gold);line(9,0,21,0,gold)
   if(goal&&w>650){
    const d=Math.hypot(goal.x-pos.x,goal.z-pos.z)
    text('◇  '+goal.name.toUpperCase(),154,-54,gold,14)
    text(d>1000?(d/1000).toFixed(1)+' KM':fmt(d)+' M',154,-36,'white',15)
   }
  }
  c.restore()
  if(clock<due)return
  due=clock+.1
  map(pos,yaw,area,goal,ground)
  html('flightTitle',modeName+' // <b>'+sector+'</b>')
  const status=el('progress').textContent
  html('flightTime','<span>'+el('time').textContent+'</span><span>'+(status==='FREE FLIGHT'?'ALTITUDE '+fmt(alt)+' M':status)+'</span>')
  html('boostText','BOOST // '+Math.round(boost*100)+'% &nbsp; <b>'+(lock?'Charging':t.turbo?'Active':'Ready')+'</b>')
  el('boostBar').firstChild.style.width=boost*100+'%'
  html('loads','Hull '+health+'%<br>G-force '+(t.gLoad??1).toFixed(1)+' G')
  const cross=Math.round((t.cross||0)*3.6)
  html('windInfo',el('wx').textContent+'<br>'+fmt(agl)+' M AGL'+(Math.abs(cross)>=2?'<br>Crosswind '+(cross<0?'L ':'R ')+Math.abs(cross)+' km/h':''))
  html('flightData',stats([['Airspeed',fmt(v)+' km/h'],['Altitude',fmt(alt)+' m'],['Aircraft',spec.name]]))
  html('objective','Objective<br>'+objective+stats([['Thrust',power+'%']]))
  el('sector').textContent=goal?.name||sector
  el('routeBar').querySelector('i').style.width=Math.max(0,Math.min(100,level*100))+'%'
 }
}
