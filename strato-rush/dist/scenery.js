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
 let u=sky.material.uniforms;Object.assign(u,{baseMSL:{value:0},field:{value:tex},drift:{value:0},driftZ:{value:0},cover:{value:0},quality:{value:0}})
 sky.material.fragmentShader=sky.material.fragmentShader.replace('void main()',`
 uniform highp sampler3D field;
 uniform float drift,driftZ,cover,quality,baseMSL;
 float transmittance=1.;
 float density(vec3 p){
 float y=p.y-baseMSL;
 float h=(y-1210.+cover*610.)/(1100.+cover*650.);
 if(h<=0.||h>=1.)return 0.;
 vec3 q=(p+vec3(drift+h*260.,0.,driftZ))*.000016;
 float n=texture(field,q).r*.55+texture(field,q*2.21).r*.27+texture(field,q*5.8).r*.13+texture(field,q*13.).r*.05;
 float shape=smoothstep(0.,.16,h)*(1.-smoothstep(.51,1.,h));
 return shape*smoothstep(.63-.39*cover,.84-.36*cover,n-(1.-shape)*.16);
 }
 vec3 clouds(vec3 d,vec3 bg){
 float base=baseMSL+1210.-cover*610.,depth=1100.+cover*650.;
 float dy=abs(d.y)<.001?.001:d.y;
 float a=(base-cameraPosition.y)/dy,b=(base+depth-cameraPosition.y)/dy;
 float lo=max(0.,min(a,b)),hi=min(14000.,max(a,b));if(hi<=lo)return bg;
 vec4 sum=vec4(0.);
 vec3 lightDir=normalize(vec3(-.65,.43,-1.));
 float rim=pow(max(dot(d,lightDir),0.),8.);
 for(int i=0;i<36;i++){
 if(float(i)>=quality||sum.a>.985)break;
 float u=(float(i)+.5)/quality;
 float t=mix(lo,hi,u*(.58+.42*u));
 float stride=(hi-lo)*(.58+.84*u)/quality;
 vec3 p=cameraPosition+d*t;
 float f=density(p);
 if(f>.008){
 float shade=density(p+lightDir*155.)*1.55;
 if(quality>12.)shade+=density(p+lightDir*410.)*1.15;
 if(quality>24.)shade+=density(p+lightDir*830.)*.72;
 float direct=exp(-shade);
 float h=clamp((p.y-base)/depth,0.,1.);
 float scatter=clamp(.55+.45*h+.26*(1.-f)-.13*shade,0.,1.);
 vec3 ambient=mix(vec3(.26,.32,.43),vec3(.80,.87,.96),scatter);
 vec3 col=(ambient+vec3(1.,.95,.82)*direct*(.49+.42*rim))*(1.-.54*storm);
 float alpha=(1.-exp(-f*stride*(.006+.009*cover)))*(1.-sum.a);
 sum+=vec4(mix(col,bg,smoothstep(5800.,14000.,t)),1.)*alpha;
 }}
 transmittance=1.-sum.a;
 return bg*(1.-sum.a)+sum.rgb;
 }
 void main()`).replace('gl_FragColor=vec4(mix(c,vec3(.22,.31,.40),storm*.8),1.);','c=mix(c,vec3(.22,.31,.40),storm*.8);if(quality>0.)c=clouds(d,c);gl_FragColor=vec4(c,1.);')
 // Sample the same repeating volume at the aircraft for local visibility.
 function noise(x,y,z){
  const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z)
  x-=X;y-=Y;z-=Z
  let n=0
  for(let i=0;i<8;i++){
   const a=i&1,b=(i>>1)&1,c=i>>2
   const wrap=k=>(k%len+len)%len
   n+=data[wrap(X+a)+len*(wrap(Y+b)+len*wrap(Z+c))]*(a?x:1-x)*(b?y:1-y)*(c?z:1-z)
  }
  return n/255
 }
 return (dt,wind,wet,steps,pos,base,along=0)=>{
  u.drift.value-=dt*(6+wind);u.driftZ.value-=dt*(along+1.4);u.cover.value=wet;u.quality.value=steps;u.baseMSL.value=base
  const h=(pos.y-base-1210+wet*610)/(1100+wet*650)
  if(h<=0||h>=1)return 0
  const shape=T.MathUtils.smoothstep(h,0,.16)*(1-T.MathUtils.smoothstep(h,.51,1)),d=u.drift.value
  function sample(k){
   const f=k*.000016*len
   return noise((pos.x+d+h*260)*f-.5,pos.y*f-.5,(pos.z+u.driftZ.value)*f-.5)
  }
  const n=.55*sample(1)+.27*sample(2.21)+.13*sample(5.8)+.05*sample(13)
  return shape*T.MathUtils.smoothstep(n-(1-shape)*.16,.63-.39*wet,.84-.36*wet)
 }
}
