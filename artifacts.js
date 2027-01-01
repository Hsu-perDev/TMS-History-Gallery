import {controls} from './walk.js?v=walk102'
import {setupGuide} from './guide.js?v=atlas11'
import {icon} from './icons.js';
import {artifacts,museumSource} from './objects-data.js';
import {makePanorama} from './collection-panorama.js?v=atlas11';

const $=s=>document.querySelector(s), byId=id=>document.getElementById(id);
const N=artifacts.length,P=Math.PI,TAU=2*P,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mod=(n,m)=>(n%m+m)%m;
const room=$('#space'),pins=$('#pins'),dialog=$('#objectDialog'),stage=$('#objectStage');
const picture=(id,kind)=>'objects/'+id+'-'+kind+'.webp';
const poster=$('#poster'),spin=$('#spin'),modelCanvas=$('#objectCanvas');
let viewed=new Set();try{viewed=new Set(JSON.parse(localStorage.getItem('tms-objects-1')||'[]'))}catch{}
const labels=['藤椅','算術課本','學生手冊','橄欖球衣','紀念銀杯','校徽浮雕','冬季制服','球隊徽章','女籃錦旗'];
const cases=artifacts.map((a,i)=>({x:i<4?-4.15:i<8?4.15:0,z:i<4?-6.15+3.35*i:i<8?-6.15+3.35*(i-4):-8.1,yaw:i<4?-P/2:i<8?P/2:0,a}));
const nodes=[{id:'entry',name:'器物與時光',label:'入口',x:0,z:8.15,yaw:0,pitch:0},...cases.map((c,i)=>({id:c.a.id,name:labels[i],label:labels[i],x:c.x-Math.sin(c.yaw)*2.85,z:c.z+Math.cos(c.yaw)*2.85,yaw:c.yaw,pitch:0}))];
let current=0,desired=0,state={x:0,y:1.68,z:8.15,yaw:0,pitch:0,zoom:1,fov:P/3},ready=false,loadSeq=0,showPins=true,frame=0,finish=0,statusTimer=0,idlePrefetch=0,viewTimer=0;
let width=0,height=0,paintedState=null,textureReady=false,stillReady=false,pendingStill='',stillRequested=-1;
let objIndex=-1,angle=.26,tilt=.22,zoom=1,viewerRenderer,viewerWorld,viewerLive=false,viewerFailed=false,photoMode=false,atlasReady=false,atlasVersion=0,photoIndex=0,auto=0,viewerRAF=0,enginePromise=null,engine=null,liveGeneration=0;
const text=(id,val)=>byId(id).textContent=val;
const b=(className,html,fn)=>{let el=document.createElement('button');el.className=className;el.innerHTML=html;el.type='button';el.onclick=fn;return el};
const strip=$('#strip'),mapPins=$('#mapPins'),indexGrid=$('#indexGrid'),railButtons=[],mapButtons=[],hotspots=[],indexButtons=[];
function say(message){text('status',message);$('#status').classList.add('on');clearTimeout(statusTimer);statusTimer=setTimeout(()=>$('#status').classList.remove('on'),2400)}
const loading=$('#loadingRoom');
let preparing=true,live=null,walking=false,liveCanvas=document.createElement('canvas'),liveFast=false,assist=false,anchorLoading=false,lastDraw=0
liveCanvas.id='walkScene';liveCanvas.hidden=true;room.prepend(liveCanvas)
function free(x,z){
 if(Math.abs(x)>5.29||Math.abs(z)>9.23)return false
 if(Math.abs(x)<.99&&[3.75,-2.5].some(v=>Math.abs(z-v)<1.32))return false
 if(Math.abs(x+2.05)<.88&&Math.abs(z-8.55)<.49)return false
 return !cases.some((c,i)=>Math.abs(x-c.x)<(i===8?1.52:1.09)&&Math.abs(z-c.z)<(i===8?1.09:1.52))
}
function stride(x,z){
 if(assist&&anchorLoading)return;
 if(free(x,state.z))state.x=x
 if(free(state.x,z))state.z=z
 if(assist){if(anchorLoading||!ready)return;let best=current,distance=Math.hypot(nodes[current].x-state.x,nodes[current].z-state.z);nodes.forEach((n,i)=>{const d=Math.hypot(n.x-state.x,n.z-state.z);if(d+.7<distance){best=i;distance=d}});if(best!==current)go(best,false,true);return}
 let best=0,distance=3.45
 cases.forEach((c,i)=>{const dx=c.x-state.x,dz=c.z-state.z,d=Math.hypot(dx,dz)
 if(d<distance&&dx*Math.sin(state.yaw)-dz*Math.cos(state.yaw)>d*.55){best=i+1;distance=d}})
 if(current!==best){desired=current=best;updateHeading(current)}
}
const setPad=controls(state,()=>walking&&ready||assist&&(ready||anchorLoading),stride,draw,()=>{touched();clearTimeout(finish)})
function fallback(){
 preparing=false;walking=false;assist=true;room.dataset.assist='true';live=null;liveCanvas.hidden=true;setPad(true,true);room.dataset.view='ready';if(!textureReady&&!room.classList.contains('waiting'))go(desired,true,true);else if(textureReady)draw(false);say('已啟用深度全景走動；仍可使用 WASD 或搖桿移動')
}
liveCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()})
async function bootWalk(){
 try{
  const {walkRoom}=await import('./walk-room.js?v=atlas11')
  live=await walkRoom(liveCanvas)
  ++loadSeq;stopPrefetch();clearTimeout(viewTimer);clearTimeout(finish)
  if(!ready){current=desired;resetState(current)}
  preparing=false;assist=false;room.dataset.assist='false';textureReady=false;walking=ready=true;liveCanvas.hidden=false;loading.hidden=true
  room.classList.remove('waiting','load-failed');room.dataset.sharp='false';room.dataset.view='walk';room.dataset.quality='3d';room.dataset.painted='true'
  setPad(true);draw()
 }catch(e){console.warn('Collection 3D unavailable:',e);fallback()}
}
setInterval(()=>{if(walking&&!document.hidden&&performance.now()-lastDraw>48&&!liveFast&&!frame&&!document.querySelector('dialog[open]')){try{live(state,width,height,false,guide.sprite())}catch{fallback()}}},50)

