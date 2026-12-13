import {tiers,challenges,badges} from './missions.js'
export function dispatch($,book,launch){
 const panel=$('missions')
 function render(){
  const tier=book.tier
  $('dispatchRank').textContent=tier.name
  $('levelInfo').textContent=tier.info+'  ·  '+Math.round(tier.pay*100)+'% credits'
  $('levels').replaceChildren(...tiers.map((t,i)=>{
   const b=document.createElement('button')
   b.textContent=t.name
   b.setAttribute('aria-pressed',tier===t)
   b.onclick=()=>{book.setTier(i);render()}
   return b
  }))
  $('sorties').replaceChildren(...challenges.map((c,i)=>{
   const button=document.createElement('button')
   button.innerHTML='<span>0'+(i+1)+' / '+(book.medals.has(i)?'✓ ':'')+c.name+'</span><b>'+Math.round(c.pay*tier.pay)+' CR ›</b><small>'+c.info+'</small>'
   button.onclick=()=>{panel.close();launch(i+7)}
   return button
  }))
  $('earned').textContent=book.medals.size+' / '+badges.length
  $('medals').replaceChildren(...badges.map(([name,desc],i)=>{
   const card=document.createElement('div'),won=book.medals.has(i)
   card.className=won?'won':''
   card.innerHTML='<svg viewBox="0 0 32 40"><path d="M4 1h9l3 8 3-8h9l-5 12H9zM16 12l13 6v12L16 39 3 30V18z"/><path fill="#152636" d="m16 16 2.4 5.6 6 .6-4.5 4 1.4 6-5.3-3-5.3 3 1.4-6-4.5-4 6-.6z"/></svg><span>'+name+'<small>'+desc+'</small></span>'
   card.setAttribute('aria-label',name+(won?' earned':' locked'))
   return card
  }))
 }
 $('dispatchOpen').onclick=()=>{render();$('missionMap').textContent=$('isle').value;panel.showModal()}
 render()
}
