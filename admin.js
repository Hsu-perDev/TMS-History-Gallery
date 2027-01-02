import {webp,readMemory} from './contributions.js?v=museum21'
import {halls,originals,validate,publication} from './collection.js?v=glide18'
const $=id=>document.getElementById(id),status=s=>$('status').textContent=s
const storeKey='tms11-catalog',base=publication?.items||[],items=new Map(base.map(o=>[o.key,o]))
const original=k=>originals.find(o=>o.key===k), keys=()=>[...new Set([...originals.map(o=>o.key),...items.keys()])]
const value=k=>items.get(k)||original(k),fields=['title','period','type','story','credit','caption','url']
let key,photo='',dirty=false,temporary='',db,locked=false
const photos=new Map(),drafts=new Set()
function storage(mode,action){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('draft',mode),req=action(tx.objectStore('draft'))
  tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
 })
}
async function save(){
 const ids=new Set([...items.values()].map(o=>o.photo))
 for(const id of photos.keys())if(!ids.has(id))photos.delete(id)
 const data={revision:publication?.revision,items:[...items.values()],drafts:[...drafts],photos}
 try{await storage('readwrite',s=>s.put(data,storeKey));summary()}
 catch{status('瀏覽器無法儲存，草稿僅在此分頁有效，請勿重新整理。')}
 list()
}
function summary(){
 status(!publication?'無法確認發布版本，僅供預覽，請重新載入。':drafts.size?'這台裝置有 '+drafts.size+' 筆未發布變更。草稿只有本機看得到。':'已載入公開館藏。草稿存在這台裝置，發布時才需要 GitHub 權限。')
}
function source(o){return o.photo?photos.get(o.photo)||'art/'+o.photo+'.webp':original(o.key)?'art/'+original(o.key).pics[0].id+'.webp':''}
function image(el,url){el.hidden=!url;if(url)el.src=url;else el.removeAttribute('src')}
function list(){
 const q=$('query').value.trim().toLowerCase(),frag=document.createDocumentFragment()
 for(const k of keys()){
  const o=value(k),name=halls[o.hall].title
  if(![o.title,name,o.period].join(' ').toLowerCase().includes(q))continue
  const b=document.createElement('button'),im=new Image(),t=document.createElement('span'),s=document.createElement('small')
  im.loading='lazy';im.alt='';image(im,source(o));t.textContent=o.title;s.textContent=name+(drafts.has(k)?' · 草稿':'');t.append(s);b.append(im,t)
  b.onclick=()=>select(k);b.classList.toggle('selected',key===k);frag.append(b)
 }
 $('count').textContent='圖錄 · '+frag.childElementCount+' 組';$('list').replaceChildren(frag)
}
function cover(){
 image($('thumb'),temporary||source({photo,key}));$('credits').hidden=$('remove').hidden=!photo
}
function select(k,force=false){
 if(locked||!force&&dirty&&!confirm('捨棄目前未儲存的編輯？'))return
 key=k;const o=value(k)||{hall:0};dirty=false;temporary='';photo=o.photo||''
 $('editor').hidden=false;$('heading').textContent=o.title?'編輯館藏':'新增館藏'
 for(const f of fields)$(f).value=o[f]||''
 $('upload').value='';$('hall').value=o.hall;$('hall').disabled=!!original(k)
 $('restore').textContent=original(k)?'還原原館藏':'刪除新增館藏'
 cover();list()
}
function entry(){
 const o={key,hall:+$('hall').value,photo}
 for(const f of fields)o[f]=(!photo&&['credit','caption','url'].includes(f))?'':$(f).value.trim()
 return validate(o)
}
function sheet(title,html){
 $('sheetTitle').textContent=title;$('body').innerHTML=html;$('sheet').showModal()
}
$('close').onclick=()=>$('sheet').close()
$('sheet').onclose=()=>$('body').replaceChildren()
halls.forEach((h,i)=>$('hall').add(new Option(h.title,i)))
$('query').oninput=list
$('add').onclick=()=>{select('item-'+crypto.randomUUID());$('title').focus()}
$('editor').oninput=()=>dirty=true
window.addEventListener('beforeunload',e=>{if(dirty||locked){e.preventDefault();e.returnValue=true}})
$('upload').onchange=async()=>{
 const file=$('upload').files[0];if(!file)return
 locked=true
 try{
  const data=await webp(file)
  photo='upload-'+crypto.randomUUID();temporary=data;dirty=true
  for(const id of ['caption','credit','url'])$(id).value=''
  cover()
 }catch(e){alert('無法處理照片。'+e.message)}finally{locked=false}
}
$('remove').onclick=()=>{photo=temporary=$('upload').value='';dirty=true;cover()}
$('preview').onclick=()=>{
 try{
  const o=entry();sheet('圖錄預覽','<img id="sample" alt=""><small id="meta"></small><h2 id="name"></h2><p id="copy"></p><small id="creditLine"></small>')
  image($('sample'),temporary||source(o));$('meta').textContent=[halls[o.hall].title,o.period,o.type].join(' · ')
  $('name').textContent=o.title;$('copy').textContent=o.story;$('creditLine').textContent=[o.caption,o.credit].filter(Boolean).join(' · ')
 }catch(e){alert(e.message)}
}
$('editor').onsubmit=async e=>{
 e.preventDefault();if(locked)return
 try{
  const o=entry()
  if(temporary)photos.set(photo,temporary)
  items.set(key,o);drafts.add(key);dirty=false;temporary='';await save();$('heading').textContent='草稿已更新'
 }catch(e){alert(e.message)}
}
$('restore').onclick=async()=>{
 if(locked||!confirm('還原或移除此筆編輯？發布後才會更動公開圖錄。'))return
 items.delete(key)
 if(base.some(o=>o.key===key))drafts.add(key);else drafts.delete(key)
 select(original(key)?key:originals[0].key,true);await save()
}
$('stats').onclick=()=>{
 sheet('本機參觀統計','<p>只統計這個瀏覽器的展館開啟與閱讀紀錄。不同裝置、無痕模式和已清除的紀錄均不計入。</p><div id="numbers"></div><ol id="ranking"></ol><a href="https://github.com/Hsu-perDev/TMS-History-Gallery/graphs/traffic" target="_blank" rel="noopener">查看 GitHub 儲存庫流量（與展館人次分開）↗</a>')
 let data={};try{data=JSON.parse(localStorage.getItem('tms-atlas')||'{}')}catch{}
 const count=k=>Number(data.views?.[k])||0
 $('numbers').textContent='開館 '+(Number(data.opens)||0)+' 次　集章 '+(data.stamps?.length||0)+'/6　答對 '+(data.solved?.length||0)+'/6'
 const ranked=keys().filter(k=>count(k)).sort((a,b)=>count(b)-count(a)).slice(0,8)
 for(const k of ranked){const li=document.createElement('li');li.textContent=value(k).title+' · '+count(k)+' 次';$('ranking').append(li)}
 if(!ranked.length)$('ranking').textContent='尚無圖錄閱讀紀錄。'
}
// GitHub verifies repository access. Write a single fast-forward commit with the manifest and images.
async function publish(token){
 const api='https://api.github.com/repos/Hsu-perDev/TMS-History-Gallery/'
 const call=async(path,method='GET',body)=>{
  const r=await fetch(api+path,{method,cache:'no-store',redirect:'error',credentials:'omit',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:body&&JSON.stringify(body)})
  if(!r.ok)throw Error([401,403,404].includes(r.status)?'請確認憑證及此專案的 Contents 讀寫權限。':'發布中止，GitHub 回應 '+r.status+'。請確認最新版本。')
  return r.json()
 }
 const head=(await call('git/ref/heads/main')).object.sha
 const file=await call('contents/published.json?ref='+head)
 const remote=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))))
 if(remote.revision!==publication.revision)throw Error('線上館藏已有更新，已停止發布，請先備份草稿再重新載入。')
 const next={version:1,revision:crypto.randomUUID(),items:[...items.values()].map(validate)}
 const content=JSON.stringify(next,null,2)+'\n'
 if(new Blob([content]).size>990000)throw Error('圖錄資料過大，請先分拆檔案。')
 const tree=[{path:'published.json',mode:'100644',type:'blob',content}]
 for(const [id,data] of photos){
  if(!next.items.some(o=>o.photo===id)||!/^upload-[a-f0-9-]{36}$/.test(id))throw Error('圖片識別碼錯誤')
  const {sha}=await call('git/blobs','POST',{encoding:'base64',content:data.split(',')[1]})
  tree.push({path:'art/'+id+'.webp',mode:'100644',type:'blob',sha})
 }
 const parent=await call('git/commits/'+head)
 const result=await call('git/trees','POST',{base_tree:parent.tree.sha,tree})
 const commit=await call('git/commits','POST',{message:'館藏更新 · '+drafts.size+' 筆',tree:result.sha,parents:[head]})
 await call('git/refs/heads/main','PATCH',{sha:commit.sha,force:false})
 drafts.clear();dirty=false
 try{await storage('readwrite',s=>s.delete(storeKey))}catch{}
 $('editor').inert=$('add').disabled=$('publish').disabled=true
 status('已提交至 GitHub，請等待 Pages 部署完成後重新整理。')
 return commit.sha.slice(0,8)
}
function backup(){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({items:[...items.values()],photos:[...photos],revision:publication?.revision})],{type:'application/json'}))
 link.download='tms-draft.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
