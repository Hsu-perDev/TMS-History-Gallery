import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {halls,works,validate,applyRecords} from '../collection.js'
import {questions,years,pairs,nearestWork,route} from '../journey.js'
import * as THREE from '../vendor/three.module.min.js'
import {loadTeacherMesh} from '../character-mesh.js'
import {walkRoom} from '../walk-room.js'
import {realScene} from '../renderer.js'
import {launch} from '../xr.js'
const local=path=>new URL('../'+path,import.meta.url)
globalThis.matchMedia=()=>({matches:false})
globalThis.fetch=async path=>new Response(readFileSync(local(path)))
for(const key of ['jiang','su']){
 const a=await loadTeacherMesh(key)
 for(let i=0;i<12;i++){
  a.apply({visible:true,x:0,z:0,phase:i/12,blend:.9})
  const bounds=new THREE.Box3().setFromObject(a.root)
  assert(bounds.max.y>1.2&&bounds.max.y<1.8)
  assert(a.root.children[0].children[0].children[0].scale.toArray().every(s=>Math.abs(s-1)<1e-5))
 }
 console.log(key,'12 poses ok')
}
assert.equal(works.length,33);assert.equal(halls.length,6)
const scene=JSON.parse(readFileSync(local('room/scene.json')))
for(const hit of scene.hits)assert(works.some(w=>w.key===hit.key))
for(const [year,k] of years)assert(works.some(w=>w.key===k),year)
for(const id of [...years.map(y=>y[1]),...pairs.flatMap(p=>p.slice(1,3)),...questions.map(q=>q[4])])assert(existsSync(local('art/'+id+'.webp')),id)
for(const q of ['紅磚大道','八角塔是什麼','真樓以前是什麼','夏季校服','什麼時候畢業','三座塔的故事','八角塔何時落成'])console.log(q,nearestWork(q,works)?.title)
const valid=(x,z)=>Math.abs(x)<=4.83&&Math.abs(z)<6.7&&!(Math.abs(x)<2.22&&z>-.92&&z<1.78)
const path=route([0,3],[0,-4],valid)
assert(path.length>=3)
const points=[[0,3],...path]
for(let i=1;i<points.length;i++)for(let t=0;t<=1;t+=.01)assert(valid(...points[i].map((p,j)=>p*t+points[i-1][j]*(1-t))))
const record={...works[0],url:'',caption:'',credit:'',title:'測試館藏',photo:''}
assert.throws(()=>validate({...record,title:'<img>'}))
assert.throws(()=>validate({...record,url:'javascript:alert()'}))
assert.throws(()=>validate({...record,hall:2}))
applyRecords([record,{...record,key:'item-'+crypto.randomUUID(),photo:'upload-'+crypto.randomUUID(),caption:'說明',credit:'館方'}])
assert.equal(works[0].title,'測試館藏')
assert.equal(works.length,34)
assert.equal(works.at(-1).pics[0].credit,'館方')
console.log('Atlas checks passed')
