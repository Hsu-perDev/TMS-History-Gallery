// Progressive, demand-driven panorama: lightweight first image, sharper texture when
// available. Hardware uses a single WebGL draw call; software uses a coalescing worker.
import {projectFrame} from './pano-core.js?v=walk10';
export function makePanorama(gpu,cpu,onUpgrade,onPaint,options={}){
 let budget=900000;
 let gl,program,tex,loc,active='gpu',maxTexture=0,worker,ctx,image,pixels,sw=0,sh=0,frame,current=-1,seq=0,validNow=()=>true,ready=false,quality='preview',upgradeTimer,abortFetch,firstPending,workerInflight=false,queued,serial=0;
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
   worker=new Worker(new URL('./pano-worker.js?v=walk10',import.meta.url),{type:'module'});
   worker.onmessage=e=>{
    const v=e.data;
    if(v.type==='frame'||v.type==='skipped'){
     workerInflight=false;
     if(v.type==='frame'){if(v.token===seq&&validNow()){
       const im=v.bitmap;if(cpu.width!==im.width||cpu.height!==im.height){cpu.width=im.width;cpu.height=im.height}
       ctx.drawImage(im,0,0);if(v.fast&&v.ms)budget=Math.max(420000,Math.min(1550000,budget*Math.max(.70,Math.min(1.14,32/v.ms))));
       onPaint?.(v.tier||quality,v.s,v.w,v.h,v.fast);im.close()
      }else v.bitmap.close()}
     if(queued){const next=queued;queued=null;sendDraw(next)}return
    }
    if(v.token!==seq||!validNow())return;
    if(v.type==='loaded'){ready=true;quality=v.tier;firstPending?.resolve(true);firstPending=null;if(v.tier!=='preview')onUpgrade?.();return}
    if(v.type==='error'){if(firstPending){const p=firstPending;firstPending=null;p.reject(Error(v.message))}else if(v.tier==='ultra'||v.tier==='hd')requestTier(current,v.tier==='ultra'?'hd':'standard',seq).catch(()=>{})}
   };
   worker.onerror=()=>{worker?.terminate();worker=null;active='cpu';workerInflight=false;queued=null;if(firstPending){const p=firstPending;firstPending=null;p.reject(Error('Worker unavailable'))}else if(current>=0)load(current,validNow).then(()=>onUpgrade?.()).catch(()=>{})};
  }catch{active='cpu'}
 }
 try{
  gl=gpu.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
  if(!gl)throw Error('no WebGL');maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE);if(maxTexture<2048)throw Error('texture size');
  program=gl.createProgram();
  const vert=shader(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');
  const frag=shader(gl.FRAGMENT_SHADER,`precision highp float;uniform sampler2D photo;uniform vec2 res;uniform vec3 cam;uniform vec3 shift;uniform sampler2D depthMap;uniform float hasDepth;
    void main(){float f=2.*tan(cam.z*.5)/res.y;vec2 uv=(gl_FragCoord.xy-res*.5)*f;float sy=sin(cam.x),cy=cos(cam.x),sp=sin(cam.y),cp=cos(cam.y);
    float flat=cp-uv.y*sp,dy=sp+uv.y*cp,dx=flat*sy+uv.x*cy,dz=flat*cy-uv.x*sy;
    float u=fract(.5+atan(dx,dz)/6.28318530718);float v=clamp(.5-atan(dy,length(vec2(flat,uv.x)))/3.14159265359,.0005,.9995);
    if(hasDepth>.5 && length(shift)>.01){
      vec4 packed=texture2D(depthMap,vec2(u,v));float r=(packed.r*255.+packed.a*65280.)/1024.;
      vec3 ray=normalize(vec3(dx,dy,-dz));float dotp=dot(shift,ray),disc=r*r-dot(shift,shift)+dotp*dotp;
      if(r>.25&&r<60.&&disc>.025){float t=sqrt(disc)-dotp;if(t>.08){vec3 p=shift+ray*t;u=fract(.5+atan(p.x,-p.z)/6.28318530718);v=clamp(.5-atan(p.y,length(p.xz))/3.14159265359,.0005,.9995);}}
    }
    gl_FragColor=texture2D(photo,vec2(u,v));}`);
  gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('shader');
  gl.useProgram(program);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);loc={res:gl.getUniformLocation(program,'res'),cam:gl.getUniformLocation(program,'cam'),shift:gl.getUniformLocation(program,'shift'),hasDepth:gl.getUniformLocation(program,'hasDepth')};
  gl.uniform1i(gl.getUniformLocation(program,'photo'),0);gl.uniform1i(gl.getUniformLocation(program,'depthMap'),1);
  depthTex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,depthTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,1,1,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,new Uint8Array([0,0]));
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.activeTexture(gl.TEXTURE0);gpu.hidden=false;cpu.hidden=true
 }catch{useWorker()}
 gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();useWorker();if(current>=0)load(current,validNow).then(()=>onUpgrade?.()).catch(()=>{})});
 async function requestTier(i,tier,id){
  const url=new URL(urls(i,tier),location.href).href;
  if(active==='worker'){
   return new Promise((resolve,reject)=>{if(tier==='preview'||!ready)firstPending={resolve,reject};else resolve(true);worker.postMessage({type:'load',url,tier,token:id})})
  }
  let cancel=new AbortController();abortFetch=cancel;const timeout=setTimeout(()=>cancel.abort(),14000);
  try{
   const r=await fetch(url,{signal:cancel.signal});if(!r.ok)throw Error('texture unavailable');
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
   im.close?.();ready=true;quality=tier;if(tier!=='preview')onUpgrade?.();return true
  }finally{clearTimeout(timeout);if(abortFetch===cancel)abortFetch=null}
 }
 async function load(i,valid=()=>true){
  const id=++seq;current=i;validNow=valid;ready=false;quality='preview';clearTimeout(upgradeTimer);abortFetch?.abort();firstPending?.reject(Error('View changed'));firstPending=null;queued=null;
  depth=null;depthLoaded=false;
  if(active==='worker')worker.postMessage({type:'begin',token:id});
  depthPromise.then(all=>{
   if(id!==seq||!validNow()||!all||all.length<(i+1)*384*192)return;
   depth=all.slice(i*384*192,(i+1)*384*192);depthLoaded=true;
   if(active==='worker')worker?.postMessage({type:'depth',token:id,depth:depth.buffer});
   else if(active==='gpu'){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,depthTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,384,192,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,new Uint8Array(depth.buffer));gl.activeTexture(gl.TEXTURE0)}
   if(ready)onUpgrade?.();
  });
  try{await requestTier(i,'preview',id)}catch(err){if(id!==seq||!valid())return false;await requestTier(i,'standard',id)}
  if(id!==seq||!valid())return false;
  if(!saveData)upgradeTimer=setTimeout(async()=>{
   if(id!==seq||!valid())return;
   const hdCapable=!lowMemory&&(active==='gpu'?maxTexture>=hdWidth:!mobile||active==='worker');
   const ultraCapable=ultraWidth>0&&!lowMemory&&(active==='gpu'?maxTexture>=ultraWidth:!mobile&&active==='worker');
   let tier=options.upgradeTier||(ultraCapable?'ultra':hdCapable?'hd':'standard');
   if(quality===tier)return;
   try{await requestTier(i,tier,id)}catch{if(id===seq&&tier!=='standard')try{await requestTier(i,tier==='ultra'?'hd':'standard',id)}catch{if(id===seq)requestTier(i,'standard',id).catch(()=>{})}}
  },options.upgradeDelay??280);
  return true
 }
 function sendDraw(v){if(!worker||!ready||v.token!==seq)return;workerInflight=true;worker.postMessage(v)}
 function draw(s,w,h,fast){
  if(!ready||!w||!h)return;
  const scale=active==='gpu'?Math.min(devicePixelRatio||1,fast?1.5:2.5,Math.sqrt((fast?2200000:5000000)/(w*h))):Math.min(devicePixelRatio||1,Math.sqrt((fast?budget:4000000)/(w*h)));
  const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
  if(active==='gpu'){
   if(gpu.width!==W||gpu.height!==H){gpu.width=W;gpu.height=H;gl.viewport(0,0,W,H)}
   gl.useProgram(program);gl.uniform2f(loc.res,W,H);gl.uniform3f(loc.cam,s.yaw,s.pitch,s.fov);gl.uniform3f(loc.shift,...(s.offset||[0,0,0]));gl.uniform1f(loc.hasDepth,depthLoaded?1:0);gl.drawArrays(gl.TRIANGLES,0,3);onPaint?.(quality,{...s},w,h,fast);return
  }
  if(active==='worker'){
   const v={type:'draw',token:seq,serial:++serial,W,H,w,h,s:{...s},fast};
   if(workerInflight)queued=v;else sendDraw(v);return
  }
  if(!pixels||!ctx)return;
  if(cpu.width!==W||cpu.height!==H){cpu.width=W;cpu.height=H;frame=null}
  frame ||=ctx.createImageData(W,H);projectFrame(pixels,sw,sh,frame,W,H,s,fast,depth);ctx.putImageData(frame,0,0);onPaint?.(quality,{...s},w,h,fast)
 }
 function prefetch(i){if(saveData)return;fetch(urls(i,'preview'),{cache:'force-cache',priority:'low'}).catch(()=>{})}
 return {load,draw,prefetch,mode:()=>active,quality:()=>quality};
}
