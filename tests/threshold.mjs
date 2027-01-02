import assert from 'node:assert/strict'
import {passage,navigation,hallFree} from '../walk.js'
import {prepareDoorway} from '../threshold.js'
import {readFileSync} from 'node:fs'
const head=[],frames=[],prefetched=[],events=[]
const room={classList:{add(){},remove(){}},dataset:{view:'still',station:'0'},append(el){events.push(el.id)}}
globalThis.document={head:{append:el=>head.push(el)},createElement:()=>({}),querySelector:q=>q==='dialog[open]'?null:room}
globalThis.matchMedia=()=>({matches:false})
globalThis.requestAnimationFrame=f=>frames.push(f)
globalThis.addEventListener=()=>{}
globalThis.location={assign:url=>events.push(url)}
globalThis.HTMLScriptElement={supports:()=>true}
Object.defineProperty(navigator,'deviceMemory',{value:8})
Object.defineProperty(navigator,'connection',{value:{saveData:false}})
const pano={mode:()=> 'worker',prefetch:i=>prefetched.push(i),preferredTier:()=> 'hd'}
const link=passage(false)
for(const type of ['collection','hall']){
 const shot=readFileSync(new URL('../wing/'+type+'-threshold-0.webp',import.meta.url))
 assert.equal(shot.toString('ascii',8,12),'WEBP')
 assert(shot.length<200000)
}
for(const limited of [{saveData:true},{effectiveType:'2g'}]){
 Object.assign(navigator.connection,{saveData:false},limited)
 prepareDoorway(link,room,pano)()
 assert.equal(head.length+prefetched.length,0)
}
Object.assign(navigator.connection,{saveData:false,effectiveType:'4g'})
const live=prepareDoorway(link,{dataset:{view:'live'}})
live();live()
assert.equal(head.filter(h=>h.type==='speculationrules').length,1)
assert.equal(JSON.parse(head.at(-1).textContent).prerender[0].urls[0],link.url)
for(const interval of [16,200]){
 frames.length=events.length=head.length=prefetched.length=0
 const state={x:0,y:2.04,z:6.45,yaw:0,pitch:-.057,zoom:1}
 const nav=navigation({state,link,panorama:pano,legal:hallFree,step(x,z){
  assert(hallFree(x,z))
  state.x=x;state.z=z;nav.check()
 },draw(){},ready:()=>true,waiting:()=>false,start(){}})
 nav.walkTo(link.target,null,true)
 assert.deepEqual(prefetched,[4,6,7])
 assert(head.some(h=>h.href==='wing/collection-11.webp'))
 const count=head.length
 let n=0,now=performance.now()
 while(frames.length&&n++<280)frames.shift()(now+=interval)
 assert.deepEqual(events,['crossing',link.url])
 assert.equal(count,head.length)
 assert(n*interval<3400)
 console.log('Hall entrance to collection at '+interval+'ms per frame, simulated clock excluding asset waits:',n*interval,'ms')
}
