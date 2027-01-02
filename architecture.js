// Axonometric study models, drawn only on demand. Units are illustrative.
export const studies={
 '72':['牛津學堂','沿著左右山牆找到中央門廊，再看看後方升起的屋脊。'],
 '164':['八角塔','從前庭往兩翼看，較矮的翼塔把視線引向主塔。'],
 '249':['八角塔','轉動視角，看看中央高塔與前方白色門面的相對位置。'],
 '121':['婦學堂','沿著三道磚拱往上看，二樓陽臺就在上方。'],
 image38:['真樓','對照婦學堂舊照，看看三道拱門與陽臺的位置。']
}
export function model(canvas,key,angle){
 const c=canvas.getContext('2d'),t=angle*Math.PI/180,s=Math.sin(t),k=Math.cos(t)
 const tower=['164','249'].includes(key),ox=key==='72',scale=tower?47:64
 c.setTransform(1,0,0,1,0,0)
 const sky=c.createLinearGradient(0,0,0,500)
 sky.addColorStop(0,'#e3ebdf');sky.addColorStop(1,'#faf0d7')
 c.fillStyle=sky;c.fillRect(0,0,1000,500)
 const proj=([x,y,z])=>[500+scale*(x*k-z*s),(tower?330:379)+scale*((z*k+x*s)*.31-y*.951)]
 const paper='#fff0cd',brick='#aa5940',shade='#743a2a',roof='#893f2c',glass='#293d36'
 function face(color,...points){
  c.beginPath()
  points.map(proj).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
  c.fillStyle=color;c.fill();c.lineWidth=1;c.strokeStyle='#48281745';c.stroke()
 }
 function block(x,z,w,d,y,h,color=brick,side=shade){
  const a=x-w/2,b=x+w/2,f=z+d/2,r=z-d/2,l=s>0?b:a
  face(side,[l,y,r],[l,y,f],[l,y+h,f],[l,y+h,r])
  face(color,[a,y,f],[b,y,f],[b,y+h,f],[a,y+h,f])
  face(paper,[a,y+h,r],[b,y+h,r],[b,y+h,f],[a,y+h,f])
 }
 function hip(x,z,w,d,y,h){
  const a=x-w/2,b=x+w/2,f=z+d/2,r=z-d/2,l=s>0?b:a
  const left=[x-Math.max(0,w-d)/2,y+h,z],right=[2*x-left[0],y+h,z]
  face('#be6644',[a,y,f],[b,y,f],right,left)
  face(roof,[l,y,r],[l,y,f],s>0?right:left)
 }
 function arch(x,z,y,w,h){
  function panel(r,color){
   const arc=Array.from({length:17},(_,j)=>[x+r*Math.cos(j*Math.PI/16),y+h-w/2+r*Math.sin(j*Math.PI/16),z])
   face(color,[x-r,y,z],[x+r,y,z],...arc)
  }
  panel(w/2,paper);panel(w*.42,glass)
  block(x,z+.02,w*.055,.04,y,h*.85,paper)
  block(x,z+.02,w*.88,.04,y+h-w*.58,.04,paper)
 }
 function turret(x,z,r,h){
  const ring=(i,y,a)=>[x+a*Math.sin((i-.5)*Math.PI/4),y,z+a*Math.cos((i-.5)*Math.PI/4)]
  for(let i=-3;i<=3;i++){
   if(Math.cos(i*Math.PI/4-t)<=0)continue
   const band=(a,b,ra,rb,color)=>face(color,ring(i,a,ra),ring(i+1,a,ra),ring(i+1,b,rb),ring(i,b,rb))
   band(0,h*.76,r,r,i?shade:brick);band(h*.76,h*.8,r*1.06,r*1.06,paper)
   band(h*.8,h,r,r,paper)
   face(glass,ring(i+.35,h*.84,r),ring(i+.65,h*.84,r),ring(i+.65,h*.96,r),ring(i+.35,h*.96,r))
   band(h,h+r*.66,r*1.18,0,i?roof:'#bd6743')
  }
 }
 const radius=tower?9:6.8,depth=tower?5:4
 block(0,0,2*radius,depth*2,-.18,.18,'#bcab7d','#938262')
 face('#b3bc87',[-radius,0,-depth],[radius,0,-depth],[radius,0,depth],[-radius,0,depth])
 face('#e8d7ad',[-1.2,0,-2],[1.2,0,-2],[1.2,0,depth],[-1.2,0,depth])
 if(tower){
  block(0,-2,14,2,0,3.6);block(0,-2,14.1,2.1,0,1.72,paper,'#ccb18a');hip(0,-2,14.6,2.5,3.6,.88)
  for(let x=-6;x<=6;x++)for(const h of [.22,2])arch(x,-.92,h,.62,1.28)
  turret(0,-1,1.74,5.35)
  block(0,0,2.7,1.5,0,3.4,paper,'#d0b793');arch(0,.76,0,1.24,2.14)
  face(paper,[-1.38,3.4,.75],[1.38,3.4,.75],[0,4.25,.75])
  for(const x of [-.65,0,.65])arch(x,.76,2.42,.44,.81)
  for(const x of [-6.8,6.8]){
   block(x,1,1.7,5,0,3.32);hip(x,1,2.2,5.3,3.32,.8);turret(x,3.36,1.16,3.62)
  }
 }else if(ox){
  block(0,-.91,7.6,2.95,0,3.35);hip(0,-.91,8,3.18,3.35,1.07)
  block(0,.72,7,1.26,2.35,.26,paper);hip(0,.72,7.2,1.55,2.61,.6)
  for(const x of [-2,-.7,.7,2])block(x,1.3,.15,.15,0,2.35,paper)
  for(const x of [-3.76,3.76]){
   block(x,-.18,3.46,4.64,0,2.38)
   const a=x-1.87,b=x+1.87
   for(const side of [a,b])face(roof,[side,2.38,-2.63],[side,2.38,2.24],[x,3.66,2.24],[x,3.66,-2.63])
   face(brick,[a,2.38,2.24],[b,2.38,2.24],[x,3.66,2.24])
   for(const q of [-1,0,1])arch(x+q,2.15,q?.48:0,.74,q?1.43:2.29)
  }
 }else{
  block(0,-.4,9.55,3.38,0,3.66);hip(0,-.4,10.24,4.15,3.66,1.03)
  for(const x of [-3.74,3.74])for(const h of [.35,2.15])arch(x,1.3,h,.88,1.26)
  block(0,1.47,5.4,.74,0,1.93)
  for(const x of [-1.7,0,1.7]){
   arch(x,1.85,.03,1.58,1.81);block(x,1.4,1.48,.12,1.93,1.62,glass)
  }
  for(let i=-12;i<=12;i++)block(i*.21,1.78,.048,.07,1.93,.59,paper)
  block(0,1.78,5.22,.12,2.51,.075,paper)
  for(const x of [-2.55,-.85,.85,2.55])block(x,1.74,.17,.19,1.93,1.72)
 }
}
