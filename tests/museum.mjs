import assert from 'node:assert/strict'
import {english,sentences,narration} from '../visitor.js'
import {works} from '../collection.js'
import {artifacts} from '../objects-data.js'
import {candidate,readMemory} from '../contributions.js'
import {studies,model} from '../architecture.js'
import {loadTeacherMesh} from '../character-mesh.js'
import {readFileSync} from 'node:fs'
for(const k of [...works.map(o=>o.key),...artifacts.map(a=>a.pics[0][0])])assert.equal(english[k].length,2)
assert.deepEqual(sentences('第一句。第二句！Last one. Good.'),['第一句。','第二句！','Last one.','Good.'])
const p={format:'tms-memory-1',title:'校友日',story:'回來看八角塔',period:'2025',credit:'本人提供',caption:'八角塔',hall:0,image:'data:image/webp;base64,AAAA',consent:true,key:'01',photo:'malicious',url:'https://example.org/'}
const safe=candidate(p)
assert(safe.key.startsWith('item-')&&safe.photo.startsWith('upload-')&&!safe.url)
for(const bad of [{consent:false},{image:'data:text/html;base64,AA'},{hall:6},{title:'<b>'},{credit:' '},{story:' '.repeat(2501)}])assert.throws(()=>candidate({...p,...bad}))
await assert.rejects(readMemory(new Blob([JSON.stringify(p)])),/影像/)
const context={createLinearGradient(){return {addColorStop(){}}},setTransform(){},beginPath(){},fillRect(){},fill(){},stroke(){},closePath(){},lineTo(x,y){assert(Number.isFinite(x+y))},moveTo(x,y){this.lineTo(x,y)}}
for(const id of Object.keys(studies))for(const a of [-34,0,34])model({getContext:()=>context},id,a)
globalThis.fetch=async path=>new Response(readFileSync(new URL('../'+path,import.meta.url)))
for(const k of ['su','jiang']){
 const actor=await loadTeacherMesh(k),hand=actor.root.children[0].children.at(-1)
 const pose={visible:true,x:0,z:0,blend:0}
 actor.apply(pose);const rest=hand.position.clone()
 actor.apply({...pose,lift:1,nod:1,wave:1})
 assert(hand.position.z>rest.z+.55)
 actor.apply(pose);assert(rest.distanceTo(hand.position)<.0001)
}
const lines=[],node=()=>({isConnected:true,children:[],append(el){this.children.push(el)}})
globalThis.document={createElement:node}
globalThis.window=globalThis
globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
globalThis.speechSynthesis={cancel(){},getVoices(){return []},speak(u){u.onstart();lines.push(u)}}
const button=node(),container=node()
const stop=narration(button,container,'一。二。三。',null,true)
assert.equal(lines.length,1);lines[0].onend()
assert.equal(container.children[0].children[0].textContent,'二。')
stop();lines[1].onend();assert.equal(lines.length,2)
console.log('42 English entries, caption cancellation, submission validation, models and guide poses passed')
