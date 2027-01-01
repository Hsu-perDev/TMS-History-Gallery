export const years=[
 ['1872','01','馬偕抵達淡水'],['1890','72','牛津學堂前的父子'],['1910','121','婦學堂落成'],['1923','187','球隊的誕生'],['1925','164','八角塔落成典禮'],['1935','58','翻開學生手冊'],['2000','249','再看八角塔'],['2002','image38','真樓校史館啟用']
]
export const pairs=[
 ['八角塔','248','249','1925 年','2000 年','留意前庭兩側的翼塔，哪一部分的輪廓最容易認出來？'],
 ['真樓','121','image38','婦學堂','校史館','看看一樓的三道拱門，再找找二樓的陽臺。'],
 ['女學院校服','353','352','夏季校服','冬季校服','從領口、袖長與布料深淺，找出換季的線索。']
]
export const questions=[
 ['沿著兩側教室往中央看，主塔與翼塔合計幾座？',['一座','兩座','三座'],2,'中央主塔加上兩座翼塔，圍出朝校門敞開的前庭。','250'],
 ['馬偕在哪一天從淡水上岸？',['3 月 9 日','7 月 1 日','12 月 25 日'],0,'1872 年 3 月 9 日。再去看看學生手冊記載的校慶日。','01'],
 ['牛津學堂的學生會用哪一本書學算術？',['學生名簿','《筆算的初學》','校友通訊'],1,'圖錄中保留了 1897 年的算術課本內頁。','74'],
 ['真樓成為校史館以前，曾是哪一所學堂？',['牛津學堂','婦學堂','偕醫館'],1,'從三道拱門可以對照婦學堂與今日的真樓。','121'],
 ['陳清忠在課後帶住宿生練習哪一項運動？',['棒球','籃球','橄欖球'],2,'1923 年的合照留下這支球隊在體育館前的身影。','187'],
 ['校徽上像翻開書頁的線條旁，還能找到哪個符號？',['十字架','月亮','齒輪'],0,'手冊與牆面浮雕都保留了校徽的細節。','52']
]
export function nearestWork(q,works){
 const grams=s=>{const clean=s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');return new Set(Array.from(clean.slice(1),(_,i)=>clean.slice(i,i+2)))}
 const terms=[...grams(q)],docs=works.map(w=>({w,title:grams(w.title),all:grams([w.title,w.period,w.type,w.story,...w.pics.map(p=>p.caption)].join(' '))}))
 for(const term of terms){
  const hits=docs.filter(d=>d.all.has(term)),idf=Math.log((1+docs.length)/(1+hits.length))
  for(const d of hits){d.score=(d.score||0)+idf*(d.title.has(term)?2:1);d.count=(d.count||0)+1}
 }
 return docs.filter(d=>d.count>=2||d.count===1&&terms.length===1&&d.score>4).sort((a,b)=>b.score-a.score)[0]?.w
}
// Find a walkable route through the same collision field used by the visitor.
export function route(from,to,legal){
 const step=.32,node=([x,z])=>[Math.round(x/step),Math.round(z/step)],key=p=>p.join(),world=p=>p.map(v=>v*step)
 const start=node(from),goal=node(to),queue=[start],back=new Map([[key(start),null]])
 let end=start,dist=Infinity
 for(let i=0;i<queue.length&&i<4000;i++){
  const p=queue[i],d=Math.hypot(p[0]-goal[0],p[1]-goal[1])
  if(d<dist){dist=d;end=p}if(!d)break
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const next=[p[0]+dx,p[1]+dz]
   if(!back.has(key(next))&&legal(...world(next))){queue.push(next);back.set(key(next),p)}
  }
 }
 const path=[]
 for(let p=end;p&&p!==start;p=back.get(key(p)))path.unshift(world(p))
 const out=[];let origin=from
 for(let i=0;i<path.length;){
  let j=path.length-1
  for(;j>i;j--){
   const dx=path[j][0]-origin[0],dz=path[j][1]-origin[1],n=Math.ceil(Math.hypot(dx,dz)/.012)
   let ok=true
   for(let k=1;k<=n;k++)if(!legal(origin[0]+k*dx/n,origin[1]+k*dz/n)){ok=false;break}
   if(ok)break
  }
  origin=path[j];out.push(origin);i=j+1
 }
 return out
}
export function speak(text){
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return false
 speechSynthesis.cancel()
 const u=new SpeechSynthesisUtterance(text);u.lang='zh-TW';u.rate=.96;speechSynthesis.speak(u)
 return true
}
