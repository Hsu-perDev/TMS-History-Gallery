import {realScene} from './renderer.js?v=museum21'
import {T,box,makeArtifact} from './museum-models.js'
import {cases} from './layout.js?v=arcade15'

// hall.bin stores 25 unsigned shorts per quad, grouped by material.
// Retain the baked shell, windows, fittings and octagonal tower base.
const scale=[1.075,1,1.28]
const useMaterial=k=>k<22||k===29||k>=59&&k<64
function shell(data){
 const kept=new Uint16Array(data.length)
 let end=0
 for(let a=0;a<data.length;a+=25){
  if(!useMaterial(data[a]))continue
  let x=0,y=0,z=0,minY=Infinity,minX=Infinity,minZ=Infinity
  for(let j=a+1;j<a+13;j+=3){
   const px=Math.abs(data[j]-32768)/3620,pz=Math.abs(data[j+2]-32768)/3620
   x=Math.max(x,px);minX=Math.min(minX,px);z=Math.max(z,pz);minZ=Math.min(minZ,pz)
   minY=Math.min(minY,(data[j+1]-32768)/3620);y=Math.max(y,(data[j+1]-32768)/3620)
  }
  if(x<2.2&&z<1.95&&y>.95&&y<3)continue
  // Strip the main gallery's framed photographs, brass labels, book
  // cradles and cases as units. Leave the tall walls and structural trim.
  if(minX>4.15&&x<5.54&&minZ>1.23&&z<5.8&&y<3.29&&(minY>.86||x<5.33))continue
  if(data[a]<59&&minZ>6.2&&z<7.73&&minX>1.49&&x<5.3&&y<3.34&&minY>.94)continue
  kept.set(data.subarray(a,a+25),end);end+=25
 }
 return kept.subarray(0,end)
}

