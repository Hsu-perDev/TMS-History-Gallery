import {artifacts} from './objects-data.js'

// Camera anchors, hit tests and cabinet transforms share these coordinates.
const labels=['藤椅','算術課本','學生手冊','橄欖球衣','紀念銀杯','校徽浮雕','冬季制服','球隊徽章','女籃錦旗']
export const cases=artifacts.map((a,i)=>({
 a,x:i<4?-4.62:i<8?4.62:0,z:i===8?.55:[-6.08,-2.88,2.88,6.08][i%4],
 yaw:i<4?-Math.PI/2:i<8?Math.PI/2:0
}))
export const nodes=[{id:'entry',name:'器物與時光',label:'入口',x:0,z:8.15,yaw:0,pitch:0},
 ...cases.map(({a,x,z,yaw},i)=>({id:a.id,name:labels[i],label:labels[i],yaw,pitch:0,
   x:x-Math.sin(yaw)*2.85,z:z+Math.cos(yaw)*(i===8?3.65:2.85)}))]
export function free(x,z){
 if(x< -5.25)return x>=-8.18&&Math.abs(z)<.58
 if(Math.abs(x)>5.25||Math.abs(z)>9.1||Math.abs(z)>7.85&&Math.abs(x)>2.55)return false
 return !cases.some((c,i)=>Math.abs(x-c.x)<(i===8?2.36:1.1)&&Math.abs(z-c.z)<(i===8?1.56:1.55))
}

// Test the horizontal sight line against all other showcases. The camera
// and the projected buttons are below the glass tops at normal eye height.
export function inSight(eye,target){
 const dx=target.x-eye.x,dz=target.z-eye.z
 for(const [i,c] of cases.entries()){
  if(c===target)continue
  let near=0,far=1
  for(const [p,d,r] of [[c.x-eye.x,dx,i===8?1.94:.74],[c.z-eye.z,dz,i===8?1.12:1.2]]){
   if(Math.abs(d)<1e-6){
    if(Math.abs(p)>r){far=-1;break}
    continue
   }
   const a=(p-r)/d,b=(p+r)/d
   near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b))
   if(near>far)break
  }
  if(near<far)return false
 }
 return true
}
