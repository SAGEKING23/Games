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
 mat.fragmentShader=source.slice(0,source.lastIndexOf('}'))+shared+(mat===sea.material?'':mat.uniforms.field?'vec3 skyBase=shade;'+sky+'shade=mix(skyBase,shade,transmittance);':sky)+'gl_FragColor=vec4(shade+vec3(.6,.75,1.)*bolt,1.);}'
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
