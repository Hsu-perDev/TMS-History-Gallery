import {english,narration,immersion} from './visitor.js?v=museum21'
import {halls,works} from './collection.js?v=glide18'
import {artifacts} from './objects-data.js'
import {icon} from './icons.js'
import {years,pairs,questions} from './journey.js?v=atlas11'
const $=q=>document.querySelector(q),make=(tag,id)=>{const el=document.createElement(tag);el.id=id;$('#museum').append(el);return el}
const storage='tms-atlas'
function stats(){
 try{return JSON.parse(localStorage.getItem(storage))||{}}catch{return {}}
}
const data={stamps:[],solved:[],cases:[],views:{},opens:0,...stats()}
function save(){try{localStorage.setItem(storage,JSON.stringify(data))}catch{}}
export function record(k){data.views[k]=(data.views[k]||0)+1;save()}
const button=(id,text,cls='')=>'<button type="button" class="'+cls+'" data-act="'+id+'">'+text+'</button>'
const names=['江丕得','蘇文魁']
const number=n=>String(n+1).padStart(2,'0')
export function setupExplore({collection=false,current,go,state,guide,stations,legal,engine,say}){
 const quiet=immersion()
 const host=window.frameElement
 const navigate=url=>{if(!host?.changeRoom?.(url))location.href=url}
 if(host?.changeRoom){
  document.addEventListener('click',e=>{
   const a=e.target.closest('a[href]')
   if(!a||e.defaultPrevented||a.target||a.download||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   if(a.href===new URL('index.html?v=museum21',location.href).href){e.preventDefault();parent.location.href=a.href}
   else if(host.changeRoom(a.href))e.preventDefault()
  })
  const area=$('#space')
  const ready=()=>{
   if(area.dataset.painted!=='true')return
   paint.disconnect()
   requestAnimationFrame(()=>requestAnimationFrame(()=>host.firstPaint()))
  }
  const paint=new MutationObserver(ready)
  paint.observe(area,{attributes:true,attributeFilter:['data-painted']});ready()
 }
 const curtain=$('#entryCurtain')
 const reveal=new MutationObserver(()=>{
  if($('#space').dataset.painted==='true'||$('#space').classList.contains('load-failed')){
   reveal.disconnect();setTimeout(()=>curtain?.remove(),240)
  }
 })
 reveal.observe($('#space'),{attributes:true,attributeFilter:['class','data-painted']})
 function countVisit(){
  Object.assign(data,stats())
  data.opens++;save()
 }
 if(host?.dataset.standby)window.addEventListener('roomactive',countVisit,{once:true})
 else if(document.prerendering)document.addEventListener('prerenderingchange',countVisit,{once:true})
 else countVisit()
 const modal=make('dialog','explorePanel'),trigger=document.createElement('button'),nav=$('header nav')
 const map=make('button','locator'),tour=make('div','tourBar'),area=$('#space')
 map.hidden=tour.hidden=true;map.ariaLabel='查看展區地圖';map.innerHTML='<canvas width="320" height="380"></canvas>'
 const canvas=map.firstChild,ctx=canvas.getContext('2d')
 trigger.id='explore';trigger.textContent='探索 / EN';trigger.setAttribute('aria-haspopup','dialog');nav.append(trigger)
 modal.setAttribute('aria-labelledby','exploreTitle')
 const primary=collection?'#openMap':'[data-action="map"]',index=collection?'#openIndex':'[data-action="catalog"]'
 const leave=()=>modal.close()
 let mapBefore=false,actions={},last=-1,since=0,leader=-1,stop=0
 const action=(id,fn)=>actions[id]=fn
 function screen(title,html,back=menu){
  stopEnglish?.();stopEnglish=null
  actions={close:leave,back}
  modal.innerHTML='<div class="exp-top">'+(back?button('back','← 探索'):'<small>TMS　 /　 EXPLORE</small>')+button('close',icon('close'))+'</div><h2 id="exploreTitle">'+title+'</h2>'+html
  modal.querySelector('[data-act=close]').ariaLabel='關閉'
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
 }
 modal.onclick=e=>{const b=e.target.closest('[data-act]');if(b)actions[b.dataset.act]?.()}
 const shortcut=sel=>{leave();$(sel)?.click()}
 map.onclick=()=>shortcut(primary)
 trigger.onclick=()=>menu()
 function menu(){
  const tile=(id,ico,label,note)=>button(id,icon(ico)+'<span><b>'+label+'</b><small>'+note+'</small></span>','exp-tile')
  screen('今天想怎麼逛？','<div class="exp-grid">'+
   tile('guide','audio','跟老師走','選一位導覽老師')+
   tile('time','reset','校園時光機','1872 — 2002')+
   tile('compare','expand','照片對照','拖曳看變化')+
   tile('passport','book','校史護照',data.stamps.length+' / 6 枚印章')+
   tile('puzzle','search','校史解謎',data.solved.length+' / 6 道謎題')+
   tile('mini','location','即時小地圖',map.hidden?'開啟定位與方向':'收起小地圖')+'</div>'+
   '<div class="exp-links">'+button('english','English guide')+button('quiet',quiet.enabled?'關閉沉浸模式':'沉浸模式')+button('memory','校友投稿')+button('plan','展區地圖')+button('catalog',collection?'文物圖錄':'館藏圖錄')+
   button('room',collection?'返回主展館':'文物典藏室')+(!collection?button('film','校史影片')+button('live',$('#liveMode').title):'')+
   button('vr','VR 參觀')+button('full','全螢幕')+button('help','操作說明')+'<a href="index.html?v=museum21">回館外</a></div>',null)
  Object.assign(actions,{quiet:()=>{
   quiet.toggle();leave();say(quiet.enabled?'靜置約 5 秒後收起介面，移動滑鼠或輕觸可喚回。':'已關閉沉浸模式')
  },memory:async()=>{
   const at=actions
   try{const m=await import('./contributions.js?v=museum21');if(at===actions&&modal.open)m.contribute(screen)}
   catch{say('無法開啟投稿，請重新連線再試。')}
  },english:()=>englishGuide(0),guide:teachers,time:()=>timeline(0),compare:()=>compare(0),passport,puzzle:()=>quiz(nextQuiz()),plan:()=>shortcut(primary),catalog:()=>shortcut(index),room:()=>navigate((collection?'hall':'artifacts')+'.html?v=museum21'),film:()=>shortcut('#filmShortcut'),live:()=>shortcut('#liveMode'),help:()=>shortcut(collection?'#openHelp':'[data-action="help"]'),full:()=>shortcut('#full'),vr,mini:()=>{
   map.hidden=!map.hidden;leave();if(!map.hidden){paintMap();say('箭頭是你，金色為已訪，江、蘇為老師。點地圖選展區。')}
  }})
 }
 let stopEnglish
 modal.addEventListener('close',()=>stopEnglish?.())
 function englishGuide(i){
  const list=collection?artifacts.map((a,n)=>[a.pics[0][0],n+1]):works.filter(w=>english[w.key]).map(w=>[w.key,w.hall])
  const [key,where]=list[i],[title,story]=english[key]
  screen(collection?'Objects & memories':'The school in photographs',
   '<div lang="en"><small>Drag to look around. Tap the floor to walk, or use WASD.</small><div id="englishCard"><img src="art/'+key+'.webp" alt=""><div><select aria-label="Choose a story">'+list.map(([k],n)=>'<option value="'+n+'">'+number(n)+' · '+english[k][0]+'</option>').join('')+'</select><h3>'+title+'</h3><p>'+story+'</p>'+button('listenEN','Listen')+'</div></div><div class="exp-line">'+button('prevEN','← Prev')+button('enterEN',collection?'Go to case':'Go to gallery','chosen')+button('nextEN','Next →')+'</div></div>')
  const options=$('#englishCard select');options.value=i;options.onchange=()=>englishGuide(+options.value)
  stopEnglish=narration($('[data-act=listenEN]'),$('#englishCard div'),'',english[key],false,true)
  action('enterEN',()=>{leave();go(where)})
  action('prevEN',()=>englishGuide((i+list.length-1)%list.length));action('nextEN',()=>englishGuide((i+1)%list.length))
 }
 function visit(i){
  if(collection)navigate('hall.html?v=museum21#hall-'+i)
  else{leave();go(i)}
 }
 async function study(i){
  const [date,k]=years[i],at=actions
  try{
   const {studies,model}=await import('./architecture.js?v=museum21')
   if(at!==actions||!modal.open)return
   const [name,note]=studies[k]
   screen('校園建築 · '+name,'<div class="years">'+[1,2,4,6,7].map(j=>button('era'+j,years[j][0],i===j?'chosen':'')).join('')+'</div><canvas id="study" width="1000" height="500" aria-label="'+name+'建築示意"></canvas><label>旋轉視角 <input id="angle" type="range" min="-34" max="34" value="17"></label><p>'+note+'</p><small>依館藏影像繪製的建築示意，比例、色彩與遮蔽處為推估。年份對應校史事件。</small><div class="exp-line">'+button('original',date+' · 查看史料照片')+button('jump','前往展區 ↗')+'</div>')
   const canvas=$('#study'),angle=$('#angle')
   angle.oninput=()=>model(canvas,k,+angle.value);angle.oninput()
   canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId)}
   canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle.value=68*(e.clientX-canvas.getBoundingClientRect().left)/canvas.clientWidth-34;angle.oninput()}}
   action('original',()=>timeline(i));action('jump',()=>visit(works.find(w=>w.key===k).hall))
   for(const j of [1,2,4,6,7])action('era'+j,()=>study(j))
  }catch{say('建築示意暫時無法開啟，請稍後再試。')}
 }
 function timeline(i){
  const [date,k,title]=years[i],work=works.find(w=>w.key===k)
  screen('校園時光機','<div class="years">'+years.map(([y],n)=>button('year'+n,y,i===n?'chosen':'')).join('')+'</div>'+
   '<img class="archivePhoto" src="art/'+k+'.webp" alt="'+title+'"><div class="exp-line"><b>'+date+'　'+title+'</b>'+button('jump','前往展區 ↗')+'</div><p id="timeText"></p><small>年代標示校史事件，影像攝影時間以原館紀錄為準。　<a href="https://tms.howard.taipei/history/" target="_blank" rel="noopener">淡江中學校史館 ↗</a></small>')
  $('#timeText').insertAdjacentHTML('beforebegin',button('study','轉動建築模型 ↗'))
  action('study',()=>study([1,2,4,6,7].includes(i)?i:4))
  $('#timeText').textContent=work.story;action('jump',()=>visit(work.hall))
  years.forEach((_,n)=>action('year'+n,()=>timeline(n)))
 }
 function compare(i){
  const [title,a,b,early,late,prompt]=pairs[i]
  screen('照片對照','<div class="years">'+pairs.map(([name],n)=>button('pair'+n,name,i===n?'chosen':'')).join('')+'</div><div id="split"><img src="art/'+b+'.webp" alt="'+late+'"><img src="art/'+a+'.webp" alt="'+early+'"><i></i><input type="range" value="50" aria-label="拖曳對照'+title+'"></div><div class="exp-line"><b>'+early+'</b><small>← 拖曳 →</small><b>'+late+'</b></div><p>'+prompt+'</p><small>淡江中學校史館典藏影像，拍攝角度各異。</small>')
  $('#split input').oninput=e=>$('#split').style.setProperty('--cut',e.target.value+'%')
  pairs.forEach((_,n)=>action('pair'+n,()=>compare(n)))
 }
 function passport(){
  screen('校史護照　'+data.stamps.length+' / 6','<p>在每個校史展區停留兩秒就能集章。點選印章前往該區，集滿後可下載紀念證書。</p><div class="stamps">'+halls.map((h,i)=>button('stamp'+i,'<i>'+number(i)+'</i>'+h.title+'<small>'+(data.stamps.includes(i)?'已到訪':'前往')+'</small>',data.stamps.includes(i)?'ink':'')).join('')+'</div><div class="exp-links">'+(data.stamps.length===6?button('cert','下載紀念證書','chosen'):'')+button('quiz','解謎進度　'+data.solved.length+' / 6')+'</div><small>進度儲存在此瀏覽器。</small>')
  halls.forEach((_,i)=>action('stamp'+i,()=>visit(i)));action('cert',certificate);action('quiz',()=>quiz(nextQuiz()))
 }
 function nextQuiz(){return Math.max(0,questions.findIndex((_,i)=>!data.solved.includes(i)))}
 function quiz(i){
  const [title,options,correct,note,pic]=questions[i]
  screen('校史解謎','<div class="years">'+questions.map((_,n)=>button('q'+n,number(n)+(data.solved.includes(n)?' ✓':''),n===i?'chosen':'')).join('')+'</div><div class="quiz-card"><img src="art/'+pic+'.webp" alt="本題館藏線索"><div><small>'+halls[i].title+'</small><p>'+title+'</p>'+options.map((t,j)=>button('answer'+j,t)).join('')+'</div></div><p role="status" id="result"></p><div class="exp-line">'+button('look','去展區找線索 ↗')+button('next','下一題 →','chosen')+'</div>')
  questions.forEach((_,n)=>action('q'+n,()=>quiz(n)))
  action('look',()=>visit(i));action('next',()=>data.solved.length===6?passport():quiz((i+1)%6))
  options.forEach((_,j)=>action('answer'+j,()=>{
   if(j===correct){
    if(!data.solved.includes(i)){data.solved.push(i);save()}
    $('#result').textContent='答對了！'+note
    modal.querySelector('[data-act=q'+i+']').textContent=number(i)+' ✓'
    if(data.solved.length===6){$('#result').textContent+=' 六題全數完成！';modal.querySelector('[data-act=next]').textContent='查看護照'}
   }else $('#result').textContent='再試一次，仔細看看照片或到展區找線索。'
  }))
 }
 function teachers(){
  screen('跟老師走','<p>選一位老師陪你看展，也可以直接提問。導覽根據館藏編寫，由裝置語音朗讀。</p>'+
   names.map((name,i)=>'<div class="exp-teacher"><img src="guide/'+(i?'su':'jiang')+'-museum7.webp" alt=""><div><b>'+name+'老師</b><small>'+(i?'校史與文物':'建築與球場')+'</small></div>'+button('ask'+i,'提問')+button('tour'+i,'帶路','chosen')+'</div>').join(''))
  names.forEach((_,i)=>{action('ask'+i,()=>{leave();guide.open(i)});action('tour'+i,()=>{leave();if(leader<0)mapBefore=!map.hidden;leader=i;showStop(current())})})
 }
 let stopTour
 function endTour(){
  stopTour?.()
  window.speechSynthesis?.cancel();map.hidden=!mapBefore;tour.hidden=true;leader=-1;guide.lead(-1,null,legal)
 }
 function showStop(i){
  stopTour?.();stop=i;go(i);const n=stations[i],side=leader?1:-1
  const destination=collection?(i===0?[side*1.75,5.85]:i===9?[side*1.68,2.36]:[Math.sign(n.x)*2.78,n.z+(n.z>3?-1:1)]):[[side*1.3,3.45],[-2.8,-4.56],[2.8,-4.56],[-2.8,2.45],[2.8,2.45],[side*1.35,4.25]][i]
  guide.lead(leader,destination,legal);map.hidden=false
  const item=collection?artifacts[i-1]:halls[i],title=item?.title||item?.name||'文物典藏室',intro=item?.intro||item?.story||'向左右兩側看看，選擇一個展櫃，從器物認識校史。'
  tour.hidden=false;tour.innerHTML=button('ask',names[leader]+' · '+title)+button('voice','朗讀')+button('next',i===stations.length-1?'完成':'下一站 →')+button('end','×')
  const [ask,voice,next,end]=tour.querySelectorAll('button')
  end.ariaLabel='結束導覽';ask.onclick=()=>guide.open(leader);end.onclick=endTour;next.onclick=()=>i===stations.length-1?endTour():showStop(stop+1)
  stopTour=narration(voice,tour,title+'。'+intro,null,true)
 }
 function paintMap(){
  const sx=24,sz=collection?17:22,x=v=>160+v*sx,z=v=>190+v*sz
  ctx.fillStyle='#142f2bed';ctx.fillRect(0,0,320,380);ctx.strokeStyle='#ac9569';ctx.lineWidth=2;ctx.strokeRect(16,14,288,352)
  ctx.fillStyle='#ffffff25'
  if(collection){ctx.fillRect(x(-2.05),z(-.68),98,42)}
  else ctx.fillRect(x(-2.22),z(-.92),107,59)
  ctx.fillStyle='#edd297';ctx.fillRect(collection?0:294,178,26,24)
  ctx.fillStyle='#17342d';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(collection?'←':'→',collection?13:307,190)
  ctx.font='bold 21px sans-serif'
  function dot(px,pz,color,s){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(px),z(pz),16,0,Math.PI*2);ctx.fill();ctx.fillStyle='#132e28';ctx.fillText(s,x(px),z(pz))
  }
  stations.forEach((p,i)=>dot(collection&&i&&i<9?Math.sign(p.x)*4.62:p.x,collection&&i===9?.55:p.z,(collection?data.cases:data.stamps).includes(i)?'#efc27d':'#c4d1cd',i+1))
  guide.sprite().forEach((p,i)=>dot(p.x,p.z,i?'#e3ece5':'#b8cef3',i?'蘇':'江'))
  ctx.save();ctx.translate(Math.max(13,Math.min(307,x(state.x))),z(state.z));ctx.rotate(state.yaw);ctx.beginPath();ctx.moveTo(0,-21);ctx.lineTo(14,14);ctx.lineTo(0,9);ctx.lineTo(-14,14);ctx.closePath();ctx.fillStyle='#f4704f';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();ctx.restore()
 }
 async function vr(){
  const render=engine()
  screen('VR 參觀','<p>請用 Quest 2 等頭戴裝置開啟此頁。左搖桿移動，右搖桿分段轉向，扳機切換展區。按手把系統鍵退出。</p><p id="vrInfo" role="status">正在檢查裝置…</p>'+button('start','進入 VR','chosen'))
  const info=$('#vrInfo'),start=modal.querySelector('[data-act=start]');start.hidden=true
  if(!render){info.textContent='請等 3D 展館載入完成。深度全景模式無法啟用 VR。';return}
  try{
   if(!await navigator.xr?.isSessionSupported('immersive-vr'))throw Error()
   const {launch}=await import('./xr.js?v=atlas11')
   if(!info.isConnected)return
   info.textContent='裝置已就緒，請在安全範圍內使用。';start.hidden=false
   action('start',async()=>{start.disabled=true;try{await launch(render,state,stations,legal,guide);leave()}catch{info.textContent='未能啟動，請確認頭戴裝置權限。';start.disabled=false}})
  }catch{info.textContent='目前瀏覽器未提供沉浸式 VR。仍可用鍵盤或觸控自由參觀。'}
 }
 setInterval(()=>{
  if(document.hidden||host?.dataset.standby)return
  if(!map.hidden)paintMap()
  const i=current(),now=performance.now(),list=collection?data.cases:data.stamps
  if(area.dataset.painted!=='true'||document.querySelector('dialog[open]')){last=-1;return}
  if(last!==i){last=i;since=now;return}
  if(now-since>2000&&!list.includes(i)){
   list.push(i);save();if(!collection)say('已集章 · '+halls[i].title+'　'+list.length+' / 6')
  }
 },220)
}
function certificate(){
 const c=document.createElement('canvas');c.width=1680;c.height=1120
 const g=c.getContext('2d');g.fillStyle='#f9f4e5';g.fillRect(0,0,c.width,c.height)
 g.strokeStyle='#ad864b';g.lineWidth=4;g.strokeRect(44,44,1592,1032);g.lineWidth=1;g.strokeRect(58,58,1564,1004)
 g.textAlign='center';g.fillStyle='#23463c';g.font='32px Georgia';g.fillText('T M S    /    H I S T O R Y    G A L L E R Y',840,190)
 g.font='bold 94px serif';g.fillText('百年淡江・參觀紀念證書',840,380)
 g.font='40px serif';g.fillText('走訪淡江中學線上校史館，完成六個展區的探索',840,510)
 halls.forEach((h,i)=>{const x=235+242*i;g.beginPath();g.arc(x,700,103,0,2*Math.PI);g.strokeStyle='#9a4433';g.lineWidth=4;g.stroke();g.fillStyle='#9a4433';g.font='bold 30px serif';g.fillText(number(i),x,680);g.fillText(h.title,x,738)})
 g.fillStyle='#23463c';g.font='32px serif';g.fillText('淡江中學線上校史館　·　'+new Date().toLocaleDateString('zh-TW'),840,946)
 const link=document.createElement('a');link.download='淡江校史館參觀證書.png';link.href=c.toDataURL();link.click()
}
