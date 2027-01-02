// Create the fallback GL context or worker only if this device needs it.
import {projectFrame} from './pano-core.js?v=glide19';
export function frameDistance(s,depth){
 if(!s.plane||s.bounds||!depth)return s.plane
 let sum=0,weight=0
 // Sample fixed world directions. Weights vary continuously as the camera
 // rotates. A single robust distance keeps straight frames and rails straight.
 const cp=Math.cos(s.pitch),sp=Math.sin(s.pitch)
 for(let j=6;j<192;j+=12){
  const el=(.5-j/192)*Math.PI,h=Math.cos(el)
  for(let i=6;i<384;i+=12){
   const f=h*cp*Math.cos((i/384-.5)*Math.PI*2-s.yaw)+sp*Math.sin(el)
   if(f<=.55)continue
   const r=depth[j*384+i]/1024
   if(r<=.25||r>=60)continue
   const w=(f-.55)**2*h
   sum+=Math.max(2.8,Math.min(6.5,f*r))*w;weight+=w
  }
 }
 return weight?s.plane*.45+.55*sum/weight:s.plane
}
export function makePanorama(...args){
 let instance
 return {
  load(...params){instance??=createPanorama(...args);return instance.load(...params)},
  draw(...params){instance?.draw(...params)},
  prefetch(i){instance?.prefetch(i)},
  plan(views){instance?.plan(views)},
  mode(){return instance?.mode()||'idle'},
  preferredTier(){return instance?.preferredTier()},
  quality(){return instance?.quality()}
 }
}
function createPanorama(gpu,cpu,onUpgrade,onPaint,options={}){
 const budget=1600000;
 let lastPose=''
 let gl,program,tex,loc,active='gpu',maxTexture=0,worker,ctx,image,pixels,sw=0,sh=0,frame,current=-1,seq=0,validNow=()=>true,ready=false,quality='preview',abortFetch,firstPending,workerInflight=false,queued,serial=0;
 const mobile=matchMedia('(max-width:650px)').matches, memory=Number(navigator.deviceMemory||4), lowMemory=memory<4;
 let depth=null,depthTex=null,depthLoaded=false;
 const depthPromise=options.depthUrl?fetch(options.depthUrl,{priority:'low'}).then(r=>{if(!r.ok)throw Error('depth');return r.arrayBuffer()}).then(b=>new Uint16Array(b)).catch(()=>null):Promise.resolve(null);
 const hdWidth=options.hdWidth??6144,ultraWidth=options.ultraWidth??0;
 const saveData=navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType);
 const urls=options.urls||((i,tier)=>'objects/'+(tier==='preview'?'pano-preview-':tier==='ultra'?'pano-ultra-':tier==='hd'?'pano-hd-':'pano-')+i+'.webp?v=museum8');
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 function useWorker(){
  active='worker';gpu.hidden=true;cpu.hidden=false;ctx=cpu.getContext('2d',{alpha:false});
  if(!window.Worker||!window.OffscreenCanvas){active='cpu';return;}
  try{
   worker=new Worker(new URL('./pano-worker.js?v=museum21',import.meta.url),{type:'module'});
   worker.onmessage=e=>{
    const v=e.data;
    if(v.type==='frame'||v.type==='skipped'){
     workerInflight=false;
     if(v.type==='frame'){if(v.token===seq&&validNow()){
       const im=v.bitmap;if(cpu.width!==im.width||cpu.height!==im.height){cpu.width=im.width;cpu.height=im.height}
       ctx.drawImage(im,0,0);
       onPaint?.(v.tier||quality,v.s,v.w,v.h,v.fast);im.close()
      }else v.bitmap.close()}
     if(queued){const next=queued;queued=null;sendDraw(next)}return
    }
    if(v.token!==seq||!validNow())return;
    if(v.type==='loaded'){ready=true;quality=v.tier;firstPending?.resolve(true);firstPending=null;return}
    if(v.type==='error'){if(firstPending){const p=firstPending;firstPending=null;p.reject(Error(v.message))}}
   };
   worker.onerror=()=>{worker?.terminate();worker=null;active='cpu';workerInflight=false;queued=null;if(firstPending){const p=firstPending;firstPending=null;p.reject(Error('Worker unavailable'))}else if(current>=0)load(current,validNow).then(()=>onUpgrade?.()).catch(()=>{})};
  }catch{active='cpu'}
 }
 try{
  gl=gpu.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
  if(!gl)throw Error('no WebGL');maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE);if(maxTexture<2048)throw Error('texture size');
  program=gl.createProgram();
  const vert=shader(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');
  const frag=shader(gl.FRAGMENT_SHADER,`precision highp float;uniform sampler2D photo;uniform vec2 res;uniform vec3 cam;uniform vec3 shift;uniform vec2 bounds;uniform vec2 plane;uniform sampler2D depthMap;uniform float hasDepth;
    void main(){float f=2.*tan(cam.z*.5)/res.y;vec2 uv=(gl_FragCoord.xy-res*.5)*f;float sy=sin(cam.x),cy=cos(cam.x),sp=sin(cam.y),cp=cos(cam.y);
    float forwardZ=cp-uv.y*sp,dy=sp+uv.y*cp,dx=forwardZ*sy+uv.x*cy,dz=forwardZ*cy-uv.x*sy;
    float u=fract(.5+atan(dx,dz)/6.28318530718);float v=clamp(.5-atan(dy,length(vec2(forwardZ,uv.x)))/3.14159265359,.0005,.9995);
    if((bounds.x>0.||plane.x>0.) && length(shift)>.01){
      vec3 ray=vec3(dx,dy,-dz);
      vec3 span=vec3(bounds.x,dy>0.?1.2:1.68,bounds.y);
      vec3 dist=(span-sign(ray)*shift)/max(abs(ray),vec3(.000001));
      float travel=min(dist.x,min(dist.y,dist.z));
      if(plane.x>0.)travel=mix(travel,plane.x-dot(shift,vec3(sy*cp,sp,-cy*cp)),plane.y);
      vec3 p=shift+ray*travel;
      u=fract(.5+atan(p.x,-p.z)/6.28318530718);
      v=clamp(.5-atan(p.y,length(p.xz))/3.14159265359,.0005,.9995);
    }else if(hasDepth>.5 && length(shift)>.01){
      vec4 sampleDepth=texture2D(depthMap,vec2(u,v));float r=(sampleDepth.r*255.+sampleDepth.a*65280.)/1024.;
      vec3 ray=normalize(vec3(dx,dy,-dz));float dotp=dot(shift,ray),disc=r*r-dot(shift,shift)+dotp*dotp;
      if(r>.25&&r<60.&&disc>.025){float t=sqrt(disc)-dotp;if(t>.08){vec3 p=shift+ray*t;u=fract(.5+atan(p.x,-p.z)/6.28318530718);v=clamp(.5-atan(p.y,length(p.xz))/3.14159265359,.0005,.9995);}}
    }
    gl_FragColor=texture2D(photo,vec2(u,v));}`);
  gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('shader');
  gl.useProgram(program);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);loc={plane:gl.getUniformLocation(program,'plane'),bounds:gl.getUniformLocation(program,'bounds'),res:gl.getUniformLocation(program,'res'),cam:gl.getUniformLocation(program,'cam'),shift:gl.getUniformLocation(program,'shift'),hasDepth:gl.getUniformLocation(program,'hasDepth')};
  gl.uniform1i(gl.getUniformLocation(program,'photo'),0);gl.uniform1i(gl.getUniformLocation(program,'depthMap'),1);
  depthTex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,depthTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,1,1,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,new Uint8Array([0,0]));
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.activeTexture(gl.TEXTURE0);gpu.hidden=false;cpu.hidden=true
 }catch{useWorker()}
 gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();useWorker();if(current>=0)load(current,validNow).then(()=>onUpgrade?.()).catch(()=>{})});
 // One decoded look-ahead at most. Small devices use the compressed cache.
 let upcoming=[]
 function warmNext(){
  if(active!=='worker'||memory<8||mobile||!upcoming.length)return
  const url=new URL(urls(upcoming[0],preferredTier()),location.href).href
  worker.postMessage({type:'warm',url})
 }
 function plan(views){
  if(saveData)return
  upcoming=views.filter(i=>i!==current)
  const decoding=active==='worker'&&memory>=8&&!mobile
  upcoming.slice(decoding?1:0).forEach(prefetch)
  warmNext()
 }
 async function requestTier(i,tier,id){
  const url=new URL(urls(i,tier),location.href).href;
  if(active==='worker'){
   return new Promise((resolve,reject)=>{firstPending={resolve,reject};worker.postMessage({type:'load',url,tier,token:id})})
  }
  let cancel=new AbortController();abortFetch=cancel;const timeout=setTimeout(()=>cancel.abort(),14000);
  try{
   const r=await fetch(url,{signal:cancel.signal,priority:'high'});if(!r.ok)throw Error('texture unavailable');
   const blob=await r.blob();if(id!==seq||!validNow())return false;
   let im;if(window.createImageBitmap)im=await createImageBitmap(blob);else{let objURL=URL.createObjectURL(blob);try{im=new Image();im.src=objURL;await im.decode()}finally{URL.revokeObjectURL(objURL)}}
   if(id!==seq||!validNow()){im.close?.();return false}
   if(active==='gpu'){
    if(im.width>maxTexture||im.height>maxTexture){const c=document.createElement('canvas'),r=Math.min(maxTexture/im.width,maxTexture/im.height);c.width=Math.floor(im.width*r);c.height=Math.floor(im.height*r);c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close?.();im=c}
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
    if(gl.getError()!==gl.NO_ERROR){im.close?.();throw Error('texture exceeds available GPU memory')}
   }else{
    const c=document.createElement('canvas');c.width=sw=im.width;c.height=sh=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);pixels=new Uint32Array(g.getImageData(0,0,sw,sh).data.buffer);c.width=c.height=1
   }
   im.close?.();ready=true;quality=tier;return true
  }finally{clearTimeout(timeout);if(abortFetch===cancel)abortFetch=null}
 }
 async function load(i,valid=()=>true){
  const id=++seq;current=i;validNow=valid;ready=false;quality='preview';abortFetch?.abort();firstPending?.reject(Error('View changed'));firstPending=null;queued=null;
  depth=null;depthLoaded=false;lastPose='';
  if(active==='worker')worker.postMessage({type:'begin',token:id});
  depthPromise.then(all=>{
   if(all)options.onDepth?.(all);
   if(id!==seq||!validNow()||!all||all.length<(i+1)*384*192)return;
   lastPose='';depth=all.slice(i*384*192,(i+1)*384*192);depthLoaded=true;
   if(active==='worker')worker?.postMessage({type:'depth',token:id,depth:depth.buffer});
   else if(active==='gpu'){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,depthTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,384,192,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,new Uint8Array(depth.buffer));gl.activeTexture(gl.TEXTURE0)}
   if(ready)onUpgrade?.();
  });
  const first=preferredTier();
  // Use the final texture on the first frame. The tiny preview is only
  // used if all sharper assets fail, including on a data-saving connection.
  for(const tier of [...new Set([first,...(first==='ultra'?['hd']:[]),'standard','preview'])]){
   if(id!==seq||!valid())return false
   try{
    await requestTier(i,tier,id)
    if(id!==seq||!valid())return false
    const next=upcoming.indexOf(i)
    if(next>=0){upcoming.splice(0,next+1);warmNext()}
    return true
   }
   catch(error){if(tier==='preview')throw error}
  }
 }
 function preferredTier(){
  if(saveData||lowMemory||active==='cpu')return 'standard'
  const limit=active==='gpu'?maxTexture:mobile&&memory<=4?6144:8192
  if(ultraWidth&&limit>=ultraWidth&&memory>=8)return 'ultra'
  return limit>=hdWidth?'hd':'standard'
 }
 function sendDraw(v){if(!worker||!ready||v.token!==seq)return;workerInflight=true;worker.postMessage(v)}
 function draw(s,w,h,fast){
  if(!ready||!w||!h)return;
  if(s.plane&&!s.bounds&&depth)s={...s,plane:frameDistance(s,depth)}
  const scale=active==='gpu'?Math.min(devicePixelRatio||1,2,Math.sqrt(3800000/(w*h))):Math.min(devicePixelRatio||1,Math.sqrt(budget/(w*h)));
  const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
  if(active==='gpu'){
   if(gpu.width!==W||gpu.height!==H){gpu.width=W;gpu.height=H;gl.viewport(0,0,W,H)}
   gl.useProgram(program);gl.uniform2f(loc.res,W,H);gl.uniform3f(loc.cam,s.yaw,s.pitch,s.fov);gl.uniform2f(loc.plane,s.plane||0,s.blend??1);gl.uniform2f(loc.bounds,...(s.bounds||[0,0]));gl.uniform3f(loc.shift,...(s.offset||[0,0,0]));gl.uniform1f(loc.hasDepth,depthLoaded?1:0);gl.drawArrays(gl.TRIANGLES,0,3);onPaint?.(quality,{...s},w,h,fast);return
  }
  // Do not spend another full frame on the identical last pointer-up pose.
  const key=[w,h,W,H,s.x,s.y,s.z,s.yaw,s.pitch,s.fov,...(s.offset||[])].join('/')
  if(lastPose===key)return
  lastPose=key
  if(active==='worker'){
   const v={type:'draw',token:seq,serial:++serial,W,H,w,h,s:{...s},fast};
   if(workerInflight)queued=v;else sendDraw(v);return
  }
  if(!pixels||!ctx)return;
  if(cpu.width!==W||cpu.height!==H){cpu.width=W;cpu.height=H;frame=null}
  frame ||=ctx.createImageData(W,H);projectFrame(pixels,sw,sh,frame,W,H,s,fast,depth);ctx.putImageData(frame,0,0);onPaint?.(quality,{...s},w,h,fast)
 }
 function prefetch(i){if(saveData||current===i)return;fetch(urls(i,preferredTier()),{cache:'force-cache',priority:'low'}).catch(()=>{})}
 return {load,draw,prefetch,plan,preferredTier,mode:()=>active,quality:()=>quality};
}
