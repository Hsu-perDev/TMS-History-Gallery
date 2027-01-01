// A stalled texture request must never hold the entrance open indefinitely.
// A slow renderer that misses the deadline cannot take over later.
export async function prepareScene(create){
 let timeout,expired=false
 const deadline=new Promise((_,reject)=>{
  timeout=setTimeout(()=>{expired=true;reject(Error('3D preparation timeout'))},16000)
 })
 const pending=create().then(draw=>{
  if(expired){draw.engine.dispose();return}
  return draw
 })
 try{return await Promise.race([pending,deadline])}
 finally{clearTimeout(timeout)}
}
