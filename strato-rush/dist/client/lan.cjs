// Start with node lan.cjs in the extracted game folder. No packages required.
const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto')
const rooms=new Map(),port=Number(process.env.PORT||8080)
const token=()=>crypto.randomBytes(16).toString('hex')
async function run(){
 const {room}=await import('./arena.mjs')
 const server=http.createServer(async(req,res)=>{
  const send=(obj)=>{res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(obj))}
  try{
   if(req.url==='/match'&&req.method==='POST'){
    if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)throw Error('Use the local game address')
    if(req.headers['content-type']!=='application/json')throw Error('Invalid data')
    let raw='';for await(const part of req){raw+=part;if(raw.length>4096)throw Error('Too large')}
    const d=JSON.parse(raw),now=Date.now()
    let code=d.code,key=d.key,r=rooms.get(code)
    if(d.create){
     if(rooms.size>=64)throw Error('Server busy')
     code=token().slice(0,6).toUpperCase()
     r={game:room(d.size,d.rule),users:new Map()};rooms.set(code,r)
    }
    if(!r)throw Error('Room closed or code not found')
    if(d.join||d.create){
     key=token();const id=r.game.join(key,d.name,d.jet)
     if(d.create)r.owner=key
     r.users.set(key,{id,last:now})
    }
    const user=r.users.get(key)
    if(!user)throw Error('Connection expired')
    if(d.leave){if(r.game.state().stage!=='over'){r.users.delete(key);r.game.remove(key);if(r.owner===key)rooms.delete(code)};return send({})}
    user.last=now;r.game.input(key,d.input,now)
    return send({key,code,id:user.id,state:r.game.state(now)})
   }
   const file=req.url.split('?')[0].slice(1)||'index.html'
   const ext=path.extname(file).slice(1)
   if(!/^[a-zA-Z0-9_./-]+$/.test(file)||file.includes('..')||!['html','mjs','js','css','webp','png','ttf','json','bin','txt'].includes(ext)||!fs.statSync(path.join(__dirname,file)).isFile())throw Error()
   res.setHeader('Content-Type',({html:'text/html',mjs:'text/javascript',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',ttf:'font/ttf'})[ext]||'application/octet-stream')
   if(file==='index.html')return res.end(fs.readFileSync(path.join(__dirname,file),'utf8').replace('<meta charset=utf-8>','<meta charset=utf-8><script>window.offlineRush=true</script>'))
   fs.createReadStream(path.join(__dirname,file)).pipe(res)
  }catch(e){if(req.method==='POST')send({error:e.message||'Invalid request'});else{res.statusCode=404;res.end()}}
 })
 setInterval(()=>{for(const [code,r] of rooms)for(const [k,u] of r.users)if(Date.now()-u.last>16000){r.users.delete(k);r.game.remove(k);if(r.owner===k)rooms.delete(code)}},2000).unref()
 server.listen(port,'0.0.0.0',()=>{
  console.log('Host computer    http://localhost:'+port+'/')
  try{
   for(const a of Object.values(os.networkInterfaces()).flat())if(!a.internal&&a.family==='IPv4')console.log('Other devices    http://'+a.address+':'+port+'/')
  }catch{console.log('Open the host LAN address on port '+port+' from other devices.')}
 })
}
run()
