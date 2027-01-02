// Keep the last painted room visible while preparing the other side of the passage.
let active,pending,deadline,notice,expiry
const waiting=document.getElementById('waiting')
function destination(input){
 const url=new URL(input,location.href)
 const hall=new URL('hall.html',location.href),objects=new URL('artifacts.html',location.href)
 if(url.origin!==location.origin||![hall.pathname,objects.pathname].includes(url.pathname))return null
 return url
}
function disposePending(){
 clearTimeout(deadline);clearTimeout(notice);clearTimeout(expiry)
 waiting.hidden=true;pending?.remove();pending=null
}
function prepare(url){
 if(pending?.src===url.href)return pending
 disposePending()
 const f=pending=document.createElement('iframe')
 f.inert=true;f.dataset.standby='1'
 f.title=url.pathname.endsWith('hall.html')?'校史主展館':'文物典藏室'
 f.allow='fullscreen; xr-spatial-tracking';f.allowFullscreen=true
 f.warmRoom=input=>{
  if(active!==f||pending?.requested)return false
  if((navigator.deviceMemory??8)<6||matchMedia('(pointer:coarse)').matches||navigator.connection?.saveData)return false
  const target=destination(input)
  if(!target)return false
  prepare(target);clearTimeout(expiry);expiry=setTimeout(disposePending,15000)
  return true
 }
 f.changeRoom=input=>{
  const target=destination(input)
  if(!target||active!==f)return false
  if(!pending?.requested)enter(target,true)
  return true
 }
 f.firstPaint=()=>{
  if(f!==pending)return
  f.ready=true
  if(f.requested)show(f)
 }
 f.src=url.href;document.body.append(f)
 return f
}
function enter(url,push){
 const f=prepare(url)
 clearTimeout(expiry);clearTimeout(notice);clearTimeout(deadline)
 f.requested=true;f.push=push
 if(active)active.inert=true
 notice=setTimeout(()=>{waiting.textContent='正在進入'+f.title+'…';waiting.hidden=false},450)
 deadline=setTimeout(()=>location.replace(url.href),26000)
 if(f.ready)show(f)
}
function show(f){
 if(f!==pending)return
 const old=active
 active=f;pending=null;disposePending()
 if(f.push){
  const to=new URL(f.src)
  history.pushState({src:f.src},'','visit.html?v=museum21&room='+(to.pathname.endsWith('hall.html')?'hall':'collection')+to.hash)
 }
 if(old){old.inert=true;old.contentWindow.speechSynthesis?.cancel()}
 document.title=f.title+'｜淡江中學校史館'
 document.getElementById('entrance')?.remove()
 f.contentDocument.getElementById('entryCurtain')?.remove()
 delete f.dataset.standby;f.inert=false;f.classList.add('active')
 f.contentWindow.dispatchEvent(new Event('roomactive'))
 f.contentWindow.focus()
 if(old)setTimeout(()=>old.remove(),260)
}
function current(){
 const name=new URLSearchParams(location.search).get('room')==='collection'?'artifacts':'hall'
 return destination(history.state?.src||name+'.html?v=museum21'+location.hash)
}
addEventListener('popstate',()=>enter(current(),false))
enter(current(),false)
