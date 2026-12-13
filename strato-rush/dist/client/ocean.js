import * as T from './three.module.min.js'
import {fieldGLSL,lighting} from './radiance.js'

// Wave phases are anchored to the world. The grid merely redistributes vertices
// toward the viewer, and fades displacement before the spacing becomes too wide.
export function ocean(grain){
 const grid=new T.PlaneGeometry(2,2,256,256).rotateX(-Math.PI/2)
 const mat=new T.ShaderMaterial({uniforms:{...lighting,time:{value:0},fog:{value:0},chop:{value:1},grain:{value:grain}},
 vertexShader:`
 varying vec3 v;
 varying vec3 swellNormal;
 varying float crest;
 uniform float time,chop;
 void swell(vec2 dir,float k,float amp,inout vec3 p,inout vec2 slope){
  float phase=k*dot(v.xz,dir)-sqrt(9.81*k)*time;
  float h=amp*sin(phase);
  p.y+=h;p.xz+=dir*amp*.48*cos(phase);
  slope+=dir*(amp*k*cos(phase));
  crest+=h;
 }
 void main(){
  vec2 q=position.xz;
  float r=max(abs(q.x),abs(q.y));
  vec2 xz=q*(630.+15500.*r*r*r);
  v=vec3(xz.x,0.,xz.y)+modelMatrix[3].xyz;
  float a=chop*(1.-smoothstep(280.,1250.,length(xz)));
  vec2 slope=vec2(0.);vec3 p=v;crest=0.;
  swell(vec2(.8,.6),.059,.71*a,p,slope);
  swell(vec2(-.28,.96),.104,.34*a,p,slope);
  swell(vec2(.96,-.28),.185,.21*a*(1.-smoothstep(140.,600.,length(xz))),p,slope);
  v=p;swellNormal=vec3(-slope.x,1.,-slope.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
 }`,
 fragmentShader:fieldGLSL+`
 uniform sampler2D grain;
 uniform float time,fog,chop;
 varying vec3 v;
 varying vec3 swellNormal;
 varying float crest;
 float hashSea(vec2 cell){
  vec3 p=fract(cell.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
 }
 float drift(vec2 p){
  vec2 id=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hashSea(id),hashSea(id+vec2(1.,0.)),f.x),mix(hashSea(id+vec2(0.,1.)),hashSea(id+1.),f.x),f.y)-.5;
 }
 void main(){
  vec3 d=normalize(v-cameraPosition);
  float distanceToEye=length(v-cameraPosition);
  vec2 xz=v.xz;
  vec2 flow=vec2(.006,-.009)*time;
  float a=texture2D(grain,xz*vec2(.002,.008)+flow).r;
  float b=texture2D(grain,xz.yx*vec2(.007,.015)-flow*.73+a*.025).r;
  float fine=texture2D(grain,xz*vec2(.041,.065)+flow*1.76).r;
  vec2 ripples=(vec2(a,b)-.79)*.4+(fine-.79)*vec2(.21,-.17);
  // Reconstruct the swell slope per fragment beyond the fine displacement grid.
  // Filter the shorter frequencies by their screen footprint at grazing angles.
  float footprint=max(length(dFdx(xz)),length(dFdy(xz)));
  float warp=texture2D(grain,xz*.00041+flow*.17).r-.79;
  vec2 advect=xz-vec2(3.1,1.2)*time;
  float bend=drift(advect/158.)*3.6+drift(advect/58.)*1.65;
  float gust=drift(advect.yx/91.)*2.9+drift(advect/32.)*1.12;
  vec3 phase=vec3(dot(xz,vec2(.8,.6)),dot(xz,vec2(-.28,.96)),dot(xz,vec2(.96,-.28)))*vec3(.059,.104,.185)
    -time*sqrt(9.81*vec3(.059,.104,.185))+warp*vec3(5.,8.,11.)+vec3(bend,1.76*gust+.72*bend,bend*2.3-gust);
  vec3 weight=1.-smoothstep(vec3(21.,12.,6.),vec3(66.,38.,19.),vec3(footprint));
  vec3 slope=cos(phase)*weight*vec3(.055,.05,.047);
  vec2 oceanSlope=vec2(.8,.6)*slope.x+vec2(-.28,.96)*slope.y+vec2(.96,-.28)*slope.z;
  float waveHeight=dot(sin(phase)*weight,vec3(.49,.24,.19))*chop;
  float farWave=smoothstep(110.,670.,length(xz-cameraPosition.xz));
  vec2 surfaceSlope=mix(swellNormal.xz,-oceanSlope*chop,farWave);
  vec3 n=normalize(vec3(surfaceSlope.x,1.,surfaceSlope.y)+vec3(ripples.x,0.,ripples.y)*chop);
  float wave=mix(crest,waveHeight,farWave)*(.92+.26*drift(advect/75.));
  vec3 ray=reflect(d,n);
  float facing=clamp(dot(-d,n),0.,1.);
  float fresnel=.022+.978*pow(1.-facing,5.);
  float bed=groundAt(xz).r;
  float depth=max(0.,v.y-bed);
  float shallows=exp(-depth*.105);
  vec3 absorption=exp(-vec3(.48,.105,.073)*min(45.,depth)/max(.5,facing));
  vec3 water=mix(vec3(.012,.205,.295),vec3(.035,.56,.57),shallows*.68+a*.16);
  // Single scattering in the wave volume with spectral attenuation and forward phase.
  float forward=pow(max(0.,dot(d,solarDir)),5.);
  float thin=smoothstep(-.28,1.35,wave);
  vec3 scatter=vec3(.034,.51,.42)*(1.-absorption)*(.09+.79*thin)*(.49+forward)*sunPower;
  water*=.96+.105*wave+.43*warp+.055*gust;
  water+=scatter+absorption*vec3(.25,.17,.08);
  vec3 reflected=mix(vec3(.71,.83,.91),vec3(.10,.39,.65),smoothstep(0.,.74,ray.y));
  if(traceLevel>0.&&ray.y>0.&&ray.y<.77&&distanceToEye<6200.){
   float t=castTerrain(v+vec3(0.,3.,0.),ray);
   if(t>0.){
    vec2 hit=xz+ray.xz*t;
    vec3 stone=vec3(.19,.235,.17)*(.64+max(dot(terrainNormal(hit),solarDir),0.)*sunPower);
    reflected=mix(reflected,stone,(1.-smoothstep(1200.,6200.,distanceToEye+t))*(1.-smoothstep(.58,.77,ray.y))*smoothstep(0.,.04,ray.y));
   }
  }
  float shine=max(dot(ray,solarDir),0.);
  vec3 c=mix(water,reflected,fresnel);
  c+=vec3(1.,.88,.65)*sunPower*(.15*pow(shine,32.)+.86*pow(shine,480.));
  float foam=smoothstep(.96,1.43,wave+(b-.8)*2.+warp*.6)+(1.-smoothstep(.01,1.8,depth))*smoothstep(.72,.97,a+.3*(fine-.8));
  c=mix(c,vec3(.87,.95,.97),clamp(foam,0.,.92)*(1.-smoothstep(1200.,4200.,distanceToEye)));
  float haze=distanceToEye*fog;
  gl_FragColor=vec4(mix(c,vec3(.68,.84,.92),1.-exp(-haze*haze)),1.);
 }`})
 const sea=new T.Mesh(grid,mat)
 sea.frustumCulled=false
 return sea
}
