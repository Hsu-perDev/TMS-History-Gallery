// Full-resolution software panorama. Evaluate perspective at short scanline
// intervals, then interpolate source coordinates, never framebuffer colours.
// At the panorama seam, poles or a depth edge we use individual rays.
const PI=Math.PI, TAU=PI*2
const lut=Float64Array.from({length:2049},(_,i)=>Math.atan(i/2048))
function angle(y,x){
 const a=Math.abs(y),b=Math.abs(x),t=2048*Math.min(a,b)/(Math.max(a,b)||1),i=t|0
 let r=lut[i]+(lut[Math.min(i+1,2048)]-lut[i])*(t-i)
 if(a>b)r=PI*.5-r
 if(x<0)r=PI-r
 return y<0?-r:r
}
export function projectFrame(pixels,sw,sh,frame,W,H,s,fast,depth){
 const arr=new Uint32Array(frame.data.buffer),yaw=Math.atan2(Math.sin(s.yaw),Math.cos(s.yaw))
 const sp=Math.sin(s.pitch),cp=Math.cos(s.pitch),f=2*Math.tan(s.fov/2)/H,rad=sw/TAU
 const shift=(depth||s.bounds||s.plane)&&s.offset&&Math.hypot(...s.offset)>.01
 const [ox,oy,oz]=shift?s.offset:[0,0,0],sy=Math.sin(yaw),cy=Math.cos(yaw),o2=ox*ox+oy*oy+oz*oz
 const box=s.bounds
 const planeDistance=s.plane-(ox*sy*cp+oy*sp-oz*cy*cp)
 const mask=0xff00ff
 let flat=0,dy=0,ff=0,tx=0,ty=0,r=0
 function ray(x){
  const u=(x+.5-W*.5)*f,hor=ff+u*u
  if(shift&&(box||s.plane)){
   const dx=flat*sy+u*cy,dz=-flat*cy+u*sy
   let d=planeDistance
   if(box&&(!s.plane||s.blend<1)){
    const wall=Math.min((box[0]-(dx>0?ox:-ox))/Math.max(1e-8,Math.abs(dx)),
    ((dy>0?1.2:1.68)-(dy>0?oy:-oy))/Math.max(1e-8,Math.abs(dy)),
    (box[1]-(dz>0?oz:-oz))/Math.max(1e-8,Math.abs(dz)))
    d=s.plane?wall+(planeDistance-wall)*s.blend:wall
   }
   const X=ox+dx*d,Y=oy+dy*d,Z=oz+dz*d
   tx=sw*.5+angle(X,-Z)*rad-.5
   if(tx<0)tx+=sw;else if(tx>=sw)tx-=sw
   ty=Math.max(0,Math.min(sh-1.01,sh*.5-angle(Y,Math.sqrt(X*X+Z*Z))*rad-.5))
   return
  }
  tx=sw*.5+(yaw+angle(u,flat))*rad-.5
  ty=sh*.5-angle(dy,Math.sqrt(hor))*rad-.5
  if(tx<0)tx+=sw;else if(tx>=sw)tx-=sw
  ty=Math.min(sh-1.01,Math.max(0,ty))
  if(!shift)return
  const sx=Math.max(0,Math.min(382.999,tx/sw*384-.5)),sy0=Math.max(0,Math.min(190.999,ty/sh*192-.5))
  const a=sx|0,b=sy0|0,i=b*384+a,fx=sx-a,fy=sy0-b
  r=((depth[i]*(1-fx)+depth[i+1]*fx)*(1-fy)+(depth[i+384]*(1-fx)+depth[i+385]*fx)*fy)/1024
  if(r<=.25||r>=60)return
  const inv=1/Math.sqrt(hor+dy*dy),dx=(flat*sy+u*cy)*inv,dz=(-flat*cy+u*sy)*inv
  const dot=ox*dx+oy*dy*inv+oz*dz,disc=r*r-o2+dot*dot
  if(disc<=.025)return
  const d=Math.sqrt(disc)-dot
  if(d<=.08)return
  const X=ox+dx*d,Y=oy+dy*inv*d,Z=oz+dz*d
  tx=sw*.5+angle(X,-Z)*rad-.5
  if(tx<0)tx+=sw;else if(tx>=sw)tx-=sw
  ty=Math.max(0,Math.min(sh-1.01,sh*.5-angle(Y,Math.sqrt(X*X+Z*Z))*rad-.5))
 }
 let j=0
 for(let y=0;y<H;y++){
  const v=(H*.5-y-.5)*f
  dy=sp+v*cp;flat=cp-v*sp;ff=flat*flat
  const stride=Math.min(10,Math.max(1,Math.floor(Math.abs(flat)*.014/f)))
  ray(0)
  for(let x=0;x<W;x+=stride){
   const n=Math.min(stride,W-x)
   let aX=tx,aY=ty
   const startDepth=r
   ray(x+n)
   const endX=tx,endY=ty,endDepth=r,du=(tx-aX)/n,dv=(ty-aY)/n
   const exact=Math.abs(tx-aX)>sw/4||Math.abs(ty-aY)>sh/6||
     (shift&&Math.abs(startDepth-r)>.012*Math.min(startDepth,r))
   for(let k=0;k<n;k++){
    if(exact&&k){ray(x+k);aX=tx;aY=ty}
    const ix=aX|0,iy=aY|0,m=iy*sw+ix,next=ix===sw-1?m+1-sw:m+1
    const q=(aX-ix)*256|0,t=(aY-iy)*256|0
    const a=pixels[m],b=pixels[next],c=pixels[m+sw],d=pixels[next+sw]
    const ab=((a&mask)*(256-q)+(b&mask)*q)>>>8&mask,cd=((c&mask)*(256-q)+(d&mask)*q)>>>8&mask
    const g1=((a&65280)*(256-q)+(b&65280)*q)>>>8,g2=((c&65280)*(256-q)+(d&65280)*q)>>>8
    arr[j++]=0xff000000|(((ab*(256-t)+cd*t)>>>8)&mask)|(((g1*(256-t)+g2*t)>>>8)&65280)
    aX+=du;aY+=dv
   }
   tx=endX;ty=endY;r=endDepth
  }
 }
}
