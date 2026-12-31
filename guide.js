import {halls,works} from './collection.js';
import {artifacts} from './objects-data.js';
const PI=Math.PI,TAU=2*PI;
const ROOT='https://tms.howard.taipei/history/';
const interview='https://tms.howard.taipei/social/en/projects/mackay-2022/talk-details-2/';
const ABOUT=ROOT+'about';
const routes=[
 [[1.28,2.10],[2.18,2.10],[2.18,2.68],[1.28,2.68]],
 [[-3.10,-5.12],[-2.50,-5.66],[-2.20,-5.05]],
 [[3.10,-5.12],[2.50,-5.66],[2.20,-5.05]],
 [[-3.10,5.12],[-2.50,5.66],[-2.20,5.05]],
 [[3.10,5.12],[2.50,5.66],[2.20,5.05]],
 [[-1.25,4.90],[1.25,4.90]]
];
const topicList=[
 {key:'intro',label:'蘇老師是誰？',answer:'蘇文魁老師畢業於淡江中學美術班，2000 年回校教授校史，參與成立校史館並擔任館長。他長期推動淡水地方文史、校史教學與馬偕研究。這個虛擬角色是依公開史料設計的教育導覽員，並非蘇老師本人或其即時回答。',url:interview},
 {key:'tower',label:'八角塔的故事',answer:'1925 年，淡水中學新校舍落成。中央八角塔與兩側翼塔形成今日熟悉的校園輪廓。7 月 1 日落成典禮的合照，留下了當時師生與新校舍的歷史記憶。建議在序廳點選八角塔模型，對照館藏老照片。',url:ROOT+'chapter-4/',hall:0},
 {key:'mackay',label:'馬偕與淡水',answer:'馬偕於 1872 年 3 月 9 日抵達淡水，後來在臺灣傳教、行醫、辦學。蘇老師在 2022 年公開訪談中談到馬偕作為教育者、醫療者與走訪臺灣的探訪者，也推薦淡水教會、偕醫館、牛津學堂與馬偕墓園，作為理解其一生的地點。',url:interview,hall:1},
 {key:'school',label:'淡江創校與女子教育',answer:'牛津學堂於 1882 年落成，淡水女學堂於 1884 年開學，開展了淡水近代教育。1914 年淡水中學校獲准立校。今日的學校故事，連結男子教育、女子教育與淡水地方社會的變遷。可到埔頂興學展區查看早期教材與教室照片。',url:ROOT+'chapter-1/',hall:2},
 {key:'building',label:'校史館以前是什麼？',answer:'現在的校史館原為 1910 年落成的婦學堂，後稱真樓，曾作為女學生、教師及舍監的宿舍。2000 年整修為校史館，2002 年 3 月 9 日正式啟用。這棟紅磚洋樓是淡江中學現存最早的校舍。',url:ABOUT,hall:3},
 {key:'sports',label:'淡江的橄欖球與女籃',answer:'1923 年陳清忠帶領學生組成淡中橄欖球隊，日後逐漸形成校園運動傳統。戰後，純德女籃也多次參與賽事並留下紀錄。球場記憶展區有歷史照片，典藏室則展示球衣、隊徽和錦旗的參考模型。',url:ROOT+'chapter-3/',hall:4},
 {key:'crest',label:'校徽與校園精神',answer:'淡江校徽以十字架與展開的聖經為主要元素，其設計可追溯至偕叡廉創校時期。不同年代的名簿、建築磚雕與制服，呈現校徽及校園精神如何流傳。',url:ROOT+'spirit/',hall:5},
 {key:'collection',label:'帶我參觀文物典藏室',answer:'典藏室的九件器物涵蓋藤椅、算術課本、學生手冊、球衣、銀杯、校徽、制服、隊徽及錦旗。各件模型皆由公開史料重建，點開後可旋轉、縮放並對照原館照片。',url:ROOT+'gallery',collection:true}
];
function safeText(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const keywords=[
 ['intro',/蘇文魁|蘇老師|你是誰|老師|館長/],['tower',/八角塔|翼塔|1925/],['mackay',/馬偕|偕醫館|教會|墓園/],['school',/創校|女學堂|牛津|學堂|1914|教育/],['building',/真樓|婦學堂|校史館|紅磚|建築/],['sports',/橄欖球|女籃|球隊|球衣|運動/],['crest',/校徽|校訓|十字架|聖經/],['collection',/典藏|文物|器物|展品/]
];
export function setupGuide({area,kind='hall',current,go,beforeOpen=()=>{},afterClose=()=>{},canOpen=()=>true}){
 const museum=document.querySelector('#museum');
 const actor=document.createElement('button');actor.id='guideActor';actor.hidden=true;actor.type='button';actor.setAttribute('aria-label','與蘇文魁老師虛擬導覽員對話');
 actor.innerHTML='<span class="guide-shadow"></span><span class="guide-sprite"></span><span class="guide-name">蘇文魁老師 <small>點選導覽</small></span>';area.append(actor);
 const dock=document.createElement('button');dock.id='guideDock';dock.type='button';dock.innerHTML='<span class="guide-dock-avatar"><img src="guide/su-museum6.webp" alt=""></span><span><strong>蘇文魁老師</strong><small>虛擬導覽員</small></span><span class="guide-chat-icon" aria-hidden="true">›</span>';museum.append(dock);
 const dialog=document.createElement('dialog');dialog.id='guideDialog';dialog.setAttribute('aria-labelledby','guideTitle');
 dialog.innerHTML=`<div class="guide-header"><div class="guide-portrait"><img src="guide/su-museum6.webp" alt="蘇文魁老師的示意虛擬角色"></div><div><div class="guide-eyebrow">TMS HISTORY GALLERY</div><h2 id="guideTitle">蘇文魁老師</h2><p>校史虛擬導覽員 · 依公開史料編寫</p></div><button class="guide-close" aria-label="關閉導覽" type="button">×</button></div><div class="guide-conversation" aria-live="polite"></div><div class="guide-topics" aria-label="常見導覽問題"></div><form class="guide-ask"><input aria-label="向虛擬導覽員提問" placeholder="詢問淡江校史、馬偕、文物…" maxlength="180" autocomplete="off"><button type="submit" aria-label="送出問題">送出</button></form><div class="guide-disclaimer">角色為教育用途的示意創作，不是蘇老師本人、真人聊天或聲音複製。內容以<a href="${interview}" target="_blank" rel="noopener">公開訪談</a>及<a href="${ROOT}" target="_blank" rel="noopener">原校史館</a>為依據。</div>`;
 museum.append(dialog);
 const messages=dialog.querySelector('.guide-conversation'),topics=dialog.querySelector('.guide-topics'),input=dialog.querySelector('input'),sprite=actor.querySelector('.guide-sprite');
 let zone=-1,route=[],distance=0,phase=0,routeLengths=[],routeTotal=0,prev=performance.now(),cam=null,depth=null,initialized=false,model={x:.9,z:3.3,row:0,col:0,yaw:0,visible:false},last=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(kind==='hall')fetch('guide/hall-depth.bin',{priority:'low'}).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>depth=new Uint16Array(b)).catch(()=>{});
 function setZone(i){
  if(i===zone)return;zone=i;
  if(kind==='hall')route=routes[i]||routes[0];else if(i===0)route=[[1.23,2.46],[2.16,2.46],[2.16,3.72],[1.23,3.72]];else{
   const n=i-1,z=n<4?-6.15+3.35*n:n<8?-6.15+3.35*(n-4):-8.1,side=n<4?-1:n<8?1:0;
   route=side?[[side*.45,z-1.35],[side*.45,z+1.35],[side*.12,z+1.35],[side*.12,z-1.35]]:[[-1.5,-3.8],[1.5,-3.8]];
  }
  // Smooth closed loops: round corners within the corridor rather than snapping at each waypoint.
  if(route.length===2){
   const [a,b]=route,dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz)||1,nx=-dz/n*.14,nz=dx/n*.14;
   route=[[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]];
  }
  const pts=[],mid=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
  for(let k=0;k<route.length;k++){
   const a=mid(route[(k+route.length-1)%route.length],route[k]),b=route[k],c=mid(b,route[(k+1)%route.length]);
   for(let j=0;j<16;j++){const t=j/16,u=1-t;pts.push([u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]])}
  }
  route=pts;routeLengths=route.map((p,i)=>Math.hypot(route[(i+1)%route.length][0]-p[0],route[(i+1)%route.length][1]-p[1]));routeTotal=routeLengths.reduce((a,b)=>a+b,0);
  distance=0;phase=0;model.x=route[0][0];model.z=route[0][1];model.row=0;prev=performance.now()
 }
 function append(role,s){
  const el=document.createElement('div');el.className='guide-message '+role;el.textContent=s;messages.append(el);messages.scrollTop=messages.scrollHeight;return el
 }
 function showAnswer(t,asked){
  if(asked)append('visitor',asked);
  const message=append('teacher',t.answer);
  if(t.url){const link=document.createElement('a');link.href=t.url;link.target='_blank';link.rel='noopener';link.textContent='史料來源 ↗';link.className='guide-source';message.append(link)}
  if(Number.isInteger(t.hall)||t.collection||Number.isInteger(t.artifact)){
   const b=document.createElement('button');b.className='guide-route';b.type='button';b.textContent=t.collection?'進入文物典藏室 →':Number.isInteger(t.artifact)?'帶我到這件文物 →':'帶我到 '+halls[t.hall].title+' →';
   b.onclick=()=>{dialog.close();if(t.collection&&kind==='hall')location.href='artifacts.html?v=museum6';else if(t.collection&&kind==='collection')go(0);else if(Number.isInteger(t.artifact)){if(kind==='hall')location.href='artifacts.html?v=museum6#'+artifacts[t.artifact].id;else go(t.artifact+1)}else if(kind==='hall')go(t.hall);else location.href='hall.html?v=museum6#hall-'+t.hall};
   message.append(b);
  }
  messages.scrollTop=messages.scrollHeight;
 }
 function answer(q){
  q=q.trim();if(!q)return;
  const artifact=artifacts.findIndex(a=>[a.name,a.label,...(a.id==='book'?['算術','筆算','課本']:a.id==='chair'?['藤椅']:a.id==='cup'?['銀杯','福杯']:a.id==='ledger'?['手冊','名簿']:a.id==='pennant'?['錦旗']:[])].some(k=>q.includes(k)));
  if(artifact>=0){const a=artifacts[artifact];showAnswer({answer:a.story+' '+a.detail,url:ROOT+a.ref,artifact},q);return}
  if(/現在|這裡|這個展區|目前展區|下一步/.test(q)){const i=current();if(kind==='hall')showAnswer({answer:halls[i].intro,url:ROOT,hall:i},q);else if(i>0){const a=artifacts[i-1];showAnswer({answer:a.story+' '+a.detail,url:ROOT+a.ref,artifact:i-1},q)}else showAnswer(topicList.at(-1),q);return}
  const match=keywords.find(([k,re])=>k!=='intro'&&re.test(q))||keywords.find(([k,re])=>re.test(q));if(match){showAnswer(topicList.find(t=>t.key===match[0]),q);return}
  const work=works.find(w=>w.title.includes(q)&&q.length>2);if(work){showAnswer({answer:work.story,url:ROOT,hall:work.hall},q);return}
  showAnswer({answer:'目前我是以已整理的校史資料提供導覽，這個問題沒有可靠的館藏答案。你可以問我八角塔、馬偕、婦學堂、橄欖球、校徽，或藤椅、銀杯等文物。若需要更深入的資料，可查閱原校史館。',url:ROOT},q)
 }
 for(const t of topicList){const b=document.createElement('button');b.type='button';b.textContent=t.label;b.onclick=()=>showAnswer(t,t.label);topics.append(b)}
 function open(){
  if(dialog.open||!canOpen())return;beforeOpen();dialog.showModal();
  if(!initialized){initialized=true;append('teacher','歡迎來到淡江中學校史館！我是以蘇文魁老師為原型設計的虛擬導覽角色。想了解哪一段校史，或要我帶你去看看哪一件文物呢？')}
  const i=current();if(kind==='hall')append('context','目前展區｜'+halls[i].title);else append('context','目前位置｜'+(i?artifacts[i-1].name:'文物典藏室入口'));
 }
 actor.onclick=open;dock.onclick=open;dialog.querySelector('.guide-close').onclick=()=>dialog.close();dialog.addEventListener('close',afterClose);
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 dialog.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const q=input.value;input.value='';answer(q)});
 function ahead(p,y){
  if(!cam||!depth||kind!=='hall'||cam.mode==='live')return true;
  const s=cam.s,dx=p.x-s.x,dy=y-s.y,dz=p.z-s.z,d=Math.hypot(dx,dy,dz);
  const u=(.5+Math.atan2(dx,-dz)/TAU+1)%1,v=.5-Math.atan2(dy,Math.hypot(dx,dz))/PI;
  const n=(zone*192+Math.min(191,Math.max(0,Math.floor(v*192))))*384+Math.floor(u*384);
  return (depth[n]||65535)/1024>d-.18
 }
 function project(){
  if(!cam||!cam.ready||document.querySelector('dialog[open]')){actor.hidden=true;model.visible=false;return}
  const {s,w,h,mode}=cam,sy=Math.sin(s.yaw),cy=Math.cos(s.yaw),sp=Math.sin(s.pitch),cp=Math.cos(s.pitch),f=h*.5/Math.tan(s.fov*.5);
  const dx=model.x-s.x,dz=model.z-s.z,fd=sy*dx-cy*dz;
  function p(y){const dy=y-s.y,d=fd*cp+dy*sp;return {d,x:w*.5+f*(cy*dx+sy*dz)/d,y:h*.5-f*(dy*cp-fd*sp)/d}}
  const feet=p(0),head=p(1.32),height=(feet.y-head.y)*224/189,width=height*208/224,cx=(feet.x+head.x)*.5;
  const visible=feet.d>.75&&head.d>.6&&Number.isFinite(height)&&height>35&&height<h*.46&&cx>width*.25&&cx<w-width*.25&&head.y>80&&feet.y<document.querySelector('#lower').getBoundingClientRect().top-5&&feet.y>100&&(ahead(model,.75)&&ahead(model,1.40));
  model.visible=visible;actor.hidden=!visible;if(!visible)return;
  actor.classList.toggle('gpu-character',mode==='live');
  actor.style.transform='translate3d('+(cx-width/2)+'px,'+(feet.y-height*208/224)+'px,0)';
  if(Math.abs((parseFloat(actor.style.width)||0)-width)>.5){actor.style.width=width+'px';actor.style.height=height+'px'}
  actor.dataset.frame=model.row;
  sprite.style.backgroundPosition=(model.col/11*100)+'% '+(model.row/16*100)+'%';
 }
 let raf=0,disposed=false;
 function walk(now){
  if(disposed)return;
  if(document.hidden){prev=now;raf=requestAnimationFrame(walk);return}
  // Move at up to the display refresh rate; use a 12-pose gait around a continuous path.
  if(now-last<24){raf=requestAnimationFrame(walk);return}
  last=now;setZone(current());
  const dt=Math.min(.085,Math.max(0,(now-prev)/1000));prev=now;
  const moving=!!cam?.ready&&!document.querySelector('dialog[open]')&&!reduced;
  if(moving&&routeTotal){distance=(distance+dt*.42)%routeTotal;phase=(phase+dt*1.1)%1}
  let rest=distance,i=0;while(i<routeLengths.length-1&&rest>routeLengths[i])rest-=routeLengths[i++];
  const a=route[i],b=route[(i+1)%route.length],t=rest/Math.max(.001,routeLengths[i]),dx=b[0]-a[0],dz=b[1]-a[1];
  model.x=a[0]+t*dx;model.z=a[1]+t*dz;model.yaw=Math.atan2(dx,dz);
  if(cam){const cameraAngle=Math.atan2(cam.s.x-model.x,cam.s.z-model.z),rel=(cameraAngle-model.yaw+TAU)%TAU;model.col=Math.round(rel/(TAU/12))%12}
  model.row=moving?1+Math.floor(phase*16):0;project();
  raf=requestAnimationFrame(walk)
 }
 setZone(current());raf=requestAnimationFrame(walk);
 addEventListener('pagehide',e=>{if(!e.persisted){disposed=true;cancelAnimationFrame(raf)}});
 return {view(s,w,h,ready,mode){cam={s:{...s},w,h,ready,mode};project()},sprite:()=>({...model}),isOpen:()=>dialog.open,open,close:()=>dialog.close()};
}
