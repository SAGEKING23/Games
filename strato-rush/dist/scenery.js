import * as T from './three.module.min.js'
// One mesh per tile for vegetation and one for building facades and roofs.
export function landscape(){
 const fir=new T.ConeGeometry(1,1,5),block=new T.BoxGeometry(),mat=new T.MeshLambertMaterial(),obj=new T.Object3D(),color=new T.Color()
 function add(m,zone){
 const p=m.geometry.attributes.position,N=m.geometry.attributes.normal
 let rnd=12345+m.position.x*71+m.position.z*839,random=()=>((rnd=Math.imul(1664525,rnd)+1013904223>>>0)/4294967296)
 let lists=[[],[]]
 for(let i=0;i<p.count;i++){
 let y=p.getY(i),x=p.getX(i),z=p.getZ(i),s=N.getY(i)
 if(Math.abs(x+m.position.x)<345&&Math.abs(z+m.position.z+4080)<1170)continue
 if(Math.abs(x+m.position.x+1050)<555&&Math.abs(z+m.position.z+6750)<755)continue
 if(Math.abs(x+m.position.x+1050)<555&&Math.abs(z+m.position.z+1350)<755)continue
 if(Math.abs(x+m.position.x)<345&&Math.abs(z+m.position.z-1320)<1170)continue
 if(y<4||y>760||s<.64||zone===2&&y>360)continue
 if(y<145&&s>.89&&Math.sin((x+m.position.x)*.006)+Math.cos((z+m.position.z)*.005)>.55){
 let a=7+random()*12,b=9+random()*13,H=10+random()*35
 lists[1].push([x,y+H*.42,z,a,H,b,random()<.4?0xd2b389:0xe8ece6],[x,y+H*.93,z,a+1,2,b+1,random()<.5?0x96402a:0x415269])
 }else if(random()<(zone===1?.07:.68)){
 let H=12+random()*25
 lists[0].push([x,y+H*.37,z,H*.24,H,H*.24,random()<.48?0x214637:0x396437])}
 }
 lists.forEach((arr,j)=>{if(!arr.length)return;let batch=new T.InstancedMesh(j?block:fir,mat,arr.length)
 arr.forEach(([x,y,z,a,b,c,tint],i)=>{obj.position.set(x,y,z);obj.scale.set(a,b,c);obj.updateMatrix();batch.setMatrixAt(i,obj.matrix);batch.setColorAt(i,color.set(tint))})
 m.add(batch)})
 }
 return add
}
export function volume(sky){
 let len=48,data=new Uint8Array(len**3),seed=98
 for(let i=0;i<data.length;i++){seed=Math.imul(seed,1664525)+1013904223>>>0;data[i]=seed>>>24}
 let tex=new T.Data3DTexture(data,len,len,len);tex.format=T.RedFormat;tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 let u=sky.material.uniforms;Object.assign(u,{field:{value:tex},drift:{value:0},cover:{value:0},quality:{value:0}})
 sky.material.fragmentShader=sky.material.fragmentShader.replace('void main()',`
 uniform highp sampler3D field;
 uniform float drift,cover,quality;
 float density(vec3 p){
 vec3 q=(p+vec3(drift,0.,0.))*.000019;
 float a=texture(field,q).r*.58+texture(field,q*2.21).r*.26+texture(field,q*5.8).r*.11+texture(field,q*13.).r*.05;
 float edge=abs((p.y-1580.+cover*480.)/690.);
 return smoothstep(.58-.32*cover,.81-.26*cover,a-edge*edge*.39);
 }
 vec3 clouds(vec3 d,vec3 bg){
 float mid=1580.-cover*480.,dy=abs(d.y)<.001?.001:d.y;
 float a=(mid-690.-cameraPosition.y)/dy,b=(mid+690.-cameraPosition.y)/dy;
 float lo=max(0.,min(a,b)),hi=min(13000.,max(a,b));if(hi<=lo)return bg;
 float stride=(hi-lo)/quality;
 vec4 sum=vec4(0.);
 for(int i=0;i<32;i++){
 if(float(i)>=quality||sum.a>.985)break;
 float t=lo+(float(i)+.5)*stride;vec3 p=cameraPosition+d*t;
 float f=density(p);
 if(f>.01){
 float sun=clamp(.58+(f-density(p+vec3(-130.,170.,-80.)))*.9+(p.y-mid)*.0007,0.,1.);
 vec3 col=mix(vec3(.45,.56,.68),vec3(1.,.99,.95),sun)*(1.-.47*storm);
 float alpha=(1.-exp(-f*stride*.008))*(1.-sum.a);
 sum+=vec4(mix(col,bg,smoothstep(4800.,13000.,t)),1.)*alpha;
 }}
 return bg*(1.-sum.a)+sum.rgb;
 }
 void main()`).replace('gl_FragColor=vec4(mix(c,vec3(.22,.31,.40),storm*.8),1.);','c=mix(c,vec3(.22,.31,.40),storm*.8);if(quality>0.)c=clouds(d,c);gl_FragColor=vec4(c,1.);')
 return (dt,wind,wet,steps)=>{u.drift.value-=dt*(6+wind);u.cover.value=wet;u.quality.value=steps}
}
