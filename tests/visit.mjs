import assert from 'node:assert/strict'
const frames=[],events=[],handlers={}
globalThis.location=new URL('https://example.test/site/visit.html')
globalThis.history={pushState(state){this.state=state}}
globalThis.addEventListener=(t,h)=>handlers[t]=h
globalThis.matchMedia=()=>({matches:false})
globalThis.document={
 getElementById:()=>({remove(){}}),
 createElement:()=>({dataset:{},classList:{add(){}},contentDocument:{getElementById(){}},
  contentWindow:{dispatchEvent:e=>events.push(e.type),focus(){}},remove(){this.removed=true}}),
 body:{append:f=>frames.push(f)}
}
await import('../visit.js')
const first=frames[0]
assert.equal(first.dataset.standby,'1')
first.firstPaint()
assert(!first.inert)
assert(!first.changeRoom('https://outside.invalid/hall.html'))
assert(!first.changeRoom('admin.html'))
const target='artifacts.html?v=museum21&from=hall'
assert(first.warmRoom(target))
const second=frames[1]
second.firstPaint()
assert(second.inert&&!first.inert)
assert.deepEqual(events,['roomactive'])
assert(first.changeRoom(target))
assert.equal(frames.length,2)
assert(!second.inert&&first.inert)
assert.equal(history.state.src,second.src)
history.state=null;handlers.popstate()
assert(frames[2].src.includes('hall.html'))
assert.equal(events.length,2)
frames[2].firstPaint()
assert.equal(events.length,3)
assert(!frames[2].inert&&second.inert)
console.log('Room preloading, origin restriction, paint gating and back navigation passed')
