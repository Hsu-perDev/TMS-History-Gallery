// Lightweight spherical renderer: one texture, one full-screen triangle, no room meshes or lights.
// All camera maths matches the main gallery's projection and is also used by markers.
const TAU=Math.PI*2,PI=Math.PI;
export function makePanorama(gpu,cpu,onFallback){
 let gl,program,tex,loc,active='gpu',image=null,pixels,sw=0,sh=0,ctx,frame,cache=new Map(),loaded=-1;
 const lightweight=matchMedia('(max-width:650px)').matches||navigator.connection?.saveData;
 const path=(i,hd)=>'objects/pano-'+(hd?'hd-':'')+i+'.webp';
 function fallback(){active='cpu';gpu.hidden=true;cpu.hidden=false;if(!ctx)ctx=cpu.getContext('2d',{alpha:false});if(image)prepareCPU();onFallback?.();}
 function shader(type,source){let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 try{
  gl=gpu.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)throw Error('WebGL is unavailable');
  program=gl.createProgram();
  const vert=shader(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');
  const frag=shader(gl.FRAGMENT_SHADER,`precision highp float;
    uniform sampler2D photo;uniform vec2 res;uniform vec3 cam;
    void main(){
      float f=2.*tan(cam.z*.5)/res.y;
      vec2 uv=(gl_FragCoord.xy-res*.5)*f;
      float sy=sin(cam.x),cy=cos(cam.x),sp=sin(cam.y),cp=cos(cam.y);
      float flat=cp-uv.y*sp,dy=sp+uv.y*cp,dx=flat*sy+uv.x*cy,dz=flat*cy-uv.x*sy;
      float u=fract(.5+atan(dx,dz)/6.28318530718);
      float v=clamp(.5-atan(dy,length(vec2(flat,uv.x)))/3.14159265359,.0005,.9995);
      gl_FragColor=texture2D(photo,vec2(u,v));
    }`);
  gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Panorama shader unavailable');
  gl.useProgram(program);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);loc={res:gl.getUniformLocation(program,'res'),cam:gl.getUniformLocation(program,'cam')};
  gpu.hidden=false;cpu.hidden=true;
 }catch{fallback()}
 gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
 function prepareCPU(){
  const c=document.createElement('canvas');sw=c.width=image.naturalWidth;sh=c.height=image.naturalHeight;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0);pixels=new Uint32Array(g.getImageData(0,0,sw,sh).data.buffer);c.width=c.height=1;
 }
 function get(i){
  if(cache.has(i)){const p=cache.get(i);cache.delete(i);cache.set(i,p);return p}
  const p=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);let hd=!lightweight&&(active==='cpu'||gl.getParameter(gl.MAX_TEXTURE_SIZE)>=5120);im.onerror=()=>{if(hd){hd=false;im.src=path(i,false)}else reject(Error('全景影像載入失敗'))};im.src=path(i,hd);}).catch(e=>{cache.delete(i);throw e;});
  cache.set(i,p);while(cache.size>(lightweight?1:2))cache.delete(cache.keys().next().value);return p;
 }
 async function load(i,valid=()=>true){
  const im=await get(i);if(!valid()||loaded===i)return false;loaded=i;image=im;
  if(active==='gpu'){try{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);if(gl.getError()!==gl.NO_ERROR)throw Error('Texture unavailable')}catch{fallback()}}
  else prepareCPU();
  return true;
 }
 function fastAtan(y,x){let a=Math.abs(y),b=Math.abs(x),t=Math.min(a,b)/(Math.max(a,b)+1e-9),r=(PI*.25+.273*(1-t))*t;if(a>b)r=PI*.5-r;if(x<0)r=PI-r;return y<0?-r:r}
 function draw(s,w,h,fast){
  if(!image||!w||!h)return;
  if(active==='gpu'){
   const scale=Math.min(devicePixelRatio||1,fast?1.1:2,Math.sqrt((fast?1000000:3100000)/(w*h))),W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
   if(gpu.width!==W||gpu.height!==H){gpu.width=W;gpu.height=H;gl.viewport(0,0,W,H)}
   gl.useProgram(program);gl.uniform2f(loc.res,W,H);gl.uniform3f(loc.cam,s.yaw,s.pitch,s.fov);gl.drawArrays(gl.TRIANGLES,0,3);return;
  }
  if(!pixels||!ctx)return;
  const scale=Math.min(devicePixelRatio||1,Math.sqrt((fast?350000:2000000)/(w*h))),W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
  if(cpu.width!==W||cpu.height!==H){cpu.width=W;cpu.height=H;frame=null}
  frame ||=ctx.createImageData(W,H);const bytes=new Uint32Array(frame.data.buffer),sy=Math.sin(s.yaw),cy=Math.cos(s.yaw),sp=Math.sin(s.pitch),cp=Math.cos(s.pitch),f=2*Math.tan(s.fov/2)/H,rad=sw/TAU;
  const atan=fast?fastAtan:Math.atan2;
  for(let y=0,j=0;y<H;y++){
   const v=(H*.5-y-.5)*f,dy=sp+v*cp,flat=cp-v*sp;
   for(let x=0;x<W;x++,j++){
    const u=(x+.5-W*.5)*f,dx=flat*sy+u*cy,dz=flat*cy-u*sy;
    let tx=(sw*.5+atan(dx,dz)*rad-.5+sw)%sw,ty=Math.max(0,Math.min(sh-1.01,sh*.5-atan(dy,Math.sqrt(flat*flat+u*u))*sh/PI-.5));
    let ix=tx|0,iy=ty|0,m=ix+iy*sw;
    if(fast){bytes[j]=pixels[m];continue}
    const next=(ix+1)%sw+iy*sw,q=(tx-ix)*256|0,k=(ty-iy)*256|0,a=pixels[m],b=pixels[next],c=pixels[m+sw],d=pixels[next+sw],mask=0xff00ff;
    const ab=((a&mask)*(256-q)+(b&mask)*q)>>>8&mask,cd=((c&mask)*(256-q)+(d&mask)*q)>>>8&mask,g1=((a&65280)*(256-q)+(b&65280)*q)>>>8,g2=((c&65280)*(256-q)+(d&65280)*q)>>>8;
    bytes[j]=(0xff000000|(((ab*(256-k)+cd*k)>>>8)&mask)|(((g1*(256-k)+g2*k)>>>8)&65280));
   }
  }
  ctx.putImageData(frame,0,0);
 }
 return {load,draw,prefetch:i=>get(i).catch(()=>{}),mode:()=>active};
}
