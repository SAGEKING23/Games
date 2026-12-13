import * as T from './three.module.min.js'

// One indexed, vertex-coloured mesh per rigid object. Keep the transform root
// intact so scoring, AI, and targeting can continue to refer to it.
export function pack(root,lit=true){
 const positions=[],colors=[],normals=[],indices=[]
 for(const mesh of [...root.children]){
  if(!mesh.isMesh||mesh.material.transparent||mesh.children.length)continue
  mesh.updateMatrix()
  const geom=mesh.geometry.clone().applyMatrix4(mesh.matrix)
  const offset=positions.length/3,c=mesh.material.color
  positions.push(...geom.attributes.position.array)
  normals.push(...geom.attributes.normal.array)
  for(let i=0;i<geom.attributes.position.count;i++)colors.push(c.r,c.g,c.b)
  for(const i of geom.index.array)indices.push(i+offset)
  root.remove(mesh);geom.dispose();mesh.geometry.dispose();mesh.material.dispose()
 }
 const geometry=new T.BufferGeometry()
 for(const [key,arr] of [['position',positions],['normal',normals],['color',colors]])geometry.setAttribute(key,new T.Float32BufferAttribute(arr,3))
 geometry.setIndex(indices)
 const Material=lit?T.MeshLambertMaterial:T.MeshBasicMaterial
 const merged=new T.Mesh(geometry,new Material({vertexColors:true}))
 merged.matrixAutoUpdate=false
 root.add(merged)
 return merged
}

// One screen-space draw. The falling streaks use simulation time and wrap
// independently, so the CPU never has to rebuild a path or upload it.
export function precipitation(scene){
 const g=new T.BufferGeometry(),p=[]
 for(let i=0;i<250;i++){
  let u=(i*.61803399)%1,v=(i*.41421356)%1
  p.push(u,v,0,u,v,1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const uniforms={time:{value:0},gust:{value:0},strength:{value:0}}
 const m=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,transparent:true,
 vertexShader:`uniform float time,gust;
 void main(){
 float speed=.38+.5*fract(position.x*13.41);
 vec2 uv=fract(position.xy+vec2(time*gust*.018,-time)*speed);
 uv+=position.z*vec2(.00043*gust,-.024)*speed;
 gl_Position=vec4(uv*2.-1.,0.,1.);
 }`,
 fragmentShader:`uniform float strength;
 void main(){gl_FragColor=vec4(.86,.94,1.,strength);}`})
 const drops=new T.LineSegments(g,m);drops.frustumCulled=false;drops.renderOrder=100;scene.add(drops)
 return (time,storm,wind,scale)=>{
  drops.visible=storm>.2
  if(!drops.visible)return
  uniforms.time.value=time;uniforms.gust.value=wind;uniforms.strength.value=.29*Math.max(.55,scale)
  g.setDrawRange(0,Math.floor(245*storm*Math.min(1,scale))*2)
 }
}

// Ray-march the distant sky in a separate buffer. Project the current camera
// every frame so it follows rapid turns, without blurring nearby objects.
// A single current-frame buffer. Never reproject distant cloud pixels onto moving banks.
export function skyPass(renderer,sky,material){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false})
 const pass=new T.Scene(),dome=new T.Mesh(sky.geometry,material)
 pass.add(dome)
 const composite=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  uniforms:{clouds:{value:target.texture},extent:{value:new T.Vector2()},texel:{value:new T.Vector2()}},
  vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D clouds;
  uniform vec2 extent,texel;
  void main(){
   vec2 p=gl_FragCoord.xy/extent;
   vec3 c=texture2D(clouds,p).rgb;
   vec3 a=texture2D(clouds,p+vec2(texel.x,0.)).rgb;
   vec3 b=texture2D(clouds,p-vec2(texel.x,0.)).rgb;
   vec3 e=texture2D(clouds,p+vec2(0.,texel.y)).rgb;
   vec3 f=texture2D(clouds,p-vec2(0.,texel.y)).rgb;
   vec3 delta=c-(a+b+e+f)*.25;
   float edge=smoothstep(.08,.36,length(a-b)+length(e-f));
   gl_FragColor=vec4(c+clamp(delta*mix(-.65,.24,edge),vec3(-.065),vec3(.065)),1.);
  }`})
 return (camera,high,low)=>{
  const size=renderer.getDrawingBufferSize(composite.uniforms.extent.value)
  const scale=Math.min(high?.82:low?.56:.63,(high?1800:low?720:1120)/Math.max(size.x,size.y))
  target.setSize(Math.max(1,Math.round(size.x*scale)),Math.max(1,Math.round(size.y*scale)))
  composite.uniforms.texel.value.set(1/target.width,1/target.height)
  dome.position.copy(camera.position)
  renderer.setRenderTarget(target)
  renderer.render(pass,camera)
  renderer.setRenderTarget(null)
  sky.material=composite
 }
}

export function governor(){
 let slow=0,stable=0
 return (scale,fps)=>{
  slow=fps<53?slow+1:0;stable=fps>=58?stable+1:0
  if(fps<32||slow>=2){slow=0;return Math.max(.4,Math.round(scale*(fps<32?.69:.9)*20)/20)}
  if(stable>=4){stable=0;return Math.min(1.15,Math.round((scale+.05)*20)/20)}
  return scale
 }
}

export function meter(){
 let samples=[],cpu=0,calls=0,tris=0,period=0
 function clear(){samples=[];cpu=calls=tris=period=0}
 function add(dt,work,stats){
  samples.push(dt);period+=dt;cpu+=work;calls+=stats.calls;tris+=stats.triangles
  if(period<1)return null
  const n=samples.length
  samples.sort((a,b)=>a-b)
  const report={fps:n/period,frame:period*1000/n,slow:samples[Math.ceil(n*.95)-1]*1000,work:cpu/n,calls:Math.round(calls/n),triangles:Math.round(tris/n)}
  clear();return report
 }
 return {clear,add}
}
export function gpuMeter(gl){
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 let pending=null,active=false,ms=null
 return {
  begin(enabled){
   if(!ext)return
   if(pending){
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){gl.deleteQuery(pending);pending=null;ms=null;return}
    if(!gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE))return
    ms=gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6
    gl.deleteQuery(pending);pending=null
   }
   if(enabled){pending=gl.createQuery();if(pending){gl.beginQuery(ext.TIME_ELAPSED_EXT,pending);active=true}}
  },
  end(){if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);active=false}
   return !ext?'GPU timing unavailable':ms===null?'GPU pending':ms.toFixed(1)+' ms GPU'}
 }
}
