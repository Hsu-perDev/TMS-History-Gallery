import {T} from './museum-models.js'
import {buildRoom,newEngine} from './artifacts-engine.js?v=museum8'
import {loadGuideActor} from './character-mesh.js?v=atlas11'
export async function walkRoom(canvas){
 const engine=newEngine(canvas,false),camera=new T.PerspectiveCamera(60,1,.04,48)
 engine.setPixelRatio(1)
 const [{scene},...people]=await Promise.all([buildRoom(),loadGuideActor('jiang'),loadGuideActor('su')])
 people.forEach(a=>scene.add(a.root))
 // Bake static transformations, grouping repeated geometry by material.
 scene.updateMatrixWorld(true)
 const batches=new Map()
 scene.traverse(m=>{
  if(!m.isMesh||m.material.transparent||m.geometry.type!=='BoxGeometry' )return
  const key=m.material
  if(!batches.has(key))batches.set(key,[])
  batches.get(key).push(m)
 })
 for(const [material,items] of batches){
  if(items.length<3)continue
  const group=new T.InstancedMesh(new T.BoxGeometry(),material,items.length)
  items.forEach((m,i)=>{const {width,height,depth}=m.geometry.parameters;group.setMatrixAt(i,m.matrixWorld.clone().scale(new T.Vector3(width,height,depth)));m.removeFromParent()})
  scene.add(group)
 }
 scene.updateMatrixWorld(true)
 const dynamic=new Set(people.map(p=>p.root))
 for(const child of scene.children)if(!dynamic.has(child))child.traverse(m=>{m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false})
 let failed=false
 engine.debug.onShaderError=()=>{failed=true}
 return Object.assign((s,w,h,fast,actors)=>{
  if(engine.xr.isPresenting)return
  const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(3400000/(w*h)))
  const W=Math.round(w*ratio),H=Math.round(h*ratio)
  if(canvas.width!==W||canvas.height!==H)engine.setSize(W,H,false)
  camera.position.set(s.x,s.y,s.z);camera.rotation.set(s.pitch,-s.yaw,0,'YXZ')
  camera.aspect=w/h;camera.fov=s.fov*180/Math.PI;camera.updateProjectionMatrix()
  people.forEach((m,i)=>{m.apply(actors[i]);document.getElementById('guideActor-'+['jiang','su'][i])?.classList.toggle('mesh-missing',!!m.missing)});engine.render(scene,camera)
  if(failed)throw Error('3D unavailable')
 },{engine,scene,people})
}