const nativeSupported=()=>width>0&&height>0&&width/height>=.92&&width/height<=1.777;
function nativePose(pose){const n=nodes[current];return nativeSupported()&&stillReady&&Math.hypot(pose.x-n.x,pose.z-n.z)<.025&&Math.abs(mod(pose.yaw-n.yaw+P,TAU)-P)<.0001&&Math.abs(pose.pitch-n.pitch)<.0001&&Math.abs(pose.zoom-1)<.001}
function painted(quality,pose,pw,ph){
 if(!textureReady||pw!==width||ph!==height)return;
 if(nativePose(state)&&!nativePose(pose))pose={...state};
 paintedState={...pose};ready=true;room.dataset.painted='true';room.dataset.station=String(current);room.dataset.quality=quality;room.dataset.view='ready';
 const sharp=nativePose(pose);
 if(sharp&&pendingStill)room.style.backgroundImage='url("'+pendingStill+'")';room.dataset.sharp=String(sharp);room.classList.remove('waiting','load-failed');clearTimeout(viewTimer);loading.hidden=true;
 guide.view(pose,width,height,true,assist?'assist':'still');projectPins(pose);
}
const pano=makePanorama($('#view'),$('#pano'),()=>{if(textureReady)draw(false)},painted,{ultraWidth:7680,hdWidth:6144,upgradeDelay:650,depthUrl:'guide/collection-depth8.bin'});
function ensureStill(i,seq){
 // Portrait-mode phones do not waste resources on a photo that will be
 // cropped out; their high-resolution view is projected directly.
 if(!nativeSupported()||stillRequested===seq)return;
 stillRequested=seq;const small=navigator.connection?.saveData||Number(navigator.deviceMemory||4)<4;
 const url=(ultra)=>'objects/room-'+(ultra?'ultra-':'')+nodes[i].id+'.webp?v='+ (ultra?'museum8':'gallery4');
 async function get(ultra){const im=new Image();im.decoding='async';im.src=url(ultra);await im.decode();return im.src}
 (async()=>{let src;try{src=await get(!small)}catch{try{src=await get(false)}catch{return}}if(seq!==loadSeq)return;stillReady=true;pendingStill=src;if(ready&&nativePose(state))draw(false)})()
}
const guide=setupGuide({area:room,kind:'collection',current:()=>current,go,canOpen:()=>!Array.from(document.querySelectorAll('dialog')).some(d=>d.open)});
for(let i=0;i<nodes.length;i++){
 const n=nodes[i],el=b('',`<div><img src="objects/thumb-${n.id}.webp" alt="" ${i>4?'loading="lazy"':''} decoding="async"></div><span>${n.label}</span>`,()=>go(i));
 el.ariaLabel=i===0?'回到典藏室入口':'前往'+artifacts[i-1].name+'展櫃';el.title=el.ariaLabel;strip.append(el);railButtons.push(el);
}
for(let i=0;i<N;i++){
 const a=artifacts[i],c=cases[i];
 let mb=b('map-case',a.label,()=>{$('#mapDialog').close();go(i+1)});mb.style.left=(i===8?50:i<4?19:81)+'%';mb.style.top=(i===8?9:24+(i%4)*19)+'%';mapPins.append(mb);mapButtons.push(mb);
 let card=b('index-card',`<img src="${picture(a.id,'poster')}" alt="" loading="lazy" decoding="async"><span class="card-text"><small>${a.cat} · ${a.date}</small><strong>${a.name}</strong></span>`,()=>{$('#indexDialog').close();go(i+1);openObject(i)});indexGrid.append(card);indexButtons.push(card);
 let hb=b('pin'+(viewed.has(a.id)?' read':''),`<i></i><span>${a.name}</span>`,e=>{e.stopPropagation();openObject(i)});hb.ariaLabel='查看'+a.name;hb.title=a.name;hb.hidden=true;pins.append(hb);hotspots.push(hb);
}
function touched(){ $('#tip').classList.add('gone');$('#ground').hidden=true; }
function updateHeading(i){
 text('num',String(i+1).padStart(2,'0'));text('title',nodes[i].name);
 $('#inspect').title=i?'細看'+artifacts[i-1].name:'閱讀展區導覽';
 railButtons.forEach((el,j)=>el.setAttribute('aria-current',String(j===i)));
 mapButtons.forEach((el,j)=>el.classList.toggle('on',i===j+1));$('#mapEntry').classList.toggle('on',i===0);
 const el=railButtons[i],r=strip.getBoundingClientRect(),e=el.getBoundingClientRect();
 strip.scrollTo({left:Math.max(0,strip.scrollLeft+e.left-r.left-(r.width-e.width)/2),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
}
function updateFov(){
 const ratio=width/Math.max(height,1),base=Math.min(1.20,Math.max(walking?.698:Math.tan(P/6),.54/ratio));
 state.fov=Math.min(1.945,2*Math.atan(base/state.zoom));$('#in').disabled=state.zoom>=2.89;$('#out').disabled=state.zoom<=.71;
}
function projectPins(pose=paintedState||state){
 const sy=Math.sin(pose.yaw),cy=Math.cos(pose.yaw),sp=Math.sin(pose.pitch),cp=Math.cos(pose.pitch),f=height*.5/Math.tan(pose.fov*.5),occupied=[];
 const portal=$('#returnPortal'),dx=-pose.x,dy=2.42-pose.y,dz=9.42-pose.z,fd=sy*dx-cy*dz,depth=fd*cp+dy*sp;
 const px=width*.5+f*(cy*dx+sy*dz)/depth,py=height*.5-f*(dy*cp-fd*sp)/depth;
 portal.hidden=!(ready&&depth>.25&&px>68&&px<width-68&&py>100&&py<height-155);
 if(!portal.hidden){portal.style.left=px+'px';portal.style.top=py+'px'}
 const lower=$('#lower').getBoundingClientRect().top,blockedRects=[...document.querySelectorAll('#guideDock,header')].map(el=>el.getBoundingClientRect());
 const order=cases.map((c,i)=>({c,i,dist:Math.hypot(c.x-pose.x,c.z-pose.z)})).sort((a,b)=>a.dist-b.dist);
 for(const {c,i,dist} of order){
   const el=hotspots[i],x=c.x-pose.x,y=1.86-pose.y,z=c.z-pose.z,fd=sy*x-cy*z,depth=fd*cp+y*sp,sx=width*.5+f*(cy*x+sy*z)/depth,yy=height*.5-f*(y*cp-fd*sp)/depth;
   const front=(c.x-pose.x)*Math.sin(c.yaw)+(pose.z-c.z)*Math.cos(c.yaw); // cases face the centre aisle
   const blocked=blockedRects.some(r=>{return sx>r.left-20&&sx<r.right+20&&yy>r.top-20&&yy<r.bottom+20});
   const ok=ready&&!blocked&&showPins&&depth>.30&&dist<12.9&&front>0&&sx>23&&sx<width-23&&yy>76&&yy<lower-22&&!occupied.some(([xx,y])=>Math.hypot(sx-xx,yy-y)<54);
   el.hidden=!ok;if(!ok)continue;
   occupied.push([sx,yy]);el.style.setProperty('--x',sx+'px');el.style.setProperty('--y',yy+'px');el.style.setProperty('--offset',(clamp(sx,100,width-100)-sx)+'px');
 }
}
function assistPose(){const n=nodes[current],ax=n.x,ay=1.68,az=n.z,dx=state.x-ax,dy=state.y-ay,dz=state.z-az,k=Math.min(1,2.6/Math.max(.01,Math.hypot(dx,dy,dz)));return {...state,x:ax+dx*k,y:ay+dy*k,z:az+dz*k,offset:[dx*k,dy*k,dz*k],reference:[ax,ay,az]}}
function draw(fast=false){if(!width||!height)return;room.dataset.camera=[state.x,state.y,state.z].map(v=>v.toFixed(3)).join(',');updateFov();if(walking){
 lastDraw=performance.now();liveFast=fast;paintedState={...state};room.dataset.station=String(current)
 guide.view(state,width,height,true,'live');projectPins(state)
 try{live(state,width,height,fast,guide.sprite())}catch{fallback()}
 return
}if(textureReady)try{if(!fast&&nativePose(state)&&ready)painted(pano.quality(),state,width,height);else pano.draw(assist?assistPose():state,width,height,fast)}catch{ready=false;textureReady=false;room.classList.remove('waiting');room.classList.add('load-failed');loading.hidden=false;loading.querySelector('span').textContent='畫面繪製失敗';loading.querySelector('button').hidden=false;projectPins();guide.view(state,width,height,false,assist?'assist':'still')}}
function refresh(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;draw(true);clearTimeout(finish);finish=setTimeout(()=>draw(false),125)})}
function sizeRoom(){width=room.clientWidth;height=room.clientHeight;if(textureReady)ensureStill(current,loadSeq);draw()}
if('ResizeObserver'in window)new ResizeObserver(sizeRoom).observe(room);else window.addEventListener('resize',sizeRoom);
function setZoom(n){state.zoom=clamp(n,.70,2.9);refresh()}
function resetState(i){const n=nodes[i];Object.assign(state,{x:n.x,y:1.68,z:n.z,yaw:n.yaw,pitch:n.pitch,zoom:1});updateFov()}
function stopPrefetch(){if(idlePrefetch){clearTimeout(idlePrefetch);idlePrefetch=0}}
function prefetchNext(i){stopPrefetch();if(navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType))return;idlePrefetch=setTimeout(()=>{pano.prefetch(mod(i+1,nodes.length));idlePrefetch=0},800)}
async function go(i,initial=false,preserve=false){
 const next=mod(i,nodes.length);desired=next;anchorLoading=true;stopPrefetch();const seq=++loadSeq;
 if(!initial)touched();
 updateHeading(next);if(walking){anchorLoading=false;current=next;resetState(next);draw();return}ready=false;textureReady=false;stillReady=false;pendingStill='';stillRequested=-1;clearTimeout(finish);room.dataset.sharp='false';room.dataset.quality='loading';room.classList.add('waiting');room.classList.remove('load-failed');delete room.dataset.painted;guide.view(state,width,height,false,assist?'assist':'still');
 hotspots.forEach(el=>el.hidden=true);$('#returnPortal').hidden=true;
 clearTimeout(viewTimer);loading.hidden=true;loading.querySelector('span').textContent='正在載入 '+nodes[next].name;loading.querySelector('button').hidden=true;
 viewTimer=setTimeout(()=>{if(seq===loadSeq&&!ready)loading.hidden=false},220);
 try{
  const loaded=await pano.load(next,()=>seq===loadSeq);
  if(seq!==loadSeq||!loaded)return;
  current=next;anchorLoading=false;if(!preserve)resetState(current);textureReady=true;
  draw(false);if(!preserve)ensureStill(current,seq);prefetchNext(current);
 }catch{
  if(seq!==loadSeq)return;
  ready=false;textureReady=false;anchorLoading=false;current=next;if(!preserve)resetState(current);clearTimeout(viewTimer);room.classList.remove('waiting');room.classList.add('load-failed');loading.hidden=false;loading.querySelector('span').textContent='展區載入失敗';loading.querySelector('button').hidden=false;
 }
}
function direction(x,y){const state=paintedState||getState();const u=(2*x-width)/height*Math.tan(state.fov/2),v=(1-2*y/height)*Math.tan(state.fov/2),f=Math.cos(state.pitch)-v*Math.sin(state.pitch);return {x:f*Math.sin(state.yaw)+u*Math.cos(state.yaw),y:Math.sin(state.pitch)+v*Math.cos(state.pitch),z:-f*Math.cos(state.yaw)+u*Math.sin(state.yaw)}}
function getState(){return state}
function pick(x,y){const state=paintedState||getState();
 const d=direction(x,y);let best=-1,near=1e6;
 for(let i=0;i<cases.length;i++){const c=cases[i],sx=i<8?.77:1.24,sz=i<8?1.24:.77;
  let a=0,b=1e6;
  for(const [v,dir,lo,hi] of [[state.x,d.x,c.x-sx,c.x+sx],[state.y,d.y,0,2.99],[state.z,d.z,c.z-sz,c.z+sz]]){
   if(Math.abs(dir)<1e-7){if(v<lo||v>hi){a=1e6;b=-1}continue}
   let f=(lo-v)/dir,g=(hi-v)/dir;a=Math.max(a,Math.min(f,g));b=Math.min(b,Math.max(f,g));
  }
  if(a<b&&a>.02&&a<near){near=a;best=i}
 }
 return best;
}
function ground(x,y){if(walking||assist)return null;const state=paintedState||getState();
 const d=direction(x,y);if(d.y>-.12)return null;
 const t=-state.y/d.y,xx=state.x+d.x*t,zz=state.z+d.z*t;
 if(Math.abs(xx)>3.05||zz<-8.4||zz>9)return null;
 const opts=nodes.map((n,i)=>({i,d:Math.hypot(n.x-xx,n.z-zz)})).filter(o=>o.i!==current).sort((a,b)=>a.d-b.d);
 return opts[0]&&opts[0].d<4.1?opts[0].i:null;
}
let pointers=new Map(),dragged=false,startX=0,startY=0,lastX=0,lastY=0,pinch=1,initialZoom=1;
const span=()=>{const [a,b]=[...pointers.values()];return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
room.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.target.closest('button,a')||!ready)return;
 room.focus({preventScroll:true});pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{room.setPointerCapture(e.pointerId)}catch{}
 if(pointers.size===1){dragged=false;startX=lastX=e.clientX;startY=lastY=e.clientY}else if(pointers.size===2){pinch=span();initialZoom=state.zoom;dragged=true}
 $('#ground').hidden=true;
});
room.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId)){
  if(!ready||e.pointerType!=='mouse'||e.target.closest('button')){$('#ground').hidden=true;return}
  const hover=pick(e.clientX,e.clientY),g=hover<0?ground(e.clientX,e.clientY):null;room.style.cursor=hover>=0?'pointer':g!==null?'crosshair':'grab';
  const el=$('#ground');el.hidden=g===null;if(g!==null){el.style.top=e.clientY+'px';el.style.left=e.clientX+'px'}return;
 }
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size>1){setZoom(initialZoom*span()/pinch);touched();return}
 if(!dragged&&Math.hypot(e.clientX-startX,e.clientY-startY)<5)return;
 dragged=true;touched();room.classList.add('dragging');room.style.cursor='grabbing';
 let scale=state.fov/height*1.17;state.yaw-= (e.clientX-lastX)*scale;state.pitch=clamp(state.pitch+(e.clientY-lastY)*scale,-1.40,1.40);lastX=e.clientX;lastY=e.clientY;refresh();
});
function endPointer(e){
 if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);
 if(pointers.size){const p=pointers.values().next().value;lastX=p.x;lastY=p.y;return}
 room.classList.remove('dragging');room.style.cursor='grab';
 if(dragged||!ready||e.type!=='pointerup')return;
 const i=pick(e.clientX,e.clientY);if(i>=0){openObject(i);return}
 const g=ground(e.clientX,e.clientY);if(g!==null)go(g);
}
room.addEventListener('pointerup',endPointer);room.addEventListener('pointercancel',endPointer);room.addEventListener('lostpointercapture',endPointer);
room.addEventListener('pointerleave',()=>$('#ground').hidden=true);
room.addEventListener('wheel',e=>{if(!ready||e.target.closest('button,a'))return;e.preventDefault();touched();setZoom(state.zoom*Math.exp(-.00145*clamp(e.deltaY,-190,190)))},{passive:false});
loading.querySelector('button').onclick=()=>go(desired,true);
$('#prevStop').onclick=()=>go(desired-1);$('#nextStop').onclick=()=>go(desired+1);
$('#reset').onclick=()=>{if(!ready){go(desired);return}resetState(current);draw();$('#tip').classList.remove('gone')};
$('#in').onclick=()=>setZoom(state.zoom*1.22);$('#out').onclick=()=>setZoom(state.zoom/1.22);
$('#markers').onclick=e=>{showPins=!showPins;const b=e.currentTarget;b.innerHTML=icon(showPins?'spot':'hidden');b.title=b.ariaLabel=showPins?'隱藏展品光點':'顯示展品光點';b.setAttribute('aria-pressed',String(showPins));projectPins()};
$('#inspect').onclick=()=>desired?openObject(desired-1):$('#helpDialog').showModal();
$('#mapEntry').onclick=()=>{$('#mapDialog').close();go(0)};
$('#openMap').onclick=()=>$('#mapDialog').showModal();
$('#openIndex').onclick=()=>$('#indexDialog').showModal();
$('#openHelp').onclick=()=>$('#helpDialog').showModal();
for(const d of [$('#mapDialog'),$('#indexDialog'),$('#helpDialog')]){
 d.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>d.close());
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
}
$('#searchObjects').oninput=e=>{const q=e.target.value.trim().toLowerCase();let count=0;indexButtons.forEach((b,i)=>{const a=artifacts[i];b.hidden=!([a.name,a.label,a.cat,a.date,a.story].join(' ').toLowerCase().includes(q));if(!b.hidden)count++});$('#emptyIndex').hidden=count>0};
const full=$('#full');
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)full.hidden=true;
full.onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);else await(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)}catch{say('此瀏覽器無法切換全螢幕')}};
for(const t of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(t,()=>{const on=!!(document.fullscreenElement||document.webkitFullscreenElement);full.title=full.ariaLabel=on?'退出全螢幕':'全螢幕';full.innerHTML=icon(on?'small':'full')});
let keys=new Set(),keyFrame=0,keyThen=0;
function walk(t){let dt=Math.min(.05,(t-keyThen)/1000);keyThen=t;if(!keys.size||document.querySelector('dialog[open]')||!ready){keyFrame=0;draw(false);return}const delta=(a,b)=>Number(keys.has(a))-Number(keys.has(b));state.yaw+=delta('arrowright','arrowleft')*dt*1.35;state.pitch=clamp(state.pitch+delta('arrowup','arrowdown')*dt*1.2,-1.40,1.40);draw(true);keyFrame=requestAnimationFrame(walk)}
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select'))return;let k=e.key.toLowerCase();
 if(/^[0-9]$/.test(k)){go(Number(k));return}
 if(k==='f'){guide.interactNearest();return}if(k==='m'){$('#mapDialog').showModal();return}if(k==='c'){$('#indexDialog').showModal();return}if(k==='r'){$('#reset').click();return}
 if(k==='+'||k==='='){setZoom(state.zoom*1.12);return}if(k==='-'){setZoom(state.zoom/1.12);return}
 if(walking||assist||preparing)return; if(['w','a','s','d'].includes(k)){e.preventDefault();if(!e.repeat)go(desired+('wd'.includes(k)?1:-1));return}
 if(k.startsWith('arrow')){e.preventDefault();touched();keys.add(k);if(!keyFrame){keyThen=performance.now();keyFrame=requestAnimationFrame(walk)}}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();pointers.clear();room.classList.remove('dragging')});