async function furnish(room,load){
 const [wood,labels,left,right,light]=await Promise.all(['room/walnut_veneer.webp','objects/heritage-labels.webp','art/293.webp','art/294.webp','objects/heritage-light.webp'].map(load))
 const display=new T.Group()
 const mat=(hex,map=null)=>new T.MeshBasicMaterial({color:new T.Color().setHex(hex,T.LinearSRGBColorSpace),map})
 const mahogany=mat(0xa66d52,wood),shadow=mat(0x4c2e21,wood),edge=mat(0xda9b63,wood)
 const brass=mat(0xb88b50),gold=mat(0xf3d49a),bronze=mat(0x705031),felt=mat(0x1b302b)
 const glass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`varying vec3 n,v;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);
   n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec3 n,v;
   void main(){float edge=1.-abs(dot(normalize(n),normalize(v)));
   gl_FragColor=vec4(.87,.96,.91,.026+.14*edge*edge*edge);}`
 })
 const shade=mat(0x415e52,light),ivory=mat(0xfcebc9,light),velvet=mat(0x646c53,light)
 const plaques=mat(0xffffff,labels)
 function plane(g,x,y,z,w,h,m){
  const p=new T.Mesh(new T.PlaneGeometry(w,h),m)
  p.position.set(x,y,z);g.add(p);return p
 }
 function title(g,i,y,z,w){
  box(g,0,y,z,w+.046,w/4+.046,.044,bronze)
  const uv=plane(g,0,y,z+.024,w,w/4,plaques).geometry.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setY(j,(9-i+uv.getY(j)*.99+.005)/10)
 }
 // New wall linings cover cast shadows baked into the original masonry.
 const linen=mat(0xe9c997,light),oak=mat(0x764a32,wood)
 for(const side of [-1,1]){
  for(const bay of [-1,1]){
   box(display,side*5.816,2.14,bay*4.46,.043,2.36,5.66,linen)
   for(const y of [1,3.32])box(display,side*5.774,y,bay*4.46,.045,.045,5.66,brass)
   for(const line of [-1,0,1])box(display,side*5.755,2.16,bay*4.46+line*2.78,.064,2.28,.056,oak)
  }
  for(const [x,z,w,h,y] of [[4.55,-9.735,2.25,2.44,2.22],[3.605,9.622,3.72,2.27,2.13]]){
   const face=-Math.sign(z)
   box(display,x*side,y,z,w,h,.065,oak)
   box(display,x*side,y,z+face*.04,w-.13,h-.13,.032,brass)
   box(display,x*side,y,z+face*.06,w-.16,h-.16,.022,linen)
   for(const step of [-1,1])box(display,x*side+step*w*.29,y,z+face*.08,.053,h-.12,.02,oak)
  }
  box(display,3.665*side,.973,8.82,1.43,.09,1.04,oak)
 }
 title(display,9,3.74,-9.57,3.98)
 function cabinet(g,i){
  // Stepped cornice, recessed panel, velvet-lined display and brass glazing bars.
  for(const [y,w,h,d,m] of [
   [.08,2.47,.16,1.56,shadow],[.17,2.44,.04,1.53,brass],[.47,2.36,.57,1.44,mahogany],
   [.76,2.4,.06,1.48,shadow],[.81,2.48,.055,1.56,edge],[.847,2.46,.022,1.54,brass],
   [.88,2.36,.05,1.42,felt],[2.65,2.35,.04,1.45,gold],[2.7,2.44,.075,1.52,shadow],
   [2.76,2.48,.052,1.56,mahogany],[2.799,2.5,.026,1.58,brass],[2.84,2.52,.06,1.6,shadow]
  ])box(g,0,y,0,w,h,d,m)
  box(g,0,1.755,-.674,2.34,1.79,.09,shadow)
  box(g,0,1.755,-.62,2.17,1.68,.02,bronze)
  box(g,0,1.755,-.60,2.13,1.64,.022,i===6?ivory:shade)
  box(g,0,2.625,0,2.29,.018,1.39,shadow)
  box(g,0,2.61,0,2.21,.016,1.29,bronze)
  box(g,0,2.60,0,2.17,.016,1.25,ivory)
  box(g,0,2.58,.58,2.21,.032,.038,gold)
  box(g,0,2.58,.62,2.31,.06,.04,mahogany)
  box(g,0,.47,.722,2.12,.47,.026,shadow)
  title(g,i,.47,.756,1.39)
  for(const sign of [-1,1]){
   const x=sign*1.15
   box(g,x,1.76,-.63,.09,1.78,.1,mahogany)
   box(g,x,1.76,.67,.038,1.78,.041,brass)
   box(g,x,1.76,.693,.012,1.78,.007,gold)
   box(g,x,1.76,.02,.008,1.73,1.29,glass)
   box(g,x,.47,.726,.061,.53,.052,edge)
   for(const y of [.95,2.57])box(g,x,y,.67,.063,.11,.061,bronze)
  }
  plane(g,0,1.76,.667,2.26,1.74,glass)
  box(g,0,.945,0,1.63,.08,1.01,bronze)
  box(g,0,1,0,1.6,.04,.99,velvet)
 }
 function centre(g){
  // Low open sightline towards the school crest, two archival team portraits.
  box(g,0,.965,0,4.03,.054,2.36,brass)
  box(g,0,1,0,3.99,.03,2.32,felt)
  title(g,8,.48,1.26,1.54)
  box(g,0,1.67,-.09,1.13,1.32,.08,brass)
  box(g,0,1.67,-.041,1.095,1.286,.024,shade)
  for(const s of [-1,1]){
   const frame=new T.Group();g.add(frame);frame.position.set(1.24*s,1.59,.24);frame.rotation.y=-s*.22;frame.rotation.x=-.14
   box(frame,0,0,0,1.04,1.029,.08,shadow)
   box(frame,0,0,.045,.991,.98,.017,brass)
   box(frame,0,0,.06,.963,.953,.017,mat(0xe0d0ac))
   plane(frame,0,0,.071,.86,.836,mat(0xffffff,s===-1?left:right))
   box(g,1.24*s,1.05,.24,1.1,.078,.52,mahogany)
   box(g,0,1.04,1.12*s,3.91,.026,.026,brass)
   box(g,1.94*s,2.394,0,.026,.026,2.25,brass)
   for(const t of [-1,1])box(g,1.94*s,1.7,1.12*t,.024,1.39,.024,brass)
   plane(g,0,1.7,s*1.12,3.87,1.37,glass)
   plane(g,1.94*s,1.7,0,2.23,1.37,glass).rotation.y=Math.PI/2
  }
 }
 for(const [i,{x,z,yaw,a}] of cases.entries()){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=-yaw;display.add(g)
  if(i===8)centre(g);else cabinet(g,i)
  const item=makeArtifact(a.id)
  const b=new T.Box3().setFromObject(item),size=b.getSize(new T.Vector3())
  const fit=Math.min((i===8?1.18:1.42)/size.y,1.65/size.x,1.08/size.z)
  item.scale.multiplyScalar(fit)
  const bottom=i===8?1.085:1.02
  item.position.set(0,bottom-fit*b.min.y,i===8?.08:0)
  if(i===8)box(g,0,2.26,.02,.035,.035,.16,gold)
  if(i!==8&&i!==0&&i!==4){
   const lift=Math.max(0,(1.4-size.y*fit)/2)
   item.position.y+=lift
   box(g,0,1.36,-.35,.035,.68,.038,brass)
   box(g,0,item.position.y,-.18,.035,.036,.37,brass)
  }
  item.traverse(m=>{if(m.isMesh&&m.material.metalness>.6)m.material.metalness=.32})
  g.add(item)
 }
 // Batch the repeated mouldings and posts without instancing the interactive viewer.
 display.updateMatrixWorld(true)
 const batches=new Map()
 display.traverse(m=>{
  if(m.geometry?.type!=='BoxGeometry'||m.material.transparent)return
  if(!batches.has(m.material))batches.set(m.material,[])
  batches.get(m.material).push(m)
 })
 for(const [material,items] of batches){
  if(items.length<3)continue
  const group=new T.InstancedMesh(new T.BoxGeometry(),material,items.length)
  items.forEach((m,i)=>{
   const {width,height,depth}=m.geometry.parameters
   group.setMatrixAt(i,m.matrixWorld.clone().scale(new T.Vector3(width,height,depth)))
   m.removeFromParent()
  })
  display.add(group)
 }
 room.add(display)
}
export const exhibition={scale,useMaterial,shell,furnish}
export async function walkRoom(canvas){
 const model=await fetch('room/scene.json').then(r=>r.json())
 return realScene(canvas,model,null,exhibition)
}
