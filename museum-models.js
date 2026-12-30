import * as T from './vendor/three.module.min.js';
export {T};
const P=Math.PI,vec=(x,y,z)=>new T.Vector3(x,y,z);
const mat=(color,roughness=.72,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const texLoader=new T.TextureLoader(),texCache=new Map();
export function texture(file){if(!texCache.has(file)){const t=texLoader.load(file);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;texCache.set(file,t)}return texCache.get(file)}
function mesh(g,geo,m,x=0,y=0,z=0){let v=new T.Mesh(geo,m);v.position.set(x,y,z);v.castShadow=true;v.receiveShadow=true;g.add(v);return v}
export const box=(g,x,y,z,w,h,d,m)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
function sphere(g,x,y,z,rx,ry,rz,m){let q=mesh(g,new T.SphereGeometry(1,28,16),m,x,y,z);q.scale.set(rx,ry,rz);return q}
function tube(g,points,r,m,steps=32){let p=points.map(a=>vec(...a));return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(p),steps,r,8,false),m)}
function rod(g,a,b,r,m,r2=r){let p=vec(...a),q=vec(...b),d=q.clone().sub(p);let v=mesh(g,new T.CylinderGeometry(r2,r,d.length(),10),m,...p.clone().add(q).multiplyScalar(.5).toArray());v.quaternion.setFromUnitVectors(vec(0,1,0),d.normalize());return v}
function extrude(g,points,depth,m,x=0,y=0,z=0,bev=.012){let s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return mesh(g,new T.ExtrudeGeometry(s,{depth,bevelEnabled:bev>0,bevelSegments:2,steps:1,bevelSize:bev,bevelThickness:bev,curveSegments:10}),m,x,y,z)}
function fabric(color){let m=mat(color,.91);const c=document.createElement('canvas');c.width=c.height=96;let x=c.getContext('2d');x.fillStyle='#aaa';x.fillRect(0,0,96,96);for(let i=0;i<96;i+=3){x.fillStyle=i%2?'#a0a0a0':'#b7b7b7';x.fillRect(i,0,1,96);x.fillRect(0,i,96,1)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(7,7);m.bumpMap=t;m.bumpScale=.009;return m}
function page(g,size,offset,rotation,photo,base,cover){
 const w=size[0],h=size[1],d=size[2],grp=new T.Group();grp.position.set(...offset);grp.rotation.y=rotation;g.add(grp);
 box(grp,0,0,-d/2-.011,w+.044,h+.042,.024,cover);
 box(grp,0,0,d*.06,w-.017,h-.016,d,base);
 const n=20,geo=new T.PlaneGeometry(w-.026,h-.022,n,n),v=geo.attributes.position;
 for(let i=0;i<v.count;i++){let px=v.getX(i),py=v.getY(i);v.setZ(i,.012*Math.cos((px/w+.5)*P)+.007*Math.sin(py*8))}
 geo.computeVertexNormals();let im=mat(0xffffff,.92);im.map=texture(photo);mesh(grp,geo,im,0,0,d*.57+.023);
 const edge=mat(0x9b8667);
 for(let i=1;i<12;i++){let z=-d/2+d*i/12;box(grp,w/2-.009,0,z,.004,h-.022,.0009,edge);box(grp,0,-h/2+.009,z,w-.026,.004,.0009,edge)}
 return grp;
}
function book(id){const g=new T.Group(),a=mat(id==='book'?0xd5c083:0xe5d9bf,.96),c=mat(id==='book'?0x77634b:0x65513c,.91);if(id==='book'){page(g,[.63,.86,.085],[-.32,0,0],-.10,'art/74.webp',a,c);let q=new T.Group();q.position.set(.326,0,-.004);q.rotation.y=.12;g.add(q);box(q,0,0,0,.66,.90,.104,c);box(q,0,0,.05,.613,.854,.080,a); // blank unknown facing leaf
 const sheet=mat(0xe4d5a3,.98);box(q,0,0,.094,.613,.854,.005,sheet);for(let i=1;i<8;i++)box(q,.307,-.003,.015+i*.01,.003,.824,.001,mat(0xa79268));
 rod(g,[0,-.44,-.01],[0,.44,-.01],.039,c);
 }else{page(g,[.65,.92,.064],[0,0,0],0,'art/58.webp',a,c);rod(g,[-.34,-.45,0],[-.34,.45,0],.018,c);}
 g.rotation.x=-P*.19;return g}
function chair(){const g=new T.Group(),r=mat(0xb78d52,.72),dark=mat(0x785233,.92),cane=mat(0xc6a56e,.81); // bent rattan seat, cross braces
 for(const s of [-1,1]){
  tube(g,[[s*.38,-.59,.35],[s*.34,-.02,.24],[s*.33,.22,.17],[s*.34,.28,-.22],[s*.37,.67,-.31],[s*.33,.86,-.35]],.038,r);
  rod(g,[s*.38,-.59,-.36],[s*.34,-.03,-.31],.034,r);
  rod(g,[s*.38,-.59,.35],[s*.34,-.03,-.31],.022,dark);
  rod(g,[s*.38,-.59,-.36],[s*.34,-.03,.24],.022,r);
  tube(g,[[s*.36,.1,.34],[s*.45,.32,.28],[s*.43,.38,.12],[s*.39,.38,-.23],[s*.34,.50,-.34]],.034,r);
  rod(g,[s*.37,.11,.33],[s*.39,.31,.28],.023,r);
 }
 tube(g,[[-.33,.76,-.35],[-.24,.87,-.39],[0,.9,-.40],[.24,.87,-.39],[.33,.76,-.35]],.038,r);
 for(const z of [-.33,.30])rod(g,[-.36,-.035,z],[.36,-.035,z],.039,r);
 for(const x of [-.34,.34])rod(g,[x,-.035,-.32],[x,-.035,.32],.039,r);
 rod(g,[-.37,-.43,.33],[.37,-.43,.33],.025,r);rod(g,[-.37,-.43,-.34],[.37,-.43,-.34],.025,r);
 for(let j=0;j<19;j++){let x=-.32+j*.035; tube(g,[[x,-.008,-.31],[x,-.035,-.10],[x,-.04,.10],[x,-.008,.31]],.010,j%2?r:cane,10);tube(g,[[x,.07,-.30],[x,.34,-.35],[x,.65,-.39],[x,.82-.13*(x/.34)**2,-.37]],.010,j%2?cane:r,12)}
 for(let j=0;j<20;j++){
  let z=-.30+j*.031;let p=Array.from({length:19},(_,i)=>[-.32+i*.035,-.018+((i+j)%2?.007:-.007)-.012*Math.sin(j/20*P),z]);tube(g,p,.008,cane,24);
  let y=.085+j*.035;let p2=Array.from({length:19},(_,i)=>[-.32+i*.035,y,-.30-.095*(y/.8)+((i+j)%2?.009:-.009)]);tube(g,p2,.008,cane,24)
 }
 for(const s of [-1,1])for(let j=0;j<6;j++){let b=mesh(g,new T.TorusGeometry(.041,.006,5,16),dark,s*.35,-.045+j*.013,.28);b.rotation.x=P/2}
 return g;
}
function shirtMesh(g,uniform=false){
 const base=fabric(uniform?0x34434a:0xc1b5a1),stripe=fabric(uniform?0x34434a:0x655c51);
 // Rounded, tapered cloth shell with wrinkles and striped horizontal bands
 const yy=[-.48,-.40,-.24,-.06,.12,.30,.47,.57,.61], widths=[.34,.35,.34,.37,.40,.46,.51,.45,.19], thick=[.14,.16,.17,.18,.2,.21,.19,.15,.115];
 const rings=56,positions=[],uv=[],indices=[];
 for(let j=0;j<yy.length;j++)for(let k=0;k<=rings;k++){let a=k/rings*2*P;let fold=.009*Math.cos(a*7+j*.9)+.007*Math.sin(a*13-j*.4);positions.push(Math.cos(a)*(widths[j]+fold),yy[j],Math.sin(a)*(thick[j]+fold));uv.push(k/rings,j/(yy.length-1))}
 for(let j=0;j<yy.length-1;j++)for(let k=0;k<rings;k++){let a=j*(rings+1)+k,b=a+rings+1;indices.push(a,b,a+1,a+1,b,b+1)}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();for(let j=0;j<yy.length-1;j++)geo.addGroup(j*rings*6,rings*6,uniform?0:(j===0||j%2===0?1:0));base.side=stripe.side=T.DoubleSide;mesh(g,geo,[base,stripe]);
 // sleeves, tapered tubes shaped along arms
 for(const s of [-1,1]){
  const p1=[s*.44,.46,0],p2=[s*.65,.27,0],p3=[s*(uniform?.70:.70),uniform?-.42:.11,.01];
  const sleeveLen=uniform?6:3;let points=[p1,p2,p3];
  const curve=new T.CatmullRomCurve3(points.map(p=>vec(...p))),frames=curve.computeFrenetFrames(sleeveLen,false),ps=[],us=[],idx=[];
  const N=32; for(let j=0;j<=sleeveLen;j++){let t=j/sleeveLen,p=curve.getPointAt(t),rad=.18-.072*t;for(let k=0;k<=N;k++){let a=k/N*2*P,v=p.clone().addScaledVector(frames.normals[j],rad*Math.cos(a)).addScaledVector(frames.binormals[j],rad*.9*Math.sin(a));ps.push(...v.toArray());us.push(k/N,t)}}
  for(let j=0;j<sleeveLen;j++)for(let k=0;k<N;k++){let a=j*(N+1)+k,b=a+N+1;idx.push(a,b,a+1,a+1,b,b+1)}
  let gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(ps,3));gg.setAttribute('uv',new T.Float32BufferAttribute(us,2));gg.setIndex(idx);gg.computeVertexNormals();for(let j=0;j<sleeveLen;j++)gg.addGroup(j*N*6,N*6,uniform?0:j%2);mesh(g,gg,[base,stripe]);
  if(uniform)rod(g,[s*.7,-.425,-.045],[s*.70,-.425,.045],.073,base);
 }
 let neck=mesh(g,new T.TorusGeometry(.168,.033,10,40),uniform?base:stripe,0,.61,0);neck.rotation.x=P/2;neck.scale.set(1,.77,1);
 if(!uniform){let collar=mat(0xd4c5a8,.9);extrude(g,[[-.16,.57],[-.04,.44],[-.16,.34],[-.24,.54]],.018,collar,0,0,.19,.006);extrude(g,[[.16,.57],[.04,.44],[.16,.34],[.24,.54]],.018,collar,0,0,.19,.006);box(g,0,.40,.21,.045,.24,.015,stripe);for(let j=0;j<3;j++)sphere(g,0,.49-j*.065,.229,.013,.013,.008,mat(0xe1d5bc));}
 else{
  const collar=fabric(0x26353f),trim=mat(0xc0bba8,.85);
  extrude(g,[[-.44,.51],[-.15,.62],[0,.24],[-.28,.38]],.019,collar,0,0,.187,.004);
  extrude(g,[[.44,.51],[.15,.62],[0,.24],[.28,.38]],.019,collar,0,0,.187,.004);
  extrude(g,[[-.38,.52],[.38,.52],[.34,.20],[-.34,.20]],.014,collar,0,0,-.20,.005);
  tube(g,[[-.40,.51,.212],[-.28,.40,.218],[0,.25,.219],[.28,.40,.218],[.40,.51,.212]],.007,trim);
  tube(g,[[-.38,.47,.223],[-.26,.36,.226],[0,.21,.226],[.26,.36,.226],[.38,.47,.223]],.005,trim);
  for(const z of [-.213,-.223])tube(g,[[-.35,.48,z],[-.32,.22,z],[.32,.22,z],[.35,.48,z]],.006,trim);
  sphere(g,0,.28,.25,.061,.054,.034,collar);extrude(g,[[-.035,.25],[-.055,-.11],[-.142,-.11],[-.092,.25]],.014,collar,0,0,.25,.004);extrude(g,[[.035,.25],[.055,-.11],[.142,-.10],[.092,.25]],.014,collar,0,0,.247,.004);
  const skirt=fabric(0x303e43);const ps=[],is=[],uv=[],N=120;for(let j=0;j<2;j++)for(let k=0;k<=N;k++){let a=k/N*2*P,rr=(j?.47:.30)+(j?.021:.007)*Math.cos(a*20);ps.push(rr*Math.cos(a),j?-1.20:-.43,rr*.68*Math.sin(a));uv.push(k/N,j)}for(let k=0;k<N;k++){let a=k,b=k+N+1;is.push(a,b,a+1,a+1,b,b+1)}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(is);geo.computeVertexNormals();skirt.side=T.DoubleSide;mesh(g,geo,skirt);
 }
 return g
}
function cup(){let g=new T.Group(),silver=mat(0xd6d0c0,.27,.83),dark=mat(0x342d28,.48,.25),edge=mat(0xeee1cb,.23,.78);let profile=[[.0,-.65],[.25,-.65],[.285,-.62],[.29,-.57],[.23,-.55],[.21,-.49],[.115,-.48],[.105,-.43],[.095,-.28],[.14,-.22],[.25,-.14],[.34,.05],[.39,.34],[.36,.49],[.35,.52],[.33,.52],[.34,.47],[.36,.33],[.31,.06],[.23,-.12],[.10,-.20],[0,-.20]];
 mesh(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),80),silver);
 for(const [y,r] of [[-.59,.28],[-.51,.21],[-.42,.107],[.49,.36]]){let q=mesh(g,new T.TorusGeometry(r,.013,12,72),edge,0,y,0);q.rotation.x=P/2}
 for(let s of [-1,1]){tube(g,[[s*.34,.39,0],[s*.53,.41,0],[s*.59,.27,0],[s*.57,.05,0],[s*.42,-.12,0],[s*.24,-.21,0]],.034,silver,40);sphere(g,s*.39,.33,0,.055,.045,.04,edge)}
 box(g,0,-.697,0,.58,.085,.58,dark);return g}
