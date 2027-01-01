import * as T from './vendor/three.module.min.js'

// Open only the centre bay, retaining the original brick arch and fanlight.
export function openBay(raw,side){
 const kept=new Uint16Array(raw.length)
 let end=0
 for(let i=0;i<raw.length;i+=25){
  let lo=Infinity,hi=-Infinity,top=0,x=Infinity
  for(let j=i+1;j<i+13;j+=3){
   x=Math.min(x,side*(raw[j]-32768)/3620)
   const z=(raw[j+2]-32768)/3620
   lo=Math.min(lo,z);hi=Math.max(hi,z);top=Math.max(top,(raw[j+1]-32768)/3620)
  }
  if(x>5.15&&lo> -1.21&&hi<1.21&&(top<3.01||raw[i]===8&&top<3.11)&&lo<.83&&hi>-.83)continue
  kept.set(raw.subarray(i,i+25),end);end+=25
 }
 return kept.subarray(0,end)
}

export async function buildPassage(room,texture,side){
 const [wood,plaster,floor,sign,view]=await Promise.all(['room/walnut_veneer.webp','room/white_plaster_02.webp','room/herringbone_parquet.webp',
  side>0?'room/to-collection.webp':'room/to-hall.webp',side>0?'room/collection-door.webp':'room/hall-door.webp'].map(texture))
 const group=new T.Group()
 group.position.x=side>0?5.5:-5.9125
 group.rotation.y=-side*Math.PI/2
 const mat=(color,map=null)=>new T.MeshBasicMaterial({color:new T.Color().setHex(color,T.LinearSRGBColorSpace),map})
 const walnut=mat(0x885139,wood),dark=mat(0x492719,wood),brass=mat(0xb28b50),ivory=mat(0xffe6ae),wall=mat(0xc6a681,plaster)
 const unit=new T.BoxGeometry(),batches=new Map()
 function beam(m,x,y,z,w,h,d){
  if(!batches.has(m))batches.set(m,[])
  batches.get(m).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
 }
 function panel(tex,w,h,y,z){
  const p=new T.Mesh(new T.PlaneGeometry(w,h),mat(0xffffff,tex))
  p.position.set(0,y,z);group.add(p)
 }
 // A recessed jamb and three bays of timber panelling lead to the next room.
 beam(mat(0x986746,floor),0,-.036,-1.94,2.05,.08,4.1)
 beam(dark,0,3.04,-1.95,2.16,.16,4.2)
 for(const s of [-1,1]){
  beam(wall,s*1.045,1.48,-1.99,.16,3,4.08)
  beam(walnut,s*.943,.55,-1.99,.085,1.1,4.05)
  beam(dark,s*.89,.093,-1.99,.068,.185,4.05)
  beam(dark,s*.913,1.11,-1.99,.14,.1,4.04)
  beam(brass,s*.843,1.12,-1.99,.012,.023,4.04)
  beam(brass,s*.69,.006,-1.99,.017,.005,4.03)
  for(const z of [.016,-1.34,-2.68,-3.92]){
   beam(walnut,s*.87,1.48,z,.19,2.96,.18)
   beam(brass,s*.80,1.5,z+.092,.02,2.82,.012)
   beam(dark,s*.87,2.75,z,.26,.18,.27)
  }
 }
 for(const z of [.02,-1.34,-2.68,-3.92]){
  beam(walnut,0,2.91,z,1.94,.19,.2)
  beam(brass,0,2.82,z,1.81,.02,.23)
 }
 for(const z of [-.65,-2,-3.3]){
  beam(brass,0,2.93,z,.55,.083,.48)
  beam(ivory,0,2.868,z,.46,.045,.38)
 }
 beam(dark,0,2.87,.163,2.04,.49,.102)
 panel(sign,1.94,.42,2.87,.218)
 panel(view,2.13,3.05,1.52,-4.005)
 for(const [m,transforms] of batches){
  const inst=new T.InstancedMesh(unit,m,transforms.length)
  transforms.forEach((matrix,i)=>inst.setMatrixAt(i,matrix))
  group.add(inst)
 }
 room.add(group)
}
