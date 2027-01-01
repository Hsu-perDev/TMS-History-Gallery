import {route} from "../journey.js"
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {passage,hallFree,navigation} from '../walk.js'
import {free,nodes} from '../layout.js'
import {exhibition} from '../walk-room.js'
import {openBay} from '../passage-3d.js'
const read=path=>readFileSync(new URL('../'+path,import.meta.url))
const bin=read('room/hall.bin'),raw=new Uint16Array(bin.buffer,bin.byteOffset,bin.length/2)
const stations=JSON.parse(read('room/scene.json')).stations.map(([x,y,z])=>({x,y,z}))
const hall=passage(false),collection=passage(true)
assert.equal(hall.arrival('hall'),null)
assert.equal(collection.arrival('collection'),null)
const shell=exhibition.shell(openBay(raw,-1))
for(let i=0;i<shell.length;i+=25)assert(shell[i]<30||shell[i]>58,'stray frame or photograph')
const pending=[]
let dest,now=performance.now(),reduced=false
globalThis.requestAnimationFrame=f=>pending.push(f)
globalThis.addEventListener=()=>{}
globalThis.matchMedia=()=>({matches:reduced})
globalThis.location={assign(url){dest=url}}
globalThis.setTimeout=f=>f()
globalThis.document={head:{append(){}},querySelector:q=>q==='dialog[open]'?null:{classList:{add(){},remove(){}},append(){}},createElement:()=>({})}
function flush(){
 let n=0
 while(pending.length&&n++<700)pending.shift()(now+=16)
 assert(!pending.length,'stalled navigation')
}
for(const link of [hall,collection]){
 const c=link===collection,id=c?'collection':'hall',legal=c?free:hallFree
 const places=c?nodes:stations
 assert.equal(places.length,link.base)
 const depth=read('wing/'+id+'-depth.bin')
 assert.equal(depth.length,(link.base+2)*384*192*2)
 const spawn=link.arrival(c?'hall':'collection')
 assert(legal(spawn.x,spawn.z)&&!link.crossing(spawn))
 assert.equal(link.anchor(spawn,0),link.base+1)
 for(let i=0;i<link.base+2;i++){
  for(const prefix of ['', 'small-',...(i<link.base?['thumb-']:[])]){
   assert.equal(read('wing/'+id+'-'+prefix+i+'.webp').toString('ascii',8,12),'WEBP')
  }
 }
 for(const x of [link.door,link.door+1,link.door+2]){
  assert(legal(link.side*x,0))
  assert(!legal(link.side*x,.81))
 }
 for(reduced of [false,true]){
  for(const origin of [...places,spawn]){
   const s={pitch:0,yaw:0,zoom:1,y:1.68,...origin}
   dest=null
   let pause=0,lastAnchor=-1
   const nav=navigation({state:s,link,legal,step(x,z){
    assert(legal(x,z),'collision '+id+' '+x+' '+z)
    s.x=x;s.z=z
    if(nav.check())return
    const next=link.anchor(s,0)
    if(next!==lastAnchor){lastAnchor=next;pause=2}
   },draw(){},waiting:()=>pause-->0,ready:()=>true,start(){}})
   nav.walkTo(link.target,null,true);flush()
   assert.equal(dest,link.url)
  }
 }
 console.log(id,'all stations reach passage, including reduced motion, delayed frame and return visits')
}

// Include diagonal returns from the pennant to both sets of side cabinets.
for(const [places,legal] of [[stations,hallFree],[nodes,free]]){
 for(const a of places)for(const b of places){
  let start=[a.x,a.z]
  for(const end of [...route(start,[b.x,b.z],legal),[b.x,b.z]]){
   for(let i=0;i<=100;i++)assert(legal(...start.map((v,j)=>v+(end[j]-v)*i/100)))
   start=end
  }
 }
}
