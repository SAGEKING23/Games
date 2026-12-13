import * as T from './three.module.min.js'
export const cityX=-1050,cityZ=-1350
export function grade(x,z,y){
 let d=Math.max(0,Math.abs(x-cityX)-550,Math.abs(z-cityZ)-750)
 let f=Math.min(1,d/235)
 return 12+(y-12)*f*f*(3-2*f)
}
export function district(scene,zone,offset=0){
 const cityZ=-1350+offset
 let group=new T.Group();group.position.set(cityX,12,cityZ);scene.add(group)
 let seed=299+zone-offset,r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const blocks=[],streets=[],lights=[],bounds=[]
 const box=(x,y,z,w,h,d,color)=>streets.push([x,y,z,w,h,d,color])
 const surface=document.createElement('canvas');surface.width=128;surface.height=256
 const c=surface.getContext('2d')
 c.fillStyle='#c5d0d8';c.fillRect(0,0,128,256)
 for(let j=0;j<32;j++)for(let i=0;i<8;i++){
 c.fillStyle=r()<.25?'#7693a7':'#394f64';c.fillRect(i*16+1,j*8+1,14,5)}
 const tex=new T.CanvasTexture(surface);tex.colorSpace=T.SRGBColorSpace
 const palette=[[0xf4eee1,0xbbd2e0,0x86a5bd],[0xeeb98b,0xc67f61,0xffdaae],[0xc2d8ed,0xf4ffff,0x96a5b9]][zone]
 box(0,-.42,0,1010,1,1410,zone===2?0xc4d1df:0x627858)
 for(let a=-5;a<=5;a++)box(a*100,.12,0,20,.15,1420,0x35404c)
 for(let b=-7;b<=7;b++)box(0,.15,b*100,1020,.14,20,0x35404c)
 for(let a=-5;a<5;a++)for(let b=-7;b<7;b++){
 let x=a*100+50,z=b*100+50
 if(r()<.12)continue
 box(x,.42,z,80,.8,80,0x929da4)
 let core=Math.max(0,1-Math.hypot(x,z)/435)
 for(let k=0;k<2;k++){
 let X=x+20*(2*k-1),Z=z+r()*12-6,W=25+r()*10,D=32+r()*28,H=16+r()*53+core*r()*195
 blocks.push([X,H/2+.8,Z,W,H,D,palette[Math.floor(r()*3)]])
 bounds.push([X,Z,W/2,D/2,H+13])
 box(X,H+1,Z,W+1.2,1.5,D+1,0x96a2a8)
 box(X+3,H+3,Z,10,4,11,0x47545e)
 if(H>105){box(X,H+9,Z,1.3,17,1.3,0x555b61);lights.push([X,H+18,Z,2,2,2,0xff3322])}
 for(let j=0;j<4;j++)lights.push([X-6+j*4,H*.66,Z+D*.5+.16,2.5,2,.35,0xffdfa1])
 }
 }
 const geo=new T.BoxGeometry(),matrix=new T.Matrix4(),color=new T.Color()
 function batch(items,mat){
 let m=new T.InstancedMesh(geo,mat,items.length)
 items.forEach(([x,y,z,w,h,d,col],i)=>{m.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));m.setColorAt(i,color.set(col))})
 group.add(m);return m}
 let base=batch(streets.filter(a=>a[1]<1),new T.MeshLambertMaterial())
 let roofs=batch(streets.filter(a=>a[1]>=1),base.material)
 batch(blocks,new T.MeshLambertMaterial({map:tex}))
 let windows=batch(lights,new T.MeshBasicMaterial())
 let cars=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),220);group.add(cars);cars.frustumCulled=false
 const traffic=Array.from({length:110},(_,i)=>{
 let cross=i%2,dir=r()<.5?1:-1,line=(Math.floor(r()*(cross?15:11))-(cross?7:5))*100+dir*4
 cars.setColorAt(i*2,color.set([0xffb039,0x44b4d4,0xeeeeea,0xda3f26][i%4]))
 cars.setColorAt(i*2+1,color.set(0xfff2aa))
 return {cross,dir,line,phase:r(),speed:11+r()*12}
 })
 function update(pos,time,night,low,reduced=false){
 let dist=Math.hypot(pos.x-cityX,pos.z-cityZ)
 group.visible=dist<(reduced?1950:low?2450:4700);roofs.visible=!low||dist<930;windows.visible=night>.25&&(!low||dist<1300)
 cars.visible=dist<(reduced?940:low?1450:2350)
 if(!cars.visible)return
 traffic.forEach(({cross,dir,line,phase,speed},i)=>{
 let len=cross?990:1390,u=dir*((phase*len+time*speed)%len-len/2),x=cross?u:line,z=cross?line:u
 cars.setMatrixAt(i*2,matrix.makeScale(cross?6:3,2,cross?3:6).setPosition(x,1.3,z))
 cars.setMatrixAt(i*2+1,matrix.makeScale(cross?.5:2.8,.8,cross?2.8:.5).setPosition(x+cross*dir*3,1.5,z+(1-cross)*dir*3))
 });cars.instanceMatrix.needsUpdate=true
 }
 function collision(p){
 let x=p.x-cityX,z=p.z-cityZ
 return p.y<300&&Math.abs(x)<510&&Math.abs(z)<710&&bounds.some(([a,b,w,d,h])=>p.y<h+3&&Math.abs(x-a)<w+3&&Math.abs(z-b)<d+3)}
 return {update,collision,dispose(){scene.remove(group);group.children.forEach(m=>{m.dispose();m.material.dispose()});tex.dispose();geo.dispose()}}
}
