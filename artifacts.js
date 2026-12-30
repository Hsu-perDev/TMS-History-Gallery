import {T} from './museum-models.js';
import {artifacts,museumSource} from './objects-data.js';
import {positions,newEngine,buildRoom,studioScene,studioCamera,roomCamera,roomLook} from './artifacts-engine.js';

const $=s=>document.querySelector(s), byId=id=>document.getElementById(id);
const N=artifacts.length,P=Math.PI,TAU=2*P,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mod=(n,m)=>(n%m+m)%m;
const room=$('#room'),canvas=$('#roomCanvas'),still=$('#roomStill'),pins=$('#roomPins'),dialog=$('#objectDialog'),stage=$('#objectStage');
let current=-1,roomLive=false,roomRenderer,world,roomCam,roomState={x:0,z:8.5,yaw:0,pitch:0},roomRaf=0,roomMoving=false;
let viewed=new Set();try{viewed=new Set(JSON.parse(localStorage.getItem('tms-objects-1')||'[]'))}catch{}
const picture=(id,kind)=>'objects/'+id+'-'+kind+'.webp';
const poster=$('#poster'),spin=$('#spin'),modelCanvas=$('#objectCanvas');
let objIndex=-1,angle=.26,tilt=.22,zoom=1,viewerRenderer,viewerWorld,viewerLive=false,viewerFailed=false,photoMode=false,atlasReady=false,atlasVersion=0,photoIndex=0,auto=0,viewerRAF=0;
const text=(id,val)=>byId(id).textContent=val;
const b=(className,html,fn)=>{let el=document.createElement('button');el.className=className;el.innerHTML=html;el.type='button';el.onclick=fn;return el};
const rail=$('#rail'),mapPins=$('#mapPins'),indexGrid=$('#indexGrid'),railButtons=[],mapButtons=[],hotspots=[];
for(let i=0;i<N;i++){
 const a=artifacts[i];
 let el=b('',`<img src="${picture(a.id,'poster')}" alt="" loading="lazy"><span>${a.label}</span>`,()=>{if(current===i)openObject(i);else selectStop(i)});
 el.setAttribute('aria-label','前往'+a.name+'展櫃');rail.append(el);railButtons.push(el);
 let mb=b('map-case',a.label,()=>{$('#mapDialog').close();selectStop(i)});
 mb.style.left=(i===8?50:i<4?20:80)+'%';mb.style.top=(i===8?9:24+(i%4)*19)+'%';mapPins.append(mb);mapButtons.push(mb);
 indexGrid.append(b('index-card',`<img src="${picture(a.id,'poster')}" alt="" loading="lazy"><span class="card-text"><small>${a.cat} · ${a.date}</small><strong>${a.name}</strong></span>`,()=>{$('#indexDialog').close();selectStop(i);openObject(i)}));
 let hb=b('hotspot',a.label,()=>{selectStop(i);openObject(i)});hb.title='細看'+a.name;hb.hidden=true;pins.append(hb);hotspots.push(hb);
}
function setMode(){
 text('modeInfo',roomLive?'即時 3D · WASD 移動':'立體展場 · 定點參觀');
 text('roomHint',current===-1?(roomLive?'拖曳環視 · 點選展櫃 · WASD 移動':'點選展櫃或下方展品，左右滑動切換'):(roomLive?'點選展櫃細看器物 · 拖曳環視':'點選展品開啟 360° 模型'));
}
function selectStop(i,opts={}){
 current=i<0?-1:mod(i,N);const a=artifacts[current];
 $('#exhibit').classList.toggle('at-entry',current<0);
 text('currentKind',a?a.cat+' · '+a.date:'文物典藏室');
 text('currentName',a?a.name:'請選擇一件展品');
 $('#inspect').hidden=!a; still.src='objects/room-'+(a?a.id:'entry')+'.webp';
 if(a)still.alt=a.name+'所在的立體展櫃';else still.alt='從入口望向典藏室兩側展櫃';
 railButtons.forEach((el,j)=>{el.classList.toggle('on',j===current);el.setAttribute('aria-current',String(j===current));mapButtons[j].classList.toggle('on',j===current)});
 if(a&&!opts.noScroll){const el=railButtons[current],r=rail.getBoundingClientRect(),e=el.getBoundingClientRect();rail.scrollTo({left:Math.max(0,rail.scrollLeft+(e.left-r.left)-(r.width-e.width)/2),behavior:'smooth'})}
 if(roomLive){
   if(current<0)roomState={x:0,z:8.5,yaw:0,pitch:0};
   else{const p=positions[current];roomState={x:p.x+Math.sin(p.yaw)*2.8,z:p.z+Math.cos(p.yaw)*2.8,yaw:p.yaw,pitch:0}}
   requestRoom();
 }else fallbackPins();
 setMode();
}
function fallbackPins(){
 const rect=room.getBoundingClientRect(),scale=Math.max(rect.width/1120,rect.height/700);
 function pos(i,x,y){let px=rect.width/2+(x/100-.5)*1120*scale,py=rect.height/2+(y/100-.5)*700*scale;let el=hotspots[i];el.hidden=px<32||px>rect.width-32||py<135||py>rect.height-150;if(!el.hidden){el.style.left=px+'px';el.style.top=py+'px'}}
 hotspots.forEach(el=>el.hidden=true);
 if(current>=0){const el=hotspots[current];el.hidden=false;el.style.left='50%';el.style.top=rect.height<600?'51%':'52%';return;}
 // The wide entrance view shows the closest cases and the far end.
 const entryCam=new T.PerspectiveCamera(68,1120/700,.06,50);entryCam.position.set(0,1.65,8.5);entryCam.lookAt(0,1.35,-7.5);entryCam.updateMatrixWorld();for(const i of [3,7,1,5,8]){const p=positions[i];let v=new T.Vector3(p.x,1.8,p.z).project(entryCam);pos(i,(v.x*.5+.5)*100,(-v.y*.5+.5)*100)}
}
function projectPins(){
 if(!world||!roomCam)return;
 const W=room.clientWidth,H=room.clientHeight;
 for(let i=0;i<N;i++){
  const p=positions[i],v=new T.Vector3(p.x,1.85,p.z).project(roomCam);
  const x=(v.x*.5+.5)*W,y=(-v.y*.5+.5)*H,el=hotspots[i];
  let distance=Math.hypot(p.x-roomState.x,p.z-roomState.z);
  el.hidden=v.z<-1||v.z>1||x<32||x>W-32||y<130||y>H-145||(distance>9.5&&i!==8);
  if(!el.hidden){el.style.left=x+'px';el.style.top=y+'px';el.style.zIndex=String(Math.round(100-distance*5))}
 }
}
function drawRoom(){
 roomRaf=0;if(!roomLive||!world)return;
 try{
  roomCamera(roomCam,roomState.x,roomState.z,roomState.yaw,roomState.pitch);
  roomRenderer.render(world.scene,roomCam);projectPins();
 }catch(err){disableRoom()}
}
function requestRoom(){if(!roomRaf)roomRaf=requestAnimationFrame(drawRoom)}
function sizeRoom(){
 if(!roomLive){fallbackPins();return;}
 roomRenderer.setSize(room.clientWidth,room.clientHeight,false);
 roomCam.aspect=room.clientWidth/Math.max(room.clientHeight,1);roomCam.updateProjectionMatrix();requestRoom();
}
function disableRoom(){if(!roomLive&&!roomRenderer)return;roomLive=false;canvas.hidden=true;still.hidden=false;try{roomRenderer?.dispose()}catch{}roomRenderer=null;fallbackPins();setMode()}
async function initRoom(){
 try{
  roomRenderer=newEngine(canvas,false);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();disableRoom()},{once:true});
  world=await buildRoom();roomCam=new T.PerspectiveCamera(68,1,.06,50);
  // Render repeatedly for a short warm-up while photographs and textures load.
  roomLive=true;canvas.hidden=false;still.hidden=true;sizeRoom();selectStop(current,{noScroll:true});
  let n=0;let warm=setInterval(()=>{if(!roomLive||++n>20){clearInterval(warm);return}requestRoom()},220);
 }catch(e){disableRoom();setMode()}
}
let roomPointer=null;
room.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.button>0||roomPointer)return;room.focus({preventScroll:true});roomPointer={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};try{room.setPointerCapture(e.pointerId)}catch{}roomMoving=false});
room.addEventListener('pointermove',e=>{
 if(roomPointer?.id!==e.pointerId)return;
 let dx=e.clientX-roomPointer.x,dy=e.clientY-roomPointer.y;
 if(Math.hypot(e.clientX-roomPointer.startX,e.clientY-roomPointer.startY)>6)roomMoving=true;
 if(roomLive&&roomMoving){roomState.yaw-=dx*.006;roomState.pitch=clamp(roomState.pitch+dy*.005,-.63,.63);requestRoom()}
 roomPointer.x=e.clientX;roomPointer.y=e.clientY;
});
room.addEventListener('pointerup',e=>{
 if(roomPointer?.id!==e.pointerId)return;
 let dx=e.clientX-roomPointer.startX;roomPointer=null;
 if(roomMoving){if(!roomLive&&Math.abs(dx)>45)selectStop(current<0?(dx<0?0:N-1):mod(current+(dx<0?1:-1),N));return}
 if(roomLive&&world){let r=room.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),roomCam);
  let closest=ray.intersectObjects(world.cases.map(c=>c.unit),true)[0];if(closest){let o=closest.object;while(o&&!world.cases.some(c=>c.unit===o))o=o.parent;const i=world.cases.findIndex(c=>c.unit===o);if(i>=0){selectStop(i);openObject(i);return}}
  // A click on the aisle moves toward it.
  if(Math.abs(ray.ray.direction.y)>.07&&ray.ray.direction.y<0){const t=-ray.ray.origin.y/ray.ray.direction.y;let p=ray.ray.at(t,new T.Vector3());if(t<15){roomState.x=clamp(p.x,-2.6,2.6);roomState.z=clamp(p.z,-5.8,8.65);requestRoom()}}
 }else if(current>=0)openObject(current);
});
room.addEventListener('pointercancel',()=>{roomPointer=null});
room.addEventListener('lostpointercapture',e=>{if(roomPointer?.id===e.pointerId)roomPointer=null});
room.addEventListener('keydown',e=>{
 if(e.target.closest('button'))return;
 let key=e.key.toLowerCase();if(!['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown','enter','home','r'].includes(key))return;
 e.preventDefault();
 if(key==='enter'&&current>=0){openObject(current);return}
 if(key==='r'||key==='home'){selectStop(-1);return}
 if(!roomLive){if(['arrowleft','a','arrowup','w'].includes(key))selectStop(current<0?N-1:mod(current-1,N));else selectStop(current+1);return;}
 let dx=0,dz=0;
 if(key==='arrowleft')roomState.yaw+=.15;else if(key==='arrowright')roomState.yaw-=.15;
 else if(key==='arrowup'||key==='w'){dx=-Math.sin(roomState.yaw)*.46;dz=-Math.cos(roomState.yaw)*.46}
 else if(key==='arrowdown'||key==='s'){dx=Math.sin(roomState.yaw)*.46;dz=Math.cos(roomState.yaw)*.46}
 else if(key==='a'){dx=-Math.cos(roomState.yaw)*.46;dz=Math.sin(roomState.yaw)*.46}
 else if(key==='d'){dx=Math.cos(roomState.yaw)*.46;dz=-Math.sin(roomState.yaw)*.46}
 roomState.x=clamp(roomState.x+dx,-2.6,2.6);roomState.z=clamp(roomState.z+dz,-5.8,8.65);requestRoom();
});
$('#prevStop').onclick=()=>selectStop(current<0?N-1:mod(current-1,N));
$('#nextStop').onclick=()=>selectStop(current+1);
$('#home').onclick=()=>selectStop(-1);
$('#inspect').onclick=()=>{if(current>=0)openObject(current)};
$('#openMap').onclick=()=>$('#mapDialog').showModal();
$('#openIndex').onclick=()=>$('#indexDialog').showModal();
for(const d of [$('#mapDialog'),$('#indexDialog')]){d.querySelector('[data-close]').onclick=()=>d.close();d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}}
window.addEventListener('resize',()=>{sizeRoom();sizeModel()});

