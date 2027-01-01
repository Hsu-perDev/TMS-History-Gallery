import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {exhibition} from '../walk-room.js'
import {nodes,cases,free,inSight} from '../layout.js'
import {route} from '../journey.js'
const read=path=>readFileSync(new URL('../'+path,import.meta.url))
const depth=read('guide/heritage-depth.bin')
assert.equal(depth.length,10*384*192*2)
assert.equal(nodes.length,10)
const hall=read('room/hall.bin'),shell=exhibition.shell(new Uint16Array(hall.buffer,hall.byteOffset,hall.length/2))
assert(shell.length>0&&shell.length%25===0)
for(let i=0;i<shell.length;i+=25)assert(exhibition.useMaterial(shell[i]))
assert(!free(0,.55)&&!free(-4.62,6.08))
assert(inSight(nodes[0],cases[8]))
assert(!inSight(nodes[0],{x:0,z:-2}))
for(const [i,n] of nodes.entries()){
 assert(free(n.x,n.z))
 for(const p of ['','thumb-','small-'])assert.equal(read('objects/heritage-'+p+i+'.webp').toString('ascii',8,12),'WEBP')
 if(!i)continue
 const c=cases[i-1]
 assert(inSight(n,c))
 assert(Math.abs(Math.atan2(c.x-n.x,n.z-c.z)-n.yaw)<1e-5)
 const u=Math.floor(384*(.5+n.yaw/(2*Math.PI)))
 const d=depth.readUInt16LE(2*((i*192+96)*384+u))/1024
 assert(d>1.8&&d<4.6,n.name+' '+d)
 const path=route([0,8.15],[n.x,n.z],free)
 assert(path.length&&Math.hypot(path.at(-1)[0]-n.x,path.at(-1)[1]-n.z)<.25)
 assert(path.every(p=>free(...p)))
 console.log(n.name,'OK')
}
