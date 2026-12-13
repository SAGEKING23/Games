import * as T from './three.module.min.js'
import {airfieldHeight} from './airport.js'
import {grade} from './city.js'
const {abs,max,min,floor,sin,cos}=Math,clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t
let seed=91,size=1800,zone=0
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
let noise=new Float32Array(65536).map(rand)
function n(x,y){let a=floor(x),b=floor(y),u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v);let i=a+b*257;return mix(mix(noise[i&65535],noise[i+1&65535],u),mix(noise[i+257&65535],noise[i+258&65535],u),v)}
const route=(z)=>450*sin(z*.0013+zone)*sin(z*.00082)
function land(x,z){
let u=x/1460+zone*13,v=z/1460,a=n(u,v),r=0,d=.55
for(let k=0;k<6;k++){r+=d*(1-abs(2*n(u+11,v)-1));d*=.49;[u,v]=[u*1.7+v*1.16,v*1.7-u*1.16]}
let dist=abs(x-route(z)),channel=clamp((dist-180)/1150)
let base=grade(x,z,airfieldHeight(x,z,(a*.82+r*.91-.66)*1550*(zone==2?1.3:1)- (1-channel)*1250+45*(n(x/110,z/110)-.5)))
let terrain=grade(x,z+5400,airfieldHeight(x,z+5400,base))
if(z<0&&z>-3400)terrain=Math.min(terrain,Math.max(-15,(Math.abs(x)-245)*1.55))
if(z<-2100&&z>-6000)terrain=Math.min(terrain,Math.max(-12,(abs(x+1050)-95)*1.8))
return terrain
}
function tile(X,Z,stride){
const steps=48/stride,row=steps+1
let g=new T.PlaneGeometry(size,size,steps,steps);g.rotateX(-Math.PI/2);let p=g.attributes.position,colors=new Float32Array(p.count*3),c=new T.Color()
for(let i=0;i<p.count;i++){let x=X*size+p.getX(i),z=Z*size+p.getZ(i),y=land(x,z);if(i%row===0||i%row===steps||i<row||i>=row*steps){
let edge=i%row===0||i%row===steps,t=(edge?floor(i/row):i%row)*stride%4/4,a=t*150,b=150-a
y=edge?mix(land(x,z-a),land(x,z+b),t):mix(land(x-a,z),land(x+b,z),t)
}p.setY(i,y);g.attributes.uv.setXY(i,(x+y*.44)/245,(z-y*.6)/245)}
g.computeVertexNormals()
const meadow=new T.Color(zone==1?0xeab061:0x95ae45),stone=new T.Color(zone==1?0x873f2c:0x535760),shore=new T.Color(0xe6ce93),snow=new T.Color(0xedf7ff)
for(let i=0;i<p.count;i++){let y=p.getY(i),x=p.getX(i)+X*size,z=p.getZ(i)+Z*size,f=n(x/67,z/67)*.35+n(x/320,z/320)*.65,slope=g.attributes.normal.getY(i)
c.set(zone==1?0xad542f:zone==2?0x29484b:0x205537).lerp(meadow,f*f).lerp(stone,clamp((.91-slope)*4+f*.48))
if(y>19&&slope<.81)c.multiplyScalar(.72+.28*n(x/90+y/15,z/71)+.2*n(x/27,z/36))
if(y<18&&slope>.72)c.lerp(shore,clamp((18-y)/16))
if(abs(x)<317&&((z>220&&z<2430)||(z+5400>220&&z+5400<2430))&&y>5)c.set(zone===2?0xd4dfe1:zone===1?0xaf8048:0x708844).multiplyScalar(.76+f*.54+.06*cos(x*.12))
c.lerp(snow,clamp((y+170*f-(zone==2?350:940))/90)*clamp(slope*2-.4));c.multiplyScalar(.55+.65*n(x/780,z/780));c.toArray(colors,i*3)}

return {position:p.array,normal:g.attributes.normal.array,uv:g.attributes.uv.array,color:colors}}
export function build(X,Z,world,stride=1){zone=world;return tile(X,Z,stride)}

export function heightAt(x,z,world){zone=world;return land(x,z)}
