import {prepareScene} from './start-view.js?v=heritage13'
import {controls} from './walk.js?v=walk102'
import {setupGuide} from './guide.js?v=heritage13'
import {icon} from './icons.js'
import {works,halls,source} from './collection.js?v=atlas11'
import {makePanorama} from './collection-panorama.js?v=heritage13'
import {setupPanels} from './panels.js?v=heritage13'
import {setupCinema} from './cinema.js?v=heritage13'

const $=q=>document.querySelector(q)
const area=$('#space'),canvas=$('#view'),pinBox=$('#pins'),pop=$('#popup'), strip=$('#strip')
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const PI=Math.PI,rads=PI/180,tau=PI*2
const keyIndex=k=>works.findIndex(o=>o.key===k)
const num=n=>String(n).padStart(2,'0')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
async function fetchJSON(url){
 try{const r=await fetch(url);if(!r.ok)throw Error(url);return await r.json()}
 catch{const r=await fetch(url+'?retry=1',{cache:'reload'});if(!r.ok)throw Error(url);return r.json()}
}
let earlyTimer;
const cinema=setupCinema({area,notice:text=>{const el=$('#status');el.textContent=text;el.classList.add('on');clearTimeout(earlyTimer);earlyTimer=setTimeout(()=>el.classList.remove('on'),2200)},isOtherDialogOpen:()=>pop.open})
const [data,refs]=await Promise.all(['room/scene.json','sources.json'].map(fetchJSON))
const {hits,stations}=data
let w=area.clientWidth,h=area.clientHeight,current=0,mode='loading',renderer,stamp=0,frame=0,finish=0,timer,showPins=true,active=false
const state={x:0,y:2,z:6,yaw:0,pitch:0,fov:1,zoom:1}
let paintedState=null,textureReady=false,frameReady=false,loadingTimer=0,assist=false,anchorLoading=false,lastDraw=0;
const loading=$('#hallLoading');
const pano=makePanorama($('#panoGpu'),$('#pano'),()=>{if(mode==='still'&&textureReady)draw(false)},(quality,pose,pw,ph)=>{
 if(mode!=='still'||!textureReady||pw!==w||ph!==h)return;
 paintedState=pose;frameReady=true;
 area.dataset.view='still';area.dataset.quality=quality;area.dataset.painted='true';area.dataset.station=String(current);
 area.classList.remove('waiting','load-failed');clearTimeout(loadingTimer);loading.hidden=true;
 projectPins(pose);
},{urls:(i,tier)=>'panos/'+(tier==='preview'?'preview':tier==='hd'?'view-hd-':'view')+i+'.webp?v=museum8',hdWidth:7680,depthUrl:'guide/hall-depth.bin',onDepth:d=>guide.setDepth(d)})
const seen=new Set()
try{for(const k of JSON.parse(localStorage.getItem('tms-seen-1')||'[]'))if(keyIndex(k)>=0)seen.add(k)}catch{}
const say=text=>{
  const el=$('#status'); el.textContent=text;el.classList.add('on')
  clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('on'),2100)
}
function read(key){
  record(key)
  seen.add(key)
  try{localStorage.setItem('tms-seen-1',JSON.stringify([...seen]))}catch{}
  hits.find(h=>h.key===key)?.btn.classList.add('read')
}
const ui=setupPanels({pop,refs,read,seen,say,go,state,mode:()=>assist&&mode==='still'?'assist':mode,current:()=>current})
const guide=setupGuide({area,kind:'hall',current:()=>current,go,beforeOpen:()=>cinema.leave(),afterClose:()=>{if(current===0)cinema.allow()},canOpen:()=>!pop.open&&!cinema.isOpen()})
pop.addEventListener('close',()=>{if(current===0)cinema.allow()})