function stopAuto(){if(auto){clearInterval(auto);auto=0}$('#autoTurn').setAttribute('aria-pressed','false');$('#autoTurn').textContent='自動旋轉'}
function updateZoom(){text('zoomVal',Math.round(zoom*100)+'%');$('#zoomOut').disabled=zoom<=.8;$('#zoomIn').disabled=zoom>=2.6}
function drawModel(){
 viewerRAF=0;if(photoMode||!dialog.open)return;
 if(viewerLive&&viewerWorld){
  try{studioCamera(viewerWorld.camera,angle,tilt,zoom);viewerRenderer.render(viewerWorld.scene,viewerWorld.camera);}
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
 $('#modelTab').setAttribute('aria-pressed',String(!photoMode));$('#photoTab').setAttribute('aria-pressed',String(photoMode));
 text('viewerStatus',photoMode?'校史館原始影像 · 點選縮圖切換':viewerLive?'拖曳旋轉 · 雙指或滾輪縮放':'拖曳或按旋轉按鈕 · 12 個立體視角 · 可縮放');
 requestModel();
}
function loseViewer(){viewerLive=false;viewerFailed=true;try{viewerRenderer?.dispose()}catch{}viewerRenderer=null;viewerWorld=null;showModelSurface()}
function startViewer(id){
 if(viewerFailed)return;
 try{
  if(!viewerRenderer){viewerRenderer=newEngine(modelCanvas,true);modelCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();loseViewer()},{once:true})}
  if(viewerWorld){viewerWorld.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(let m of (Array.isArray(o.material)?o.material:[o.material]))m.dispose()}})}
  viewerWorld=studioScene(id);viewerLive=true;showModelSurface();sizeModel();let n=0;const v=atlasVersion;
  let warm=setInterval(()=>{if(!dialog.open||!viewerLive||v!==atlasVersion||++n>14){clearInterval(warm);return}requestModel()},200);
 }catch(e){loseViewer()}
}
function loadPhoto(k){
 const a=artifacts[objIndex];if(!a)return;photoIndex=k;
 const [id,caption]=a.pics[k];$('#originalPhoto').src='art/'+id+'.webp';$('#originalPhoto').alt=caption;text('photoCaption',caption);
 Array.from($('#photoAlternates').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===k)));
}
function openObject(i){
 objIndex=mod(i,N);const a=artifacts[objIndex];stopAuto();pointerMap.clear();viewerLive=false;
 viewed.add(a.id);try{localStorage.setItem('tms-objects-1',JSON.stringify([...viewed]))}catch{}
 text('objectCat',a.cat);text('objectTitle',a.name);text('objectDate',a.date);
 text('objectType',a.held?'原館記載館藏 · 參考史照重建':'原館史料 · 歷史形態示意');
 text('objectStory',a.story);text('objectDetail',a.detail);text('objectCount',(objIndex+1)+' / '+N);
 $('#sourceLink').href=museumSource+a.ref;
 $('#photoAlternates').replaceChildren(...a.pics.map(([id,caption],k)=>{let el=b('',`<img src="art/${id}.webp" alt="">`,()=>loadPhoto(k));el.setAttribute('aria-label',caption);return el}));
 loadPhoto(0);photoMode=false;angle=.26;tilt=a.id==='book'||a.id==='ledger'?.37:.22;zoom=1;
 atlasReady=false;const v=++atlasVersion;
 spinnerReset(a);
 if(!dialog.open){dialog.showModal();dialog.scrollTop=0;}$('.object-info').scrollTop=0;
 showModelSurface();
 const load=new Image();let retried=false;
 load.onload=()=>{if(v!==atlasVersion)return;spin.style.backgroundImage='url("'+load.src+'")';atlasReady=true;showModelSurface()};
 load.onerror=()=>{if(v!==atlasVersion)return;if(!retried){retried=true;load.src=picture(a.id,'spin')+'?retry=1'}else if(!viewerLive)text('viewerStatus','立體視角暫時無法載入，可觀看模型封面或原館照片')};
 load.src=picture(a.id,'spin');
 requestAnimationFrame(()=>{if(v===atlasVersion&&dialog.open)startViewer(a.id)});
}
function spinnerReset(a){poster.src=picture(a.id,'poster');poster.alt=a.name+'的立體模型';spin.style.backgroundImage='none'}
function close(){stopAuto();dialog.close()}
dialog.addEventListener('close',()=>{stopAuto();pointerMap.clear()});
dialog.addEventListener('cancel',stopAuto);
$('#closeObject').onclick=close;
$('#locateObject').onclick=()=>{selectStop(objIndex);close()};
$('#priorObject').onclick=()=>{selectStop(objIndex-1);openObject(objIndex-1)};
$('#followingObject').onclick=()=>{selectStop(objIndex+1);openObject(objIndex+1)};
$('#modelTab').onclick=()=>{photoMode=false;showModelSurface();sizeModel()};
$('#photoTab').onclick=()=>{photoMode=true;stopAuto();showModelSurface()};
function rotate(delta){angle=mod(angle+delta,TAU);requestModel()}
function setZoom(v){zoom=clamp(v,.8,2.6);requestModel()}
$('#turnLeft').onclick=()=>{stopAuto();rotate(-TAU/12)};
$('#turnRight').onclick=()=>{stopAuto();rotate(TAU/12)};
$('#front').onclick=()=>{stopAuto();angle=.26;requestModel()};
$('#back').onclick=()=>{stopAuto();angle=.26+P;requestModel()};
$('#zoomIn').onclick=()=>setZoom(zoom*1.22);$('#zoomOut').onclick=()=>setZoom(zoom/1.22);
$('#resetView').onclick=()=>{stopAuto();angle=.26;tilt=artifacts[objIndex]?.id==='book'||artifacts[objIndex]?.id==='ledger'?.37:.22;zoom=1;requestModel()};
$('#autoTurn').onclick=()=>{if(auto){stopAuto();return}$('#autoTurn').setAttribute('aria-pressed','true');$('#autoTurn').textContent='停止旋轉';auto=setInterval(()=>rotate(viewerLive?.037:TAU/12),viewerLive?40:500)};
const pointerMap=new Map();let pinchStart=0,pinchZoom=1;
const dist=()=>{const [a,c]=[...pointerMap.values()];return Math.max(1,Math.hypot(a.x-c.x,a.y-c.y))};
stage.addEventListener('pointerdown',e=>{if(photoMode||e.button>0)return;stopAuto();try{stage.setPointerCapture(e.pointerId)}catch{}pointerMap.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointerMap.size===2){pinchStart=dist();pinchZoom=zoom}});
stage.addEventListener('pointermove',e=>{if(!pointerMap.has(e.pointerId)||photoMode)return;let last=pointerMap.get(e.pointerId),dx=e.clientX-last.x,dy=e.clientY-last.y;pointerMap.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointerMap.size>=2){setZoom(pinchZoom*dist()/pinchStart);return}angle=mod(angle-dx*.009,TAU);tilt=clamp(tilt+dy*.006,-.75,1.25);requestModel()});
function up(e){pointerMap.delete(e.pointerId)}
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);stage.addEventListener('lostpointercapture',up);window.addEventListener('blur',()=>{pointerMap.clear();roomPointer=null});
stage.addEventListener('wheel',e=>{if(!photoMode){e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.0012))}},{passive:false});
stage.addEventListener('keydown',e=>{if(photoMode)return;let k=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','0'].includes(k))return;e.preventDefault();stopAuto();if(k==='ArrowLeft')rotate(-TAU/12);else if(k==='ArrowRight')rotate(TAU/12);else if(k==='+'||k==='=')setZoom(zoom*1.2);else if(k==='-')setZoom(zoom/1.2);else if(k==='0')$('#resetView').click();else{tilt=clamp(tilt+(k==='ArrowUp'?.15:-.15),-.75,1.25);requestModel()}});
selectStop(-1);initRoom();
const initial=artifacts.findIndex(a=>a.id===location.hash.slice(1));if(initial>=0){selectStop(initial);openObject(initial)}
