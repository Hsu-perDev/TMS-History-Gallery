// Shared pixel projection. When hardware WebGL is unavailable, this runs in a worker,
// not on the UI thread. Bilinear filtering is used even while dragging.
const PI=Math.PI,TAU=PI*2;
const lut=Float64Array.from({length:2049},(_,i)=>Math.atan(i/2048));
function fastAtan(y,x){const a=Math.abs(y),b=Math.abs(x),t=2048*Math.min(a,b)/(Math.max(a,b)||1),i=Math.floor(t);let r=lut[i]+((lut[Math.min(i+1,2048)]-lut[i])*(t-i));if(a>b)r=PI*.5-r;if(x<0)r=PI-r;return y<0?-r:r}
export function projectFrame(pixels,sw,sh,frame,W,H,s,fast){
 const arr=new Uint32Array(frame.data.buffer),sy=Math.sin(s.yaw),cy=Math.cos(s.yaw),sp=Math.sin(s.pitch),cp=Math.cos(s.pitch),f=2*Math.tan(s.fov/2)/H,rad=sw/TAU,atan=fast?fastAtan:Math.atan2;
 const uc=new Float32Array(W),uu=new Float32Array(W);for(let x=0;x<W;x++){const u=(x+.5-W*.5)*f;uc[x]=u;uu[x]=u*u}
 for(let y=0,j=0;y<H;y++){
  const v=(H*.5-y-.5)*f,dy=sp+v*cp,flat=cp-v*sp,ff=flat*flat;
  for(let x=0;x<W;x++,j++){
   const u=uc[x],dx=flat*sy+u*cy,dz=flat*cy-u*sy;
   let tx=sw*.5+atan(dx,dz)*rad-.5,ty=Math.max(0,Math.min(sh-1.01,sh*.5-atan(dy,Math.sqrt(ff+uu[x]))*sh/PI-.5));
   if(tx<0)tx+=sw;else if(tx>=sw)tx-=sw;
   const ix=tx|0,iy=ty|0,m=iy*sw+ix,next=iy*sw+(ix+1===sw?0:ix+1),q=(tx-ix)*256|0,k=(ty-iy)*256|0,a=pixels[m],b=pixels[next],c=pixels[m+sw],d=pixels[next+sw],mask=0xff00ff;
   const ab=((a&mask)*(256-q)+(b&mask)*q)>>>8&mask,cd=((c&mask)*(256-q)+(d&mask)*q)>>>8&mask,g1=((a&65280)*(256-q)+(b&65280)*q)>>>8,g2=((c&65280)*(256-q)+(d&65280)*q)>>>8;
   arr[j]=(0xff000000|(((ab*(256-k)+cd*k)>>>8)&mask)|(((g1*(256-k)+g2*k)>>>8)&65280));
  }
 }
}
