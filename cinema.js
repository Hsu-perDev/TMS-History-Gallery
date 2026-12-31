// The original green wall is a vertical plane facing the entrance.
// Use the same camera projection as the panorama and the live WebGL renderer.
const W=960,H=540;
const left=-2.465,top=4.515,planeWidth=4.93,planeHeight=4.93*9/16,zWall=-7.45;
export function screenProjection(s,w,h){
 if(!(w>0&&h>0&&s.z>zWall+.1&&Number.isFinite(s.fov)&&s.fov>0))return null;
 const sy=Math.sin(s.yaw),cy=Math.cos(s.yaw),sp=Math.sin(s.pitch),cp=Math.cos(s.pitch),
 focal=h*.5/Math.tan(s.fov/2),x0=left-s.x,y0=top-s.y,z0=zWall-s.z,
 forward=sy*x0-cy*z0,
 D=forward*cp+y0*sp,dx=planeWidth/W,dy=-planeHeight/H,
 Du=sy*dx*cp,Dv=dy*sp,
 X=cy*x0+sy*z0,Xu=cy*dx,
 Y=y0*cp-forward*sp,Yu=-sy*dx*sp,Yv=dy*cp;
 const points=[[0,0],[W,0],[W,H],[0,H]].map(([u,v])=>{
   const d=D+Du*u+Dv*v;
   return {d,x:w*.5+focal*(X+Xu*u)/d,y:h*.5-focal*(Y+Yu*u+Yv*v)/d};
 });
 if(points.some(p=>p.d<.13||!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 if(Math.max(...xs)<0||Math.min(...xs)>w||Math.max(...ys)<0||Math.min(...ys)>h||
    Math.max(...xs)-Math.min(...xs)<25||Math.max(...ys)-Math.min(...ys)<14)return null;
 const m=[(w*.5*Du+focal*Xu)/D,(h*.5*Du-focal*Yu)/D,0,Du/D,
   w*.5*Dv/D,(h*.5*Dv-focal*Yv)/D,0,Dv/D,
   0,0,1,0,w*.5+focal*X/D,h*.5-focal*Y/D,0,1];
 return {matrix:m,points};
}

// Occlusion of the screen by the outer silhouette of the central miniature.
const modelVolumes=[];
function ringVolume(x,z,rings){
 const points=[];for(const [y,r] of rings)for(let j=0;j<8;j++){let a=(j+.5)*Math.PI/4;points.push([x+r*Math.cos(a),y,z+r*Math.sin(a)])}modelVolumes.push(points);
}
function block(x0,x1,y0,y1,z0,z1){let p=[];for(const x of [x0,x1])for(const y of [y0,y1])for(const z of [z0,z1])p.push([x,y,z]);modelVolumes.push(p)}
ringVolume(0,-.068,[[1.01,.296],[1.829,.296],[2.013,.372],[2.101,.18],[2.176,.029],[2.273,.007]]);
for(const x of [-1.366,1.366])ringVolume(x,1.063,[[1.01,.177],[1.528,.177],[1.718,.223],[1.806,.108],[1.881,.029],[1.978,.007]]);
block(-1.652,1.652,1.01,1.76,-.369,.097);
block(-.27,.27,1.01,1.784,.16,.31);
block(-1.86,1.86,0,1.002,-.535,1.39);
for(const x of [-1.528,1.528])block(x-.25,x+.25,1.01,1.506,-.35,1.34);
function hull(pts){
 if(pts.length<3)return [];
 const xy=pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 let low=[],high=[];for(const p of xy){while(low.length>1&&cross(low.at(-2),low.at(-1),p)<=0)low.pop();low.push(p)}
 for(const p of xy.slice().reverse()){while(high.length>1&&cross(high.at(-2),high.at(-1),p)<=0)high.pop();high.push(p)}
 return low.slice(0,-1).concat(high.slice(0,-1));
}
export function screenClip(s){
 if(s.z<-.65)return '';
 const polygons=modelVolumes.map(volume=>hull(volume.flatMap(([x,y,z])=>{
   const t=(zWall-s.z)/(z-s.z);if(t<=1||!Number.isFinite(t))return [];
   return [[(s.x+(x-s.x)*t-left)*W/planeWidth,(top-(s.y+(y-s.y)*t))*H/planeHeight]];
 }))).filter(p=>p.length>2);
 const contour=new Set([0,W]);for(const pts of polygons){for(const p of pts)if(p[0]>0&&p[0]<W)contour.add(p[0]);for(let i=1;i<96;i++)contour.add(W*i/96);}
 let overlap=false;const bottom=[...contour].sort((a,b)=>b-a).map(x=>{
  let y=H;
  for(const poly of polygons)for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    if(x<Math.min(a[0],b[0])||x>Math.max(a[0],b[0]))continue;
    const v=Math.abs(b[0]-a[0])<.0001?Math.min(a[1],b[1]):a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
    y=Math.min(y,v);
  }
  if(y<H)overlap=true;
  return Math.round(x/W*10000)/100+'% '+Math.max(0,Math.min(100,Math.round(y/H*10000)/100))+'%';
 });
 return overlap?'polygon(0 0,100% 0,'+bottom.join(',')+')':'';
}
export function setupCinema({area,notice,isOtherDialogOpen}){
 const $=id=>document.getElementById(id),screen=$('cinemaScreen'),video=$('historyFilm'),wall=$('wallMedia'),
    play=$('wallPlay'),expand=$('wallExpand'),modal=$('filmDialog'),large=$('largeFilm'),
    status=$('wallFilmStatus'),message=$('filmMessage'),audio=$('filmAudio');
 const playDisc=play.querySelector('.play-disc'),playLabel=play.querySelector('small');
 let pending=null,busy=false,playing=false,wasVisible=false,userPaused=false,blocked=false,hold=false;
 video.defaultMuted=true;video.muted=true;video.autoplay=true;
 function updateAudio(){audio.setAttribute('aria-pressed',String(!video.muted));audio.querySelector('small').textContent=video.muted?'開啟聲音':'關閉聲音';audio.title=audio.ariaLabel=video.muted?'開啟影片聲音':'關閉影片聲音'}
 audio.onclick=()=>{video.muted=!video.muted;updateAudio();if(video.paused){userPaused=false;hold=false;blocked=false;start()}};video.addEventListener('volumechange',updateAudio);updateAudio();
 const showStatus=(text)=>{status.textContent=text;status.hidden=!text;message.textContent=text;};
 function update(){
  playing=!video.paused&&!video.ended;
  screen.classList.toggle('playing',playing);screen.classList.toggle('buffering',busy);
  playDisc.textContent=busy?'…':playing?'Ⅱ':'▶';
  play.setAttribute('aria-label',busy?'取消影片載入':playing?'暫停校史影片':'在展牆播放校史影片');
  playLabel.textContent=busy?'載入中…':playing?'點擊暫停':'點擊播放 · 01:00';
 }
 async function start(auto=false){
   if(busy||!video.paused||(auto&&(userPaused||blocked||hold||document.hidden||isOtherDialogOpen())))return;
   const token={};pending=token;
   busy=true;if(!auto)showStatus('載入影片…');update();
   try{
     if(video.error)video.load();
     if(video.ended)video.currentTime=0;
     // Invoke native playback directly from the user gesture (iOS compatible).
     await video.play();
     if(pending===token)showStatus('');
   }catch(e){
     if(pending===token){
       if(auto)blocked=true;
       showStatus(e?.name==='NotAllowedError'?'請再按一次播放':'影片暫時無法播放，請再試一次');
       if(e?.name!=='NotAllowedError')notice('影片載入失敗，請稍後重試');
     }
   }finally{if(pending===token){pending=null;busy=false;update()}}
 }
 function pause(){
   pending=null;busy=false;video.pause();showStatus('');update();
 }
 function open(){
   if(isOtherDialogOpen())return;
   if(modal.open)return;
   // Reparent a single player: no duplicated audio or lost progress.
   const resume=playing||busy;userPaused=false;blocked=false;hold=false;
   large.append(video);video.controls=true;
   modal.showModal();
   if(resume){if(!busy)start()}else start();
 }
 function close(){
   if(modal.open)modal.close();
 }
 modal.addEventListener('close',()=>{
   video.controls=false;wall.append(video);
   if(wasVisible){screen.hidden=false;if(!userPaused)start(true)}else pause();
 });
 modal.addEventListener('cancel',()=>pause());
 modal.addEventListener('click',e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
 $('closeFilm').onclick=close;$('backToWall').onclick=close;
 $('filmShortcut').onclick=open;expand.onclick=open;
 play.onclick=()=>{if(busy||!video.paused&&!video.ended){userPaused=true;pause();return}userPaused=false;hold=false;blocked=false;start()};
 // On touch, tap play or expand without sending a drag to the background.
 for(let type of ['play','pause','ended','playing'])video.addEventListener(type,()=>{if(type==='playing')showStatus('');update()});
 video.addEventListener('waiting',()=>{if(!video.paused)showStatus('影片緩衝中…')});
 video.addEventListener('error',()=>{busy=false;pending=null;showStatus('影片載入失敗，請再按一次播放');update()});
 window.addEventListener('pagehide',()=>pause());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(wasVisible&&!modal.open)start(true)});
 function render(s,w,h,visible){
    let p=visible?screenProjection(s,w,h):null;
    screen.hidden=!p;
    if(p){screen.style.transform='matrix3d('+p.matrix.join(',')+')';screen.style.clipPath=screenClip(s);wasVisible=true;if(!modal.open)start(true);}
    else{if(wasVisible&&!modal.open)pause();wasVisible=false;}
 }
 function preview(w,h){
   const s={x:0,y:2.04,z:6.45,yaw:0,pitch:-.057,fov:Math.PI/3};
   const p=screenProjection(s,1620,974);if(!p)return;
   const k=Math.max(w/1620,h/974),x=(w-1620*k)/2,y=(h-974*k)/2;
   const m=p.matrix.slice();
   // Fit the same static entry still that will be visible until the live scene is ready.
   for(let i=0;i<16;i+=4){m[i]=k*m[i]+x*m[i+3];m[i+1]=k*m[i+1]+y*m[i+3]}
   screen.hidden=false;screen.style.transform='matrix3d('+m.join(',')+')';screen.style.clipPath=screenClip(s);wasVisible=true;start(true);
 }
 function leave(){hold=true;if(!modal.open)pause()}
 function allow(){hold=false;blocked=false;if(wasVisible)start(true)}
 return {render,preview,leave,allow,isOpen:()=>modal.open,open};
}
