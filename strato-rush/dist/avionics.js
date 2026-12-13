import * as T from './three.module.min.js'
export function daylight(skies,sea){
 const day={value:1},hour={value:0},bolt={value:0}
 for(let mat of [...skies,sea.material]){
 Object.assign(mat.uniforms,{day,hour,bolt})
 let source=mat.fragmentShader.replace('void main()', 'uniform float day,hour,bolt;void main()')
 let shared=`
 float dusk=1.-abs(day*2.-1.);
 vec3 shade=gl_FragColor.rgb*mix(vec3(.075,.14,.27),vec3(1.),day);
 shade=mix(shade,vec3(.98,.37,.165),dusk*.68*exp(-abs(d.y)*4.));
 `
 let sky=`
 vec3 solar=normalize(vec3(-cos(hour),sin(hour),-.77));
 float light=max(0.,dot(d,solar));
 shade+=vec3(1.,.68,.28)*pow(light,32.)*.38;
 shade+=vec3(1.,.91,.6)*smoothstep(.9994,.9997,light);
 vec3 moonDir=normalize(vec3(.48,.34,-1.));
 shade+=vec3(.86,.95,1.)*(1.-day)*smoothstep(.9994,.9996,dot(d,moonDir));
 vec3 px=floor(d*490.);
 float star=fract(sin(dot(px,vec3(15.1,39.5,78.2)))*31741.21);
 shade+=vec3(.69,.85,1.)*step(.998,star)*(1.-day)*smoothstep(0.,.27,d.y);
 `
 mat.fragmentShader=source.slice(0,source.lastIndexOf('}'))+shared+(mat===sea.material?'':sky)+'gl_FragColor=vec4(shade+vec3(.6,.75,1.)*bolt,1.);}'
 }
 return (choice,time,flash)=>{
 hour.value=choice?[0,1.3,.02,-1][choice]:1.28+time*.022
 day.value=T.MathUtils.smoothstep(Math.sin(hour.value),-.28,.34)
 bolt.value=flash
 return day.value}
}
export function thunder(ac){
 const sound=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),s=sound.getChannelData(0)
 for(let i=0;i<s.length;i++)s[i]=(Math.random()*2-1)*(1-i/s.length)**2
 let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),vol=ac.createGain()
 filter.frequency.value=165;vol.gain.value=.9;src.buffer=sound;src.connect(filter).connect(vol).connect(ac.destination);src.start(ac.currentTime+.42)
}
export function deck(renderer,canvas,actions){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.05,6),ray=new T.Raycaster(),pointer=new T.Vector2(),switches=[]
 const cabin=new T.Group();scene.add(cabin)
 let steel=new T.MeshStandardMaterial({color:0x263541,roughness:.46,metalness:.37}),dark=new T.MeshLambertMaterial({color:0x101923})
 scene.add(new T.HemisphereLight(0xedf9ff,0x52627a,2))
 let lamp=new T.DirectionalLight(0xffffff,2);lamp.position.set(-2,3,1);scene.add(lamp)
 function add(geo,mat,x,y,z){let m=new T.Mesh(geo,mat);m.position.set(x,y,z);cabin.add(m);return m}
 let arch=add(new T.TorusGeometry(1,.022,6,54,Math.PI),steel,0,-.31,-1.25)
 arch.scale.y=.965
 for(let side of [-1,1]){
 let sill=add(new T.BoxGeometry(.13,.12,2),steel,side*.81,-.39,-.85);sill.rotation.y=-side*.26
 add(new T.BoxGeometry(.055,.085,1.89),dark,side*.78,-.34,-.85).rotation.y=-side*.26
 }
 add(new T.BoxGeometry(1.36,.48,.45),steel,0,-.55,-1.31)
 add(new T.BoxGeometry(1.29,.4,.06),dark,0,-.546,-1.05)
 const ctx=canvas.getContext('2d')
 for(let i=0;i<3;i++){
 let key=add(new T.BoxGeometry(.145,.045,.038),new T.MeshBasicMaterial({color:0x425565}),(i-1)*.17,-.294,-1.012)
 key.userData.action=actions[i];switches.push(key)}
 const posts=[-1,1].map(side=>add(new T.BoxGeometry(.038,1.38,.045),steel,side*.5,.12,-1.3))
 let active=false
 canvas.addEventListener('pointerdown',e=>{
 if(!active)return
 pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(pointer,cam)
 let hit=ray.intersectObjects(switches)[0];if(hit)hit.object.userData.action()
 })
 return (show,aspect,speed,alt,bank,pitch,down,brake,spec,state,agl)=>{
 active=show;if(!show)return
 cam.aspect=aspect;cam.updateProjectionMatrix()
 cabin.scale.x=Math.min(1,aspect*.91);arch.scale.x=aspect*.64/cabin.scale.x
 // Draw gauges directly in the HUD at the projected panel position.
 // This avoids uploading a 1024 x 176 canvas to WebGL every flight frame.
 const unit=innerHeight/(2*Math.tan(cam.fov*Math.PI/360)*1.015)
 ctx.save()
 ctx.translate(innerWidth*.5,innerHeight*.5+unit*.438)
 ctx.scale(unit*1.12*cabin.scale.x/1024,unit*.192/176)
 ctx.translate(-512,-88)
 const analog=spec.role==='Classic',transport=spec.role==='Transport'
 const accent=spec.heli?'#ffe78e':transport?'#94ceff':analog?'#fed399':['#66efb8','#7ee7ff','#a0ff95'][spec.id%3]
 steel.color.set(analog?0x5b4937:transport?0x46596a:spec.heli?0x303934:0x25313e)
 arch.scale.y=spec.heli?.84:transport?.8:.965
 arch.visible=!transport
 posts.forEach((post,i)=>{
  post.visible=spec.heli||transport||analog
  post.position.x=(i?1:-1)*(spec.heli?.51:transport?.43:.68)
  post.rotation.z=(i?1:-1)*(transport?.07:.19)
 })
 ctx.fillStyle='#08171e';ctx.fillRect(0,0,1024,176)
 ctx.textAlign='center';ctx.fillStyle=accent
 function dial(x,name,val,limit){
  ctx.save();ctx.translate(x,88);ctx.fillStyle='#1d201d';ctx.beginPath();ctx.arc(0,0,81,0,6.29);ctx.fill()
  ctx.fillStyle=accent
  for(let k=-10;k<=10;k++){ctx.save();ctx.rotate(k*.235);ctx.fillRect(-1,-74,2,k%5?7:15);ctx.restore()}
  ctx.font='bold 17px monospace';ctx.fillText(name,0,30);ctx.font='bold 26px monospace';ctx.fillText(val,0,57)
  ctx.rotate(-2.35+4.7*Math.min(1,val/limit));ctx.fillStyle='white';ctx.fillRect(-2,-60,4,69);ctx.restore()
 }
 if(analog){dial(128,'KT',Math.round(speed*1.94384),Math.round(spec.boost*2));dial(896,'METRES',Math.round(alt),4000)}
 else{
  ctx.font='bold 21px monospace'
  ctx.fillText(spec.heli?'AIR  KM/H':'AIR  KT',130,39);ctx.fillText(spec.heli?'RAD ALT  M':'ALTITUDE  M',886,39)
  ctx.font='bold 56px monospace';ctx.fillStyle='#ecfffc'
  ctx.fillText(Math.round(speed*(spec.heli?3.6:1.94384)),130,112);ctx.fillText(Math.round(spec.heli?agl:alt),886,112)
  ctx.fillStyle=accent;ctx.fillRect(30,136,200*Math.min(1,speed/spec.boost),6);ctx.fillRect(786,136,200*Math.min(1,alt/4000),6)
 }
 ctx.fillStyle=accent;ctx.font='bold 20px monospace'
 ctx.fillText(spec.name.split(' ').slice(0,spec.heli?2:1).join(' ').slice(0,13),319,35)
 ctx.fillText(spec.heli?'LIFT':transport?'POWER':'G LOAD',320,90)
 ctx.fillText(spec.heli?(brake?'HOVER':'CRUISE'):transport?Math.round(100*(state.power||speed)/spec.boost)+'%':(state.gLoad??1).toFixed(2),320,124)
 ctx.fillText('V/S  M/S',691,35);ctx.font='bold 33px monospace';ctx.fillText(Math.round(state.climb||0),691,84)
 ctx.font='bold 18px monospace';ctx.fillStyle=state.stall>.04?'#ff765f':accent
 ctx.fillText(state.stall>.04?'STALL':spec.heli?'ROTOR':down?'GEAR DN':'GEAR UP',691,133)
 ctx.save();ctx.translate(512,88);ctx.beginPath();ctx.arc(0,0,84,0,Math.PI*2);ctx.clip();ctx.rotate(bank);ctx.translate(0,pitch*98)
 ctx.fillStyle='#2876a2';ctx.fillRect(-150,-210,300,210);ctx.fillStyle='#865930';ctx.fillRect(-150,0,300,210)
 ctx.fillStyle='white';for(let i=-4;i<=4;i++)ctx.fillRect(i?-22:-90,i*20,i?44:180,2);ctx.restore()
 ctx.fillStyle='#ffce37';ctx.fillRect(464,86,96,4)
 switches.forEach((m,i)=>{m.material.color.set([down,brake,true][i]?0x37daba:0x5e7786)})
 ctx.restore()
 renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=true
 }
}
