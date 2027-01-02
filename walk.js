import {prepareDoorway} from './threshold.js?v=museum21'
import {route} from './journey.js?v=arcade16'

// Shared by both galleries. The left third accepts an unmarked touch drag.
// A tap still reaches the exhibit or floor, and the rest of the glass pans.
export function controls(s,enabled,move,draw,start,cancelTap){
 const area=document.querySelector('#space')
 const keys=new Set(),valid=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q','e']
 let touch=null,x=0,y=0,frame=0,last=0
 function release(){touch=null;x=y=0}
 function clear(){release();keys.clear()}
 function tick(t){
  frame=0
  if(!enabled()||document.querySelector('dialog[open]'))clear()
  if(!keys.size&&!touch?.dragging){draw(false);return}
  const dt=Math.min(.1,Math.max(0,(t-last)/1000));last=t
  const held=(a,b)=>Number(keys.has(a)||keys.has(b))
  s.yaw+=(held('e')-held('q'))*dt*1.6
  const f=held('w','arrowup')-held('s','arrowdown')-y,r=held('d','arrowright')-held('a','arrowleft')+x
  const step=1.85*dt/Math.max(1,Math.hypot(f,r)),sin=Math.sin(s.yaw),cos=Math.cos(s.yaw)
  const count=Math.max(1,Math.ceil(dt/.04))
  for(let i=0;i<count;i++)move(s.x+step*(cos*r+sin*f)/count,s.z+step*(sin*r-cos*f)/count)
  draw(true);frame=requestAnimationFrame(tick)
 }
 function run(){if(!frame){start();last=performance.now();frame=requestAnimationFrame(tick)}}
 area.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||!enabled()||e.target.closest('button,a'))return
  if(!e.isPrimary){if(!touch?.dragging)release();return}
  if(e.clientX<area.clientWidth*.36)touch={id:e.pointerId,x:e.clientX,y:e.clientY}
 },true)
 area.addEventListener('pointermove',e=>{
  if(e.pointerId!==touch?.id)return
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y,d=Math.hypot(dx,dy)
  e.stopImmediatePropagation()
  if(!touch.dragging&&d<9)return
  if(!touch.dragging){
   touch.dragging=true
   // Retire just the pending tap in the view controller; retain capture.
   cancelTap(e.pointerId)
  }
  const k=Math.min(1,Math.max(0,d-6)/48)/Math.max(1,d)
  x=dx*k;y=dy*k;run()
 },true)
 for(const name of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(name,e=>{
  if(e.pointerId===touch?.id)release()
 },true)
 addEventListener('keydown',e=>{
  const k=e.key.toLowerCase()
  if(!enabled()||!valid.includes(k)||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]')||e.target.closest?.('input,select,textarea,[contenteditable]'))return
  e.preventDefault();e.stopImmediatePropagation();keys.add(k);run()
 },true)
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 addEventListener('blur',clear);document.addEventListener('visibilitychange',clear)
 return on=>{
  clear()
  document.querySelector('#tip span:last-child').textContent=on?(matchMedia('(pointer:coarse)').matches?'左側滑動行走 · 右側環視':'點地板或 WASD 行走 · Q/E 轉向 · F 對話'):'載入展廳中'
 }
}

export function hallFree(x,z){
 if(x>4.83)return x<=7.77&&Math.abs(z)<.58
 if(x< -4.83||z< -6.74||z>6.75||Math.abs(x)<2.22&&z>-.92&&z<1.78)return false
 if(Math.abs(x)>3.79&&Math.abs(Math.abs(z)-3.47)<2.09)return false
 if(z>6.08&&Math.abs(Math.abs(x)-3.36)<1.02)return false
 if(z>6.26&&Math.abs(Math.abs(x)-2.08)<.71)return false
 if(z< -6.08&&Math.abs(Math.abs(x)-2.95)<.81)return false
 return true
}

