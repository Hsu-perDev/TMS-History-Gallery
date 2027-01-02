// Short English labels keyed to the original archive, shared by both rooms.
export const english={
 '248':['Three towers','Follow the classroom wings from each small tower to the octagonal tower at the centre. The courtyard opens towards the school gate.'],
 '164':['Opening day','Students moved into the new building in June. The opening ceremony took place in the gymnasium on July 1.'],
 '249':['The tower in 2000','Compare the red brick tower above the white entrance with its silhouette in the 1925 photograph.'],
 '01':['George L. Mackay','Mackay arrived in Tamsui on March 9, 1872. From here he travelled with his students.'],
 '09':['The clinic in Hobe','Mackay stands at the clinic door. As patient numbers grew, he rented separate rooms for medical care.'],
 '17':['A family portrait','Look for the folding fan in Mackay’s hand in this portrait with his wife Chang Tsung-ming and their family.'],
 '06':['By steamer to Shilin','Look near the funnel for Mackay in a white hat. The river connected towns along his route.'],
 '13':['An outdoor clinic','Mackay bends down to extract a tooth while his students assist him.'],
 '72':['Oxford College','Mackay holds his son’s hand outside the school. Completed in 1882, the college was named after Oxford County in Canada.'],
 '76':['Girls at school','Students and teachers gather by the shutters of the girls’ school founded by Mackay and Chang Tsung-ming.'],
 '75':['Inside a classroom','Follow the benches towards the front of the classroom at Oxford College.'],
 '74':['Learning arithmetic','This 1897 textbook was used at Oxford College. Look at how the numbers and exercises were laid out.'],
 '89':['Evening study','Two long tables flank the central aisle. Framed pictures line the walls of the reading room.'],
 '121':['The women’s school','Three brick arches support a balcony. The building later became a dormitory known as Zhen Lou.'],
 image38:['Zhen Lou today','Once a school and later a residence, the building opened as the school history museum in 2002.'],
 '81':['A double arcade','Look along the upper gallery. Classrooms once enclosed a central courtyard on four sides.'],
 '162':['The brick avenue','Students sit along the road with the school towers and brick arches behind them.'],
 '26':['The Mackay residence','The white arcade stands on what is now the Aletheia University campus. Mackay had a study behind the house.'],
 '185':['A rugby jersey','Chen Ching-chung holds a rugby ball beside the gym, wearing his Doshisha team jersey from Japan.'],
 '187':['The first rugby team','In 1923 the boarders gathered after class to play rugby. They divided into two sides to play each other.'],
 '174':['Visiting players','A team from HMS Cumberland joined the school players for a photograph before their match.'],
 '293':['Bringing home a pennant','Founded in 1947, the women’s basketball team won provincial titles and travelled to Southeast Asia.'],
 '294':['The girls’ gym','The large arch marks the gym where the basketball team trained. The building later housed a kindergarten.'],
 '51':['A crest in brick','Look inside the brick arch for the pale cross in the school emblem.'],
 '52':['The school crest','Find the open Bible and the cross. Compare the printed crest with this relief.'],
 '58':['The 1935 handbook','On page three the school anniversary appears alongside the crest and motto. Compare the date with Mackay’s arrival.'],
 '61':['A gymnasium plaque','Read the four characters from right to left. The plaque hung here when the gym was used for martial arts.'],
 '353':['Summer uniforms','Compare the light summer fabric with the long sleeves in the winter portrait.'],
 '369':['Sailor collars','Dark collars stand out against white uniforms on the brick steps of Tamsui Church.'],
 '156':['A woven chair','Church members adapted a rattan chair so that Mackay’s daughter-in-law could continue visiting communities on the north coast.'],
 '344':['A silver cup from Canada','St. Andrew’s College sent a silver cup to celebrate the new school buildings. Its shape inspired the fountain by the chapel.'],
 '363':['Winter uniform','The sailor collar, scarf and long sleeves show the winter dress of the girls’ school.'],
 '55':['The rugby badge','The embroidered design pairs a rugby ball with an open book.']
}
export function sentences(text){
 return text.split(/(?<=[。！？!?]|\.(?=\s|$))\s*/u).map(x=>x.trim()).filter(Boolean)
}
let cancelActive
export function narration(button,container,zh,en,play=false,englishOnly=false){
 const box=document.createElement('div'),caption=document.createElement('div'),lang=document.createElement('button')
 box.className='sound-track';caption.className='spoken-line';caption.hidden=true;caption.role='status'
 container.append(box);box.append(caption)
 let session=0,active=false,isEN=englishOnly,watch
 const synth=window.speechSynthesis
 function label(){button.textContent=isEN?(active?'Stop':'Listen'):(active?'停止':'朗讀')}
 function stop(){
  clearTimeout(watch);session++
  if(active){active=false;synth.cancel()}
  if(cancelActive===stop)cancelActive=null
  caption.hidden=true;label()
 }
 function start(){
  cancelActive?.()
  const id=++session,lines=sentences(isEN?en.join('. '):zh)
  const fallback=()=>{
   if(id!==session)return
   stop();caption.hidden=false
   let i=0
   const show=()=>{
    const next=document.createElement('button')
    next.textContent=i+1<lines.length?(isEN?'Next →':'下一句 →'):(isEN?'Close':'收起')
    next.onclick=()=>++i<lines.length?show():stop()
    caption.replaceChildren(lines[i]+' ',next)
   }
   show()
  }
  if(!synth||!window.SpeechSynthesisUtterance)return fallback()
  synth.cancel();cancelActive=stop;active=true;label()
  function read(i){
   if(id!==session)return
   if(i>=lines.length||!button.isConnected)return stop()
   const u=new SpeechSynthesisUtterance(lines[i]);u.lang=isEN?'en-US':'zh-TW';u.rate=.96
   u.voice=synth.getVoices().find(v=>v.lang.replace('_','-').toLowerCase()===u.lang.toLowerCase())||null
   caption.hidden=false;caption.lang=u.lang;caption.textContent=lines[i]
   watch=setTimeout(fallback,5000)
   u.onstart=()=>{if(id===session)clearTimeout(watch)}
   u.onerror=e=>{if(id===session){if(['canceled','interrupted'].includes(e.error))stop();else fallback()}}
   u.onend=()=>{if(id===session){clearTimeout(watch);read(i+1)}}
   try{synth.speak(u)}catch{fallback()}
  }
  read(0)
 }
 button.onclick=()=>active?stop():start()
 if(en&&!englishOnly){
  const copy=document.createElement('p');copy.hidden=true;copy.lang='en';copy.textContent=en.join(' · ')
  lang.textContent='English';lang.className='btn read-en';button.after(lang);box.prepend(copy)
  lang.onclick=()=>{stop();isEN=!isEN;copy.hidden=!isEN;lang.textContent=isEN?'中文':'English';label()}
 }
 if(play)start()
 return stop
}
export function immersion(){
 let enabled=false,timer
 try{enabled=localStorage.getItem('tms-quiet')==='1'}catch{}
 const root=document.documentElement
 function wake(){
  clearTimeout(timer);root.classList.remove('quiet')
  if(enabled)timer=setTimeout(()=>{
   if(!document.querySelector('dialog[open],#tourBar:not([hidden]),:focus-visible:not(#space)'))root.classList.add('quiet')
  },4800)
 }
 for(const evt of ['pointermove','pointerdown','keydown','focusin','wheel','close'])document.addEventListener(evt,wake,{capture:true,passive:true})
 wake()
 return {get enabled(){return enabled},toggle(){
  enabled=!enabled;try{localStorage.setItem('tms-quiet',enabled?'1':'0')}catch{}
  wake()
 }}
}
