import assert from 'node:assert/strict'
const requests=[],replies=[],closed=[]
globalThis.self={postMessage:m=>replies.push(m)}
globalThis.fetch=async (url,options)=>{
 requests.push(url)
 if(url==='bad')return {ok:false}
 if(url==='late'&&options.priority==='low')return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('aborted'))))
 return {ok:true,blob:async()=>url}
}
globalThis.createImageBitmap=async url=>({width:2,height:1,close(){closed.push(url)}})
globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h}getContext(){return {drawImage(){},getImageData(){return {data:new Uint8ClampedArray(8)}}}}}
await import('../pano-worker.js')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const send=(type,url,token=1)=>self.onmessage({data:{type,url,token,tier:'hd'}})
await send('warm','aisle')
await tick()
await send('warm','aisle')
await send('begin')
await send('load','aisle')
assert.deepEqual(requests,['aisle'])
assert.deepEqual(closed,['aisle'])
await send('warm','unused')
await tick()
await send('warm','bad')
await tick()
assert.deepEqual(closed,['aisle','unused'])
await send('warm','late')
await send('begin',null,2)
await send('load','late',2)
assert.deepEqual(closed,['aisle','unused','late'])
assert.deepEqual(replies.map(m=>[m.type,m.token]),[['loaded',1],['loaded',2]])
console.log('Reused decoded image, closed superseded view and recovered from failed and stalled preloads')