function updateHeading(){
  $('#title').textContent=halls[current].title
  $('#num').textContent=num(current+1)
  for(const [i,b] of Array.from(strip.children).entries())b.setAttribute('aria-current',String(i===current))
}
for(const [i,hall] of halls.entries()){
 let a=document.createElement('button')
 a.innerHTML=`<div><img alt="" src="room/thumb${i}.webp"></div><span>${i?hall.title:'八角塔'}</span>`
 a.title='前往'+hall.title+'（'+(i+1)+'）';a.ariaLabel='前往'+hall.title
 a.onclick=()=>go(i);strip.append(a)
}
for(const hit of hits){
  hit.item=works[keyIndex(hit.key)]
  const btn=hit.btn=document.createElement('button')
  btn.className='pin'+(hit.key==='248'?' model':'')+(seen.has(hit.key)?' read':'')
  btn.hidden=true;btn.ariaLabel='查看'+hit.item.title
  btn.innerHTML=`<i></i><span>${hit.item.title}</span>`
  btn.onclick=e=>{e.stopPropagation();cinema.leave();touched();ui.detail(keyIndex(hit.key))}
  pinBox.append(btn)
}
const principal=['248','01','76','image38','185','51','353','164','249']
hits.sort((a,b)=>(principal.includes(b.key)?1:0)-(principal.includes(a.key)?1:0))
function projectPins(pose=mode==='live'?state:paintedState||state){
 const ready=(mode==='live'||mode==='still'&&frameReady)&&!area.classList.contains('waiting')&&!area.classList.contains('load-failed');
 cinema.render(pose,w,h,ready,current,mode);
 guide.view(pose,w,h,ready,mode==='still'&&assist?'assist':mode);
 const portal=$('#collectionPortal');
 const sy0=Math.sin(pose.yaw),cy0=Math.cos(pose.yaw),sp0=Math.sin(pose.pitch),cp0=Math.cos(pose.pitch),f0=h*.5/Math.tan(pose.fov/2);
 const px=3.7-pose.x,py=2.32-pose.y,pz=-5.6-pose.z,fd0=sy0*px-cy0*pz,dp=fd0*cp0+py*sp0;
 const xx=w*.5+f0*(cy0*px+sy0*pz)/dp,yy=h*.5-f0*(py*cp0-fd0*sp0)/dp;
 portal.hidden=!(ready&&dp>.8&&xx>94&&xx<w-94&&yy>145&&yy<h-175&&current===0&&w>650);
 if(!portal.hidden){portal.style.left=xx+'px';portal.style.top=yy+'px'}
 if(!ready){for(const hit of hits)hit.btn.hidden=true;return}
 const lowerTop=$('#lower').getBoundingClientRect().top,blockedRects=[...document.querySelectorAll('#guideDock,#filmDock,#artifactWing,header')].map(el=>el.getBoundingClientRect());
 const occupied=[],sy=Math.sin(pose.yaw),cy=Math.cos(pose.yaw),sp=Math.sin(pose.pitch),cp=Math.cos(pose.pitch)
 const f=h*.5/Math.tan(pose.fov/2)
 for(const hit of hits){
    const {pos,normal,key,btn}=hit
    let x=pos[0]-pose.x,y=pos[1]-pose.y,z=pos[2]-pose.z
    const model=key==='248'
    if(model){
      x=-pose.x;y=1.255-pose.y;z=.43-pose.z
    }
    const fd=sy*x-cy*z,depth=fd*cp+y*sp,dist=Math.hypot(x,y,z),facing=-(normal[0]*x+normal[2]*z)/dist
    let sx=w*.5+f*(cy*x+sy*z)/depth,syy=h*.5-f*(y*cp-fd*sp)/depth
    hit.projected=[sx,syy,depth,dist]
    let ok=depth>.27&&(model||facing>.207)&&sx>21&&sx<w-21&&syy>Math.min(88,h*.177)&&syy<lowerTop-18
    hit.selectable=ok
    if(!ok||!showPins||(!model&&dist>6.6&&!principal.includes(key))||(!model&&dist>14.55&&pose.zoom<1.1)){btn.hidden=true;continue}
    if(!model){
      // Suppress markers when the model occludes the lower showcases.
      const t=(.43-pose.z)/z
      if(t>0&&t<1&&Math.abs(pose.x+t*x)<1.8&&pose.y+t*y<1.79){btn.hidden=true;continue}
    }
    if(!model&&dist>=6.6){syy+=Math.min(39,f*hit.h*.29/depth)}
    if(!model&&dist<6.6){
       syy+=Math.min(f*(hit.h*.262)/depth,57)
    }
    if(blockedRects.some(r=>{return sx>r.left-21&&sx<r.right+21&&syy>r.top-21&&syy<r.bottom+21})){btn.hidden=true;continue}
    const threshold=w<650?49:62
    if(occupied.some(o=>Math.hypot(sx-o[0],syy-o[1])<threshold)){btn.hidden=true;continue}
    occupied.push([sx,syy]);btn.hidden=false
    btn.style.setProperty('--x',sx+'px');btn.style.setProperty('--y',syy+'px')
    btn.style.setProperty('--offset',(clamp(sx,110,w-110)-sx)+'px')
 }
}
function updateFov(){
 const ratio=w/h
 const base=Math.min(1.258,Math.max(.698,.54/ratio))
 state.fov=Math.min(1.55*base+1,1.945,2*Math.atan(base/state.zoom))
 $('#in').disabled=state.zoom>2.89;$('#out').disabled=state.zoom<.72
}
function draw(fast=false){
 if(!(w>0&&h>0))return;
 area.dataset.camera=[state.x,state.y,state.z].map(v=>v.toFixed(3)).join(',');
 updateFov();
 if(mode==='live'){
   lastDraw=performance.now();try{projectPins(state);renderer(state,w,h,fast,guide.sprite())}
   catch(err){console.warn('Hall render unavailable:',err);renderer=null;assist=true;mode='loading';syncLiveButton();area.removeAttribute('data-view');go(current,true,true);return}
 }else if(mode==='still'&&textureReady){
   try{pano.draw(assist?assistPose():state,w,h,fast)}catch{frameReady=false;textureReady=false;area.classList.remove('waiting');area.classList.add('load-failed');loading.hidden=false;loading.querySelector('span').textContent='畫面繪製失敗';loading.querySelector('button').hidden=false;projectPins()}
 }
}
function refresh(){
 if(frame)return
 frame=requestAnimationFrame(()=>{frame=0;draw(true);clearTimeout(finish);finish=setTimeout(()=>draw(false),115)})
}
function onResize(){
 w=area.clientWidth;h=area.clientHeight
 draw()
}
if('ResizeObserver' in window)new ResizeObserver(onResize).observe(area);else window.addEventListener('resize',onResize)
function zoom(amount){
 state.zoom=clamp(amount,.7,2.9)
 refresh()
}
function touched(){$('#tip').classList.add('gone');$('#ground').hidden=true}
function resetPosition(i){
 let [x,y,z,yaw,pitch]=stations[i]
 return {x,y:mode==='live'?1.68:y,z,yaw:yaw*rads,pitch,zoom:1}
}
function cancelTravel(){
 stamp++;active=false;area.classList.remove('moving')
}
function inModel(x,z){return Math.abs(x)<2.22&&z>-.92&&z<1.78}
function legal(x,z){
 if(Math.abs(x)>4.83||z<-6.74||z>6.75||inModel(x,z))return false
 if(Math.abs(x)>3.79&&Math.abs(Math.abs(z)-3.47)<2.09)return false
 if(z>6.08&&Math.abs(Math.abs(x)-3.36)<1.02)return false
 if(z>6.26&&Math.abs(Math.abs(x)-2.08)<.71)return false
 if(z<-6.08&&Math.abs(Math.abs(x)-2.95)<.81)return false
 return true
}
function assistPose(){
 const [ax,ay,az]=stations[current],dx=state.x-ax,dy=state.y-ay,dz=state.z-az;
 const k=Math.min(1,2.6/Math.max(.01,Math.hypot(dx,dy,dz)));
 return {...state,x:ax+dx*k,y:ay+dy*k,z:az+dz*k,offset:[dx*k,dy*k,dz*k],reference:[ax,ay,az]};
}
function closestStation(){
 let best=current,distance=Math.hypot(state.x-stations[current][0],state.z-stations[current][2]);
 stations.forEach(([x,,z],i)=>{const d=Math.hypot(state.x-x,state.z-z);if(d+.75<distance){best=i;distance=d}});
 return best;
}
function move(x,z){
 if(assist&&anchorLoading)return;
 if(legal(x,z)){state.x=x;state.z=z}
 else if(legal(x,state.z))state.x=x
 else if(legal(state.x,z))state.z=z
 if(assist&&!liveLoading&&!anchorLoading&&mode==='still'&&frameReady){const next=closestStation();if(next!==current)go(next,false,true)}
 if(mode==='live'){const next=closestStation();if(next!==current){current=next;updateHeading();area.dataset.station=String(current);if(current===0)cinema.allow();else cinema.leave()}}
}
function smoothTo(target,ms=780){
 cancelTravel()
 const start=performance.now(),token=stamp,old={...state}
 let d=target.yaw-old.yaw
 d=Math.atan2(Math.sin(d),Math.cos(d))
 let points=[old,target]
 const blocked=(p,q)=>Array.from({length:35},(_,k)=>k/34).some(t=>inModel(p.x+(q.x-p.x)*t,p.z+(q.z-p.z)*t))
 if(blocked(old,target)){
   let sign=Math.sign(old.x+target.x)||1
   let corners=[{x:sign*2.53,z:2.06},{x:sign*2.53,z:-1.23}]
   if(old.z<target.z)corners.reverse()
   for(const q of corners)if(blocked(points.at(-2),target)&&!blocked(points.at(-2),q))points.splice(-1,0,q)
 }
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.z-points[i].z))
 const len=lengths.reduce((a,b)=>a+b,0)
 function travel(now){
  if(stamp!==token)return
  const t=reduced?1:clamp((now-start)/ms,0,1),e=t*t*(3-2*t)
  let distance=e*len,j=0
  while(j<lengths.length-1&&distance>lengths[j]){distance-=lengths[j];j++}
  const s=distance/Math.max(.0001,lengths[j])
  for(let k of ['x','z'])state[k]=points[j][k]+(points[j+1][k]-points[j][k])*s
  for(let k of ['pitch','zoom','y'])state[k]=old[k]+(target[k]-old[k])*e
  state.yaw=old.yaw+d*e
  draw(t<1)
  if(t<1)requestAnimationFrame(travel)
  else{Object.assign(state,target);area.classList.remove('moving');active=false;draw()}
 }
 area.classList.add('moving');active=true
 requestAnimationFrame(travel)
}
let loadSeq=0
async function go(i,initial=false,preserve=false){
 if(pop.open)pop.close()
 if(((i%6)+6)%6!==0)cinema.leave();else cinema.allow()
 if(!initial)touched()
 cancelTravel()
 current=((i%6)+6)%6
 updateHeading()
 if(liveLoading&&mode==='loading'&&!assist){Object.assign(state,resetPosition(current));return}
 let here=current,seq=++loadSeq
 let target=resetPosition(current);anchorLoading=true
 if(mode==='live'&&!initial){anchorLoading=false;smoothTo(target,Math.min(1250,440+Math.hypot(target.x-state.x,target.z-state.z)*89));return}
 if(mode==='live'){anchorLoading=false;Object.assign(state,target);draw();return}
 textureReady=false;frameReady=false;clearTimeout(finish);clearTimeout(loadingTimer);
 area.classList.add('waiting');area.classList.remove('load-failed');delete area.dataset.painted;area.dataset.quality='loading';
 if(!preserve)Object.assign(state,target);projectPins();loading.hidden=true;
 loading.querySelector('span').textContent='正在載入 '+halls[here].title;loading.querySelector('button').hidden=true;
 loadingTimer=setTimeout(()=>{if(seq===loadSeq&&!frameReady)loading.hidden=false},220);
 try{
   const [loaded]=await Promise.all([pano.load(here,()=>seq===loadSeq&&mode!=='live'),guide.prepare()]);
   if(mode==='live'||seq!==loadSeq||!loaded)return;
   mode='still';textureReady=true;anchorLoading=false;draw(false);setTimeout(()=>{if(!liveLoading&&seq===loadSeq)pano.prefetch((here+1)%6)},850)
 }catch{
   if(mode!=='live'&&seq===loadSeq){mode='still';anchorLoading=false;textureReady=false;frameReady=false;clearTimeout(loadingTimer);area.classList.remove('waiting');area.classList.add('load-failed');loading.hidden=false;loading.querySelector('span').textContent='展區載入失敗';loading.querySelector('button').hidden=false;projectPins()}
 }
}
let liveLoading=false;
const liveButton=$('#liveMode');
function syncLiveButton(){
 area.dataset.assist=String(assist&&mode!=='live');setPad(mode==='live'||assist,assist&&mode!=='live');if(liveLoading)$('#tip span:last-child').textContent='正在準備自由走動';
 liveButton.disabled=liveLoading;liveButton.setAttribute('aria-pressed',String(mode==='live'));
 liveButton.title=liveButton.ariaLabel=liveLoading?'即時 3D 載入中':mode==='live'?'切換至深度全景走動':assist?'重試即時 3D':'啟用即時 3D 自由走動';
 liveButton.querySelector('span').textContent=liveLoading?'載入中…':mode==='live'?'3D 走動':assist?'深度全景':'自由走動';
}
async function switchLive(){
 if(liveLoading)return;
 if(mode==='live'){assist=true;mode='loading';syncLiveButton();go(current,true,true);return}
 liveLoading=true;syncLiveButton();
 try{
   if(!renderer){
     renderer=await prepareScene(async()=>{
      const {realScene}=await import('./renderer.js?v=heritage13')
      return realScene(canvas,data,$('#historyFilm'))
     })
   }
   cancelTravel();loadSeq++;clearTimeout(loadingTimer);loading.hidden=true;mode='live';state.y=1.68;assist=false;anchorLoading=false;frameReady=true;area.classList.remove('waiting','load-failed');area.dataset.view='live';area.dataset.painted='true';area.dataset.quality='3d';draw();
 }catch(e){console.warn('Hall 3D unavailable:',e);assist=true;say('已啟用深度全景走動；仍可使用 WASD 或搖桿移動');if(mode!=='still'&&!area.classList.contains('waiting'))go(current,true,true);else if(textureReady)draw(false)}
 finally{liveLoading=false;syncLiveButton()}
}
liveButton.onclick=switchLive;
async function init(){
 const deep=/^#hall-([0-5])$/.exec(location.hash);if(deep)current=Number(deep[1]);
 Object.assign(state,resetPosition(current));updateFov();updateHeading();projectPins();
 $('#entryCurtain span').textContent='正在準備'+halls[current].title
 await switchLive()
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null;assist=true;mode='loading';syncLiveButton();area.removeAttribute('data-view');go(current,true,true)})
loading.querySelector('button').onclick=()=>go(current,true);
$('#home').onclick=()=>go(0)
$('#reset').onclick=()=>go(current)
$('#in').onclick=()=>zoom(state.zoom*1.22)
$('#out').onclick=()=>zoom(state.zoom/1.22)
$('#markers').onclick=e=>{
 showPins=!showPins;const b=e.currentTarget
 b.innerHTML=icon(showPins?'spot':'hidden');b.title=b.ariaLabel=showPins?'隱藏展品光點':'顯示展品光點'
 b.setAttribute('aria-pressed',String(showPins));projectPins()
}
const full=$('#full')
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)full.hidden=true
full.onclick=async()=>{
 try{
  const elem=document.documentElement
  if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  else await (elem.requestFullscreen||elem.webkitRequestFullscreen).call(elem)
 }catch{say('此瀏覽器無法切換全螢幕')}
}
for(let type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,()=>{
 const on=!!(document.fullscreenElement||document.webkitFullscreenElement);full.title=full.ariaLabel=on?'退出全螢幕':'全螢幕';full.innerHTML=icon(on?'small':'full')
})
document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{cinema.leave();ui[b.dataset.action]()})
function windowState(){return state}
function findHit(x,y){
 if(mode!=='live'&&!frameReady)return;const state=mode==='live'?windowState():paintedState;
 // Pick against the actual wall and table planes, including foreshortening.
 const d=direction(x,y)
 let near=999,selected
 for(const item of hits){
  let [px,py,pz]=item.pos
  if(item.key==='248'){
    let a=0,b=200
    for(const [v,dir,lo,hi] of [[state.x,d.x,-1.91,1.91],[state.y,d.y,0,1.95],[state.z,d.z,-.52,1.38]]){
      let m=(lo-v)/dir,n=(hi-v)/dir
      a=Math.max(a,Math.min(m,n));b=Math.min(b,Math.max(m,n))
    }
    if(a<b&&a>0&&a<near){near=a;selected=item}
    continue
  }
  if(item.normal[0]*d.x+item.normal[2]*d.z>=-.005)continue
  const side=Math.abs(item.normal[0])>.75
  let distance=side?(px-state.x)/d.x:(pz-state.z)/d.z
  let horizontal=side?state.z+d.z*distance-pz:state.x+d.x*distance-px
  if(distance>.015&&distance<near&&Math.abs(horizontal)<item.w*.54&&Math.abs(state.y+d.y*distance-py)<item.h*.57){near=distance;selected=item}
 }
 return selected
}
function direction(x,y){
 const state=mode==='live'?windowState():paintedState||windowState();
 let u=(2*x-w)/h*Math.tan(state.fov/2),v=(1-2*y/h)*Math.tan(state.fov/2)
 let a=Math.cos(state.pitch)-v*Math.sin(state.pitch)
 return {x:a*Math.sin(state.yaw)+u*Math.cos(state.yaw),y:Math.sin(state.pitch)+v*Math.cos(state.pitch),z:-a*Math.cos(state.yaw)+u*Math.sin(state.yaw)}
}
function ground(x,y){
 const d=direction(x,y)
 if(mode!=='live'||d.y>=-.08)return
 const t=-state.y/d.y,gx=state.x+t*d.x,gz=state.z+t*d.z
 if(legal(gx,gz))return {x:gx,z:gz}
}
let pointers=new Map(),dragged=false,suppress=false,startX=0,startY=0,dragX=0,dragY=0,pinch=1,initialZoom=1
function span(){let [a,b]=[...pointers.values()];return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
area.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.target.closest('button,a')||area.classList.contains('waiting'))return
 cancelTravel();$('#ground').hidden=true
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 try{area.setPointerCapture(e.pointerId)}catch{}
 if(pointers.size===1){
  suppress=false;dragged=false;startX=dragX=e.clientX;startY=dragY=e.clientY
 }else if(pointers.size===2){pinch=span();initialZoom=state.zoom;dragged=true}
})
area.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId)){
  if(e.target.closest('button')){$('#ground').hidden=true;return}
  if(e.pointerType!=='mouse'||active)return
  let hover=findHit(e.clientX,e.clientY),g=hover?null:ground(e.clientX,e.clientY),el=$('#ground')
  area.style.cursor=hover?'pointer':g?'crosshair':'grab';el.hidden=!g
  if(g){el.style.top=e.clientY+'px';el.style.left=e.clientX+'px'}
  return
 }
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(pointers.size>1){zoom(initialZoom*span()/pinch);return}
 if(!dragged&&Math.hypot(e.clientX-startX,e.clientY-startY)<5)return
 touched();dragged=true;area.classList.add('dragging');area.style.cursor='grabbing'
 let scale=state.fov/h*1.17
 state.yaw-=(e.clientX-dragX)*scale
 state.pitch=clamp(state.pitch+(e.clientY-dragY)*scale,-1.405,1.415)
 dragX=e.clientX;dragY=e.clientY;refresh()
})
function end(e){
 if(!pointers.has(e.pointerId))return
 pointers.delete(e.pointerId)
 if(pointers.size){const p=pointers.values().next().value;dragX=p.x;dragY=p.y;return}
 area.classList.remove('dragging');area.style.cursor='grab';suppress=dragged
 if(!dragged&&e.type==='pointerup'&&!area.classList.contains('waiting')){
   const x=e.clientX,y=e.clientY
   const pin=document.elementFromPoint(x,y)?.closest('.pin')
   const hit=pin?hits.find(h=>h.btn===pin):findHit(x,y)
   if(hit){cinema.leave();touched();ui.detail(keyIndex(hit.key));return}
   const pos=ground(x,y)
   if(pos){touched();smoothTo({...state,...pos,y:1.77},720);return}
   if(mode==='still'&&!assist&&frameReady&&direction(x,y).y<-.12){
     const d=direction(x,y),t=-state.y/d.y
     let options=stations.map(([xx,yy,zz],i)=>({i,d:Math.hypot(xx-state.x-t*d.x,zz-state.z-t*d.z)})).filter(o=>o.i!==current).sort((a,b)=>a.d-b.d)
     if(options.length)go(options[0].i)
   }
 }
}
area.addEventListener('pointerup',end);area.addEventListener('pointercancel',end);area.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))end(e)})
area.addEventListener('pointerleave',()=>$('#ground').hidden=true)
area.addEventListener('wheel',e=>{if(e.target.closest('button')||area.classList.contains('waiting'))return;e.preventDefault();zoom(state.zoom*Math.exp(-.00145*clamp(e.deltaY,-190,190)))},{passive:false})
let keys=new Set(),pressFrame=0,then=0
function walk(t){
 let dt=Math.min(.054,(t-then)/1000);then=t
 if(document.querySelector('dialog[open]')||pop.open||cinema.isOpen()||guide.isOpen()||!keys.size){keys.clear();pressFrame=0;draw();return}
 const delta=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
 state.yaw+=delta('arrowright','arrowleft')*dt*1.32
 state.pitch=clamp(state.pitch+delta('arrowup','arrowdown')*dt*1.2,-1.405,1.415)
 const f=delta('w','s')*dt*2.68,r=delta('d','a')*dt*2.68
 if(mode==='live'&&(f||r)){
   let c=Math.cos(state.yaw),s=Math.sin(state.yaw)
   move(state.x+c*r+s*f,state.z+s*r-c*f)
   state.y+=(1.77-state.y)*dt*3
 }
 draw(true);pressFrame=requestAnimationFrame(walk)
}
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||pop.open||cinema.isOpen()||guide.isOpen()||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,video'))return
 let k=e.key.toLowerCase()
 if(/^[1-6]$/.test(k)){go(Number(k)-1);return}
 if(k==='f'){guide.interactNearest();return}
 if(k==='m'){cinema.leave();ui.map();return}
 if(k==='c'){cinema.leave();ui.catalog();return}
 if(k==='r'){go(current);return}
 if(k==='v'){cinema.open();return}
 if(k==='+'||k==='='){zoom(state.zoom*1.12);return}
 if(k==='-'){zoom(state.zoom/1.12);return}
 if(!['arrowup','arrowdown','arrowright','arrowleft','w','a','s','d'].includes(k))return
 e.preventDefault();touched();cancelTravel()
 if(mode==='live'||assist||liveLoading)return; if(k.length===1){if(!e.repeat)go(current+('wd'.includes(k)?1:-1));return}
 keys.add(k);if(!pressFrame){then=performance.now();pressFrame=requestAnimationFrame(walk)}
})
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>{keys.clear();pointers.clear();area.classList.remove('dragging')})
const setPad=controls(state,()=>(mode==='live'||assist&&mode==='still'&&(frameReady||anchorLoading))&&!pop.open&&!guide.isOpen()&&!cinema.isOpen(),(x,z)=>{
 move(x,z)
},draw,()=>{cancelTravel();touched();clearTimeout(finish)})
init()
let idleLast=0;
 function animate(t){
  if(mode==='live'&&renderer&&!renderer.engine.xr.isPresenting&&!document.hidden&&!active&&!frame&&!document.querySelector('dialog[open]')&&!pop.open&&!guide.isOpen()&&!cinema.isOpen()&&t-lastDraw>32&&t-idleLast>32){idleLast=t;try{renderer(state,w,h,false,guide.sprite())}catch(err){console.warn(err);renderer=null;assist=true;mode='loading';syncLiveButton();area.removeAttribute('data-view');go(current,true,true)}}
  requestAnimationFrame(animate)
 }
 requestAnimationFrame(animate)

import {setupExplore,record} from './explore.js?v=heritage13'
setupExplore({current:()=>current,go,state,guide,stations:stations.map(([x,,z,yaw])=>({x,z,yaw:yaw*rads})),legal,engine:()=>mode==='live'?renderer:null,say})
