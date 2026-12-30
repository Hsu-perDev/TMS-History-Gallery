import {T,makeArtifact,box,texture} from './museum-models.js';
import {artifacts} from './objects-data.js';
const PI=Math.PI,V=(...a)=>new T.Vector3(...a),mat=(color,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
export const positions=artifacts.map((o,i)=>i<4?{x:-4.15,z:-6.15+3.35*i,yaw:PI/2}:i<8?{x:4.15,z:-6.15+3.35*(i-4),yaw:-PI/2}:{x:0,z:-8.1,yaw:0});
export function newEngine(canvas,shadow=true){
 const r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 r.setPixelRatio(Math.min(devicePixelRatio||1,1.4));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.20;r.shadowMap.enabled=shadow;r.shadowMap.type=T.PCFSoftShadowMap;return r;
}
function lightGallery(scene){
 scene.add(new T.HemisphereLight(0xfff5e1,0x65503d,2.1));
 for(let z of [-6,-1,4,8]){let q=new T.PointLight(0xffedd8,23,16,2);q.position.set(0,3.9,z);scene.add(q)}
 let key=new T.DirectionalLight(0xffe2ba,2.4);key.position.set(-5,8,6);scene.add(key);
 let fill=new T.DirectionalLight(0xcad8e5,.72);fill.position.set(6,5,-5);scene.add(fill);
}
function setRepeat(m,path,u,v){let t=texture(path).clone();t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(u,v);m.map=t;m.anisotropy=4;return m}
function wallLabel(title,secondary){
 const c=document.createElement('canvas');c.width=768;c.height=220;const ctx=c.getContext('2d');
 ctx.fillStyle='#ece3ce';ctx.fillRect(0,0,768,220);ctx.strokeStyle='#a18a61';ctx.strokeRect(16,16,736,188);ctx.fillStyle='#52422e';ctx.font='bold 50px "Noto Serif TC",serif';ctx.textAlign='center';ctx.fillText(title,384,94);ctx.fillStyle='#876b45';ctx.font='25px sans-serif';ctx.fillText(secondary,384,148);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function labelPlane(g,title,sub,x,y,z,w,h,multi=0){
 const m=new T.MeshBasicMaterial({map:wallLabel(title,sub),side:T.DoubleSide});let p=new T.Mesh(new T.PlaneGeometry(w,h),m);p.position.set(x,y,z);p.rotation.y=multi;g.add(p);return p
}
function arch(g,x,y,z,width,high,depth,material,angle=0){let a=new T.Group();a.position.set(x,y,z);a.rotation.y=angle;g.add(a);
 const r=width/2;for(let j=0;j<15;j++){let th=j*PI/15+PI/30;let b=box(a,Math.cos(th)*r,high+Math.sin(th)*r,0,PI*r/15*.96,.23,depth,material);b.rotation.z=th-PI/2}
 for(let s of [-1,1])box(a,s*r,high/2,0,.26,high,depth,material);
 return a
}
export async function buildRoom(){
 const scene=new T.Scene();scene.background=new T.Color('#8f7b62');scene.fog=new T.Fog(0xd8ccb4,18,32);
 lightGallery(scene);
 const floor=setRepeat(mat(0xd3c0a7,.68),'room/herringbone_parquet.webp',3.6,5.4),
 wall=setRepeat(mat(0xfff2dc,.87),'room/white_plaster_02.webp',2.5,1.5),
 brick=setRepeat(mat(0x986145,.91),'room/red_brick.webp',2.3,1),
 wood=setRepeat(mat(0x8d6646,.63),'room/walnut_veneer.webp',2.3,.8),
 trim=mat(0x443327,.69),beam=mat(0x50392c,.7),brass=mat(0xb29b68,.39,.58),cream=mat(0xd9cdb7,.82),black=mat(0x34271b,.72);
 box(scene,0,-.10,0,12,.2,20,floor);box(scene,0,4.85,0,12,.15,20,wall);
 box(scene,-5.92,2.38,0,.24,4.8,20,wall);box(scene,5.92,2.38,0,.24,4.8,20,wall);
 box(scene,0,2.38,-9.92,12,4.8,.24,wall);box(scene,0,2.38,9.92,12,4.8,.24,wall);
 for(let s of [-1,1]){
  box(scene,s*5.72,.48,0,.17,.96,19.7,wood);box(scene,s*5.68,1.01,0,.20,.10,19.7,trim);
  for(let k=0;k<6;k++){let z=-8.9+k*3.55;box(scene,s*5.63,2.35,z,.28,4.7,.28,brick)}
  for(let i=0;i<4;i++){let z=positions[i].z;arch(scene,s*5.72,.98,z,2.7,1.72,.31,brick,-s*PI/2)}
 }
 for(let z of [-9.7,9.7]){box(scene,0,.48,z,11.7,.96,.15,wood);box(scene,0,1.01,z,11.7,.1,.18,trim)}
 for(let z of [-8,-4,0,4,8]){box(scene,0,4.58,z,11.8,.34,.32,beam);for(let s of [-1,1]){box(scene,s*2.65,4.38,z,.20,.28,.25,black);box(scene,s*2.65,4.18,z,.31,.2,.35,brass);box(scene,s*2.65,4.04,z,.24,.065,.27,mat(0xffefd4,.4))}}
 // rear arched wall, introductory panel 
 arch(scene,0,.95,-9.70,5.05,2.05,.25,brick);
 const panel=box(scene,0,3.12,-9.73,3.6,1.21,.10,wood);
 labelPlane(scene,'器物與時光','OBJECTS & MEMORIES',0,3.13,-9.665,3.41,.98);
 arch(scene,0,.10,9.68,3.55,2.55,.32,brick,PI);
 box(scene,0,1.55,9.72,3.22,3.08,.12,wood);labelPlane(scene,'回到校史展廳','HISTORY GALLERY',0,3.25,9.57,2.55,.67,PI);
 // Pedestals and glass frames. Original reference photographs hang just behind each case.
 const cases=[],glass=new T.MeshPhysicalMaterial({color:0xe7f5fa,roughness:.18,metalness:0,transparent:true,opacity:.065,side:T.DoubleSide,depthWrite:false});
 for(const [i,obj] of artifacts.entries()){
  let p=positions[i],unit=new T.Group();unit.position.set(p.x,0,p.z);unit.rotation.y=p.yaw;scene.add(unit);
  const W=2.36,D=1.52,base=.82,top=2.94;
  box(unit,0,.06,0,W+.08,.12,D+.12,trim);box(unit,0,base/2,0,W,base,D,wood);
  box(unit,0,base+.04,0,W+.04,.095,D+.03,cream);
  box(unit,0,top,0,W+.04,.13,D+.04,wood);
  for(let x of [-W/2,W/2])for(let z of [-D/2,D/2])box(unit,x,(base+top)/2,z,.035,top-base,.035,brass);
  for(let z of [-D/2,D/2]){box(unit,0,(base+top)/2,z,W,top-base-.13,.006,glass);for(let y of [base+.09,top-.07])box(unit,0,y,z,W,.027,.027,brass)}
  for(let x of [-W/2,W/2])box(unit,x,(base+top)/2,0,.006,top-base-.13,D,glass);
  let model=makeArtifact(obj.id);model.scale.multiplyScalar(obj.scale);model.updateMatrixWorld(true);
  let bbox=new T.Box3().setFromObject(model),height=bbox.max.y-bbox.min.y;model.position.y=base+.10-bbox.min.y;model.position.z=.04;unit.add(model);
  if(obj.id==='book'||obj.id==='ledger'){model.rotation.x=-.44;model.updateMatrixWorld(true);bbox=new T.Box3().setFromObject(model);model.position.y+=base+.13-bbox.min.y;}
  if(obj.id==='crest'||obj.id==='patch'){box(unit,0,base+.17,-.12,.39,.24,.31,wood);model.position.y+=.16;}
  let pl=new T.PointLight(0xffedcc,5.5,4.1,1.65);pl.position.set(0,top-.14,.12);unit.add(pl);
  let label=labelPlane(unit,obj.label,obj.date,0,base*.47,D/2+.013,W-.23,.32);
  let ref=new T.Mesh(new T.PlaneGeometry(1.05,.78),new T.MeshBasicMaterial({map:texture('art/'+obj.pics[0][0]+'.webp'),side:T.DoubleSide}));
  ref.position.set(.0,3.53,-D*.55);unit.add(ref);
  let frame=box(unit,0,3.53,-D*.55-.035,1.13,.86,.052,wood);
  cases.push({unit,model,hit:V(p.x,1.63,p.z),p,obj});
 }
 // a central bench and runner, clear walking aisle
 for(let z of [-2.5,3.75]){box(scene,0,.43,z,1.43,.13,2.10,wood);for(let x of [-.53,.53])for(let k of [-.78,.78])box(scene,x,.23,z+k,.12,.46,.12,trim)}
 const guide=new T.Group();guide.position.set(-2.05,0,8.55);scene.add(guide);box(guide,0,.6,0,.1,1.2,.10,brass);box(guide,0,.08,0,.70,.12,.40,trim);
 let b=labelPlane(guide,'文物典藏室','請靠近展櫃觀看',0,1.35,0,1.21,.48);b.rotation.x=-.25;
 return {scene,cases};
}
export function studioScene(id){
 let scene=new T.Scene();scene.background=new T.Color(0xe5ddce);
 scene.add(new T.HemisphereLight(0xfff4e1,0x8e8070,2.8));
 let key=new T.DirectionalLight(0xfff3db,3.4);key.position.set(3,6,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-2.5;key.shadow.camera.right=2.5;key.shadow.camera.top=2.5;key.shadow.camera.bottom=-2.5;key.shadow.bias=-.0004;scene.add(key);
 let fill=new T.DirectionalLight(0xd8e8ff,.9);fill.position.set(-4,2,-3);scene.add(fill);
 const g=makeArtifact(id);scene.add(g);
 // soft presentation pedestal, not part of model
 const ground=new T.Mesh(new T.PlaneGeometry(100,100),mat(0xe9e0d2,.92));ground.rotation.x=-PI/2;ground.position.y=-.77;ground.receiveShadow=true;scene.add(ground);
 let camera=new T.PerspectiveCamera(34,1,.01,50);
 return {scene,g,camera};
}
export function studioCamera(camera,yaw,pitch,zoom=1){let r=3.25/zoom;camera.position.set(r*Math.sin(yaw)*Math.cos(pitch),r*Math.sin(pitch),r*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(0,0,0)}
export function roomCamera(camera,x,z,yaw,pitch=0,zoom=1){camera.position.set(x,1.64,z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.fov=68/zoom;camera.updateProjectionMatrix()}
export function roomLook(camera,position){const p=position.p;const x=p.x+Math.sin(p.yaw)*2.8,z=p.z+Math.cos(p.yaw)*2.8;camera.position.set(x,1.68,z);camera.lookAt(p.x,1.58,p.z);camera.updateProjectionMatrix()}
