import assert from 'node:assert/strict'
import {makePanorama} from '../collection-panorama.js'
import {projectFrame} from '../pano-core.js'
import {prepareScene} from '../start-view.js'
const sw=384,sh=192,W=319,H=183
const pixels=Uint32Array.from({length:sw*sh},(_,i)=>0xff000000|i)
const depth=new Uint16Array(sw*sh).fill(5200)
const frame=()=>({data:new Uint8ClampedArray(W*H*4)})
for(const yaw of [0,1.4,3.13,-3.14])for(const pitch of [-1.4,0,.3,1.4]){
 const s={yaw,pitch,fov:1.21,offset:[.42,.12,-.08]},a=frame(),b=frame()
 projectFrame(pixels,sw,sh,a,W,H,s,false,depth)
 projectFrame(pixels,sw,sh,b,W,H,s,true,depth)
 assert.deepEqual(a.data,b.data)
 assert(new Uint32Array(a.data.buffer).every(v=>v>=0xff000000&&v<=0xff000000+pixels.length))
}
let draws=[],loads=[],contexts=0
globalThis.window=globalThis
globalThis.matchMedia=()=>({matches:false})
globalThis.location={href:'https://example.org/museum/'}
globalThis.devicePixelRatio=1
globalThis.OffscreenCanvas=class{}
globalThis.Worker=class{
 postMessage(msg){
  if(msg.type==='load'){
   loads.push(msg.tier)
   queueMicrotask(()=>this.onmessage({data:{...msg,type:loads.length===2?'error':'loaded'}}))
  }
  if(msg.type==='draw')draws.push(msg)
 }
}
const camera={x:0,y:2,z:6.45,yaw:0,pitch:0,fov:1.21}
const pano=makePanorama({getContext(){contexts++;return null},addEventListener(){}},{getContext(){return {}}})
assert.equal(contexts,0)
assert(await pano.load(0))
assert.deepEqual(loads,['hd'])
pano.draw(camera,W,H,true);pano.draw(camera,W,H,false)
assert.equal(draws.length,1)
assert(await pano.load(1))
assert.deepEqual(loads,['hd','hd','standard'])
assert.equal(contexts,1)
assert.equal(await prepareScene(async()=>123),123)
await assert.rejects(prepareScene(async()=>{throw Error('no GPU')}))
console.log('Steady image, lazy fallback, tier retry and duplicate frame checks passed')
