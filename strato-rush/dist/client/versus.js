import {presence,recordMatch} from './pilot.js'
import * as T from './three.module.min.js'
import {connect,local} from './network.js'
const $=id=>document.getElementById(id),dialog=$('hangout'),teams=['Azure','Ember'],colors=['#65e1ff','#ff935c']
const info=s=>$('roomInfo').textContent=s
const text=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
export function multiplayer(scene,hooks){
 let network=local?'lan':'online',quick=false
 let connection,me,host=false,life=0,down=false,jet,shot=0,ping=0,flash=0,attempt=0
 const remote=new Map(),geo=new T.ConeGeometry(3,16,5).rotateX(-Math.PI/2)
 const materials=colors.map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,emissive:color,emissiveIntensity:.22}))
 let shape=geo
 const point=new T.Vector3(),aim=new T.Vector3()
 const rules=()=>text('rules',$('rule').value==='Battle'?'Five minutes with respawns. First team to '+Math.max(5,3*Number($('capacity').value))+' eliminations wins, or lead at time.':'One life each. Last team flying wins. Most survivors wins at five minutes.')
 $('rule').onchange=$('capacity').onchange=rules
 function choose(value){
  network=value
  const online=value==='online'
  presence(online)
  $('onlineNet').setAttribute('aria-pressed',String(online))
  $('wifiNet').setAttribute('aria-pressed',String(!online))
  $('findMatch').hidden=!online
  $('inviteLink').hidden=!online
  text('service',local?'Local LAN · Everyone opens the same server address.':online?
   'Play across networks. Quick match pairs you with other pilots. Direct connections can share your IP with peers.':
   'Play on the same Wi-Fi network. Pairing requires internet. For offline games, use the LAN kit.')
 }
 $('onlineBadge').hidden=local
 $('onlineNet').onclick=()=>choose('online')
 $('wifiNet').onclick=()=>choose('wifi')
 function show(){
  $('roomRoster').hidden=true;$('roomSetup').hidden=false
  text('roomTitle','Multiplayer');text('leaveRoom','Back to menu')
  quick=false
  $('networkTabs').hidden=local
  choose(network)
  text('inviteLink','Copy invite')
  text('copyRoom','Copy code')
  text('launchRoom','Launch match')
  rules();info('');jet=hooks.jet();if($('callsign').value==='Pilot')$('callsign').value='Pilot '+Math.floor(100+Math.random()*900)
  $('jetName').value=jet.name
  const bad=jet.index>10||!jet.ready||!jet.health
  $('findMatch').disabled=$('createRoom').disabled=$('enterRoom').disabled=bad
  if(bad)info(jet.index>10?'Equip a fighter jet in Hangar & Fleet first.':!jet.ready?'Loading your fighter…':'Repair your jet before joining.')
  if(!dialog.open)dialog.showModal()
 }
 $('versus').onclick=show
 $('air').addEventListener('modelready',()=>{
  if(dialog.open&&!$('roomSetup').hidden&&!connection)show()
 })
 const invite=location.hash.match(/^#join=([0-9a-f]{8})$/i)
 if(!local&&invite){
  $('joinCode').value=invite[1].toUpperCase()
  const prompt=()=>{if(!connection&&!dialog.open&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('flying')){show();if(!$('enterRoom').disabled)info('Invitation loaded. Confirm your callsign, then join the room.')}}
  if(hooks.jet().ready)queueMicrotask(prompt)
  else $('air').addEventListener('modelready',prompt,{once:true})
 }
 $('inviteLink').onclick=async()=>{
  const url=new URL(location.href)
  url.hash='join='+$('roomCode').textContent
  try{await navigator.clipboard.writeText(url.href);text('inviteLink','Copied')}catch{window.prompt('Copy this invitation link',url.href)}
 }
 function quit(error=''){
  presence(false)
  attempt++;connection?.stop();connection=null
  for(const m of remote.values())scene.remove(m)
  remote.clear()
  document.body.classList.remove('duel')
  $('fightBar').hidden=$('burst').hidden=true
  if(dialog.open)dialog.close()
  if(life)hooks.end()
  nova=false;life=shot=flash=0;me=null;down=false
  if(error){show();info(error)}
 }
 function enter(create,search=false){
  quick=search
  const code=$('joinCode').value.trim().toUpperCase()
  if(!create&&!new RegExp(local?'^[A-F0-9]{6}$':'^[A-F0-9]{8}$').test(code))return info('Enter the room code from your host.')
  const token=++attempt
  host=create; $('networkTabs').hidden=true
  const name=$('callsign').value.trim()||'Pilot'
  $('roomSetup').hidden=true;text('leaveRoom','Cancel');info(quick?'Looking for a matching room…':'Connecting…')
  if(shape===geo)fetch('./fleet/ai10.bin').then(r=>r.arrayBuffer()).then(b=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(b),x=>x/3000),3))
   g.computeVertexNormals();shape=g;for(const m of remote.values())m.geometry=g
  }).catch(()=>{})
  connection=connect({network,quick,create,join:!create,name,jet:jet.index,size:Number($('capacity').value),rule:$('rule').value,code},
   (...args)=>{if(token===attempt)receive(...args)},e=>{if(token===attempt)quit(e)})
 }
 $('findMatch').onclick=()=>enter(true,true)
 $('createRoom').onclick=()=>enter(true);$('enterRoom').onclick=()=>enter(false)
 $('leaveRoom').onclick=()=>quit()
 dialog.oncancel=e=>{e.preventDefault();quit()}
 $('launchRoom').onclick=()=>connection?.launch()
 $('copyRoom').onclick=async()=>{try{await navigator.clipboard.writeText($('roomCode').textContent);text('copyRoom','Copied')}catch{info('Share the displayed code with your team.')}}
 window.addEventListener('pagehide',()=>connection?.stop())
 function receive(state,id,code,net){
  host=net.host
  const previous=me
  me=state.players.find(p=>p.id===id)
  if(!me)return quit('Room closed.')
  if(state.stage!=='live'){
   const end=state.stage==='over'
   if(end&&life){if(network==='online')recordMatch(state,me);hooks.end();life=0;document.body.classList.remove('duel');$('fightBar').hidden=$('burst').hidden=true;for(const m of remote.values())m.visible=false}
   if(!dialog.open)dialog.showModal()
   $('roomRoster').hidden=false;$('roomSetup').hidden=true
   $('inviteRow').hidden=quick||end
   text('service',end?'Kestrel Isles':local?'Local LAN':(network==='online'?'Online':'Wi-Fi')+' · '+(host?'Host':net.latency?net.latency+' ms round trip':'Connected'))
   text('roomTitle',end?state.winner:quick?'Finding pilots':'Private room');text('roomCode',code)
   text('matchType',state.rule+' · '+state.size+'v'+state.size+' · '+state.players.length+'/'+state.size*2+' pilots')
   for(const team of [0,1]){
    const rows=state.players.filter(p=>p.team===team).map(p=>(p.id===id?'★ ':'')+p.name+(end?'  '+p.k+' / '+p.d:''))
    text(team?'ember':'azure',teams[team]+'  '+(end?state.scores[team]:'')+'\n'+(rows.join('\n')||'Waiting…'))
   }
   $('launchRoom').hidden=quick||!host||end;$('launchRoom').disabled=state.players.length!==2*state.size
   text('leaveRoom',end?'Return to menu':quick?'Cancel search':host?'Close room':'Leave room')
   info(end?'Results · Eliminations / losses':quick?'Flight starts automatically when both teams fill. Keep this tab open.':host?'Share the code. Launch when both teams are full.':'Waiting for the host to launch.')
   if(end){const old=connection;connection=null;attempt++;setTimeout(()=>old.stop(),400)}
   return
  }
  if(!life){
   dialog.close();hooks.start();document.body.classList.add('duel')
   $('fightBar').hidden=$('burst').hidden=$('fire').hidden=false
  }
  if(me.life!==life){life=me.life;down=false;hooks.spawn(me.pose)}
  if(!me.hp)down=true
  if(me.shot!==shot){shot=me.shot;flash=performance.now()+125;hooks.beep(me.hit?810:me.kind===2?320:510,.06)}
  if(previous&&previous.hp>me.hp)ping=performance.now()+190
  for(const m of remote.values())m.visible=false
  for(const p of state.players){
   if(p.id===id||!p.hp)continue
   let m=remote.get(p.id)
   if(!m){
    m=new T.Mesh(shape,materials[p.team]);scene.add(m);remote.set(p.id,m)
    m.scale.setScalar(1.4)
   }
   if(m.userData.life!==p.life)m.position.fromArray(p.pose)
   if(m.userData.shot!==undefined&&m.userData.shot!==p.shot)m.userData.flashUntil=performance.now()+160
   p.flashUntil=m.userData.flashUntil
   m.userData=p;m.visible=true
  }
  const left=state.left
  const status=!me.hp?(state.rule==='Battle'?'Respawn in '+Math.ceil(me.wait/1000)+'s':'Out · Watching match'):me.wait?'Shielded · '+Math.ceil(me.wait/1000)+'s':'Shield '+me.hp+'%   Energy '+me.energy+'%'
  text('fightBar',(me.team===0?'★ ':'')+'Azure '+state.scores[0]+'  :  '+state.scores[1]+' Ember'+(me.team===1?' ★':'')+'   '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+'\n'+status+(network==='online'&&!host&&net.latency?' · '+net.latency+' ms':''))
 }
 let nova=false
 $('burst').onclick=()=>nova=true
 function tick(dt,pose,keys){
  if(!life)return
  connection.send({life,pose,crash:down&&!!me.hp,fire:nova||keys.KeyF?2:keys.Space?1:0});nova=false
  for(const m of remote.values())if(m.visible){
   const a=m.userData.pose
   m.position.lerp(point.fromArray(a),1-Math.exp(-17*dt))
   m.rotation.set(a[4],-a[3],-a[5],'YXZ')
  }
 }
 function overlay(ctx,w,h,screen,pos,forward,yaw){
  if(!life)return
  const now=performance.now()
  ctx.save();ctx.textAlign='center';ctx.font='bold 12px Arial';ctx.lineWidth=2
  let [cx,cy]=screen(aim.copy(pos).addScaledVector(forward,500))
  let tx=cx,ty=cy
  for(const m of remote.values())if(m.visible){
   const p=m.userData,[x,y,on]=screen(m.position),r=Math.round(pos.distanceTo(m.position))
   ctx.fillStyle=ctx.strokeStyle=colors[p.team]
   if(!on||x<14||x>w-14||y<12||y>h-12){
    const angle=Math.atan2(m.position.x-pos.x,pos.z-m.position.z)-yaw
    ctx.save();ctx.translate(w/2,h/2);ctx.rotate(angle)
    const k=Math.min(w,h)*.31;ctx.beginPath();ctx.moveTo(0,-k-7);ctx.lineTo(-5,-k+3);ctx.lineTo(5,-k+3);ctx.fill();ctx.restore();continue
   }
   if(p.flashUntil>now){
    const victim=p.hit===me.id?[w/2,h*.72]:remote.get(p.hit)?.visible?screen(remote.get(p.hit).position):null
    if(victim){ctx.save();ctx.globalAlpha=.68;ctx.lineWidth=p.kind===2?5:2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(victim[0],victim[1]);ctx.stroke();ctx.restore()}
   }
   ctx.strokeRect(x-12,y-12,24,24)
   ctx.fillRect(x-13,y+16,.26*p.hp,3)
   ctx.shadowColor='#001222';ctx.shadowBlur=4
   ctx.fillText(p.name+' · '+r+' m',x,y-18);ctx.shadowBlur=0
   if(p.id===me.hit){tx=x;ty=y}
  }
  ctx.strokeStyle=me.hit&&now<flash?'#ffd962':'#fff';ctx.beginPath();ctx.arc(cx,cy,14,0,Math.PI*2);ctx.stroke()
  ctx.fillStyle='#fff';ctx.fillRect(cx-2,cy-2,4,4)
  if(now<flash){
   ctx.strokeStyle=me.kind===2?'#ffce58':'#6dfaff';ctx.lineWidth=me.kind===2?6:2
   for(const sign of [-1,1]){ctx.beginPath();ctx.moveTo(w/2+sign*h*.14,h*.68);ctx.lineTo(tx,ty);ctx.stroke()}
  }
  if(now<ping){ctx.strokeStyle='#ff755d';ctx.lineWidth=13;ctx.strokeRect(0,0,w,h)}
  ctx.restore()
 }
 return {get active(){return !!life},get down(){return down},get hp(){return me?.hp??100},tick,overlay,crash(){down=true},leave:()=>quit()}
}
