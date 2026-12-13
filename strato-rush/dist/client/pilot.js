const $=id=>document.getElementById(id)
const keys=['rush-career','rush-fleet-v8','rush-view','rush-times','rush-league','rush-passport-1','rush-freight','rush-online']
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}}
function parse(s,fallback=null){try{return s?JSON.parse(s):fallback}catch{return fallback}}
const guest=()=>Object.fromEntries(keys.filter(k=>read(k)!=null).map(k=>[k,parse(read(k))]))
const panel=$('pilotPanel'),status=s=>$('pilotStatus').textContent=s
const local=!!window.offlineRush
const request=async(path,body)=>{
 const r=await fetch('/api/'+path,{cache:'no-store',signal:AbortSignal.timeout(5500),...body&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true}})
 const result=await r.json()
 if(!r.ok)throw Object.assign(new Error(result.error),{code:r.status,conflict:result.conflict})
 return result
}
let provider='',account=false,profile=null,scope='',dirty=false,busy=false,blocked=false,timer,unavailable=false
if(!local){
 try{
  const result=await request('pilot')
  provider=result.provider||'';account=result.account;profile=result.profile;scope='sr-cache-'+result.scope
  if(profile){
   const pending=parse(read(scope))
   if(pending?.pending&&pending.rev===profile.rev){profile=pending;dirty=true}
  }
 }catch(e){unavailable=e.code!==401}
}
const name=()=>profile?.name||read('rush-username')||''
function cache(){
 if(profile)write(scope,JSON.stringify({...profile,pending:dirty}))
}
function describe(){
 $('pilotButton').textContent=name()||'Pilot profile'
 $('pilotButton').title=profile?'Cloud profile':'Pilot profile'
 $('pilotName').value=name()
 $('accountLink').hidden=local||unavailable
 $('accountLink').href=account?'/signout-with-chatgpt?return_to=%2F':'/signin-with-chatgpt?return_to=%2F%3Fpilot%3D1'
 $('accountLink').textContent=account?'Sign out of '+provider:'Sign in with ChatGPT'
 if(provider==='Google')$('accountLink').href='#signout'
 $('authHint').hidden=local||unavailable
 $('authHint').textContent=provider==='Google'?'Signed in with Google. Use the same Google account on your other devices.':provider==='ChatGPT'?'Google sign-in opens a separate profile. Your ChatGPT save stays here.':'Use the same sign-in method on each device to restore your career.'
 $('pilotHelp').textContent=profile?'Career and online results sync to your account.':account?'Save to copy the current device’s career and match history to this account.':local?'LAN profiles are saved on this device.':'Save a username on this device or sign in for cloud saves.'
 $('pilotSave').textContent=account?(profile?'Save profile':'Copy career to cloud'):'Save on device'
 $('callsign').readOnly=!!name()
 if(name())$('callsign').value=name()
 $('pilotReload').hidden=!blocked
}
function safeStatus(){status(unavailable?'Account unavailable. Playing with device progress.':blocked?'Sync paused. Sign in again or reload the cloud save.':dirty?'Saved on device · Sync pending':profile?provider+' · Cloud synced':account?provider+' · Choose a username for cloud saves':name()?'Saved on this device':'Choose a pilot name')}
async function flush(){
 if(!dirty||busy||blocked||!profile)return
 busy=true
 const payload=JSON.stringify(profile)
 try{
  const r=await request('pilot',{...profile,accountKey:scope.slice(9)})
  dirty=payload!==JSON.stringify(profile)
  profile.rev=r.rev;profile.changed=r.changed;cache();safeStatus()
 }catch(e){
  blocked=!!e.conflict||e.code===401
  $('pilotReload').hidden=!blocked
  status(e.code?e.message:'Saved locally · Will retry cloud sync')
  if(blocked&&panel.open)googleButton()
 }finally{busy=false}
}
export const saves={
 getItem(k){return profile?(k in profile.data?JSON.stringify(profile.data[k]):null):read(k)},
 setItem(k,v){
  if(!keys.includes(k)||this.getItem(k)===String(v))return
  if(!profile){write(k,String(v));return}
  profile.data[k]=JSON.parse(v);dirty=true;cache()
  clearTimeout(timer);timer=setTimeout(flush,400)
 }
}
function stats(){
 const a=parse(saves.getItem('rush-online'),{})||{}
 for(const k of ['matches','wins','kills','xp'])$('ps-'+k).textContent=a[k]||0
 const career=parse(saves.getItem('rush-career'),{})||{}
 $('careerLine').textContent=(career.credits||0)+' credits · '+(career.wins||0)+' career finishes · '+(a.losses||0)+' online losses'
}
export function recordMatch(state,me){
 const a=parse(saves.getItem('rush-online'),{})||{}
 const won=state.winner===(me.team?'Ember wins':'Azure wins'),draw=state.winner==='Draw'
 const kills=Number.isInteger(me.k)?Math.min(500,Math.max(0,me.k)):0
 for(const [k,n] of Object.entries({matches:1,wins:+won,losses:+(!won&&!draw),kills,xp:25+kills*10+(won?50:0)}))a[k]=(a[k]||0)+n
 saves.setItem('rush-online',JSON.stringify(a));flush()
}
let sdk,challengeAt=0,signing=false
function loadGoogle(){
 if(window.google?.accounts?.id)return Promise.resolve()
 if(!sdk)sdk=new Promise((ok,fail)=>{
  const script=document.createElement('script')
  script.src='https://accounts.google.com/gsi/client'
  script.async=true;script.referrerPolicy='strict-origin-when-cross-origin'
  script.onload=ok;script.onerror=()=>{sdk=null;script.remove();fail(Error('Google unavailable'))}
  document.head.append(script)
 })
 return sdk
}
function returnToProfile(){
 const url=new URL(location.href)
 url.searchParams.set('pilot','1')
 location.replace(url.href)
}
async function googleLogin({credential}){
 if(signing||!credential)return
 if(busy||dirty&&!blocked){status('Save changes before switching profiles.');flush();return}
 signing=true;status('Verifying Google sign-in…')
 try{
  await request('google/signin',{credential})
  const check=await request('pilot')
  if(check.provider!=='Google')throw Error('Cookies blocked')
  returnToProfile()
 }catch(e){
  signing=false;challengeAt=0
  status(e.code?e.message:'Google sign-in failed. Allow cookies and reopen the profile.')
 }
}
async function googleButton(){
 const box=$('googleAuth')
 box.hidden=local||unavailable||provider==='Google'&&!blocked
 if(box.hidden||challengeAt>Date.now()-720000)return
 challengeAt=Date.now()
 box.textContent='Loading Google sign-in…'
 try{
  const [challenge]=await Promise.all([request('google/challenge',{}),loadGoogle()])
  window.google.accounts.id.initialize({client_id:challenge.clientID,nonce:challenge.nonce,ux_mode:'popup',auto_select:false,callback:googleLogin})
  box.replaceChildren()
  window.google.accounts.id.renderButton(box,{theme:'outline',type:'standard',size:'large',text:'signin_with',shape:'rectangular',width:Math.max(200,Math.min(340,panel.clientWidth-68))})
 }catch{challengeAt=0;box.textContent='Google unavailable. Reopen to retry or use your device save.'}
}
function show(){describe();stats();safeStatus();panel.showModal();googleButton()}
$('pilotButton').onclick=show
$('pilotClose').onclick=()=>panel.close()
$('pilotReload').onclick=()=>location.reload()
$('pilotForm').onsubmit=async e=>{
 e.preventDefault()
 const n=$('pilotName').value.trim()
 if(!/^[a-zA-Z0-9_-]{3,14}$/.test(n))return status('Use 3–14 letters, numbers, underscores or hyphens.')
 if(!account){
  if(!write('rush-username',n))return status('Storage unavailable in this browser.')
  describe();safeStatus();panel.close();return
 }
 if(signing)return
 if(blocked||busy)return status(blocked?'Reload before saving.':'Sync in progress. Try again shortly.')
 busy=true;$('pilotSave').disabled=true
 const next={name:n,rev:profile?.rev||0,data:profile?.data||guest()}
 try{
  const r=await request('pilot',{...next,accountKey:scope.slice(9)})
  profile={...next,...r};dirty=false;cache();describe();safeStatus();panel.close()
 }catch(e){
  blocked=!!e.conflict
  $('pilotReload').hidden=!blocked
  status(e.code?e.message:'Could not save. Try again online.')
 }finally{busy=false;$('pilotSave').disabled=false}
}
describe()
if(new URLSearchParams(location.search).has('pilot')){
 history.replaceState(null,'/',location.pathname+location.hash)
 show()
}
$('accountLink').addEventListener('click',async e=>{
 if(account&&(dirty||busy)&&!blocked){
  e.preventDefault()
  status('Saving changes. Select sign out again once synced.');flush();return
 }
 if(provider==='Google'){
  e.preventDefault()
  try{
   await request('google/signout',{})
   window.google?.accounts?.id?.disableAutoSelect()
   returnToProfile()
  }catch{status('Sign-out failed. Please retry.')}
 }
})
if(profile){
 setInterval(flush,12000);window.addEventListener('online',flush);window.addEventListener('pagehide',flush)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
 if(dirty)flush()
}
let device=read('rush-presence')
if(!device){device=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');write('rush-presence',device)}
let online=false,sequence=0
export function presence(active){
 online=active&&!local
 const generation=++sequence
 clearInterval(presence.interval)
 if(!online){$('liveCount').hidden=true;return}
 $('liveCount').hidden=false
 const pulse=async()=>{
  if(generation!==sequence||document.hidden)return
  try{
   const {total}=await request('online',{active:true,device})
   if(sequence===generation)$('liveCount').textContent=total+' online'
  }catch{if(sequence===generation)$('liveCount').textContent='Count unavailable'}
 }
 pulse()
 presence.interval=setInterval(pulse,15000)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&online)presence(true)})
