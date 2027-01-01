import * as T from './vendor/three.module.min.js'
export async function launch({engine,scene,people},state,stations,legal,guide){
 const session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']})
 const rig=new T.Group(),camera=new T.PerspectiveCamera(70,1,.06,120),forward=new T.Vector3()
 let last=0,turned=false,station=0
 const wasEnabled=engine.xr.enabled
 rig.position.set(state.x,0,state.z);rig.rotation.y=-state.yaw;rig.add(camera);scene.add(rig)
 let min=Infinity
 stations.forEach((p,i)=>{const d=Math.hypot(state.x-p.x,state.z-p.z);if(d<min){min=d;station=i}})
 function jump(){
  station=(station+1)%stations.length
  const p=stations[station];rig.position.set(p.x,0,p.z);rig.rotation.y=-p.yaw
 }
 function cleanup(){
  engine.setAnimationLoop(null);scene.remove(rig);engine.xr.enabled=wasEnabled;session.removeEventListener('select',jump)
  window.dispatchEvent(new Event('resize'))
 }
 session.addEventListener('select',jump)
 session.addEventListener('end',cleanup,{once:true})
 try{
  engine.xr.enabled=true;engine.xr.setReferenceSpaceType('local-floor')
  engine.xr.setFramebufferScaleFactor(.94)
  await engine.xr.setSession(session)
  engine.setAnimationLoop(t=>{
   const dt=Math.min(.045,(t-last)*.001);last=t
   let x=0,z=0,turn=0
   for(const source of session.inputSources){
    const axes=source.gamepad?.axes
    if(!axes?.length)continue
    if(source.handedness==='right')turn=axes.at(-2)||0
    else{x=axes.at(-2)||0;z=axes.at(-1)||0}
   }
   if(Math.abs(turn)<.3)turned=false
   if(!turned&&Math.abs(turn)>.72){rig.rotation.y-=Math.sign(turn)*Math.PI/6;turned=true}
   camera.getWorldDirection(forward);forward.y=0;forward.normalize()
   if(Math.hypot(x,z)>.18){
    const nx=rig.position.x+dt*1.35*(-forward.z*x-forward.x*z),nz=rig.position.z+dt*1.35*(forward.x*x-forward.z*z)
    if(legal(nx,rig.position.z))rig.position.x=nx
    if(legal(rig.position.x,nz))rig.position.z=nz
   }
   const actors=guide.sprite()
   people.forEach((p,i)=>p.apply({...actors[i],visible:Math.hypot(actors[i].x-rig.position.x,actors[i].z-rig.position.z)>.42}))
   rig.updateMatrixWorld();engine.render(scene,camera)
  })
 }catch(e){await session.end().catch(cleanup);throw e}
}
