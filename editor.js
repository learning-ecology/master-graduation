// Local drafts are independent from the hosted guest endpoint.
let draft,guestKey,db
function transaction(value){
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('letters',value?'readwrite':'readonly')
 const table=tx.objectStore('letters')
 const req=value?table.put(value,'current'):table.get('current')
 tx.oncomplete=()=>resolve(req.result)
 tx.onabort=()=>reject(tx.error)
 })
}
async function loadDraft(){
 try{
 db=await new Promise((resolve,reject)=>{
 const q=indexedDB.open('VintageNavyEditor1',1)
 q.onupgradeneeded=()=>q.result.createObjectStore('letters')
 q.onsuccess=()=>resolve(q.result)
 q.onerror=reject
 })
 draft=await transaction()
 }catch{}
 draft??={event:example,guests:friends,active:'mia'}
 guestKey=Object.hasOwn(draft.guests,token)&&location.hash?token:draft.active
 token=guestKey
}
const eventLabels={graduate:'Graduate’s full name',initials:'Initials',classYear:'Graduating class',school:'University',faculty:'Faculty or department',degree:'Degree and major',start:'Start · e.g. 2027-06-12T09:00:00+07:00',end:'End · include time zone offset',zone:'Time zone · e.g. Asia/Ho_Chi_Minh',arrival:'Recommended arrival',venue:'Venue',address:'Address',map:'Google Maps link (https)',meet:'Meeting point for photos',dress:'Dress code',instructions:'Guest instructions',contact:'Contact · mailto: / tel: / https:',portrait:'Graduation portrait',logo:'University logo',music:'Background music'}
const guestLabels={name:'Full name',nickname:'Name on envelope',language:'Language',relationship:'Relationship',greeting:'Formal invitation',why:'Why their presence matters',letter:'Personal letter · greeting and signature added automatically',secret:'Hidden message',closing:'Farewell',number:'Ticket number',photo:'Portrait',voice:'Voice message'}
const memoryLabels={date:'When',caption:'Caption',story:'Memory',photo:'Shared photograph'}
function openEditor(){
 const w=JSON.parse(JSON.stringify(draft))
 let key=guestKey
 const d=document.createElement('dialog')
 d.id='editor'
 d.innerHTML='<div class="bar"><button id="cancel">Close</button><button class="primary" id="apply">Save & preview</button></div><h3>Vintage Navy</h3><p>Local drafts only. The two original guests and ceremony are fictional. Back up before moving files or clearing browser data.</p><div id="notice" role="status"></div><details><summary>01 · Graduation details for all guests</summary><div id="eventFields"></div></details><details open><summary>02 · Personal invitations</summary><label>Preview guest<select id="chooser"></select></label><button id="addGuest">+ Add guest</button><div id="personal"></div><h3>Memory book</h3><div id="moments"></div><button id="more">+ Add memory</button></details><hr><button id="backup">Download private backup</button><label>Restore a backup<input type="file" id="restore" accept=".json"></label>'
 document.body.append(d);d.showModal()
 d.onclose=()=>d.remove()
 $('cancel').onclick=()=>d.close()
 const note=s=>$('notice').textContent=s
 function fields(parent,obj,labels){
 for(let [k,title] of Object.entries(labels)){
 const label=document.createElement('label')
 label.textContent=title
 parent.append(label)
 const file=['portrait','logo','music','photo','voice'].includes(k)
 const input=document.createElement(k==='language'?'select':['instructions','letter','secret','greeting','why','closing','story'].includes(k)?'textarea':'input')
 label.append(input)
 if(file){
 input.type='file';input.accept=['music','voice'].includes(k)?'audio/*':'image/jpeg,image/png,image/webp'
 const state=document.createElement('small')
 state.textContent=obj[k]?'Attached':'Optional';label.append(state)
 input.onchange=()=>{
 let f=input.files[0];if(!f)return
 if(f.size>5242880){note('Choose a file smaller than 5 MB.');return}
 const reader=new FileReader()
 d.inert=true
 reader.onload=()=>{obj[k]=reader.result;state.textContent=f.name}
 reader.onerror=()=>note('File could not be read.')
 reader.onloadend=()=>d.inert=false
 reader.readAsDataURL(f)
 }
 if(obj[k]){
 const clear=document.createElement('button');clear.textContent='Clear'
 clear.onclick=()=>{obj[k]='';input.value='';state.textContent='Optional'}
 parent.append(clear)
 }
 }else{
 if(k==='language')input.innerHTML='<option value="en">English</option><option value="vi">Tiếng Việt</option>'
 input.value=obj[k]||''
 if(input.tagName==='TEXTAREA')input.rows=k==='letter'?9:3
 input.oninput=()=>{obj[k]=input.value;if(k==='name')$('chooser').selectedOptions[0].textContent=input.value||'New guest'}
 }
 }
 }
 function render(){
 $('chooser').replaceChildren()
 for(const [id,guest] of Object.entries(w.guests))$('chooser').add(new Option(guest.name||'New guest',id,false,id===key))
 $('personal').replaceChildren();$('moments').replaceChildren()
 const person=w.guests[key]
 fields($('personal'),person,guestLabels)
 for(const m of person.memories){
 let el=document.createElement('fieldset');$('moments').append(el)
 fields(el,m,memoryLabels)
 let remove=document.createElement('button');remove.textContent='Remove memory'
 remove.onclick=()=>{person.memories.splice(person.memories.indexOf(m),1);el.remove()}
 el.append(remove)
 }
 }
 $('chooser').onchange=e=>{key=e.target.value;render()}
 $('addGuest').onclick=()=>{
 key='guest-'+Date.now();w.guests[key]={language:'en',memories:[],number:String(Object.keys(w.guests).length+1).padStart(3,'0')}
 render();$('personal').querySelector('input').focus()
 }
 $('more').onclick=()=>{w.guests[key].memories.push({});render();$('moments').lastChild.querySelector('input').focus()}
 fields($('eventFields'),w.event,eventLabels);render()
 $('backup').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify({...w,active:key})],{type:'application/json'}))
 download(url,'Vintage-private-draft.json');setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 $('restore').onchange=async e=>{
 try{
 const imported=JSON.parse(await e.target.files[0].text())
 if(!imported.event||!Object.hasOwn(imported.guests,imported.active)||!Object.values(imported.guests).every(v=>Array.isArray(v.memories)))throw Error()
 if(!confirm('Replace the editor contents? Save & preview will commit this backup.'))return
 w.event=imported.event;w.guests=imported.guests;key=imported.active
 $('eventFields').replaceChildren();fields($('eventFields'),w.event,eventLabels);render();note('Restored for review. Save to keep changes.')
 }catch{note('Choose a private JSON backup created by this editor.')}
 }
 $('apply').onclick=async()=>{
 const event=w.event
 try{new Intl.DateTimeFormat('en',{timeZone:event.zone})}catch{return note('Check the time zone in Graduation details.')}
 if(!(Date.parse(event.start)<Date.parse(event.end)))return note('Check ceremony dates. End must follow start.')
 if(!/^https:\/\//i.test(event.map)||!/^(mailto:|tel:|https:\/\/)/i.test(event.contact))return note('Check map and contact formats.')
 if(!w.guests[key].name?.trim())return note('Enter the selected guest’s name.')
 w.active=key
 try{await transaction(w)}catch{if(!confirm('Browser storage unavailable. Download a private backup and preview temporarily?'))return;$('backup').click()}
 draft=w;token=guestKey=key;g=w.event;r=w.guests[key];vi=r.language==='vi'
 try{reply=JSON.parse(localStorage.getItem('demo-'+key))||{}}catch{reply={}}
 document.documentElement.lang=r.language
 $('switch').textContent=t('Edit invitation','Chỉnh sửa')
 $('brand').textContent=t('Local preview','Xem thử')
 if(sound){playing=false;clearInterval(fadeTimer);clearInterval(melody);if(level)sound.close();else sound.pause();sound=level=null;muted=false}
 $('music').textContent=t('♫ Music','♫ Nhạc');$('mute').hidden=true
 d.close();cover();scrollTo(0,0)
 }
}
