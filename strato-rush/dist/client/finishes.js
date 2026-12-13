import * as T from './three.module.min.js'

// Allocate most of the paint sheet to the largest source images. Keep the same
// layout at both resolutions so switching quality preserves the paint pattern.
export function layout(images,size){
 const slots=[]
 function divide(list,x,y,w,h){
  if(list.length===1){
   const pad=Math.min(12,Math.floor(Math.min(w,h)*.08))
   slots.push({index:list[0].index,x:x+pad,y:y+pad,w:w-pad*2,h:h-pad*2,pad})
   return
  }
  const total=list.reduce((sum,v)=>sum+v.area,0)
  let mid=1,a=list[0].area
  while(mid<list.length-1&&Math.abs(total/2-a-list[mid].area)<Math.abs(total/2-a))a+=list[mid++].area
  const cut=Math.round((w>=h?w:h)*a/total)
  if(w>=h){
   divide(list.slice(0,mid),x,y,cut,h)
   divide(list.slice(mid),x+cut,y,w-cut,h)
  }else{
   divide(list.slice(0,mid),x,y,w,cut)
   divide(list.slice(mid),x,y+cut,w,h-cut)
  }
 }
 if(images.length)divide(images.map(({width,height},index)=>({area:Math.max(128**2,width*height),index})).sort((a,b)=>b.area-a.area),0,0,size,size)
 return slots
}

function applyFinish(c,w,h,seed,scale){
 let state=seed+23
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 c.save()
 c.beginPath();c.rect(0,0,w,h);c.clip()
 c.globalCompositeOperation='source-atop'
 // Short, staggered access seams with paired highlights and flush fasteners.
 const pitch=scale*156
 for(let y=pitch*.4;y<h;y+=pitch*(.75+random())){
  for(let x=-random()*pitch;x<w;){
   const width=pitch*(.75+random()*1.6)
   if(random()>.28){
    c.fillStyle='rgba(17,26,36,.18)'
    c.fillRect(x,y,width,scale)
    c.fillStyle='rgba(255,248,218,.11)'
    c.fillRect(x,y+scale,width,scale)
    for(let t=x+5*scale;t<x+width-2*scale;t+=17*scale){
     c.fillStyle='rgba(0,8,16,.30)';c.fillRect(t,y+4*scale,2*scale,2*scale)
     c.fillStyle='rgba(255,255,255,.21)';c.fillRect(t,y+6*scale,2*scale,scale)
    }
   }
   x+=width
  }
 }
 for(let j=0;j<Math.min(10000,w*h/500);j++){
  c.fillStyle=random()>.5?'rgba(255,255,255,.06)':'rgba(0,0,0,.08)'
  c.fillRect(random()*w,random()*h,scale*(1+random()**4*17),scale*.78)
 }
 c.restore()
}

export function aircraftFinish(group,id,renderer){
 const materials=[...new Set(group.children.map(m=>m.material))].filter(m=>m.map)
 const images=materials.map(m=>m.map.image)
 const rects=images.map(()=>new T.Vector4())
 let sheet
 for(const [i,m] of materials.entries()){
  const rig=m.onBeforeCompile,prior=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>prior+'-paint-sheet'
  m.onBeforeCompile=(shader,renderer)=>{
   rig.call(m,shader,renderer)
   shader.uniforms.paintRect={value:rects[i]}
   shader.fragmentShader='uniform vec4 paintRect;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 paintUV=paintRect.xy+fract(vMapUv)*paintRect.zw;
    vec2 dx=dFdx(vMapUv)*paintRect.zw,dy=dFdy(vMapUv)*paintRect.zw;
    vec2 px=1./vec2(textureSize(map,0));
    float footprint=max(length(dx/px),length(dy/px));
    float limit=min(1.,9./max(footprint,.001));
    vec4 coat=textureGrad(map,paintUV,dx*limit,dy*limit);
    if(footprint<1.7){
     vec3 neighbors=textureLod(map,paintUV+vec2(px.x,0.),0.).rgb+textureLod(map,paintUV-vec2(px.x,0.),0.).rgb+
       textureLod(map,paintUV+vec2(0.,px.y),0.).rgb+textureLod(map,paintUV-vec2(0.,px.y),0.).rgb;
     coat.rgb+=clamp((coat.rgb-neighbors*.25)*.65,-.035,.035)*(1.-smoothstep(.5,1.7,footprint));
    }
    diffuseColor*=coat;`)
  }
  m.roughness=.52;m.metalness=.16
 }
 return high=>{
  const size=high&&renderer.capabilities.maxTextureSize>=4096?4096:2048
  if(sheet?.image.width===size||!images.length)return
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingQuality='high'
  for(const {x,y,w,h,pad,index} of layout(images,size)){
   const im=images[index]
   ctx.save();ctx.translate(x,y)
   ctx.drawImage(im,0,0,w,h)
   if(im.width>=512&&im.height>=256)applyFinish(ctx,w,h,id*101+index,size/2048)
   // Replicate the outer texels into the mip gutter.
   for(const a of [-1,1]){
    ctx.drawImage(im,a<0?0:im.width-1,0,1,im.height,a<0?-pad:w,0,pad,h)
    ctx.drawImage(im,0,a<0?0:im.height-1,im.width,1,0,a<0?-pad:h,w,pad)
    for(const b of [-1,1])ctx.drawImage(im,a<0?0:im.width-1,b<0?0:im.height-1,1,1,a<0?-pad:w,b<0?-pad:h,pad,pad)
   }
   ctx.restore()
   if(im.width===1&&im.height===1)rects[index].set((x+w*.5)/size,1-(y+h*.5)/size,0,0)
   else rects[index].set(x/size,1-(y+h)/size,w/size,h/size)
  }
  sheet?.dispose()
  sheet=new T.CanvasTexture(canvas)
  sheet.name='Airframe '+id+' / '+size
  sheet.colorSpace=T.SRGBColorSpace
  sheet.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  for(const m of materials)m.map=sheet
 }
}
