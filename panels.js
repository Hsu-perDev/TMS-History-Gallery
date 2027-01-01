import {artifactMap} from './objects-data.js';
import {halls,works,source} from './collection.js?v=atlas11'
import {icon} from './icons.js'
const norm=n=>String(n).padStart(2,'0')
const close=`<button class="close" aria-label="關閉" title="關閉">${icon('close')}</button>`
const heading=(en,title)=>`<div class="overline">${en}</div><h2 id="popTitle">${title}</h2>`
const ext=(href,label)=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`
const cc='https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hant'
export function setupPanels({pop,refs,read,seen,say,go,state,mode,current}){
 const $=s=>pop.querySelector(s),all=s=>pop.querySelectorAll(s)
 let from='',index=0,sub=0,filter=-1,term='',scroll=0,back,voice
 function stop(){
    if(voice){speechSynthesis.cancel();voice=null}
 }
 function render(kind,html,done=()=>pop.close()){
   stop();back=done;pop.className=kind;pop.innerHTML=close+html
   $('.close').onclick=done
   if(!pop.open)pop.showModal()
   pop.scrollTop=0
   $('.close').focus({preventScroll:true})
 }
 pop.addEventListener('close',stop)
 pop.addEventListener('cancel',e=>{e.preventDefault();back()})
 pop.addEventListener('click',e=>{
   if(e.target!==pop)return
   let r=pop.getBoundingClientRect()
   if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)pop.close()
 })
 pop.addEventListener('keydown',e=>{
   if(pop.className==='detail'&&['ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();advance(e.key==='ArrowRight'?1:-1)
   }
 })
 function speaker(line){
   let target=$('.listen')
   if(!target)return
   if(!('speechSynthesis' in window)||!window.SpeechSynthesisUtterance){target.remove();return}
   target.onclick=()=>{
    const label=target.innerHTML
    if(voice){stop();target.innerHTML=icon('audio')+'朗讀';return}
    let u=new SpeechSynthesisUtterance(line)
    const voices=speechSynthesis.getVoices(),vox=voices.find(v=>/zh[-_]TW/i.test(v.lang))||voices.find(v=>/zh[-_]CN/i.test(v.lang))
    u.lang='zh-TW';u.rate=.95;if(vox)u.voice=vox
    u.onend=u.onerror=e=>{
       if(voice!==u)return
       voice=null;target.innerHTML=label
       if(e.type==='error'){target.insertAdjacentHTML('afterend','<small>裝置無法朗讀中文。</small>');target.remove()}
    }
    voice=u;target.innerHTML=icon('stop')+'停止';speechSynthesis.speak(u)
   }
 }
 const listen=`<button class="btn listen">${icon('audio')}朗讀</button>`
 function map(){
    const coords=[[50,52],[15,27],[85,27],[15,73],[85,73],[68,88]]
    render('map',`<div class="content">${heading('FLOOR PLAN','展區地圖')}
     <p class="note">選擇展區前往參觀。紅點標示目前位置。</p>
     <div class="mapLayout">
     <div class="floorPlan" aria-label="展廳平面圖">
      ${coords.map(([x,y],i)=>`<button data-go="${i}" title="${halls[i].title}" aria-label="${halls[i].title}" class="${i===current()?'on':''}" style="left:${x}%;top:${y}%">${norm(i+1)}</button>`).join('')}
      <i class="visitor" style="left:${Math.min(98,Math.max(2,50+state.x*100/11))}%;top:${50+state.z*100/15.6}%"></i>
     </div>
     <div class="placeList">${halls.map((room,i)=>`<button class="${current()===i?'on':''}" data-go="${i}"><img src="wing/hall-thumb-${i}.webp" alt=""><span>${norm(i+1)}</span><strong>${room.title}</strong><small>${works.filter(o=>o.hall===i).length} 組</small></button>`).join('')}</div>
     </div><button id="walkAcross" class="corridor-route">沿右側木廊走到典藏室 →</button></div>`)
    $('#walkAcross').onclick=()=>{pop.close();document.querySelector('#collectionPortal').click()}
    all('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go))
 }
 function guide(){
   let i=current(),hall=halls[i]
   render('guide',`<img class="hero" src="wing/hall-thumb-${i}.webp" alt="${hall.title}展廳"><div class="content">
    ${heading('GALLERY '+norm(i+1)+' · '+hall.en,hall.title)}
    <p class="copy">${hall.intro}</p>
    <div class="actions"><button class="btn dark" id="choose">本區館藏</button>${listen}<button class="btn" id="next">${i===5?'回到序廳':'下一展區'}</button></div>
   </div>`)
   $('#next').onclick=()=>go(i+1)
   $('#choose').onclick=()=>catalog(i)
   speaker(hall.title+'。'+hall.intro)
 }
 function help(){
  render('help',`<div class="content">${heading('VISITOR GUIDE','參觀說明')}
   <h3>環視與移動</h3>
   <p>按住畫面左右或上下拖曳，用滾輪或雙指縮放。${mode()==='live'||mode()==='assist'?'點地板、方向鍵或 WASD 自由移動，手機左側滑動行走、右側環視，Q / E 轉向，靠近老師按 F 對話。'+(mode()==='assist'?'目前為深度全景近似走動，部分遮擋與視差可能不精確。':''):'畫面載入後可使用鍵盤或觸控走動。'}按 R 回到目前展區的起點。穿過八角塔右側的木廊即可抵達典藏室。</p>
   <h3>尋找展品</h3>
   <p>點選發光圓點、相框或展櫃閱讀故事。序廳綠色展牆可播放一分鐘校史影片，點選放大按鈕可使用完整播放器（鍵盤 V 也能開啟）。再點一下照片就能放大，拖曳查看細節。點下方縮圖或按數字鍵 1 至 6 切換展區。</p>
   <div class="actions"><a class="btn artifact-link" href="artifacts.html?v=arcade17">進入文物典藏室</a><button class="btn dark" id="here">繼續參觀</button><button class="btn" id="plan">${icon('map')}展區地圖</button></div>
   <details open><summary>關於展館與影像來源</summary>
   <p>這座線上展館取材自真樓的磚拱與埔頂校園。空間動線為虛擬策展設計，八角塔模型依史照示意重建，尺寸與顏色未經現地測繪。</p>
   <p>館藏圖像與史料出自${ext(source,'新北市私立淡江高級中學校史館')}。本站重新撰寫導覽文字，將照片編排於立體場景中。除另有標示外，改編內容採${ext(cc,'創用 CC 姓名標示－非商業性－相同方式分享 4.0')}授權。部分影像權利歸原權利人，另行使用前請向原館確認。</p>
   </details><details><summary>空間素材與瀏覽紀錄</summary><p>木紋、磚牆與窗外環境使用 ${ext('https://polyhaven.com/','Poly Haven')} 的 CC0 素材。立體顯示採用 ${ext('vendor/LICENSE.txt','Three.js')}，標題採用 ${ext('vendor/OFL.txt','Noto Serif CJK TC')}。看過的展品以金色光點標記，紀錄只保存在這個瀏覽器。</p></details>
   </div>`)
  $('#here').onclick=()=>pop.close();$('#plan').onclick=map
 }
 function results(){
   let q=term.trim().toLowerCase()
   return works.filter(o=>(filter===-1||o.hall===filter)&&[o.title,o.period,o.type,o.story,halls[o.hall].title,...o.pics.map(p=>p.caption)].join(' ').toLowerCase().includes(q))
 }
 function list(){
   all('.filter').forEach(b=>{b.classList.toggle('on',+b.dataset.hall===filter);b.setAttribute('aria-pressed',String(+b.dataset.hall===filter))})
   $('#results').innerHTML=results().map(o=>`<button data-obj="${o.key}"><div class="tile"><img src="art/${o.pics[0].id}.webp" alt="" loading="lazy">${o.pics.length>1?'<span>'+o.pics.length+' 張</span>':''}</div><small>${halls[o.hall].title} · ${o.period}</small><strong>${o.title}</strong></button>`).join('')||'<div class="empty">找不到符合的館藏。<br><button class="btn" id="clear">顯示全部</button></div>'
   all('[data-obj]').forEach(b=>b.onclick=()=>{scroll=pop.scrollTop;detail(works.findIndex(o=>o.key===b.dataset.obj),'list')})
   if($('#clear'))$('#clear').onclick=()=>catalog()
 }
 function catalog(which=-1,restore=false){
   if(!restore){filter=which;term='';scroll=0}
   render('catalog',`<div class="content"><header><div>${heading('ARCHIVE','館藏圖錄')}</div>
    <label class="search">${icon('search')}<input type="search" id="query" aria-label="搜尋館藏" placeholder="搜尋展品、人物或年份"></label></header>
    <div class="actions"><a class="btn artifact-link" href="artifacts.html?v=arcade17">文物典藏室 · 9 件 3D 器物</a></div>
    <div class="filters">${['全部',...halls.map(o=>o.title)].map((title,i)=>`<button class="filter" data-hall="${i-1}">${title}</button>`).join('')}<span id="progress">已看 ${seen.size} / ${works.length}</span></div></div>
    <div id="results"></div>`)
   $('#query').value=term
   $('#query').oninput=e=>{term=e.target.value;pop.scrollTop=0;list()}
   all('.filter').forEach(b=>b.onclick=()=>{filter=Number(b.dataset.hall);pop.scrollTop=0;list()})
   list()
   const on=$('.filter.on');if(on&&filter>1)on.parentElement.scrollLeft=Math.max(0,on.offsetLeft-74)
   pop.scrollTop=scroll
 }
 function subset(){return from==='list'?results():works.filter(o=>o.hall===works[index].hall)}
 function advance(step){
    const group=subset(),old=group.indexOf(works[index])
    detail(works.indexOf(group[(old+group.length+step)%group.length]),from)
 }
 function detail(i,origin='',photo=0){
    from=origin;index=i;sub=photo
    const o=works[i],pic=o.pics[sub];read(o.key)
    const group=subset(),place=group.indexOf(o)
    const sourceLink=pic.url||source+(refs[pic.id]||'')
    render('detail',`<article class="object">
     <div class="photo"><button id="enlarge" title="放大照片" aria-label="放大照片"><img src="art/${pic.id}.webp" alt="${pic.caption}"><i>${icon('expand')}</i></button>
     <div class="caption"><span>${pic.caption}</span>${o.pics.length>1?`<div class="alts">${o.pics.map((a,i)=>`<button class="${i===sub?'on':''}" aria-label="切換到${a.caption}" aria-pressed="${i===sub}" data-pic="${i}"><img src="art/${a.id}.webp" alt=""></button>`).join('')}</div>`:''}</div></div>
     <div class="story"><div class="overline">展區 ${norm(o.hall+1)}　·　${halls[o.hall].title}</div>
      <h2 id="popTitle">${o.title}</h2>
      <div class="meta">${o.period}<em></em>${o.type}</div>
      <p class="copy">${o.story}</p>
      <div class="actions">${artifactMap[o.key]?`<a class="btn artifact-link" href="artifacts.html?v=arcade17#${artifactMap[o.key]}">360° 檢視器物</a>`:""}${listen}<button class="btn" id="locate">${icon('location')}前往展區</button><button class="btn" id="allWorks">${origin?'返回圖錄':'館藏圖錄'}</button></div>
      <div class="credits"><span>影像來源　${pic.credit?(pic.url?ext(pic.url,pic.credit):pic.credit):ext(sourceLink,'淡江中學校史館')}</span>${pic.credit?'':ext(cc,'CC BY-NC-SA 4.0')}</div>
      ${group.length>1?`<div class="pager"><button id="last">上一件</button><span>${norm(place+1)}　/　${norm(group.length)}</span><button id="following">下一件</button></div>`:''}
     </div></article>`,origin?()=>catalog(-1,true):()=>pop.close())
    speaker(o.title+'。'+o.story)
    $('#enlarge').onclick=()=>magnify(pic)
    all('[data-pic]').forEach(b=>b.onclick=()=>detail(i,origin,+b.dataset.pic))
    $('#locate').onclick=()=>go(o.hall)
    $('#allWorks').onclick=()=>catalog(origin?-1:o.hall,!!origin)
    if(group.length>1){$('#last').onclick=()=>advance(-1);$('#following').onclick=()=>advance(1)}
 }
 function magnify(pic){
   render('magnify',`<div id="glass"><img src="art/${pic.id}.webp" alt="${pic.caption}"></div><h2 id="popTitle">${pic.caption}</h2><div class="zoom">
    <button id="smaller" aria-label="縮小照片">${icon('minus')}</button><output>100%</output><button id="larger" aria-label="放大照片">${icon('plus')}</button><em></em><button id="fit" aria-label="重設照片">${icon('reset')}</button>
   </div>`,()=>detail(index,from,sub))
   const surface=$('#glass'),image=$('#glass img')
   let z=1,x=0,y=0,lastX,lastY,scale,init
   function fit(level){
     z=Math.max(1,Math.min(8,level))
     let W=surface.clientWidth,H=surface.clientHeight,ratio=image.naturalWidth/image.naturalHeight||1
     let bx=Math.max(0,(Math.min(W,H*ratio)*z-W)*.5),by=Math.max(0,(Math.min(H,W/ratio)*z-H)*.5)
     x=Math.max(-bx,Math.min(bx,x));y=Math.max(-by,Math.min(by,y))
     image.style.transform=`translate(${x}px,${y}px) scale(${z})`
     $('output').textContent=Math.round(z*100)+'%'
     $('#smaller').disabled=z===1;$('#larger').disabled=z===8
   }
   $('#smaller').onclick=()=>fit(z/1.45)
   $('#larger').onclick=()=>fit(z*1.45)
   $('#fit').onclick=()=>fit(1)
   surface.onwheel=e=>{e.preventDefault();fit(z*Math.exp(-e.deltaY*.0015))}
   surface.ondblclick=()=>fit(z===1?2.5:1)
   const pts=new Map(),dist=()=>{let [a,b]=[...pts.values()];return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}
   surface.onpointerdown=e=>{
     surface.setPointerCapture(e.pointerId)
     pts.set(e.pointerId,[e.clientX,e.clientY]);lastX=e.clientX;lastY=e.clientY
     if(pts.size===2){init=dist();scale=z}
   }
   surface.onpointermove=e=>{
     if(!pts.has(e.pointerId))return
     pts.set(e.pointerId,[e.clientX,e.clientY])
     if(pts.size>1){fit(scale*dist()/init);return}
     x+=e.clientX-lastX;y+=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;fit(z)
   }
   surface.onpointerup=surface.onpointercancel=e=>{
     pts.delete(e.pointerId)
     if(pts.size===1)[lastX,lastY]=pts.values().next().value
   }
   fit(z)
 }
 return {map,help,catalog,guide,detail}
}