export function passage(collection){
 const side=collection?-1:1,base=collection?10:6,door=collection?5.93:5.52
 const entry=collection?'hall':'collection',dest=collection?'hall':'artifacts'
 const name=collection?'校史主展館':'文物典藏室'
 return {
  side,base,door,name,
  anchors:[[side*3.26,1.68,0],[side*door,1.68,0]],
  anchor(s,i){
   const u=side*s.x
   if(u>=4.56&&Math.abs(s.z)<1.62)return base+1
   if(u>2.31&&Math.abs(s.z)<1.69)return base
   return i
  },
  target:{x:side*(door+2.11),z:0,yaw:side*Math.PI/2,pitch:0,zoom:1,y:1.68},
  crossing:s=>side*s.x>=door+1.93&&Math.abs(s.z)<.58,
  url:dest+'.html?v=museum21&from='+(collection?'collection':'hall'),
  arrival:from=>from===entry?{x:side*(door-.31),z:0,y:1.68,yaw:-side*Math.PI/2,pitch:0,zoom:1}:null
 }
}

// The floor, shortcuts and the two passage signs use the same collision map.
// Keep the travel clock stopped when the next panorama is being decoded.
export function navigation({state:s,link,legal,step,draw,waiting,ready,start,panorama}){
 let token=0,leaving=false,moving=false,previousX
 const area=document.querySelector('#space')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const portal=document.querySelector('.space-portal')
 const approach=prepareDoorway(link,area,panorama)
 // In depth mode the painted panorama may be offset from the actual visitor.
 // Cast from the visitor position in both rooms, using the displayed view ray.
 function floor(ray){
  if(ray.y>=-.08)return null
  const distance=-s.y/ray.y,x=s.x+distance*ray.x,z=s.z+distance*ray.z
  return legal(x,z)?{x,z}:null
 }
 function tap(point,x,y){
  // Refresh the nearby exhibit once the visitor has stopped walking.
  walkTo(point,()=>step(s.x,s.z))
  if(!moving||reduced)return
  const ring=document.createElement('i')
  ring.className='floor-tap'
  ring.style.left=x+'px';ring.style.top=y+'px'
  area.append(ring)
  ring.addEventListener('animationend',()=>ring.remove(),{once:true})
 }
 function stop(){token++;moving=false;area.classList.remove('moving')}
 function check(){
  if(leaving)return true
  const outward=previousX!=null&&link.side*(s.x-previousX)>0
  previousX=s.x
  if(outward&&link.side*s.x>2.35&&Math.abs(s.z)<2.15)approach()
  if(!link.crossing(s))return false
  leaving=true;stop()
  if(globalThis.frameElement?.changeRoom?.(link.url))return true
  const veil=document.createElement('div')
  veil.id='crossing';veil.role='status'
  veil.className=link.side===1?'to-collection':'to-hall'
  veil.ariaLabel='前往'+link.name
  document.querySelector('#museum').append(veil)
  location.assign(link.url)
  return true
 }
 addEventListener('pageshow',e=>{
  if(!e.persisted||!leaving)return
  leaving=false;document.querySelector('#crossing')?.remove()
  Object.assign(s,link.arrival(link.side===1?'collection':'hall'));draw(false)
 })
 function walkTo(target,arrive,via=false){
  if(leaving||!ready()||!legal(target.x,target.z))return
  stop();start()
  if(via)approach()
  // Approach the centre of the bay before turning into the passage.
  const align=via&&(link.side*s.x<3.26||Math.abs(s.z)>.56)
  const to=align?[link.side*3.2,0]:[target.x,target.z]
  // A clear sight line needs no rounded grid point at the destination.
  const dx=to[0]-s.x,dz=to[1]-s.z,n=Math.ceil(Math.hypot(dx,dz)/.012)
  let direct=true
  for(let i=1;i<n;i++){
   if(!legal(s.x+dx*i/n,s.z+dz*i/n)){direct=false;break}
  }
  const path=direct?[to]:route([s.x,s.z],to,legal)
  const end=path.at(-1)||[s.x,s.z]
  if(Math.hypot(end[0]-to[0],end[1]-to[1])>.47)return
  if(path.length&&Math.hypot(end[0]-target.x,end[1]-target.z)<.025)path.pop()
  path.push([target.x,target.z])
  let bend=0
  if(align&&path.length>=2){
   const [cx,cz]=path.at(-2),[px,pz]=path.at(-3)||[s.x,s.z]
   const len=Math.hypot(px-cx,pz-cz),r=Math.min(.88,len*.48)
   if(r>.12&&Math.abs(cx-to[0])<.001&&Math.abs(cz)<.001){
    const curve=[]
    for(let i=0;i<=10;i++){
     const t=i/10,u=(1-t)**2*r/len
     curve.push([cx+(px-cx)*u+link.side*r*t*t,cz+(pz-cz)*u])
    }
    if(curve.every(p=>legal(...p))){
     bend=r
     path.splice(path.length-2,1,...curve)
    }
   }
  }
  const old={...s},id=token
  let total=0,x=s.x,z=s.z
  for(const p of path){total+=Math.hypot(p[0]-x,p[1]-z);[x,z]=p}
  const corner=align?total-Math.abs(target.x-link.side*3.2)+bend*.16:0
  const turn=Math.atan2(Math.sin((target.yaw??s.yaw)-s.yaw),Math.cos((target.yaw??s.yaw)-s.yaw))
  let last=performance.now(),distance=0,elapsed=0
  moving=true;area.classList.add('moving')
  function tick(t){
   if(id!==token||leaving)return
   if(document.hidden||document.querySelector('dialog[open]')){stop();draw(false);return}
   // Low frame rates used to turn the corridor into slow motion. Retain
   // short collision substeps and never make up time spent decoding views.
   const dt=Math.min(via ? .24 : .15,Math.max(0,(t-last)/1000));last=t
   if(waiting()){requestAnimationFrame(tick);return}
   if(!ready()){stop();return}
   elapsed+=dt
   let budget=reduced?100:dt*Math.min(via?4.1:5,Math.max(2.3,total/1.75))
   while(path.length&&budget>.00001&&!waiting()){
    const dx=path[0][0]-s.x,dz=path[0][1]-s.z,len=Math.hypot(dx,dz)
    if(len<.012){path.shift();continue}
    const stride=Math.min(.06,budget,len),ox=s.x,oz=s.z
    step(ox+dx*stride/len,oz+dz*stride/len)
    if(id!==token||leaving)return
    if(Math.hypot(s.x-ox,s.z-oz)<.00001){stop();draw(false);return}
    budget-=stride;distance+=stride
   }
   const k=reduced?1:via?Math.max(0,Math.min(1,(distance-corner+1.62)/3.04)):
    Math.min(1,Math.max(distance/Math.max(.01,total),elapsed/1.6))
   const ease=k*k*(3-2*k)
   s.yaw=old.yaw+turn*ease
   for(const key of ['zoom','pitch','y'])s[key]=old[key]+((target[key]??old[key])-old[key])*ease
   if(path.length||waiting()){draw(true);requestAnimationFrame(tick);return}
   Object.assign(s,target);stop();if(check())return
   arrive?.();draw(false)
  }
  requestAnimationFrame(tick)
 }
 portal.href=link.url
 portal.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||!ready())return;e.preventDefault();walkTo(link.target,null,true)}
 return {stop,check,walkTo,floor,tap,get moving(){return moving},get leaving(){return leaving}}
}