$('publish').onclick=()=>{
 if(locked||dirty||!publication||!drafts.size){alert(dirty?'請先儲存編輯中的草稿。':!publication?'無法確認發布版本。':'目前沒有待發布的變更。');return}
 sheet('發布 '+drafts.size+' 筆變更','<ul id="changes"></ul><p>確認後，館藏和照片會寫入公開的 GitHub main 分支，並保留在歷史版本中。請確認公開授權。</p><p>限專案管理者。請使用只開放本儲存庫、具 Contents 讀寫權限的短效 GitHub fine-grained token。只在本次操作傳給 GitHub，不存入草稿。</p><input id="token" autocomplete="off" type="password" aria-label="GitHub 發布憑證" placeholder="GitHub 發布憑證"><button id="send" class="primary">確認公開發布</button><button id="backup">下載草稿備份</button><p id="feedback" role="status"></p>')
 for(const k of drafts){const li=document.createElement('li');li.textContent=items.get(k)?.title||'還原或移除 · '+(original(k)||base.find(o=>o.key===k))?.title;$('changes').append(li)}
 $('backup').onclick=backup
 $('send').onclick=async()=>{
  const token=$('token').value.trim();$('token').value=''
  if(!token){$('feedback').textContent='請填入 GitHub 發布憑證。';return}
  locked=$('send').disabled=$('close').disabled=true;$('feedback').textContent='正在核對版本與提交…'
  try{const sha=await publish(token);$('body').textContent='已提交版本 '+sha+'。請待 Pages 部署完成後重新整理。'}
  catch(e){$('feedback').textContent=e.message;$('send').disabled=false}
  finally{locked=$('close').disabled=false}
 }
}
$('sheet').oncancel=e=>{if(locked)e.preventDefault()}
async function init(){
 summary()
 try{
  db=await new Promise((resolve,reject)=>{const r=indexedDB.open('tms-catalog',1);r.onupgradeneeded=()=>r.result.createObjectStore('draft');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
  const d=await storage('readonly',s=>s.get(storeKey))
  if(d?.drafts.length&&d.revision===publication?.revision){
   const validated=d.items.map(validate);items.clear()
   validated.forEach(o=>items.set(o.key,o));d.photos.forEach((v,k)=>photos.set(k,v));d.drafts.forEach(k=>drafts.add(k));summary()
  }else if(d?.drafts.length){
   status('舊草稿與線上版本不同，請下載舊稿後在新版重新編輯。')
   const a=document.createElement('a');a.download='tms-recovery.json';a.textContent=' 下載舊稿';a.href=URL.createObjectURL(new Blob([JSON.stringify({...d,photos:[...d.photos]})]));$('status').append(a)
  }
 }catch{status('無法讀取本機草稿，請檢查儲存權限。')}
 select(keys()[0],true)
}
init()

function canImport(){
 if(locked||$('publish').disabled||!publication||dirty){alert('請先儲存編輯，並確認已載入最新版本。');return false}
 return true
}
$('review').onclick=()=>{
 if(!canImport())return
 sheet('審核校友投稿','<p>選擇校友交付的 TMS-memory JSON 檔。請向投稿者確認來源、權利及個資，再決定是否採用。</p><input type="file" id="packet" accept=".json,application/json"><section id="reviewArea" aria-live="polite"></section>')
 const area=$('reviewArea'),input=$('packet')
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return
  area.textContent='讀取中…';input.disabled=true
  try{
   const {item:o,image:src}=await readMemory(file)
   if(!area.isConnected)return
   area.innerHTML='<img id="sample" alt=""><h3></h3><small></small><p></p><p></p><label><input type="checkbox" id="rights"> 已核對史實、照片授權與個資</label><button id="reject">不採用</button> <button id="accept" class="primary" disabled>採用為草稿</button>'
   image($('sample'),src);area.querySelector('h3').textContent=o.title
   area.querySelector('small').textContent=halls[o.hall].title+' · '+o.period
   const lines=area.querySelectorAll('p');lines[0].textContent=o.story;lines[1].textContent=o.caption+' · '+o.credit
   $('rights').onchange=()=>$('accept').disabled=!$('rights').checked
   $('reject').onclick=()=>$('sheet').close()
   $('accept').onclick=async()=>{
    if(!$('rights').checked||!canImport())return
    if([...items.values()].some(x=>x.title===o.title&&x.story===o.story)){alert('此投稿已在圖錄或草稿中。');return}
    photos.set(o.photo,src);items.set(o.key,o);drafts.add(o.key)
    $('sheet').close();select(o.key,true);await save()
   }
  }catch(e){area.textContent='無法匯入。'+e.message}
  finally{input.disabled=false}
 }
}
$('versions').onclick=async()=>{
 if(!canImport())return
 sheet('圖錄版本還原','<p>可將最近 30 個公開版本還原成草稿。請先處理現有草稿。只有再次發布才會更新網站。</p><div id="historyList">正在取得版本…</div>')
 const box=$('historyList')
 const read=async path=>{
  const r=await fetch('https://api.github.com/repos/Hsu-perDev/TMS-History-Gallery/'+path,{credentials:'omit',cache:'no-store'})
  if(!r.ok)throw Error('無法讀取 GitHub 版本，請稍後再試。')
  return r.json()
 }
 try{
  const history=await read('commits?sha=main&path=published.json&per_page=30')
  box.textContent=''
  for(const [i,{sha,commit}] of history.entries()){
   const b=document.createElement('button')
   b.textContent=new Date(commit.author.date).toLocaleString('zh-TW')+' · '+sha.slice(0,8)+(i?'　還原為草稿':'　最新版本')
   b.disabled=!i;box.append(b)
   b.onclick=async()=>{
    if(drafts.size||dirty){alert('仍有未發布的變更，請先處理。');return}
    b.disabled=true
    try{
     const file=await read('contents/published.json?ref='+sha)
     const v=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))))
     if(v.version!==1||!Array.isArray(v.items))throw Error('不支援此版本。')
     const restored=new Map(v.items.map(validate).map(o=>[o.key,o]))
     const changed=[...new Set([...items.keys(),...restored.keys()])].filter(k=>JSON.stringify(items.get(k))!==JSON.stringify(restored.get(k)))
     if(!box.isConnected||drafts.size||dirty)return
     if(!changed.length){alert('與目前圖錄相同。');return}
     if(!confirm('將 '+changed.length+' 筆變更載入草稿？\n'+changed.map(k=>(restored.get(k)||items.get(k)).title).join('\n')))return
     items.clear();restored.forEach((o,k)=>items.set(k,o));changed.forEach(k=>drafts.add(k))
     $('sheet').close();select(keys()[0],true);await save()
    }catch(e){alert(e.message)}finally{b.disabled=false}
   }
  }
 }catch(e){box.textContent=e.message}
}
