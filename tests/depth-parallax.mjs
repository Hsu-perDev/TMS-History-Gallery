import assert from 'node:assert/strict';
import {projectFrame} from '../pano-core.js';
const sw=384,sh=192,W=160,H=90;
const image=Uint32Array.from({length:sw*sh},(_,i)=>0xff000000|((i%sw)*255/sw|0)|(((i/sw|0)*255/sh|0)<<8));
const depth=new Uint16Array(sw*sh).fill(3072);
const pose={yaw:0,pitch:0,fov:1.1};
function render(s,d){const frame={data:new Uint8ClampedArray(W*H*4)};projectFrame(image,sw,sh,frame,W,H,s,true,d);return frame.data}
assert.deepEqual(render(pose,depth),render({...pose,offset:[0,0,0]},depth));
assert.notDeepEqual(render(pose,depth),render({...pose,offset:[.5,0,.1]},depth));
assert.deepEqual(render(pose,depth),render({...pose,offset:[.5,0,.1]},null));
for(const x of [-2.6,0,2.6])for(const yaw of [-Math.PI,0,Math.PI])assert(render({...pose,yaw,offset:[x,0,.5]},depth).every((v,i)=>i%4!==3||v===255));
console.log('Depth reprojection checks passed');


// A close silhouette against a distant wall must never tear a straight frame.
import {frameDistance} from '../collection-panorama.js'
import {assistedPose,passage} from '../walk.js'
const discontinuity=depth.map((_,i)=>i%384<192?1536:12288)
const moving=assistedPose({...pose,x:1.776,y:2.04,z:2.87},passage(false),4,[1.18,1.774,3.47])
moving.plane=frameDistance(moving,discontinuity)
assert(moving.plane>2.8&&moving.plane<6.5)
assert.deepEqual(render(moving,discontinuity),render(moving,null))
assert.notDeepEqual(render(moving,discontinuity),render(pose,null))
const link=passage(true)
const arriving=assistedPose({...pose,...link.arrival('hall'),pitch:-.19},link,11)
assert.equal(arriving.blend,1)
assert.deepEqual(render(arriving,null),render({...arriving,bounds:null},null))
console.log('Stable depth edges at the tower and inside the collection entrance')