// The two corridor panoramas have known planar surfaces. Project against
// those planes so the woodwork stays straight as the viewpoint moves.
export function assistedPose(s,link,anchor,station){
 const [ax,ay,az]=link.anchors[anchor-link.base]||station
 let dx=s.x-ax,dy=s.y-ay,dz=s.z-az,bounds=null,plane=0,blend=1
 if(anchor>=link.base){
  const inside=anchor===link.base+1
  bounds=inside?[4,.86]:[link.door-3.26,2.3]
  // The narrow tunnel only surrounds rays facing *out* of the room.
  // Ease into a single plane for the view through its inner doorway.
  const facing=-link.side*Math.sin(s.yaw)*Math.cos(s.pitch)
  if(facing>0){
   const mix=Math.min(1,facing/.75)
   blend=mix*mix*(3-2*mix)
   plane=inside?4:1.9
  }
  dz=Math.min(.54,Math.max(-.54,dz))
  dy=0
 }else{
  const k=Math.min(1,1.05/Math.max(.01,Math.hypot(dx,dy,dz)))
  dx*=k;dy*=k;dz*=k
  // The near tower and distant frames share one photo. Reproject them
  // together so a silhouette cannot pull the background through the model.
  plane=anchor===0?5.4:3.6
 }
 return {...s,x:ax+dx,y:ay+dy,z:az+dz,offset:[dx,dy,dz],reference:[ax,ay,az],anchor,bounds,plane,blend}
}