window.addEventListener('resize',sizeModel);

function stopAuto(){if(auto){clearInterval(auto);auto=0}$('#autoTurn').setAttribute('aria-pressed','false');$('#autoTurn').textContent='自動旋轉'}
function updateZoom(){text('zoomVal',Math.round(zoom*100)+'%');$('#zoomOut').disabled=zoom<=.8;$('#zoomIn').disabled=zoom>=2.6}
function drawModel(){
 viewerRAF=0;if(photoMode||!dialog.open)return;
 if(viewerLive&&viewerWorld){
  try{engine.studioCamera(viewerWorld.camera,angle,tilt,zoom);viewerRenderer.render(viewerWorld.scene,viewerWorld.camera);}
  catch{loseViewer()}
 }else{
  const index=mod(Math.round((angle-.26)/TAU*12),12);let col=index%4,row=Math.floor(index/4);
  spin.style.backgroundPosition=(col/3*100)+'% '+(row/2*100)+'%';
  const tr='translate(-50%,-50%) scale('+zoom+')';spin.style.transform=tr;poster.style.transform=tr;
 }
 updateZoom();
}
function requestModel(){if(!viewerRAF)viewerRAF=requestAnimationFrame(drawModel)}
function sizeModel(){
 if(!dialog.open||!viewerLive||!viewerWorld)return;
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 viewerRenderer.setSize(w,h,false);viewerWorld.camera.aspect=w/h;
 // Keep the entire artifact framed on narrow, portrait screens.
 viewerWorld.camera.fov=34; if(w/h<.9)viewerWorld.camera.fov=2*Math.atan(Math.tan(34*P/360)/Math.max(w/h,.5))*180/P;
 viewerWorld.camera.updateProjectionMatrix();requestModel();
}
function showModelSurface(){
 stage.classList.toggle('photo-mode',photoMode);
 poster.hidden=photoMode||viewerLive||atlasReady;
 spin.hidden=photoMode||viewerLive||!atlasReady;
 modelCanvas.hidden=photoMode||!viewerLive;
 $('#photoPanel').hidden=!photoMode;
 $('#modelTools').hidden=photoMode;
 $('#modelTab').setAttribute('aria-pressed',String(!photoMode&&!viewerLive));$('#photoTab').setAttribute('aria-pressed',String(photoMode));$('#liveTab').setAttribute('aria-pressed',String(!photoMode&&viewerLive));
 text('viewerStatus',photoMode?(artifacts[objIndex]?.pics.length>1?'校史館原始影像 · 點選縮圖切換':'校史館原始影像'):viewerLive?'拖曳旋轉 · 雙指或滾輪縮放':'拖曳旋轉 · 快速預覽（12 個視角）');
 requestModel();
}
function disposeWorld(){
 if(!viewerWorld)return;
 viewerWorld.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(let m of (Array.isArray(o.material)?o.material:[o.material]))m.dispose()}});
 viewerWorld=null;
}
function loseViewer(){viewerLive=false;viewerFailed=true;try{disposeWorld();viewerRenderer?.dispose()}catch{}viewerRenderer=null;showModelSurface();text('viewerStatus','此裝置無法即時渲染，已切回 360° 快速預覽')}
async function startViewer(){
 if(viewerFailed){text('viewerStatus','此裝置不支援即時 3D，請使用快速預覽');return}
 const token=++liveGeneration,v=atlasVersion,id=artifacts[objIndex]?.id;
 stopAuto();photoMode=false;$('#liveTab').disabled=true;text('viewerStatus','即時 3D 載入中…');
 try{
  enginePromise ||= import('./artifacts-engine.js?v=museum8');
  engine=await enginePromise;
  if(!dialog.open||token!==liveGeneration||v!==atlasVersion)return;
  if(!viewerRenderer){viewerRenderer=engine.newEngine(modelCanvas,false);modelCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();loseViewer()},{once:true})}
  disposeWorld();viewerWorld=engine.studioScene(id);viewerLive=true;showModelSurface();sizeModel();
  let n=0;let warm=setInterval(()=>{if(!dialog.open||!viewerLive||v!==atlasVersion||++n>12){clearInterval(warm);return}requestModel()},230);
 }catch{if(token===liveGeneration)loseViewer()}
 finally{$('#liveTab').disabled=false}
}
function loadPhoto(k){
 const a=artifacts[objIndex];if(!a)return;photoIndex=k;
 const [id,caption]=a.pics[k];$('#originalPhoto').src='art/'+id+'.webp';$('#originalPhoto').alt=caption;text('photoCaption',caption);
 Array.from($('#photoAlternates').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===k)));
}
function openObject(i){
 objIndex=mod(i,N);const a=artifacts[objIndex];stopAuto();pointerMap.clear();liveGeneration++;viewerLive=false;disposeWorld();$('#liveTab').disabled=false;
 record(a.pics[0][0]);viewed.add(a.id);hotspots[objIndex].classList.add('read');try{localStorage.setItem('tms-objects-1',JSON.stringify([...viewed]))}catch{}
 text('objectCat',a.cat);text('objectTitle',a.name);text('objectDate',a.date);
 text('objectType',a.held?'原館記載館藏 · 參考史照重建':'原館史料 · 歷史形態示意');
 text('objectStory',a.story);text('objectDetail',a.detail);text('objectCount',(objIndex+1)+' / '+N);
 $('#sourceLink').href=museumSource+a.ref;
 $('#photoAlternates').replaceChildren(...a.pics.map(([id,caption],k)=>{let el=b('',`<img src="art/${id}.webp" alt="">`,()=>loadPhoto(k));el.setAttribute('aria-label',caption);return el}));
 $('#photoAlternates').hidden=a.pics.length<=1;
 photoIndex=0;$('#originalPhoto').removeAttribute('src');photoMode=false;angle=.26;tilt=a.id==='book'||a.id==='ledger'?.37:.22;zoom=1;
 atlasReady=false;const v=++atlasVersion;
 spinnerReset(a);
 if(!dialog.open){dialog.showModal();dialog.scrollTop=0;}$('.object-info').scrollTop=0;
 showModelSurface();
 const load=new Image();let retried=false;
 load.onload=()=>{if(v!==atlasVersion)return;spin.style.backgroundImage='url("'+load.src+'")';atlasReady=true;showModelSurface()};
 load.onerror=()=>{if(v!==atlasVersion)return;if(!retried){retried=true;load.src=picture(a.id,'spin')+'?retry=1'}else if(!viewerLive)text('viewerStatus','立體視角暫時無法載入，可觀看模型封面或原館照片')};
 load.src=picture(a.id,'spin');
 
}
function spinnerReset(a){poster.src=picture(a.id,'poster');poster.alt=a.name+'的立體模型';spin.style.backgroundImage='none'}
function close(){stopAuto();dialog.close()}
dialog.addEventListener('close',()=>{stopAuto();pointerMap.clear();liveGeneration++;viewerLive=false;disposeWorld();});
dialog.addEventListener('cancel',stopAuto);
$('#closeObject').onclick=close;
$('#locateObject').onclick=()=>{go(objIndex+1);close()};
$('#priorObject').onclick=()=>openObject(objIndex-1);
$('#followingObject').onclick=()=>openObject(objIndex+1);
$('#modelTab').onclick=()=>{liveGeneration++;viewerLive=false;photoMode=false;showModelSurface()};
$('#liveTab').onclick=()=>startViewer();
$('#photoTab').onclick=()=>{liveGeneration++;viewerLive=false;photoMode=true;stopAuto();loadPhoto(photoIndex);showModelSurface()};
function rotate(delta){angle=mod(angle+delta,TAU);requestModel()}
function setModelZoom(v){zoom=clamp(v,.8,2.6);requestModel()}
$('#turnLeft').onclick=()=>{stopAuto();rotate(-TAU/12)};
$('#turnRight').onclick=()=>{stopAuto();rotate(TAU/12)};
$('#front').onclick=()=>{stopAuto();angle=.26;requestModel()};
$('#back').onclick=()=>{stopAuto();angle=.26+P;requestModel()};
$('#zoomIn').onclick=()=>setModelZoom(zoom*1.22);$('#zoomOut').onclick=()=>setModelZoom(zoom/1.22);
$('#resetView').onclick=()=>{stopAuto();angle=.26;tilt=artifacts[objIndex]?.id==='book'||artifacts[objIndex]?.id==='ledger'?.37:.22;zoom=1;requestModel()};
$('#autoTurn').onclick=()=>{if(auto){stopAuto();return}$('#autoTurn').setAttribute('aria-pressed','true');$('#autoTurn').textContent='停止旋轉';auto=setInterval(()=>rotate(viewerLive?.037:TAU/12),viewerLive?40:500)};
const pointerMap=new Map();let pinchStart=0,pinchZoom=1;
const dist=()=>{const [a,c]=[...pointerMap.values()];return Math.max(1,Math.hypot(a.x-c.x,a.y-c.y))};
stage.addEventListener('pointerdown',e=>{if(photoMode||e.button>0)return;stopAuto();try{stage.setPointerCapture(e.pointerId)}catch{}pointerMap.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointerMap.size===2){pinchStart=dist();pinchZoom=zoom}});
stage.addEventListener('pointermove',e=>{if(!pointerMap.has(e.pointerId)||photoMode)return;let last=pointerMap.get(e.pointerId),dx=e.clientX-last.x,dy=e.clientY-last.y;pointerMap.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointerMap.size>=2){setModelZoom(pinchZoom*dist()/pinchStart);return}angle=mod(angle-dx*.009,TAU);tilt=clamp(tilt+dy*.006,-.75,1.25);requestModel()});
function up(e){pointerMap.delete(e.pointerId)}
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);stage.addEventListener('lostpointercapture',up);window.addEventListener('blur',()=>{pointerMap.clear()});
stage.addEventListener('wheel',e=>{if(!photoMode){e.preventDefault();setModelZoom(zoom*Math.exp(-e.deltaY*.0012))}},{passive:false});
stage.addEventListener('keydown',e=>{if(photoMode)return;let k=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','0'].includes(k))return;e.preventDefault();stopAuto();if(k==='ArrowLeft')rotate(-TAU/12);else if(k==='ArrowRight')rotate(TAU/12);else if(k==='+'||k==='=')setModelZoom(zoom*1.2);else if(k==='-')setModelZoom(zoom/1.2);else if(k==='0')$('#resetView').click();else{tilt=clamp(tilt+(k==='ArrowUp'?.15:-.15),-.75,1.25);requestModel()}});

sizeRoom();const initial=artifacts.findIndex(a=>a.id===location.hash.slice(1));go(initial>=0?initial+1:0,true);bootWalk();if(initial>=0)openObject(initial);
import {setupExplore,record} from './explore.js?v=atlas11'
setupExplore({collection:true,current:()=>current,go,state,guide,stations:nodes,legal:free,engine:()=>walking?live:null,say})
