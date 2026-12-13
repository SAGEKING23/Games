import {fleet} from './fleet.js'
export const rounds=[
 {zone:0,mode:3,name:'Island arrival',goal:'Land and stop on Runway 36.'},
 {zone:1,mode:1,name:'Ember patrol',goal:'Clear all 12 drones.'},
 {zone:2,mode:0,name:'Frost Grand Prix',goal:'Complete all 12 race gates.'}]
export function league(storage){
 let state={health:[100,100,100],round:0,points:0,cups:0,results:[]}
 try{let old=JSON.parse(storage.getItem('rush-league'));if(Array.isArray(old?.health))state=old}catch{}
 while(state.health.length<fleet.length)state.health.push(100)
 function save(){try{storage.setItem('rush-league',JSON.stringify(state))}catch{}}
 return {state,hit(i,value){state.health[i]=Math.max(0,state.health[i]-value);save();return state.health[i]},
 repair(i){state.health[i]=100;save()},
 complete(zone,mode,place,seconds){
 let stage=rounds[state.round]
 if(stage?.zone!==zone||stage.mode!==mode)return 0
 let pts=mode===0?[0,100,85,70,55][place]:Math.max(50,100-Math.floor(Math.max(0,seconds-(mode===3?24:90))/2))
 state.results.push({pts,seconds});state.points+=pts;state.round++
 if(state.round===rounds.length)state.cups++
 save();return pts},
 restart(){if(state.round!==rounds.length)return;state.round=state.points=0;state.results=[];save()}}
}
