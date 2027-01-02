// Start on intent. Keep visits on metered/slow networks demand-driven.
export function prepareDoorway(link,area,panorama){
 const hall=link.side===1,room=hall?'collection':'hall'
 const onBudget=()=>navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType)
 const hints=new Set()
 function hint(url){
  if(hints.has(url))return
  hints.add(url)
  const el=document.createElement('link')
  el.rel='prefetch';el.href=url;el.fetchPriority='low'
  document.head.append(el)
 }
 function shared(){
  if(hall)for(const url of ['artifacts.js?v=museum21','artifacts.css?v=arcade15','walk-room.js?v=museum21','museum-models.js','layout.js?v=arcade15'])hint(url)
  else for(const url of ['app.js?v=museum21','panels.js?v=museum21','cinema.js?v=arcade15','sources.json'])hint(url)
 }
 function firstView(door){
  const mode=panorama?.mode?.()
  if(!mode||mode==='idle'){
   if(hall)for(const url of ['objects/heritage-labels.webp','objects/heritage-light.webp','art/293.webp','art/294.webp','room/hall-door.webp','room/to-hall.webp'])hint(url)
  }else{
   // Preload only the variant matching the current renderer.
   const tier=panorama.preferredTier?.()==='hd'?'':'small-'
   hint('wing/'+room+'-'+tier+(door?(hall?11:7):0)+'.webp')
  }
 }
 function direct(){
  if(onBudget()||document.prerendering)return
  hint(link.url.split('&')[0]);shared();firstView(false)
 }
 for(const a of document.querySelectorAll?.(hall?'#artifactNav,#artifactWing':'.main-return,#home')||[]){
  for(const name of ['pointerenter','focus','pointerdown'])a.addEventListener(name,direct,{once:true})
 }
 let prepared=false
 return function approach(){
  if(prepared||onBudget()||document.prerendering)return
  prepared=true
  hint('wing/'+room+'-threshold-0.webp')
  // Warm the two views *before* reaching the passage on panorama devices.
  if(panorama?.mode?.()&&panorama.mode()!=='idle'){
   const views=[link.base,link.base+1]
   if(area.dataset?.station==='0')views.unshift(4)
   if(panorama.plan)panorama.plan(views)
   else views.forEach(i=>panorama.prefetch(i))
  }
  if(globalThis.frameElement?.warmRoom?.(link.url))return
  // Only request an extra live scene on larger machines with enough memory.
  if((navigator.deviceMemory||0)>=8&&!matchMedia('(pointer:coarse)').matches&&
     ['live','walk'].includes(area.dataset?.view)&&globalThis.HTMLScriptElement?.supports?.('speculationrules')){
   const rules=document.createElement('script')
   rules.type='speculationrules'
   rules.textContent=JSON.stringify({prerender:[{source:'list',urls:[link.url]}]})
   document.head.append(rules)
  }else{
   hint(link.url);shared();firstView(true)
  }
 }
}
