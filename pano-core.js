// Shared pixel projection. When hardware WebGL is unavailable, this runs in a worker,
// not on the UI thread. Bilinear filtering is used even while dragging.
const PI=Math.PI,TAU=PI*2;
const lut=Float64Array.from({length:2049},(_,i)=>Math.atan(i/2048));
function fastAtan(y,x){const a=Math.abs(y),b=Math.abs(x),t=2048*Math.min(a,b)/(Math.max(a,b)||1),i=Math.floor(t);let r=lut[i]+((lut[Math.min(i+1,2048)]-lut[i])*(t-i));if(a>b)r=PI*.5-r;if(x<0)r=PI-r;return y<0?-r:r}
export function projectFrame(pixels,sw,sh,frame,W,H,s,fast,depth){
 const arr=new Uint32Array(frame.data.buffer),yaw=Math.atan2(Math.sin(s.yaw),Math.cos(s.yaw)),sp=Math.sin(s.pitch),cp=Math.cos(s.pitch),f=2*Math.tan(s.fov/2)/H,rad=sw/TAU,atan=fast?fastAtan:Math.atan2;
 const offset=s.offset,shift=depth&&offset&&Math.hypot(...offset)>.01,ox=shift?offset[0]:0,oy=shift?offset[1]:0,oz=shift?offset[2]:0,sy=Math.sin(yaw),cy=Math.cos(yaw),o2=ox*ox+oy*oy+oz*oz;
 const uc=new Float32Array(W),uu=new Float32Array(W);for(let x=0;x<W;x++){const u=(x+.5-W*.5)*f;uc[x]=u;uu[x]=u*u}
 for(let y=0,j=0;y<H;y++){
  const v=(H*.5-y-.5)*f,dy=sp+v*cp,flat=cp-v*sp,ff=flat*flat;
  for(let x=0;x<W;x++,j++){
   const u=uc[x];
   let tx=sw*.5+(yaw+atan(u,flat))*rad-.5,ty=Math.max(0,Math.min(sh-1.01,sh*.5-atan(dy,Math.sqrt(ff+uu[x]))*sh/PI-.5));
   if(tx<0)tx+=sw;else if(tx>=sw)tx-=sw;
   // Use the source panorama's radial depth to reproject the current ray.
   // One bounded sphere intersection keeps the software path interactive.
   if(shift){
    const r=depth[Math.min(191,Math.max(0,Math.floor(ty/sh*192)))*384+Math.min(383,Math.max(0,Math.floor(tx/sw*384)))]/1024;
    const inv=1/Math.sqrt(ff+uu[x]+dy*dy),dx=(flat*sy+u*cy)*inv,dz=(-flat*cy+u*sy)*inv,vy=dy*inv;
    const dot=ox*dx+oy*vy+oz*dz,disc=r*r-o2+dot*dot;
    if(r>.25&&r<60&&disc>.025){
     const d=Math.sqrt(disc)-dot;
     if(d>.08){const X=ox+dx*d,Y=oy+vy*d,Z=oz+dz*d;tx=(sw*.5+atan(X,-Z)*rad-.5+sw)%sw;ty=Math.max(0,Math.min(sh-1.01,sh*.5-atan(Y,Math.hypot(X,Z))*sh/PI-.5))}
    }
   }
   const ix=tx|0,iy=ty|0,m=iy*sw+ix,next=iy*sw+(ix+1===sw?0:ix+1),q=(tx-ix)*256|0,k=(ty-iy)*256|0,a=pixels[m],b=pixels[next],c=pixels[m+sw],d=pixels[next+sw],mask=0xff00ff;
   const ab=((a&mask)*(256-q)+(b&mask)*q)>>>8&mask,cd=((c&mask)*(256-q)+(d&mask)*q)>>>8&mask,g1=((a&65280)*(256-q)+(b&65280)*q)>>>8,g2=((c&65280)*(256-q)+(d&65280)*q)>>>8;
   arr[j]=(0xff000000|(((ab*(256-k)+cd*k)>>>8)&mask)|(((g1*(256-k)+g2*k)>>>8)&65280));
  }
 }
}
