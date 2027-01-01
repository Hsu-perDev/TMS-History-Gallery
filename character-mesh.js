// Original compact mesh format. Positions are signed 16-bit, normals signed
// normalized bytes; animated joints use smooth spherical interpolation.
import * as T from './vendor/three.module.min.js';
export async function loadTeacherMesh(id){
 const res=await fetch('guide/'+id+'-mesh8.bin');if(!res.ok)throw Error('Guide mesh unavailable');
 const b=await res.arrayBuffer(),view=new DataView(b),n=view.getUint32(0,true);if(n<2||n>b.byteLength-4)throw Error('Invalid guide mesh header');
 const data=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));
 const start=4+n,root=new T.Group(),blender=new T.Group();
 blender.rotation.x=-Math.PI/2;blender.scale.set(.725,.725,.696);root.add(blender);
 const joints=data.nodes.map(()=>new T.Group());
 for(let i=0;i<joints.length;i++){
   const p=data.nodes[i].parent;(p<0?blender:joints[p]).add(joints[i]);
 }
 const materials=data.materials.map(m=>new T.MeshStandardMaterial({color:new T.Color().setRGB(...m.color),roughness:m.roughness,metalness:m.metalness,side:T.DoubleSide}));
 for(const entry of data.meshes){
  const position=Float32Array.from({length:entry.count*3},(_,i)=>view.getInt16(start+entry.p+i*2,true)/8192);
  const normal=new Int8Array(b,start+entry.n,entry.count*3),index=Uint32Array.from({length:entry.indexCount},(_,i)=>view.getUint32(start+entry.i+i*4,true));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('normal',new T.BufferAttribute(normal,3,true));g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingSphere();
  const mesh=new T.Mesh(g,materials[entry.material]);joints[entry.parent].add(mesh)
 }
 const foot=new T.Mesh(new T.CircleGeometry(.31,24),new T.MeshBasicMaterial({color:0x20140a,transparent:true,opacity:.17,depthWrite:false}));
 foot.rotation.x=-Math.PI/2;foot.position.y=.012;foot.scale.y=.62;root.add(foot);
 const headScale=new T.Vector3(1.19,1.15,1.14),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const q1=new T.Quaternion(),q2=new T.Quaternion(),qi=new T.Quaternion();
 function apply(a){
  root.visible=!!a?.visible;if(!root.visible)return;
  root.position.set(a.x,0,a.z);root.rotation.y=a.yaw||0;
  const k=((a.phase||0)%1+1)%1*data.poses,i=Math.floor(k),j=(i+1)%data.poses,t=k-i,weight=Math.max(0,Math.min(1,a.blend||0));
  for(let l=0;l<joints.length;l++){
   const joint=joints[l],node=data.nodes[l],x=node.poses[i],y=node.poses[j],idle=node.idle,lerp=(a,b,t)=>a+(b-a)*t;
   joint.position.set(lerp(idle[0],lerp(x[0],y[0],t),weight),lerp(idle[1],lerp(x[1],y[1],t),weight),lerp(idle[2],lerp(x[2],y[2],t),weight));
   q1.set(x[3],x[4],x[5],x[6]);q2.set(y[3],y[4],y[5],y[6]);qi.set(idle[3],idle[4],idle[5],idle[6]);q1.slerp(q2,t);qi.slerp(q1,weight);joint.quaternion.copy(qi);
   joint.scale.set(lerp(idle[7],lerp(x[7],y[7],t),weight),lerp(idle[8],lerp(x[8],y[8],t),weight),lerp(idle[9],lerp(x[9],y[9],t),weight));
   if(node.name==='head'){
    joint.scale.multiply(headScale);
    if(!reduce&&weight<.98)joint.rotateY(Math.sin(performance.now()*.00175+(id==='su'?2:0))*.068*(1-weight))
   }
  }
 }
 root.visible=false;return {root,apply};
}

// A failed mesh must never prevent entering an otherwise valid 3D gallery.
export async function loadGuideActor(id){
 try{return await loadTeacherMesh(id)}catch(e){
  console.warn('Guide mesh fallback:',id,e);
  try{
   const texture=await new T.TextureLoader().loadAsync('guide/'+id+'-museum7-walk.webp');
   texture.colorSpace=T.SRGBColorSpace;texture.repeat.set(1/12,1/13);texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;
   const root=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthTest:true,depthWrite:false,alphaTest:.06,toneMapped:false}));
   root.scale.set(1.4*224/207,1.4*248/207,1);root.center.set(.5,(248-229)/248);root.visible=false;
   return {root,apply(a){root.visible=!!a?.visible;if(root.visible){root.position.set(a.x,0,a.z);texture.offset.set(a.col/12,1-(a.row+1)/13)}}};
  }catch(err){console.warn('Guide texture fallback:',id,err);const root=new T.Group();return {root,missing:true,apply(){}}}
 }
}
