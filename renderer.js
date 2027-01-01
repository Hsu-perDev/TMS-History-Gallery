// A static mesh with separate UVs for materials and baked indirect lighting.
import {openBay,buildPassage} from './passage-3d.js?v=arcade15'
import * as T from './vendor/three.module.min.js'
import {loadGuideActor} from './character-mesh.js?v=arcade15'
const vertexShader=`
attribute vec2 illumination;
varying vec2 tex, sampleLight;
varying vec3 world, eyeNormal;
void main(){
  tex=uv; sampleLight=illumination;
  world=position; eyeNormal=normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader=`
precision highp float;
uniform sampler2D surface, lighting, mirror;
uniform vec3 tint;
uniform vec2 viewport;
varying vec2 tex,sampleLight;
varying vec3 world,eyeNormal;
void main(){
  vec4 material=texture2D(surface,tex);
  float opacity=1.;
  #if MODE == 5
   if(material.a<.025)discard;
   material.rgb/=max(material.a,.01);
   opacity=smoothstep(.018,.58,material.a);
  #endif
  vec3 light=texture2D(lighting,sampleLight).rgb*2.125;
  vec3 color=material.rgb*tint*light;
  vec3 ray=normalize(world-cameraPosition);
  #if MODE == 1
   color+=vec3(.24,.213,.149)*pow(1.-clamp(abs(dot(normalize(eyeNormal),ray)),0.,1.),3.);
  #elif MODE == 2
   vec2 p=gl_FragCoord.xy/viewport;
   p.y=1.-p.y;
   p.y+=.006*(material.r-.5);
   vec3 r=texture2D(mirror,p,2.0).rgb;
   color+=r*(.082+.25*pow(max(0.,1.+ray.y),3.));
  #elif MODE == 3
   color*=1.19;
  #endif
  color=mix(color,vec3(1.)-.16/(1.+max(color-.84,vec3(0.))*6.25),step(vec3(.84),color));
  gl_FragColor=vec4(color,opacity);
}`
export async function realScene(canvas,model,video,exhibit=null){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false});
 if(!gl)throw Error('WebGL2 unavailable')
 const engine=new T.WebGLRenderer({canvas,context:gl,antialias:true})
 engine.outputColorSpace=T.LinearSRGBColorSpace
 let failed=false;engine.debug.onShaderError=()=>{failed=true}
 const room=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.023,140)
 const loader=new T.TextureLoader(),loaded=new Map()
 const plain=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
 plain.needsUpdate=true
 function texture(path){
    if(!path)return Promise.resolve(plain)
    if(!loaded.has(path))loaded.set(path,loader.loadAsync(path).then(t=>{
      if(model.mats.some(m=>m.file===path&&m.kind===5))t.premultiplyAlpha=true
      if(path==='room/light.webp'){t.flipY=false;t.minFilter=T.LinearFilter;t.generateMipmaps=false}
      else {t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,engine.capabilities.getMaxAnisotropy())}
      return t
    }))
    return loaded.get(path)
 }
 const [bin,lmap,trees,tex,posterTex,people]=await Promise.all([fetch('room/hall.bin').then(r=>{if(!r.ok)throw Error('Hall mesh unavailable');return r.arrayBuffer()}),texture('room/light.webp'),texture('room/trees.webp'),Promise.all(model.mats.map((m,k)=>exhibit&&!exhibit.useMaterial(k)?null:texture(m.file))),video&&loader.loadAsync('media/film-poster.webp'),Promise.all(['jiang','su'].map(loadGuideActor))])
 const raw=openBay(new Uint16Array(bin),exhibit?-1:1),data=exhibit?exhibit.shell(raw):raw
 const mirror=new T.WebGLRenderTarget(460,300,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 const viewport=new T.Vector2()
 let ground
 for(let a=0,b=0;a<data.length;a=b){
  let kind=data[a];while(b<data.length&&data[b]===kind)b+=25
  let n=(b-a)/25,p=new Float32Array(n*12),uv=new Float32Array(n*8),lm=new Float32Array(n*8),els=new (n*4>65535?Uint32Array:Uint16Array)(n*6)
  for(let i=0;i<n;i++){
    let base=a+i*25+1
    for(let j=0;j<12;j++)p[i*12+j]=(data[base+j]-32768)/3620*(exhibit?.scale[j%3]??1)
    for(let j=0;j<8;j++)uv[i*8+j]=(data[base+12+j]-32768)/666
    let [l,t,r,d]=Array.from(data.subarray(base+20,base+24),k=>k/65535)
    lm.set([l,t,r,t,r,d,l,d],i*8)
    let v=i*4;els.set([v,v+1,v+2,v,v+2,v+3],i*6)
  }
  const geo=new T.BufferGeometry(),m=model.mats[kind]
  for(const [name,attr,size] of [['position',p,3],['uv',uv,2],['illumination',lm,2]])geo.setAttribute(name,new T.BufferAttribute(attr,size))
  geo.setIndex(new T.BufferAttribute(els,1))
  geo.computeVertexNormals()
  let material=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:m.kind===5,depthWrite:m.kind!==5,vertexShader,fragmentShader,defines:{MODE:m.kind},
    uniforms:{tint:{value:new T.Vector3(...m.color)},surface:{value:tex[kind]},lighting:{value:lmap},mirror:{value:m.kind===2?mirror.texture:plain},viewport:{value:viewport}}
  })
  const mesh=new T.Mesh(geo,material)
  room.add(mesh)
  if(m.kind===2)ground=mesh
 }
 const outside=new T.Mesh(new T.SphereGeometry(80,32,18),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{trees:{value:trees}},
   vertexShader:'varying vec3 world;void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform sampler2D trees; varying vec3 world; void main(){vec3 d=normalize(world-cameraPosition);vec2 st=vec2(.174+atan(d.x,-d.z)/6.283185,.5+asin(d.y)/3.14159);vec3 c=texture2D(trees,st).rgb;gl_FragColor=vec4(c*1.03+vec3(.199,.172,.136),1.);}'
 }))
 outside.renderOrder=10;room.add(outside)
 const lanterns=new T.Group()
 const glowMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 v;void main(){v=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;p.z+=.34;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec2 v;void main(){float f=max(0.,1.-2.*length(v-.5));gl_FragColor=vec4(1.,.64,.28,.32*f*f*f);}'
 })
 const plane=new T.PlaneGeometry(2.8,2.8)
 for(let z of [-4.69,.01,4.462])for(let x of [-2.915,2.915]){
  const b=new T.Mesh(plane,glowMat);b.position.set(x*(exhibit?.scale[0]??1),3.968,z*(exhibit?.scale[2]??1));lanterns.add(b)
 }
 room.add(lanterns)
 // A real geometry plane inset inside the brass trim; opaque architecture and the
 // miniature now depth-occlude the video automatically.
 let filmMat,filmTex
 if(video){
 filmTex=new T.VideoTexture(video);filmTex.colorSpace=T.NoColorSpace;filmTex.minFilter=T.LinearFilter;filmTex.magFilter=T.LinearFilter;filmTex.generateMipmaps=false;
 posterTex.colorSpace=T.NoColorSpace;
 filmMat=new T.MeshBasicMaterial({map:posterTex,toneMapped:false,side:T.FrontSide});
 const film=new T.Mesh(new T.PlaneGeometry(4.84,2.7225),filmMat);film.position.set(0,4.475-2.7225/2,-7.503);room.add(film);
 }
 await Promise.all([buildPassage(room,texture,exhibit?-1:1),exhibit?.furnish(room,texture)])
 // Genuine animated meshes in free-walk mode; keep the existing sprite fallback
 // for devices that cannot allocate the extra geometry.
 const hemi=new T.HemisphereLight(0xfff3e0,0x998580,2.55);room.add(hemi);
 const key=new T.DirectionalLight(0xffe0b1,2.0);key.position.set(-3,7,4);room.add(key);
 const fill=new T.DirectionalLight(0xe2eaff,.8);fill.position.set(4,3,-3);room.add(fill);

 people.forEach(p=>room.add(p.root));
 // The baked walls already contain display colours. Convert only lit surfaces
 // (skin, fabrics, exhibits) from the linear lighting pass into display tones.
 function finishSurface(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',
   'gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb*vec3(.79,.84,.94),0.,1.),vec3(.49));')
 }
 room.traverse(m=>{
  if(!m.isMesh)return
  for(const material of [].concat(m.material)){
   if(material.isMeshStandardMaterial)material.onBeforeCompile=finishSurface
  }
 })
 // Static architectural meshes and their bounds do not change with the camera.
 room.updateMatrixWorld(true)
 const staticRoot=new Set(people.map(p=>p.root))
 for(const child of room.children)if(!staticRoot.has(child))child.traverse(m=>{m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false})
 let mirrorKey='',videoMap=false,lastMirror=0,lastFast=-Infinity;
 return Object.assign(function draw(state,w,h,fast,avatar){
   if(engine.xr.isPresenting)return
   const now=performance.now();if(fast)lastFast=now;const moving=now-lastFast<170;
   let ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(3800000/(w*h)))
   let rw=Math.round(w*ratio),rh=Math.round(h*ratio)
   if(canvas.width!==rw||canvas.height!==rh){
      engine.setSize(rw,rh,false);viewport.set(rw,rh)
   }
   const {x,y,z,yaw,pitch,fov}=state;
   cam.aspect=w/h;cam.fov=fov*180/Math.PI;cam.updateProjectionMatrix()
   if(video?.readyState>=2&&!videoMap){filmMat.map=filmTex;filmMat.needsUpdate=true;videoMap=true}
   people.forEach((person,i)=>{person.apply(avatar?.[i]);document.getElementById('guideActor-'+['jiang','su'][i])?.classList.toggle('mesh-missing',!!person.missing)})
   const key=[x,y,z,yaw,pitch,fov,rw,rh].join('/');
   if(ground&&key!==mirrorKey&&(!moving||now-lastMirror>100)){mirrorKey=key;lastMirror=now;ground.visible=false;const vis=people.map(({root})=>root.visible);people.forEach(({root})=>root.visible=false);
    cam.position.set(x,-y,z);cam.rotation.set(-pitch,-yaw,0,'YXZ');engine.setRenderTarget(mirror);engine.render(room,cam);people.forEach(({root},i)=>root.visible=vis[i]);ground.visible=true}
   
   cam.position.set(x,y,z);cam.rotation.set(pitch,-yaw,0,'YXZ')
   engine.setRenderTarget(null);engine.render(room,cam)
   if(failed)throw Error('Shader unsupported')
 },{engine,scene:room,people})
}
