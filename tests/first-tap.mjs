// Exercise the production input and navigation handlers with a simulated
// renderer. Run in Node 22.15+ with no browser or external dependencies.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
const noOp=()=>{}
const frames=[]
let now=performance.now()
const onNextFrame=()=>frames.splice(0).forEach(fn=>fn(now+=16))
class Element extends EventTarget{
 constructor(){
  super()
  this.dataset={}
  this.style={setProperty:noOp}
  this.classList={add:noOp,remove:noOp,toggle:noOp,contains:()=>false}
  this.clientWidth=960;this.clientHeight=600
 }
 closest(){return null}
 append(){} prepend(){} setPointerCapture(){} focus(){} scrollTo(){} setAttribute(){}
 getBoundingClientRect(){return {width:100,left:0,top:500}}
 querySelectorAll(){return []}
 querySelector(){return new Element()}
}
let elements=new Map()
const byId=k=>{if(!elements.has(k))elements.set(k,new Element());return elements.get(k)}
globalThis.window=globalThis
globalThis.document=Object.assign(new Element(),{head:new Element(),getElementById:byId,createElement:()=>new Element(),
 querySelector:key=>key==='dialog[open]'?null:byId(key.replace(/^#/,''))})
globalThis.location={hash:'',search:''}
globalThis.addEventListener=noOp
globalThis.matchMedia=()=>({matches:false})
globalThis.requestAnimationFrame=fn=>frames.push(fn)
globalThis.setInterval=noOp
const mocks={
 'walk-room.js':'export function walkRoom(){if(location.search.includes("fallback"))throw Error("No GPU");return ()=>{}}',
 'collection-panorama.js':`export function makePanorama(a,b,c,paint){
  return {load:async()=>true,draw:(pose,w,h)=>paint('hd',pose,w,h),prefetch(){}}
 }`,
 'guide.js':'export const setupGuide=()=>({view(){},sprite(){},prepare:()=>new Promise(()=>{})})',
 'explore.js':'export function setupExplore(){} export function record(){}'
}
registerHooks({load(url,ctx,next){
 const source=mocks[new URL(url).pathname.split('/').pop()]
 return source?{source,format:'module',shortCircuit:true}:next(url,ctx)
}})
async function start(search){
 elements=new Map();location.search=search
 await import('../artifacts.js?test='+encodeURIComponent(search))
 const room=byId('space')
 for(let i=0;i<30&&!room.dataset.painted;i++)await new Promise(resolve=>setImmediate(resolve))
 assert.equal(room.dataset.view,search.includes('fallback')?'ready':'walk')
 return room
}
function pointer(room,type,x,y,pointerType='mouse'){
 room.dispatchEvent(Object.assign(new Event('pointer'+type),{pointerId:1,button:0,isPrimary:true,pointerType,clientX:x,clientY:y}))
}
function finish(){
 for(let i=0;i<220&&frames.length;i++)onNextFrame()
 assert.equal(frames.length,0,'first tap stuck waiting for a panorama in live 3D')
}
const camera=room=>room.dataset.camera.split(',').map(Number)
const entry=await start('')
pointer(entry,'move',480,454)
assert.equal(byId('ground').hidden,false)
pointer(entry,'down',480,454)
pointer(entry,'up',480,454)
finish()
assert(Math.abs(camera(entry)[2]-(8.15-1.68*300/(154*.698)))<.002)
assert.equal(byId('title').textContent,'女籃錦旗')
console.log('First click reaches the projected point before selecting any exhibit')

const passage=await start('?from=hall')
assert.equal(camera(passage)[0],-5.62)
pointer(passage,'down',480,454,'touch')
pointer(passage,'up',480,454,'touch')
finish()
const goal=-5.62+1.68/Math.tan(.19+Math.atan(.698*154/300))
assert(Math.abs(camera(passage)[0]-goal)<.002)
console.log('First touch after entering via the corridor reaches the floor before the case')

const redirected=await start('?change')
pointer(redirected,'down',320,454)
pointer(redirected,'up',320,454)
for(let i=0;i<5;i++)onNextFrame()
assert(camera(redirected)[0]<0)
pointer(redirected,'down',640,454)
pointer(redirected,'up',640,454)
finish()
const pos=camera(redirected)
assert(pos[0]>0)
pointer(redirected,'down',640,454)
pointer(redirected,'move',600,430)
pointer(redirected,'up',600,430)
finish()
assert.deepEqual(camera(redirected),pos)
console.log('Second click redirects the walk and dragging only rotates the view')

// The room must still accept input when the teacher sprites never decode.
const fallback=await start('?from=hall&fallback=1')
assert.equal(fallback.dataset.assist,'true')
pointer(fallback,'down',480,454)
pointer(fallback,'up',480,454)
for(let i=0;i<220&&frames.length;i++){
 onNextFrame()
 await Promise.resolve()
}
assert.equal(frames.length,0)
assert(Math.abs(camera(fallback)[0]-goal)<.002)
console.log('First tap works during a stalled guide download in depth mode')
