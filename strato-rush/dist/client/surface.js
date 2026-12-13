import {lighting} from './radiance.js'
import * as T from './three.module.min.js'

// A common perimeter at every LOD keeps neighbouring tiles watertight.
export function gridIndex(n,k){
 const ids=[],row=n+1
 for(let z=0;z<n;z+=k)for(let x=0;x<n;x+=k){
  const a=z*row+x,b=a+k,c=a+row*k,d=c+k
  if(k===1||(x&&z&&x+k<n&&z+k<n)){ids.push(a,c,b,b,c,d);continue}
  const ring=[a]
  if(!x)for(let j=1;j<k;j++)ring.push(a+row*j)
  ring.push(c)
  if(z+k===n)for(let j=1;j<k;j++)ring.push(c+j)
  ring.push(d)
  if(x+k===n)for(let j=1;j<k;j++)ring.push(d-row*j)
  ring.push(b)
  if(!z)for(let j=1;j<k;j++)ring.push(b-j)
  for(let j=0;j<ring.length;j++)ids.push(a+(row+1)*k/2,ring[j],ring[(j+1)%ring.length])
 }
 return new T.Uint16BufferAttribute(ids,1)
}

// Subdivide a DEM without moving surveyed vertices. Bound cubic corrections
// on dramatic transitions and keep low-gradient areas and runway flats level.
export function refine(grid){
 const result=new Float32Array(1025**2)
 function midpoint(a,b,c,d){
  const correction=Math.max(-2.2,Math.min(2.2,(b+c-a-d)/16))
  return (b+c)*.5+correction*Math.min(1,Math.abs(b-c)*.16)
 }
 for(let j=0;j<=512;j++){
  const inRow=j*513,outRow=j*2050
  for(let i=0;i<=512;i++){
   const a=inRow+i,k=outRow+2*i
   result[k]=grid[a]
   if(i<512)result[k+1]=midpoint(grid[a-(i?1:0)],grid[a],grid[a+1],grid[a+(i<511?2:1)])
  }
 }
 for(let j=0;j<512;j++)for(let i=0;i<=1024;i++){
  const k=j*2050+i
  result[k+1025]=midpoint(result[k-(j?2050:0)],result[k],result[k+2050],result[k+(j<511?4100:2050)])
 }
 return result
}

// A periodic height field with ridges and granular detail, shared across worlds.
let surfaceMap,biomes
function generateStone(){
 const n=512,field=new Float32Array(n*n)
 let seed=1349
 for(let period=64;period>=1;period/=2){
  const row=n/period,values=new Float32Array(row*row)
  for(let i=0;i<values.length;i++)values[i]=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let z=0;z<n;z++){
   const k=Math.floor(z/period)*row,l=(k+row)%values.length
   let v=z%period/period;v*=v*(3-2*v)
   for(let x=0;x<n;x++){
    const i=Math.floor(x/period),j=(i+1)%row
    let u=x%period/period;u*=u*(3-2*u)
    const h=(values[i+k]*(1-u)+values[j+k]*u)*(1-v)+(values[i+l]*(1-u)+values[j+l]*u)*v
    field[z*n+x]+=(1-Math.abs(2*h-1))*(period===1?.15:.105+period*.0017)
   }
  }
 }
 const data=new Uint8Array(n*n)
 for(let k=0;k<data.length;k++)data[k]=Math.min(255,Math.max(0,(field[k]-.24)*410))
 const map=new T.DataTexture(data,n,n,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=4;map.needsUpdate=true
 return map
}
export function terrainMaterial(map=null){
 const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.94,metalness:0})
 surfaceMap??=generateStone()
 if(!biomes&&typeof document!=='undefined'){
  biomes=new T.TextureLoader().load('./biomes.png')
  biomes.wrapS=biomes.wrapT=T.RepeatWrapping
  biomes.anisotropy=8
 }
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,lighting)
  shader.uniforms.biomes={value:biomes||surfaceMap}
  shader.uniforms.strata={value:surfaceMap}
  shader.vertexShader='varying vec3 landPos; varying float hillside;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   landPos=position+modelMatrix[3].xyz;
   hillside=1.-abs(objectNormal.y);
  `)
  shader.fragmentShader='varying vec3 landPos; varying float hillside; uniform sampler2D strata,biomes,irradianceMap; uniform vec2 boundsXZ; uniform float traceLevel;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    // No submerged polygons competing for depth with the ocean.
    if(landPos.y < -2.15)discard;
    float cliff=smoothstep(.045,.42,hillside);
    float nearLand=1.-smoothstep(700.,4500.,length(vViewPosition));
    vec2 groundUV=landPos.xz+vec2(.37,-.46)*landPos.y;
    float patches=texture2D(strata,landPos.xz*.00112).r;
    float grit=texture2D(strata,groundUV*.0073).r;
    float ledges=texture2D(strata,vec2((landPos.x+landPos.z)*.0037,landPos.y*.025+patches*.13)).r;
    float outcrop=texture2D(strata,vec2((landPos.x-landPos.z)*.0029+patches*.17,landPos.y*.0015)).r;
    float fissure=smoothstep(.26,.72,outcrop*.68+ledges*.32);
    float relief=mix(grit,grit*.3+ledges*.25+fissure*.45,cliff);
    float range=1.-smoothstep(3600.,9900.,length(vViewPosition));
    vec3 coverDetail=texture2D(biomes,(groundUV+patches*8.)/83.).rgb;
    float fracture=texture2D(biomes,vec2(landPos.x*.71+landPos.z*.47,landPos.y+.19*landPos.z)/112.).r;
    float shore=1.-smoothstep(2.,16.,landPos.y);
    float micro=mix(mix(coverDetail.g,coverDetail.b,shore),fracture,cliff);
    relief+=(micro-.5)*.53;
    diffuseColor.rgb*=1.+(micro-.5)*(.54+.28*cliff)*nearLand;
    float varied=(patches-.5)*.35+(relief-.5)*(.42*nearLand+1.18*cliff*range);
    varied+=(fissure-.5)*range*(.13+.32*cliff);
    diffuseColor.rgb*=max(.55,1.+varied);
    diffuseColor.rgb*=mix(vec3(.965,.989,1.03),vec3(1.06,1.018,.948),patches);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 gx=dFdx(-vViewPosition),gy=dFdy(-vViewPosition);
    vec3 tx=cross(gy,normal),ty=cross(normal,gx);
    float det=dot(gx,tx);
    vec3 slope=dFdx(relief)*tx+dFdy(relief)*ty;
    normal=normalize(normal-(.26*nearLand+2.9*cliff*range)*sign(det)*slope/max(abs(det),.0001));
   `).replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    if(traceLevel>0.){
     vec2 probeUV=(landPos.xz-boundsXZ)/16200.+.5;
     vec4 probe=texture2D(irradianceMap,probeUV);
     reflectedLight.indirectDiffuse*=.32+.88*probe.rgb;
     reflectedLight.directDiffuse*=.18+.82*probe.a;
     reflectedLight.directSpecular*=probe.a;
    }
   `)
 }
 return mat
}
