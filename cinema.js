// The original green wall is a vertical plane facing the entrance.
// Use the same camera projection as the panorama and the live WebGL renderer.
const W=960,H=540;
export const wallPlane={left:-2.42,top:4.475,width:4.84,height:2.7225,z:-7.503};
const {left,top,width:planeWidth,height:planeHeight,z:zWall}=wallPlane;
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

// Exact per-station alpha masks are ray traced from the same hall geometry.
const masks=Array.from({length:6},(_,i)=>'media/screen-mask-'+i+'.png');
function applyMask(screen,i){const value='url("'+masks[i]+'")';if(screen.style.maskImage!==value){screen.style.maskImage=value;screen.style.webkitMaskImage=value}}
export function setupCinema({area,notice,isOtherDialogOpen}){
 const $=id=>document.getElementById(id),screen=$('cinemaScreen'),video=$('historyFilm'),wall=$('wallMedia'),
    play=$('wallPlay'),expand=$('wallExpand'),modal=$('filmDialog'),large=$('largeFilm'),
    status=$('wallFilmStatus'),message=$('filmMessage'),audio=$('filmAudio'),pauseButton=$('filmPause');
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
  playLabel.textContent=busy?'載入中…':playing?'點擊暫停':'點擊播放 · 01:00';pauseButton.textContent=playing?'Ⅱ':'▶';pauseButton.ariaLabel=playing?'暫停校史影片':'播放校史影片';pauseButton.title=pauseButton.ariaLabel;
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
 play.onclick=pauseButton.onclick=()=>{if(busy||!video.paused&&!video.ended){userPaused=true;pause();return}userPaused=false;hold=false;blocked=false;start()};
 // On touch, tap play or expand without sending a drag to the background.
 for(let type of ['play','pause','ended','playing'])video.addEventListener(type,()=>{if(type==='playing')showStatus('');update()});
 video.addEventListener('waiting',()=>{if(!video.paused)showStatus('影片緩衝中…')});
 video.addEventListener('error',()=>{busy=false;pending=null;showStatus('影片載入失敗，請再按一次播放');update()});
 window.addEventListener('pagehide',()=>pause());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(wasVisible&&!modal.open)start(true)});
 function render(s,w,h,visible,station=0,mode='still'){
    let p=visible?screenProjection(s,w,h):null;
    screen.hidden=!p;
    if(p){screen.style.transform='matrix3d('+p.matrix.join(',')+')';screen.classList.toggle('depth-rendered',mode==='live');applyMask(screen,station);wasVisible=true;if(!modal.open)start(true);}
    else{if(wasVisible&&!modal.open)pause();wasVisible=false;}
 }
 function preview(w,h){
   const s={x:0,y:2.04,z:6.45,yaw:0,pitch:-.057,fov:Math.PI/3};
   const p=screenProjection(s,1620,974);if(!p)return;
   const k=Math.max(w/1620,h/974),x=(w-1620*k)/2,y=(h-974*k)/2;
   const m=p.matrix.slice();
   // Fit the same static entry still that will be visible until the live scene is ready.
   for(let i=0;i<16;i+=4){m[i]=k*m[i]+x*m[i+3];m[i+1]=k*m[i+1]+y*m[i+3]}
   screen.hidden=false;screen.classList.remove('depth-rendered');screen.style.transform='matrix3d('+m.join(',')+')';applyMask(screen,0);wasVisible=true;start(true);
 }
 function leave(){hold=true;if(!modal.open)pause()}
 function allow(){hold=false;blocked=false;if(wasVisible)start(true)}
 return {render,preview,leave,allow,isOpen:()=>modal.open,open,visible:()=>wasVisible,playing:()=>playing};
}
