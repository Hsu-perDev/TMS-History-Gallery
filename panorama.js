// Equirectangular projections of the same six viewpoints for devices without hardware 3D.
export function createPano(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}),cache=new Map()
 const tex=document.createElement('canvas'),g=tex.getContext('2d',{willReadFrequently:true})
 let pixels,sw,sh,which=-1
 const pi=Math.PI
 function angle(y,x){
   let a=Math.abs(y),b=Math.abs(x),t=a<b?a/(b+.00000001):b/(a+.00000001)
   let r=(pi*.25+.273*(1-t))*t
   if(a>b)r=pi*.5-r
   if(x<0)r=pi-r
   return y<0?-r:r
 }
 function load(i,stillValid){
  if(!cache.has(i)){
    let pic=new Image()
    pic.src='panos/view'+i+'.webp'
    cache.set(i,pic.decode().then(()=>pic).catch(e=>{cache.delete(i);throw e}))
    if(cache.size>2)cache.delete(cache.keys().next().value)
  }
  return cache.get(i).then(pic=>{
    if(!stillValid()||which===i)return
    sw=tex.width=pic.width;sh=tex.height=pic.height
    g.drawImage(pic,0,0)
    pixels=new Uint32Array(g.getImageData(0,0,sw,sh).data.buffer)
    tex.width=tex.height=1;which=i
  })
 }
 function draw(s,w,h,fast){
  if(!pixels||!ctx||!w||!h)return
  let scale=Math.min(devicePixelRatio||1,Math.sqrt((fast?245000:1820000)/(w*h)))
  let width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  const frame=ctx.createImageData(width,height),bytes=new Uint32Array(frame.data.buffer)
  const sy=Math.sin(s.yaw),cy=Math.cos(s.yaw),sx=Math.sin(s.pitch),cx=Math.cos(s.pitch),f=2*Math.tan(s.fov/2)/height
  const r=sw/(2*pi)
  for(let y=0,j=0;y<height;y++){
   let v=(height*.5-y-.5)*f,dy=sx+v*cx,flat=cx-v*sx
   for(let x=0;x<width;x++,j++){
     let u=(x+.5-width*.5)*f,dx=flat*sy+u*cy,dz=flat*cy-u*sy
     let tx=sw*.5+(fast?angle(dx,dz):Math.atan2(dx,dz))*r
     let ty=sh*.5-(fast?angle(dy,Math.sqrt(flat*flat+u*u)):Math.atan2(dy,Math.sqrt(flat*flat+u*u)))*r
     tx=(tx-.5+sw)%sw;ty=Math.max(0,Math.min(sh-1.01,ty-.5))
     let ix=tx|0,iy=ty|0,m=ix+iy*sw
     if(fast){bytes[j]=pixels[m];continue}
     let q=(tx-ix)*256|0,k=(ty-iy)*256|0
     let next=(ix+1)%sw+iy*sw;let a=pixels[m],b=pixels[next],c=pixels[m+sw],d=pixels[next+sw]
     const mask=0xff00ff
     const ab=((a&mask)*(256-q)+(b&mask)*q)>>>8&mask,cd=((c&mask)*(256-q)+(d&mask)*q)>>>8&mask
     const g1=((a&65280)*(256-q)+(b&65280)*q)>>>8,g2=((c&65280)*(256-q)+(d&65280)*q)>>>8
     bytes[j]=(0xff000000|(((ab*(256-k)+cd*k)>>>8)&mask)|(((g1*(256-k)+g2*k)>>>8)&65280))
   }
  }
  ctx.putImageData(frame,0,0)
 }
 return {load,draw}
}
