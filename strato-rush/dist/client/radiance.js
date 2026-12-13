import * as T from './three.module.min.js'

// Terrain height and diffuse reflectance. Share the same world-space field between
// ocean reflection rays and the progressive indirect lighting pass.
const N=433
export function bakeField(data,area,tiles,x,z){
 const write=(i,h,r,g,b)=>{
  data[4*i]=T.DataUtils.toHalfFloat(h)
  data[4*i+1]=T.DataUtils.toHalfFloat(r)
  data[4*i+2]=T.DataUtils.toHalfFloat(g)
  data[4*i+3]=T.DataUtils.toHalfFloat(b)
 }
 if(area){
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)write(j*N+i,area.ground(i*37.5-8100,j*37.5-8100),.25,.28,.19)
  return
 }
 data.fill(0)
 for(const tile of tiles.values()){
  const col=Math.round((tile.position.x-x)/1800)+4,row=Math.round((tile.position.z-z)/1800)+4
  if(col<0||col>8||row<0||row>8)continue
  const {position:p,color:c}=tile.geometry.attributes
  const n=Math.sqrt(p.count)-1
  for(let j=0;j<=48;j++)for(let i=0;i<=48;i++){
   const src=Math.round(j*n/48)*(n+1)+Math.round(i*n/48)
   write((row*48+j)*N+col*48+i,p.getY(src),c.getX(src),c.getY(src),c.getZ(src))
  }
 }
}
export const lighting={
 terrainField:{value:null},boundsXZ:{value:new T.Vector2()},traceLevel:{value:0},
 irradianceMap:{value:null},solarDir:{value:new T.Vector3()},sunPower:{value:1}
}
export const fieldGLSL=`
uniform sampler2D terrainField;
uniform vec2 boundsXZ;
uniform float traceLevel,sunPower;
uniform vec3 solarDir;
vec2 fieldUV(vec2 p){return (p-boundsXZ)/16200.+.5;}
vec4 groundAt(vec2 p){
 vec2 uv=fieldUV(p);
 if(any(greaterThan(abs(uv-.5),vec2(.5))))return vec4(-40.,0.,0.,0.);
 return textureLod(terrainField,(uv*432.+.5)/433.,0.);
}
vec3 terrainNormal(vec2 p){
 vec2 d=vec2(37.5,0.);
 return normalize(vec3(groundAt(p-d).r-groundAt(p+d).r,75.,groundAt(p-d.yx).r-groundAt(p+d.yx).r));
}
float castTerrain(vec3 origin,vec3 dir){
 float t=33.,last=0.;
 for(int i=0;i<26;i++){
  vec3 q=origin+dir*t;
  if(q.y>3700.)return -1.;
  float gap=q.y-groundAt(q.xz).r;
  if(gap<0.){
   float a=last,b=t;
   for(int j=0;j<4;j++){
    float m=.5*(a+b);vec3 s=origin+dir*m;
    if(s.y<groundAt(s.xz).r)b=m;else a=m;
   }
   return b;
  }
  last=t;
  t+=max(36.+t*.11,min(600.,gap*.62));
 }
 return -1.;
}
`
export function radiance(renderer){
 const data=new Uint16Array(N*N*4)
 const field=new T.DataTexture(data,N,N,T.RGBAFormat,T.HalfFloatType)
 field.minFilter=field.magFilter=T.LinearFilter
 lighting.terrainField.value=field
 const maps=[0,1].map(()=>new T.WebGLRenderTarget(320,320,{depthBuffer:false}))
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={...lighting,previous:{value:null},iteration:{value:0},albedo:{value:field},survey:{value:false}}
 const mat=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
 vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:fieldGLSL+`
 uniform sampler2D previous,albedo;
 uniform float iteration;
 uniform bool survey;
 vec3 diffuse(vec2 p){
  if(groundAt(p).r<0.)return vec3(.025,.15,.19);
  vec2 uv=fieldUV(p);
  return survey?textureLod(albedo,vec2(uv.x,1.-uv.y),1.).rgb:groundAt(p).gba;
 }
 vec3 bounce(vec3 n,vec2 xi){
  float a=6.2831853*xi.x;
  vec3 t=normalize(cross(n,vec3(0.,0.,1.)));
  return (t*cos(a)+cross(n,t)*sin(a))*sqrt(xi.y)+n*sqrt(1.-xi.y);
 }
 void main(){
  vec2 uv=gl_FragCoord.xy/320.;
  vec2 xz=(uv-.5)*16200.+boundsXZ;
  vec3 p=vec3(xz.x,groundAt(xz).r,xz.y);
  vec3 n=terrainNormal(xz);
  float shadow=castTerrain(p+n*9.,solarDir)>0.?0.:1.;
  vec3 energy=vec3(1.),light=vec3(0.);
  vec2 seed=fract(gl_FragCoord.xy*vec2(.7548777,.5698403)+gl_FragCoord.yx*vec2(.32821,.47391));
  for(int i=0;i<2;i++){
   vec2 xi=fract(seed+iteration*vec2(.7548777,.5698403)+float(i)*vec2(.331,.798));
   vec3 dir=bounce(n,xi);
   p+=n*9.;
   float hit=castTerrain(p,dir);
   if(hit<0.){light+=energy*vec3(.72,.83,1.)*(.72+.28*max(dir.y,0.));break;}
   p+=dir*hit;n=terrainNormal(p.xz);
   energy*=clamp(diffuse(p.xz),vec3(.035),vec3(.84));
   float sun=max(0.,dot(n,solarDir));
   if(sun>0.&&castTerrain(p+n*9.,solarDir)<0.)light+=energy*sun*sunPower;
   if(traceLevel<2.||i==1){light+=energy*.35;break;}
  }
  vec4 sampleLight=vec4(light,shadow);
  if(iteration>0.)sampleLight=mix(texture2D(previous,uv),sampleLight,1./(iteration+1.));
  gl_FragColor=sampleLight;
 }`})
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 let key='',index=0,samples=0,frame=0,lastSun=new T.Vector3(),lastMode=-1
 return (area,tiles,cx,cz,zone,revision,mode,sun)=>{
  const x=area?0:cx*1800,z=area?0:cz*1800
  const next=[x,z,zone,area?'ZA':revision].join('/')
  const changed=next!==key
  if(changed&&(area||!key||frame%10===0||zone!==Number(key.split('/')[2])||lighting.boundsXZ.value.x!==x||lighting.boundsXZ.value.y!==z)){
   key=next;lighting.boundsXZ.value.set(x,z)
   bakeField(data,area,tiles,x,z);field.needsUpdate=true
   u.survey.value=!!area;u.albedo.value=area?.albedo||field;samples=0
  }
  frame++
  lighting.solarDir.value.copy(sun.position).normalize()
  lighting.sunPower.value=sun.intensity*.55
  lighting.traceLevel.value=mode
  if(mode!==lastMode||lastSun.distanceTo(lighting.solarDir.value)>.065){
   samples=0;lastSun.copy(lighting.solarDir.value);lastMode=mode
  }
  if(!mode||samples>=(mode===2?48:12))return
  u.previous.value=maps[index].texture;u.iteration.value=samples++
  index=1-index
  renderer.setRenderTarget(maps[index]);renderer.render(scene,camera);renderer.setRenderTarget(null)
  lighting.irradianceMap.value=maps[index].texture
 }
}
