import {nearestWork,route,speak} from './journey.js?v=arcade16'
import {halls,works} from './collection.js?v=glide18';
import {artifacts} from './objects-data.js';
const PI=Math.PI,TAU=2*PI;
const ROOT='https://tms.howard.taipei/history/';
const interview='https://tms.howard.taipei/social/en/projects/mackay-2022/talk-details-2/';
const ABOUT=ROOT+'about';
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
const TEACHERS=[
 {id:'jiang',name:'江丕得老師',focus:'校園故事',speed:.46,start:0,intro:'歡迎參觀！這是依江丕得老師參考圖創作的虛擬導覽角色。我可以陪你探索校園建築、八角塔與運動文化。',topics:['tower','building','sports','crest','school','collection']},
 {id:'su',name:'蘇文魁老師',focus:'校史與文物',speed:.40,start:.3,intro:'歡迎來到淡江中學校史館！這是以蘇文魁老師為原型設計的虛擬導覽角色。想了解哪一段校史，或要我帶你看看館藏文物？',topics:['mackay','school','collection','intro','building','tower']}
];
const portrait=t=>'guide/'+t.id+'-museum7.webp',atlas=t=>'guide/'+t.id+'-museum7-walk.webp';
const mod=(v,n)=>(v%n+n)%n;
function rectangle(x,z,w,d){return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]}
function pathFor(kind,i,j,continuous=false){
 const side=j===0?-1:1;
 if(continuous){if(kind==='hall')return [[side*1.45,2.35],[side*2.85,2.35],[side*2.95,-4.85],[side*2.35,-5.15],[side*1.35,-4.75],[side*2.75,-3.0],[side*2.85,3.25],[side*1.35,4.3]];return [[side*1.45,3.25],[side*2.92,3.6],[side*2.95,-6.7],[side*1.35,-6.7],[side*1.65,-2.7],[side*2.8,-2.35],[side*2.83,3.38],[side*1.42,4.3]];}
 if(kind==='hall'){
  // Longer rounded loops follow the accessible aisles and the front of the
  // tower pedestal. No path enters the pedestal's collision rectangle.
  if(i===0)return [[side*1.35,2.10],[side*2.45,2.10],[side*2.45,3.45],[side*1.35,3.45]];
  if(i===5)return rectangle(side*1.20,4.77,.90,1.7);
  const x=i===1||i===3?-2.55:2.55,z=i<=2?-3.47:3.47;
  return rectangle(x,z+side*1.55,.82,1.1);
 }
 if(i===0||i===9)return rectangle(side*1.85,3.32,.84,1.58);
 return rectangle(side*2.94,[-6.08,-2.88,2.88,6.08][(i-1)%4],.74,1.8);

}
function rounded(route){
 const pts=[],mid=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
 for(let k=0;k<route.length;k++){
  const a=mid(route[(k+route.length-1)%route.length],route[k]),b=route[k],c=mid(b,route[(k+1)%route.length]);
  for(let j=0;j<18;j++){const t=j/18,u=1-t;pts.push([u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]])}
 }
 let lens=pts.map((p,k)=>Math.hypot(pts[(k+1)%pts.length][0]-p[0],pts[(k+1)%pts.length][1]-p[1]));
 return {pts,lens,total:lens.reduce((a,b)=>a+b,0)}
}
export function setupGuide({area,kind='hall',inSight=()=>true,current,go,beforeOpen=()=>{},afterClose=()=>{},canOpen=()=>true}){
 const museum=document.querySelector('#museum'),lower=document.querySelector('#lower');
 const dock=document.createElement('div');dock.id='guideDock';dock.setAttribute('aria-label','選擇虛擬導覽老師');museum.append(dock);
 const actors=TEACHERS.map((t,i)=>{
  const el=document.createElement('button');el.className='museum-guide-actor';el.id='guideActor-'+t.id;el.type='button';el.hidden=true;el.setAttribute('aria-label','與'+t.name+'虛擬導覽員對話');
  el.innerHTML='<span class="guide-shadow"></span><span class="guide-sprite"></span><span class="guide-name">'+t.name+'</span>';
  const sprite=el.querySelector('.guide-sprite');
  area.append(el);
  const b=document.createElement('button');b.className='guide-dock-teacher';b.type='button';b.setAttribute('aria-label','與'+t.name+'對話');b.innerHTML='<span class="guide-dock-avatar"><img src="'+portrait(t)+'" alt=""></span><span><strong>'+t.name+'</strong><small>'+t.focus+'</small></span>';
  dock.append(b);b.onclick=()=>open(i);el.onclick=e=>{e.stopPropagation();open(i)};
  let textureReady=false,pending
  function prepare(){
   if(!pending){
    const im=new Image();im.decoding='async';im.src=atlas(t)
    pending=im.decode().then(()=>{sprite.style.backgroundImage='url('+im.src+')';textureReady=true}).catch(()=>{pending=null})
   }
   return pending
  }
  return {t,el,sprite,prepare,textureReady:()=>textureReady,history:[],x:0,z:0,yaw:0,row:0,col:0,visible:false,phase:t.start,distance:0,elapsed:0,velocity:0,blend:0,route:null,lastFrame:'',lastTransform:''}
 });
 const dialog=document.createElement('dialog');dialog.id='guideDialog';dialog.setAttribute('aria-labelledby','guideTitle');
 dialog.innerHTML=`<div class="guide-header"><div class="guide-portrait"><img alt=""></div><div><div class="guide-eyebrow">TMS HISTORY GALLERY</div><h2 id="guideTitle"></h2><p class="guide-focus"></p></div><button class="guide-close" aria-label="關閉導覽" type="button">×</button></div><div class="guide-tabs" role="group" aria-label="切換導覽老師"></div><div class="guide-conversation" aria-live="polite"></div><div class="guide-topics" aria-label="常見導覽問題"></div><form class="guide-ask"><input aria-label="向虛擬導覽員提問" placeholder="詢問校史、八角塔、馬偕、文物…" maxlength="180" autocomplete="off"><button type="submit" aria-label="送出問題">送出</button></form><div class="guide-disclaimer">兩位老師皆為教育用途的虛擬角色，並非本人或即時真人對話。內容以<a href="${ROOT}" target="_blank" rel="noopener">原校史館</a>及公開史料為依據。</div>`;
 museum.append(dialog);
 const messages=dialog.querySelector('.guide-conversation'),topics=dialog.querySelector('.guide-topics'),input=dialog.querySelector('input');
 const tabs=TEACHERS.map((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t.name;b.onclick=()=>select(i,true);dialog.querySelector('.guide-tabs').append(b);return b});
 let selected=0,zone=-1,prev=performance.now(),cam=null,depth=null,raf=0,disposed=false,lowerTop=Infinity,otherDialog=false;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');

 function setZone(i){
  const continuous=cam?.mode==='live'||cam?.mode==='assist';
  if(continuous)i=100;
  if(i===zone)return;zone=i;
  actors.forEach((m,j)=>{
   m.route=rounded(pathFor(kind,i,j,continuous));m.distance=continuous?(kind==='hall'?(j===0?2.05:2.35):.8):m.route.total*(j===0?.12:.135);m.phase=m.t.start;m.elapsed=0;m.velocity=0;m.blend=0;m.row=0;let rest=m.distance,k=0;
   while(k<m.route.lens.length-1&&rest>m.route.lens[k])rest-=m.route.lens[k++]
   const p=m.route.pts[k],q=m.route.pts[(k+1)%m.route.pts.length],t=rest/Math.max(.001,m.route.lens[k])
   m.x=p[0]+(q[0]-p[0])*t;m.z=p[1]+(q[1]-p[1])*t;m.yaw=cam?Math.atan2(cam.s.x-m.x,cam.s.z-m.z):0;m.col=0;
  })
 }
 function append(role,s){
  const el=document.createElement('div');el.className='guide-message '+role;el.textContent=s;actors[selected].history.push(el);messages.append(el);messages.scrollTop=messages.scrollHeight;return el
 }
 function navigate(url){if(!globalThis.frameElement?.changeRoom?.(url))location.href=url}
 function showAnswer(t,asked){
  if(asked)append('visitor',asked);
  const message=append('teacher',t.answer);
  if(window.speechSynthesis){
   const audio=document.createElement('button');audio.type='button';audio.className='guide-route';audio.textContent='朗讀回答'
   audio.onclick=()=>{if(speechSynthesis.speaking)speechSynthesis.cancel();else speak(t.answer)}
   message.append(audio)
  }
  if(t.url){const link=document.createElement('a');link.href=t.url;link.target='_blank';link.rel='noopener';link.textContent='史料來源 ↗';link.className='guide-source';message.append(link)}
  if(Number.isInteger(t.hall)||t.collection||Number.isInteger(t.artifact)){
   const b=document.createElement('button');b.className='guide-route';b.type='button';b.textContent=t.collection?'進入文物典藏室 →':Number.isInteger(t.artifact)?'帶我到這件文物 →':'帶我到 '+halls[t.hall].title+' →';
   b.onclick=()=>{dialog.close();if(t.collection&&kind==='hall')navigate('artifacts.html?v=museum21');else if(t.collection&&kind==='collection')go(0);else if(Number.isInteger(t.artifact)){if(kind==='hall')navigate('artifacts.html?v=museum21#'+artifacts[t.artifact].id);else go(t.artifact+1)}else if(kind==='hall')go(t.hall);else navigate('hall.html?v=museum21#hall-'+t.hall)};
   message.append(b);
  }
  messages.scrollTop=messages.scrollHeight;
 }
 function answer(q){
  q=q.trim();if(!q)return;
  if(/你好|哈囉|您好|早安|午安|晚安/.test(q)){showAnswer({answer:actors[selected].t.intro},q);return}
  if(/江丕得|江老師/.test(q)){showAnswer({answer:'江丕得老師的角色是依照提供的參考圖設計，穿灰色襯衫、戴黑框眼鏡，負責介紹淡江的校園建築與故事。角色的回答是網站編寫的導覽內容，並不代表老師本人的說法。'},q);return}
  const artifact=artifacts.findIndex(a=>[a.name,a.label,...(a.id==='book'?['算術','筆算','課本']:a.id==='chair'?['藤椅']:a.id==='cup'?['銀杯','福杯']:a.id==='ledger'?['手冊','名簿']:a.id==='pennant'?['錦旗']:[])].some(k=>q.includes(k)));
  if(artifact>=0){const a=artifacts[artifact];showAnswer({answer:a.story+' '+a.detail,url:ROOT+a.ref,artifact},q);return}
  if(/下一站|下一步|下一件/.test(q)){nextTour();return}
  if(/現在|這裡|這個展區|目前展區/.test(q)){const i=current();if(kind==='hall')showAnswer({answer:halls[i].intro,url:ROOT,hall:i},q);else if(i>0){const a=artifacts[i-1];showAnswer({answer:a.story+' '+a.detail,url:ROOT+a.ref,artifact:i-1},q)}else showAnswer(topicList.at(-1),q);return}
  if(/你是誰|你叫什麼/.test(q)){showAnswer(selected===0?{answer:actors[0].t.intro}:topicList[0],q);return}
  const exact=nearestWork(q,works)
  if(exact&&q.length>=4){showAnswer({answer:exact.title+'。'+exact.story,url:exact.url||ROOT,hall:exact.hall},q);return}
  const match=keywords.find(([k,re])=>k!=='intro'&&re.test(q))||keywords.find(([k,re])=>re.test(q));if(match){showAnswer(topicList.find(t=>t.key===match[0]),q);return}
  const work=exact||works.find(w=>w.title.includes(q)&&q.length>2);if(work){showAnswer({answer:work.story,url:ROOT,hall:work.hall},q);return}
  showAnswer({answer:'目前我是以已整理的公開校史資料提供導覽，這個問題沒有可靠的館藏答案。你可以問我八角塔、馬偕、婦學堂、橄欖球、校徽，或藤椅、銀杯等文物。更深入的資料可查閱原校史館。',url:ROOT},q)
 }
 function nextTour(){
  const i=current();
  if(kind==='hall'){
   if(i===halls.length-1){showAnswer(topicList.find(t=>t.collection),'帶我參觀下一站');return}
   const h=halls[i+1];showAnswer({answer:'下一站是「'+h.title+'」。'+h.intro,url:ROOT,hall:i+1},'帶我參觀下一站');return;
  }
  if(i===artifacts.length){showAnswer({answer:'你已經到達典藏室最後一個展櫃。若想再次參觀，可以回到典藏室入口。',url:ROOT+'gallery',collection:true},'帶我參觀下一站');return}
  const a=artifacts[i];showAnswer({answer:'下一站是「'+a.name+'」。'+a.story,url:ROOT+a.ref,artifact:i},'帶我參觀下一站');
 }
 function select(i,context=false){
  selected=i;const t=actors[i].t;
  dialog.querySelector('#guideTitle').textContent=t.name;
  dialog.querySelector('.guide-focus').textContent=t.focus+' · 虛擬導覽員';
  const image=dialog.querySelector('.guide-portrait img');image.src=portrait(t);image.alt=t.name+'的Q版虛擬角色';
  tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  messages.replaceChildren(...actors[i].history);topics.replaceChildren();
  if(!actors[i].history.length)append('teacher',t.intro);
  if(context){const k=current();append('context',kind==='hall'?'目前展區｜'+halls[k].title:'目前位置｜'+(k?artifacts[k-1].name:'文物典藏室入口'))}
  const list=[{key:'current',label:'介紹目前展區'},{key:'next',label:'帶我參觀下一站'},...t.topics.map(k=>topicList.find(t=>t.key===k))];
  for(const item of list){const b=document.createElement('button');b.type='button';b.textContent=item.label;b.onclick=()=>item.key==='current'?answer('介紹目前展區'):item.key==='next'?nextTour():showAnswer(item,item.label);topics.append(b)}
  messages.scrollTop=messages.scrollHeight
 }
 function open(i=0){
  if(dialog.open){select(i,true);return}
  if(!canOpen())return;beforeOpen();dialog.showModal();select(i,true);otherDialog=true;
 }
 dialog.querySelector('.guide-close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{window.speechSynthesis?.cancel();otherDialog=false;afterClose()});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 dialog.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const q=input.value;input.value='';answer(q)});
 function ahead(p,y){
  if(!cam||!depth||cam.mode==='live')return true;
  const s=cam.s,ref=s.reference||[s.x,s.y,s.z],dx=p.x-ref[0],dy=y-ref[1],dz=p.z-ref[2],d=Math.hypot(dx,dy,dz);
  const u=mod(.5+Math.atan2(dx,-dz)/TAU,1),v=.5-Math.atan2(dy,Math.hypot(dx,dz))/PI;
  const n=((cam.mode==='assist'?(s.anchor??current()):zone)*192+Math.min(191,Math.max(0,Math.floor(v*192))))*384+Math.floor(u*384);
  return (depth[n]||65535)/1024>d-.20
 }
 function project(){
  if(!cam||!cam.ready||otherDialog){for(const m of actors){m.el.hidden=true;m.visible=false}return}
  const {s,w,h,mode}=cam,sy=Math.sin(s.yaw),cy=Math.cos(s.yaw),sp=Math.sin(s.pitch),cp=Math.cos(s.pitch),f=h*.5/Math.tan(s.fov*.5);
  for(const m of actors){
   const dx=m.x-s.x,dz=m.z-s.z,fd=sy*dx-cy*dz;
   function p(y){const dy=y-s.y,d=fd*cp+dy*sp;return {d,x:w*.5+f*(cy*dx+sy*dz)/d,y:h*.5-f*(dy*cp-fd*sp)/d}}
   const feet=p(0),head=p(1.40),scale=(feet.y-head.y)/207,cx=(feet.x+head.x)*.5;
   const visible=(mode==='live'||m.textureReady())&&feet.d>.55&&head.d>.60&&Number.isFinite(scale)&&scale>.15&&scale<h*.64/207&&cx>w*.04&&cx<w*.96&&head.y>65&&head.y<lowerTop-65&&feet.y>110&&inSight(s,m)&&ahead(m,.7)&&ahead(m,1.4);
   m.visible=visible;m.el.hidden=!visible;if(!visible)continue;
   m.el.classList.toggle('gpu-character',mode==='live');
   const value='translate3d('+(cx-112*scale).toFixed(2)+'px,'+(feet.y-229*scale).toFixed(2)+'px,0) scale('+scale.toFixed(4)+')';
   if(value!==m.lastTransform){m.el.style.transform=value;m.el.style.setProperty('--inverse-scale',(1/scale).toFixed(3));m.lastTransform=value}
   if(mode==='live'&&m.el.classList.contains('mesh-missing')&&!m.textureReady())m.prepare();
   const frame=m.col+'/'+m.row;
   if(frame!==m.lastFrame){m.sprite.style.backgroundPosition=(m.col/11*100)+'% '+(m.row/12*100)+'%';m.lastFrame=frame}
   m.el.style.zIndex=feet.d>3?'1':'2';
   const near=Math.hypot(dx,dz)<2.5;const name=m.el.querySelector('.guide-name');const label=m.t.name+(near?(matchMedia('(pointer:coarse)').matches?' · 點擊對話':' · F 對話'):'');if(name.textContent!==label)name.textContent=label;
  }
 }
 let lastDialogCheck=0;
 function walk(now){
  if(disposed)return;
  const dt=Math.min(.05,Math.max(0,(now-prev)/1000));prev=now;
  if(document.hidden||globalThis.frameElement?.dataset.standby){raf=requestAnimationFrame(walk);return}
  if(now-lastDialogCheck>100){otherDialog=!!document.querySelector('dialog[open]');lastDialogCheck=now}
  setZone(current());
  const moving=!!cam?.ready&&!otherDialog&&!motion.matches;
  for(const m of actors){
   const r=m.route;if(moving)m.elapsed+=dt;
   const range=cam?Math.hypot(cam.s.x-m.x,cam.s.z-m.z):Infinity
   if(range>2.5)m.greeted=false
   if(moving&&((range<1.65&&!m.greeted&&!m.lead)||(m.introduce&&m.lead?.length===0&&!m.returning))){
    m.greeted=true;m.introduce=false;m.greeting=now
   }
   const u=(now-(m.greeting??-3000))/1000
   const gesture=moving&&u>=0&&u<2?Math.sin(Math.PI*u/2)**2:0
   m.lift=gesture;m.wave=gesture*Math.sin(u*11);m.nod=gesture*(.5-.5*Math.cos(7*u))
   if(cam?.mode!=='live'&&(gesture||m.wasGreeting)){
    m.sprite.style.scale='1 '+(1-.024*m.nod);m.sprite.style.transformOrigin='bottom'
   }
   m.wasGreeting=!!gesture
   if(m.lead){
    const pt=m.lead[0],dx=pt?pt[0]-m.x:0,dz=pt?pt[1]-m.z:0,d=Math.hypot(dx,dz)
    const speed=pt&&moving?1.08:0,step=Math.min(speed*dt,d)
    if(pt&&motion.matches){[m.x,m.z]=m.lead.at(-1);m.lead=[]}
    else if(pt&&d<.025)m.lead.shift()
    else if(step){m.x+=step*dx/d;m.z+=step*dz/d;m.phase=(m.phase+step/.71)%1}
    m.blend+=(Math.min(1,speed)-m.blend)*Math.min(1,dt*9)
    if(cam){
     const angle=Math.atan2(cam.s.x-m.x,cam.s.z-m.z),target=pt?Math.atan2(dx,dz):angle
     m.yaw+=(mod(target-m.yaw+PI,TAU)-PI)*Math.min(1,dt*7)
     m.col=mod(Math.round((m.yaw-angle)/(TAU/12)),12)
    }
    m.row=speed?1+Math.floor(m.phase*12):0
    if(m.returning&&!m.lead.length){m.returning=false;m.lead=null}
    continue
   }
   const cycle=m.elapsed<3.8?0:mod(m.elapsed-3.8+(m.t.id==='jiang'?0:1.0),8.4);
   const near=cam&&Math.hypot(cam.s.x-m.x,cam.s.z-m.z)<1.65;
   const want=moving&&!near&&m.elapsed>=3.8&&cycle<6.5;
   const target=want?m.t.speed:0;
   m.velocity+=(target-m.velocity)*(1-Math.exp(-dt*5));
   if(!moving)m.velocity=0;
   m.blend=Math.min(1,m.velocity/Math.max(.01,m.t.speed));
   const walking=m.velocity>.035;
   if(walking&&r.total){m.distance=(m.distance+dt*m.velocity)%r.total;m.phase=(m.phase+dt*m.velocity/.71)%1}
   let rest=m.distance,k=0;while(k<r.lens.length-1&&rest>r.lens[k])rest-=r.lens[k++];
   const a=r.pts[k],b=r.pts[(k+1)%r.pts.length],t=rest/Math.max(.001,r.lens[k]),dx=b[0]-a[0],dz=b[1]-a[1];
   m.x=a[0]+t*dx;m.z=a[1]+t*dz;
   if(cam){
    const cameraAngle=Math.atan2(cam.s.x-m.x,cam.s.z-m.z),target=walking?Math.atan2(dx,dz):cameraAngle;
    m.yaw+=(mod(target-m.yaw+PI,TAU)-PI)*Math.min(1,dt*4.5);
    m.col=mod(Math.round((m.yaw-cameraAngle)/(TAU/12)),12)
   }
   m.row=walking?1+Math.floor(m.phase*12):0;
  }
  project();raf=requestAnimationFrame(walk)
 }
 setZone(current());raf=requestAnimationFrame(walk);
 addEventListener('pagehide',e=>{if(!e.persisted){disposed=true;cancelAnimationFrame(raf)}});
 return {prepare:async()=>{
  let timer
  try{await Promise.race([Promise.all(actors.map(m=>m.prepare())),new Promise(done=>{timer=setTimeout(done,5000)})])}
  finally{clearTimeout(timer)}
 },setDepth:values=>{depth=values},lead(index,target,legal){
  for(const [i,m] of actors.entries()){
   if(index===i){
    if(!m.lead||m.returning)m.origin=[m.x,m.z]
    m.introduce=true;m.returning=false;m.lead=route([m.x,m.z],target,legal)
   }else if(m.lead&&!m.returning){m.returning=true;m.lead=route([m.x,m.z],m.origin,legal)}
  }
 },view(s,w,h,ready,mode){cam={s:{...s},w,h,ready,mode};lowerTop=lower?.getBoundingClientRect().top??h;setZone(current());project()},sprite:()=>actors.map(m=>({x:m.x,z:m.z,row:m.row,col:m.col,yaw:m.yaw,phase:m.phase,blend:m.blend,lift:m.lift,wave:m.wave,nod:m.nod,visible:cam?.mode==='live'?Math.hypot(cam.s.x-m.x,cam.s.z-m.z)>.42:m.visible})),isOpen:()=>dialog.open,open,interactNearest(){if(!cam?.ready)return;const candidates=actors.map((m,i)=>({i,d:Math.hypot(cam.s.x-m.x,cam.s.z-m.z),visible:m.visible})).filter(m=>m.visible&&m.d<=3.0).sort((a,b)=>a.d-b.d);if(candidates.length)open(candidates[0].i);else dock.querySelector('button')?.focus({preventScroll:true})},close:()=>dialog.close()};
}
