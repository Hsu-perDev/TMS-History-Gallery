import {projectFrame} from './pano-core.js?v=glide19';
let token=0,active=null,loaders=[],out,ctx,frame,depth=null;
// Keep only the next decoded image, without allocating a second pixel canvas.
// Never wait for a speculative decode if the visitor gets there first.
let spare=null
function discard(){
 const old=spare
 if(!old)return
 spare=null;clearTimeout(old.expiry);old.controller.abort();old.bitmap?.close()
}
async function warm(url){
 if(spare?.url===url)return
 discard()
 const controller=new AbortController()
 const item=spare={url,controller,expiry:setTimeout(discard,12000)}
 try{
  const r=await fetch(url,{signal:controller.signal,cache:'force-cache',priority:'low'})
  if(!r.ok)throw Error('unavailable')
  const bitmap=await createImageBitmap(await r.blob())
  if(item===spare)item.bitmap=bitmap
  else bitmap.close()
 }catch{if(item===spare)discard()}
}
self.onmessage=async e=>{
 const v=e.data;
 if(v.type==='warm'){void warm(v.url);return}
 if(v.type==='begin'){token=v.token;for(const a of loaders)a.abort();loaders=[];active=null;depth=null;return}
 if(v.type==='depth'){if(v.token===token)depth=new Uint16Array(v.depth);return}
 if(v.type==='load'){
  const controller=new AbortController();loaders.push(controller);const timeout=setTimeout(()=>controller.abort(),14000);
  try{
   let im
   if(spare?.url===v.url&&spare.bitmap){
    im=spare.bitmap;spare.bitmap=null;discard()
   }else{
    if(spare?.url===v.url)discard()
    const r=await fetch(v.url,{signal:controller.signal});if(!r.ok)throw Error('texture unavailable');
    const blob=await r.blob();if(v.token!==token)return;
    im=await createImageBitmap(blob)
   }
   if(v.token!==token){im.close();return}
   const c=new OffscreenCanvas(im.width,im.height),g=c.getContext('2d',{willReadFrequently:true,alpha:false});g.drawImage(im,0,0);im.close();
   const sw=c.width,sh=c.height,pixels=new Uint32Array(g.getImageData(0,0,sw,sh).data.buffer);c.width=c.height=1;
   if(v.token!==token)return;active={pixels,sw,sh,tier:v.tier};
   self.postMessage({type:'loaded',token:v.token,tier:v.tier,width:sw,height:sh});
  }catch(err){if(v.token===token)self.postMessage({type:'error',token:v.token,tier:v.tier,message:String(err)})}
  finally{clearTimeout(timeout);loaders=loaders.filter(a=>a!==controller)}
  return
 }
 if(v.type==='draw'){
  if(v.token!==token||!active){self.postMessage({type:'skipped',token:v.token,serial:v.serial});return}
  const {W,H,w,h,s,fast,serial}=v,start=performance.now();
  if(!out||out.width!==W||out.height!==H){out=new OffscreenCanvas(W,H);ctx=out.getContext('2d',{alpha:false});frame=ctx.createImageData(W,H)}
  projectFrame(active.pixels,active.sw,active.sh,frame,W,H,s,fast,depth);ctx.putImageData(frame,0,0);
  const bitmap=out.transferToImageBitmap();self.postMessage({type:'frame',token:v.token,serial,bitmap,tier:active.tier,s,w,h,fast,ms:performance.now()-start},[bitmap])
 }
};
