import {validate,halls} from './collection.js?v=glide18'

// Decode and re-encode even when importing a file produced by this site.
// Never publish an untrusted byte stream or accept a caller-supplied catalogue ID.
export async function webp(file){
 if(file.size>16000000||!['image/webp','image/jpeg','image/png'].includes(file.type))throw Error('請選擇 16 MB 以下的 JPEG、PNG 或 WebP。')
 const im=await createImageBitmap(file)
 try{
  const c=document.createElement('canvas'),r=Math.min(1,1920/Math.max(im.width,im.height))
  c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r))
  c.getContext('2d').drawImage(im,0,0,c.width,c.height)
  const data=c.toDataURL('image/webp',.9)
  if(!data.startsWith('data:image/webp;base64,'))throw Error('請改用支援 WebP 編碼的瀏覽器。')
  return data
 }finally{im.close()}
}
export function candidate(p){
 if(p?.format!=='tms-memory-1'||p.consent!==true||typeof p.image!=='string'||p.image.length>12000000||!/^data:image\/webp;base64,[a-zA-Z0-9+/]+=*$/.test(p.image))throw Error('請選擇已同意公開授權的校史館投稿檔。')
 const {title,period,hall,story,caption,credit}=p
 return validate({title,period,hall,story,caption,credit,key:'item-'+crypto.randomUUID(),photo:'upload-'+crypto.randomUUID(),url:'',type:'校友記憶'})
}
export async function readMemory(file){
 if(file.size>12100000)throw Error('投稿檔過大。')
 const p=JSON.parse(await file.text()),item=candidate(p)
 const bytes=Uint8Array.from(atob(p.image.split(',')[1]),c=>c.charCodeAt(0))
 if(String.fromCharCode(...bytes.slice(0,4),...bytes.slice(8,12))!=='RIFFWEBP')throw Error('影像格式錯誤。')
 return {item,image:await webp(new Blob([bytes],{type:'image/webp'}))}
}
export function contribute(screen){
 screen('把你的淡江記憶留給學弟妹',`<form id="memory">
 <p>選一張校園照片，寫下那天發生的事。下載後，請自行將檔案交給館方。此處不會自動送出。</p>
 <label>照片標題<input name="title" required maxlength="120"></label>
 <label>年代或屆別<input name="period" required maxlength="120"></label>
 <label>建議展區<select name="hall">${halls.map((h,i)=>'<option value="'+i+'">'+h.title+'</option>').join('')}</select></label>
 <label>我的故事<textarea name="story" required rows="4" maxlength="2500"></textarea></label>
 <label>照片（JPEG、PNG、WebP，16 MB 以內）<input required type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>
 <label>照片說明<input name="caption" required maxlength="120" placeholder="地點、活動或人物"></label>
 <label>公開署名與授權來源<input name="credit" required maxlength="120" placeholder="例如：陳同學攝影、本人提供"></label>
 <small>所有欄位均可能公開。請勿填入電話、住址或其他私人資料。</small>
 <label><input type="checkbox" required name="consent"> 我有權提供照片與文字，已取得必要同意，並同意館方編輯、公開展示及保存在 GitHub 公開版本紀錄中。</label>
 <button class="chosen">下載投稿檔</button><p role="status"></p></form>`)
 const form=document.querySelector('#memory')
 form.onsubmit=async e=>{
  e.preventDefault()
  const status=form.querySelector('p[role]'),submit=form.querySelector('button')
  submit.disabled=true;status.textContent='正在處理相片…'
  try{
   const {photo,hall,consent,...fields}=Object.fromEntries(new FormData(form))
   const packet={...fields,hall:Number(hall),format:'tms-memory-1',consent:consent==='on',image:await webp(photo)}
   candidate(packet)
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(packet)],{type:'application/json'}))
   a.download='TMS-memory-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
   status.textContent='已產生投稿檔。請確認下載完成，再把 JSON 檔交給館方。'
  }catch(e){status.textContent=e.message}
  finally{submit.disabled=false}
 }
}