function crest(){let g=new T.Group(),stone=mat(0x9d9b91,.89),rim=mat(0x777970,.87),paper=mat(0xb3b3a9,.92);let shape=[[-.17,.48],[.17,.48],[.17,.23],[.65,.23],[.65,-.19],[.17,-.19],[.17,-.43],[-.17,-.43],[-.17,-.19],[-.65,-.19],[-.65,.23],[-.17,.23]];extrude(g,shape,.085,rim,0,0,-.09,.012);extrude(g,shape.map(([x,y])=>[x*.94,y*.93]),.10,stone,0,0,-.027,.017);
 let a=[[-.51,.31],[-.28,.32],[0,.27],[0,-.29],[-.26,-.21],[-.51,-.21]];extrude(g,a,.072,paper,0,0,.067,.012);extrude(g,a.map(([x,y])=>[-x,y]),.072,paper,0,0,.067,.012);rod(g,[0,-.29,.148],[0,.268,.148],.009,rim);return g}
function patch(){let g=new T.Group(),edge=mat(0x281f1b,.9),cloth=fabric(0x913c27),shape=[[-.44,.46],[.44,.46],[.44,-.23],[.34,-.38],[0,-.56],[-.34,-.38],[-.44,-.23]];extrude(g,shape,.047,edge,0,0,-.025,.025);const face=mat(0xffffff,.91),tx=texture('art/55.webp');face.map=tx;let s=new T.PlaneGeometry(.86,.92);mesh(g,s,face,0,0,.054);box(g,0,0,-.036,.82,.9,.01,cloth);return g}
function pennant(){let g=new T.Group(),b=fabric(0x694a3a),trim=mat(0xc4a36a,.9),pole=mat(0x8b6c41,.5,.38);let N=22,ps=[],uv=[],it=[];for(let j=0;j<=N;j++)for(let k=0;k<=N;k++){let x=(k/N-.5)*(.77*(1-Math.max(0,j/N-.73)/.42));let yy=.48-j/N*1.16,zz=.035*Math.cos(x*13+j*.19)+.018*Math.sin(j*.4);ps.push(x,yy,zz);uv.push(k/N,1-j/N)}for(let j=0;j<N;j++)for(let k=0;k<N;k++){let a=j*(N+1)+k,b=a+N+1;it.push(a,b,a+1,a+1,b,b+1)}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(it);geo.computeVertexNormals();b.side=T.DoubleSide;mesh(g,geo,b);rod(g,[-.52,.49,0],[.52,.49,0],.024,pole);for(const s of [-1,1]){sphere(g,s*.54,.49,0,.04,.04,.04,pole);tube(g,[[s*.48,.52,0],[0,.87,0],[-s*.48,.52,0]],.008,trim);for(let j=0;j<20;j++){let y=.45-j*.055,x=s*(.39*(1-Math.max(0,(.48-y)/1.16-.73)/.42));rod(g,[x,y,0],[x+s*.035,y-.07,.014],.008,trim)}}return g}
export function makeArtifact(id){const g=id==='chair'?chair():id==='book'||id==='ledger'?book(id):id==='jersey'?shirtMesh(new T.Group()):id==='uniform'?shirtMesh(new T.Group(),true):id==='cup'?cup():id==='crest'?crest():id==='patch'?patch():pennant();g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(g),a=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());let result=new T.Group();g.position.sub(c);result.add(g);let s=1.35/Math.max(a.x,a.y,a.z);result.scale.setScalar(s);return result}
