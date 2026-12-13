const reports=new Map()
export function localWeather(desc,now=Date.now()){
 if(!desc)return null
 let entry=reports.get(desc.key)
 if(!entry||now>=entry.due){
  entry={due:now+900000,status:'Updating'}
  reports.set(desc.key,entry)
  const fields='temperature_2m,wind_speed_10m,wind_direction_10m,cloud_cover,precipitation,weather_code'
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500)
  fetch('https://api.open-meteo.com/v1/forecast?latitude='+desc.lat+'&longitude='+desc.lon+'&current='+fields,{signal:controller.signal})
   .then(r=>r.ok?r.json():Promise.reject()).then(({current:c})=>{
    if(!fields.split(',').every(k=>Number.isFinite(c[k]))||!(Math.abs(Date.parse(c.time+'Z')-now)<5400000))throw Error()
    const a=c.wind_direction_10m*Math.PI/180,v=c.wind_speed_10m/3.6
    Object.assign(entry,{status:'Live',temperature:Math.round(c.temperature_2m),speed:Math.round(c.wind_speed_10m),
     x:-v*Math.sin(a),z:v*Math.cos(a),cover:c.cloud_cover/100,rain:Math.min(1,Math.sqrt(Math.max(0,c.precipitation))),thunder:c.weather_code>=95})
   }).catch(()=>{entry.status='Simulated';entry.due=now+120000}).finally(()=>clearTimeout(timer))
 }
 return entry
}
