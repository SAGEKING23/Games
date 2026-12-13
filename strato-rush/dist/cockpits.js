// Per-airframe art direction. Canopy profile, width, crown, post spacing,
// coaming height, console width, metal, phosphor and instrument sequence.
export const layouts=[
 ['armour',465,102,244,536,370,'#42534f','#aaf488','VDHAD'],
 ['bridge',649,67,118,545,613,'#536274','#73d6ff','AHNNHA'],
 ['bow',495,92,224,509,342,'#404748','#a5fb94','AVHVA'],
 ['bow',412,85,188,523,320,'#446663','#80efcf','VAHVA'],
 ['bridge',570,73,75,511,529,'#3e4846','#ffce74','DHANN'],
 ['arch',446,111,0,530,300,'#42484c','#9ae994','VHA'],
 ['bridge',596,74,152,543,496,'#544a3d','#ffe1a3','VAHVAV'],
 ['bubble',567,59,330,548,268,'#474c49','#ffd68c','AVH'],
 ['bow',492,89,282,510,361,'#454b55','#89f295','NDHVA'],
 ['armour',450,66,250,519,352,'#364039','#aac87d','DVAH'],
 ['arch',493,93,0,504,339,'#3e4751','#90f5eb','DHN'],
 ['arch',547,117,0,527,389,'#384455','#74ecfb','NHDV'],
 ['bow',503,100,297,519,391,'#3a6269','#85e6df','VNHDA'],
 ['bridge',628,91,162,514,557,'#486779','#8ae8fc','NDHHN'],
 ['arch',531,113,0,512,364,'#384450','#76f4a8','HDN'],
 ['bubble',430,81,250,544,299,'#514236','#ffe6ae','AHVA'],
 ['delta',607,65,0,533,472,'#29344a','#7af4ff','DNHD']
]
const tau=Math.PI*2
function tools(c){
 function rect(x,y,w,h,fill,r=0){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function path(p,color,width){c.beginPath();p(c);if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.fillStyle=color;c.fill()}}
 function dot(x,y,r,color){path(p=>p.arc(x,y,r,0,tau),color)}
 function gradient(x,y,x1,y1,...colors){const g=c.createLinearGradient(x,y,x1,y1);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
 function screw(x,y){dot(x,y,4,'#070c11');dot(x,y-1,3,'#5a6268');dot(x,y,2,'#25292d');rect(x-2,y-1,4,1,'#070910')}
 return {path,rect,dot,gradient,screw}
}
export function cockpitArt(canvas,live){
 const c=canvas.getContext('2d'),{rect,dot,path,gradient,screw}=tools(c)
 let prev='',gauges=[]
 function build(spec,w,h){
  const [kind,width,top,post,lip,half,metal,ink,sequence]=layouts[spec.id]
  canvas.width=Math.min(2400,w*1.5);canvas.height=Math.min(1500,h*1.5)
  c.setTransform(canvas.width/1344,0,0,canvas.height/756,canvas.width/2,0)
  c.lineJoin='round'
  const black='#06090c',steel=gradient(-width,0,width,0,black,metal,'#232932',black,metal,'#16191c')
  const frame=p=>{
   for(const [size,col] of [[42,'#7a8994'],[40,black],[35,steel],[26,'#080f17'],[24,steel],[18,'#141c25']])path(p,col,size)
  }
  if(kind==='bridge'||kind==='armour'||kind==='delta'){
   frame(p=>{p.moveTo(-730,top+90);p.lineTo(-width*.47,top+15);p.lineTo(0,top);p.lineTo(width*.47,top+15);p.lineTo(730,top+90)})
   for(const s of [-1,1])frame(p=>{p.moveTo(s*width*.57,top+31);p.lineTo(s*width,720)})
  }else{
   const ry=735-top
   frame(p=>p.ellipse(0,735,width,ry,0,Math.PI,tau))
   for(let i=0;i<53;i++){
    const a=i*Math.PI/52,x=width*Math.cos(a),y=735-ry*Math.sin(a)
    screw(x,y)
    if(i%9===0){c.save();c.translate(x,y);c.rotate(Math.PI/2+a);rect(-18,-19,36,38,black,5);rect(-14,-17,28,32,metal,3);rect(-10,-14,20,27,'#101820');c.restore()}
   }
   if(kind==='arch'||kind==='bow'){
    rect(-94,top-12,188,43,black,14)
    rect(-89,top-8,178,34,gradient(0,top-8,0,top+27,'#233748','#738c9d','#3a4851'),11)
   }
  }
  if(post)for(const s of [-1,1]){
   const a=s*post,b=a*(kind==='bridge'?.55:1.35),ystart=kind==='bridge'?top+5:kind==='armour'?top+17:735-(735-top)*Math.sqrt(1-(post/width)**2)
   path(p=>{p.moveTo(a,ystart);p.lineTo(b,702)},black,25)
   path(p=>{p.moveTo(a,ystart);p.lineTo(b,702)},steel,19)
   for(let j=0;j<10;j++)screw(a+(b-a)*j/10,ystart+(702-ystart)*j/10)
  }
  for(let s of [-1,1]){
   c.save();c.scale(s,1)
   path(p=>{p.moveTo(205,756);p.lineTo(700,565);p.lineTo(700,756)},steel)
   for(let j=0;j<4;j++)path(p=>{p.moveTo(310,749+j*9);p.lineTo(700,588+j*9)},j%2?metal:black,7)
   c.restore()
  }
  const panel=p=>{
   p.moveTo(-half-100,800);p.lineTo(-half-30,lip+121);p.lineTo(-half*.72,lip+19)
   p.quadraticCurveTo(-half*.66,lip,-half*.45,lip);p.lineTo(half*.45,lip)
   p.quadraticCurveTo(half*.66,lip,half*.72,lip+19);p.lineTo(half+30,lip+121);p.lineTo(half+100,800);p.closePath()
  }
  path(panel,gradient(0,lip,0,756,metal,'#111920','#070b0f'))
  for(const [n,col] of [[19,'#080b0e'],[14,steel],[8,'#0b1117']])path(panel,col,n)
  c.save();c.clip()
  let seed=11
  for(let i=0;i<17000;i++){seed=seed*16807%2147483647;const x=(seed%1300)-650;seed=seed*16807%2147483647;c.fillStyle=i%2?'#ffffff0e':'#00000033';c.fillRect(x,lip+seed%250,1.5,1.2)}
  for(let s of [-1,1])for(let i=0;i<7;i++){
   const x=s*(half*.84+i%2*37),y=lip+87+Math.floor(i/2)*55
   dot(x,y,18,black);dot(x,y,15,metal);dot(x,y,13,'#151a20')
   for(let k=0;k<12;k++){
    c.save();c.translate(x,y);c.rotate(k*tau/12);rect(-.6,-14,1.2,3,'#bbbcbd');c.restore()
   }
   c.save();c.translate(x,y);c.rotate(i*1.42);rect(-1,-10,2,12,'#dbd8bb');c.restore()
   dot(x,y,2,'#b2aba0');screw(x,y+22)
  }
  c.restore()
  const classic=spec.role==='Classic'
  for(const s of [-1,1]){
   for(let k=0;k<18;k++){
    const x=s*(half*.52+k*6),y=lip+195
    rect(x,y,4,16,'#020606',1);rect(x,y,3,1,'#687783')
   }
   for(let k=0;k<7;k++){
    const x=s*(half*.8+34)+s*k*11,y=lip+161-k*5
    rect(x,y,10,39,black,2);rect(x+2,y+2,6,19,'#313944')
    rect(x+2,y+5+k%2*6,6,3,k===1?'#c96c35':'#97a5af')
   }
  }
  if(!classic&&kind!=='bridge'&&!spec.heli){
   const glass=p=>{p.moveTo(-70,lip);p.lineTo(-74,lip-148);p.lineTo(-38,lip-178);p.lineTo(38,lip-178);p.lineTo(74,lip-148);p.lineTo(70,lip);p.closePath()}
   path(glass,gradient(0,lip-180,0,lip,'#97e7f218','#579e991c','#aed8ff4a'));path(glass,'#34414b9c',2)
   for(let s of [-1,1]){let x=70*s;rect(x-8,lip-120,16,124,gradient(x-8,0,x+8,0,'#060a0c',metal,'#070b0e'),5);screw(x,lip-23)}
  }
  rect(-115,lip-5,230,48,steel,7);rect(-107,lip+2,214,34,black,4)
  c.font='bold 13px monospace';c.textAlign='center';c.fillStyle=ink;c.fillText(spec.name.toUpperCase(),0,lip+24)
  for(let side of [-1,1])for(let i=0;i<6;i++){
   const x=side*(126+i*19)
   if(Math.abs(x)>half*.64)break
   rect(x-8,lip+24,16,22,black,2);rect(x-6,lip+27,12,15,'#25303c',2);rect(x-4,lip+28,8,2,i%3?ink:'#ffa445')
  }
  gauges=[]
  let unit=Math.min(185,half*1.66/sequence.length)
  ;[...sequence].forEach((type,i)=>{
   const x=(i-(sequence.length-1)/2)*unit,y=lip+53+Math.min(60,unit*.39)+(Math.abs(x)>half*.53?14:0),r=Math.min(62,unit*.37)
   const round='AV'.includes(type)||classic
   if(round){
    dot(x,y,r+11,black);dot(x,y,r+8,steel);dot(x,y,r+4,black)
    for(let j=0;j<48;j++){
     c.save();c.translate(x,y);c.rotate(tau*j/48);rect(-1,-r,2,j%4?4:9,'#dcdbcb');c.restore()
    }
   }else{
    rect(x-r-15,y-r-14,2*r+30,2*r+28,black,6)
    rect(x-r-12,y-r-12,2*r+24,2*r+24,'#252b30',3)
    rect(x-r-3,y-r-3,2*r+6,2*r+6,'#03131c',3)
    for(let j=-3;j<=3;j++)for(let s of [-1,1]){
     const a=r*.27*j
     for(const [u,v] of [[x+a,y+s*(r+8)],[x+s*(r+8),y+a]]){rect(u-5,v-4,10,8,'#070b10',1);rect(u-4,v-4,8,6,'#434c50',1);rect(u-2,v-2,4,1,'#b4c5b8')}
    }
   }
   gauges.push({x,y,r,type,round,ink})
  })
 }
 const g=tools(live)
 return (spec,w,h,speed,alt,bank,pitch,heading,state,agl)=>{
  const key=spec.id+':'+w+':'+h
  if(prev!==key){build(spec,w,h);prev=key}
  live.save();live.translate(w/2,0);live.scale(w/1344,h/756)
  for(const {x,y,r,type,round,ink} of gauges){
   live.save();live.translate(x,y);live.textAlign='center';live.font='bold 11px monospace'
   if(type==='H'){
    live.beginPath();live.arc(0,0,r-6,0,tau);live.clip();live.save();live.rotate(bank);live.translate(0,pitch*r)
    g.rect(-r*2,-r*3,r*4,r*3,'#305d80');g.rect(-r*2,0,r*4,r*3,'#765438')
    for(let i=-5;i<=5;i++)g.rect(i?-13:-r,i*10,i?26:2*r,1,'#eee');live.restore();g.rect(-27,0,54,3,'#ffcf36')
   }else if(round){
    const speedDial=type==='A',v=speedDial?speed*3.6:alt
    live.font='8px monospace';live.fillStyle='#d2dedc'
    for(let j=0;j<=6;j++){const a=-2.35+4.7*j/6;live.fillText(Math.round(j*(speedDial?spec.boost*3.9:4400)/6),Math.sin(a)*(r-18),-Math.cos(a)*(r-18)+3)}
    live.rotate(-2.35+4.7*v/(speedDial?spec.boost*3.9:4400));g.rect(-1.6,-r+7,3,r,'#eee5c0');g.dot(0,0,5,'#737677')
    live.setTransform(w/1344,0,0,h/756,w/2+x*w/1344,y*h/756);live.fillStyle='#ddeddd';live.fillText(Math.round(v),0,18);live.fillText(speedDial?'KM/H':'ALT M',0,29)
   }else if(type==='N'){
    live.save();live.rotate(-heading)
    for(let i=1;i<=3;i++)g.path(p=>p.arc(0,0,(r-3)*i/3,0,tau),'#3a7177',1)
    for(let i=0;i<12;i++){live.rotate(tau/12);g.rect(0,-r+2,1,r-2,'#457f8d')}
    live.fillStyle=ink;live.fillText('N',0,-r+14);live.restore();g.rect(-11,0,22,2,'#ffe480');g.rect(0,-7,2,15,'#ffe480')
   }else{
    live.fillStyle=ink
    for(const [i,t] of ['IAS '+Math.round(speed*3.6),'AGL '+Math.round(agl),'VS '+Math.round(state.climb||0),'G '+(state.gLoad||1).toFixed(2)].entries()){
     live.fillText(t,0,(i-1.5)*r*.39);g.rect(-r*.7,(i-1.5)*r*.39+4,1.4*r,1,'#36765c')
    }
   }
   live.restore()
  }
  live.restore()
 }
}
