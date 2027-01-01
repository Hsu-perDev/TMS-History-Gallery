export function controls(s,enabled,move,draw,start){
 const pad=document.createElement('div'),thumb=document.createElement('i')
 pad.hidden=true;pad.id='walkPad';pad.role='group';pad.ariaLabel='拖曳搖桿移動，另一指拖曳畫面環視'
 pad.append(thumb);document.querySelector('#museum').append(pad)
 const keys=new Set(),valid=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q','e']
 let id=null,x=0,y=0,frame=0,last=0
 function release(){id=null;x=y=0;thumb.style.transform='';pad.classList.remove('held')}
 function clear(){release();keys.clear()}
 function tick(t){
  frame=0
  if(!enabled()||document.querySelector('dialog[open]'))clear()
  if(!keys.size&&id===null){draw(false);return}
  const dt=Math.min(.12,Math.max(0,(t-last)/1000));last=t
  const held=(a,b)=>Number(keys.has(a)||keys.has(b))
  s.yaw+=(held('e')-held('q'))*dt*1.6
  const f=held('w','arrowup')-held('s','arrowdown')-y,r=held('d','arrowright')-held('a','arrowleft')+x
  const step=1.85*dt/Math.max(1,Math.hypot(f,r)),sin=Math.sin(s.yaw),cos=Math.cos(s.yaw)
  const count=Math.max(1,Math.ceil(dt/.04));for(let i=0;i<count;i++)move(s.x+step*(cos*r+sin*f)/count,s.z+step*(sin*r-cos*f)/count)
  draw(true);frame=requestAnimationFrame(tick)
 }
 function run(){if(!frame){start();last=performance.now();frame=requestAnimationFrame(tick)}}
 function push(e){
  if(e.pointerId!==id)return
  const box=pad.getBoundingClientRect(),dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2
  const radius=box.width*.315,d=Math.hypot(dx,dy),k=Math.min(1,d/radius)/Math.max(1,d)
  x=d<4?0:dx*k;y=d<4?0:dy*k
  thumb.style.transform='translate('+x*radius+'px,'+y*radius+'px)'
 }
 pad.onpointerdown=e=>{if(id!==null||e.button!==0||!enabled())return;e.preventDefault();id=e.pointerId;pad.setPointerCapture(id);pad.classList.add('held');push(e);run()}
 pad.onpointermove=push
 pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{if(id===e.pointerId)release()}
 addEventListener('keydown',e=>{
  const k=e.key.toLowerCase()
  if(!enabled()||!valid.includes(k)||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]')||e.target.closest?.('input,select,textarea,[contenteditable]'))return
  e.preventDefault();e.stopImmediatePropagation();keys.add(k);run()
 },true)
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 addEventListener('blur',clear);document.addEventListener('visibilitychange',clear)
 return (on,approx=false)=>{clear();pad.hidden=!on;document.querySelector('#tip span:last-child').textContent=on?(matchMedia('(pointer:coarse)').matches?'左側搖桿移動':'WASD 移動 · Q/E 轉向 · F 對話')+(approx?'（深度全景）':''):'全景模式 · 縮圖換站'}
}
