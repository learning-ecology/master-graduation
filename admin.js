const desk=document.getElementById('desk'),msg=document.getElementById('msg')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const link=x=>new URL('index.html#'+x.token,location.href).href
let session='',guests=[],eventData
const labels=['Attending','Maybe','Declined','Pending']
function answerIndex(x){return x.replies?.answer??3}
async function request(action,payload={}){
 const res=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session,action,...payload})})
 if(!res.ok)throw Error()
 return res.json()
}
window.addEventListener('unhandledrejection',()=>msg.textContent='Request failed. Check settings or sign in again if your session expired. Changes may be unsaved.')
if(!API){
 desk.innerHTML='<p>Fictional preview · Connect the private backend to manage real guests.</p><a href="index.html#mia">Mia · English</a><a href="index.html#linh">Linh · Vietnamese</a>'
}else{
 desk.innerHTML='<form><label>Email<input type="email" required></label><label>Password<input type="password" required></label><button>Sign in</button></form>'
 desk.firstChild.onsubmit=async e=>{
 e.preventDefault()
 session=(await request('login',{email:e.target.elements[0].value,password:e.target.elements[1].value})).session
 await list()
 }
}
async function list(){
 const data=await request('admin.list')
 guests=data.guests;eventData=data.event
 msg.textContent=eventData?'':'Set up your ceremony first. The defaults are fictional.'
 desk.innerHTML=`<button id="eventEdit">Ceremony</button><button id="newGuest">Add guest</button><button id="csv">Export CSV</button><button id="refresh">Refresh</button><button onclick="location.reload()">Sign out</button>
 <p>${guests.length} invitations · ${labels.map((l,i)=>guests.filter(x=>answerIndex(x)===i).length+' '+l).join(' · ')}</p>`+
 guests.map((x,i)=>`<article><h3>${esc(x.data.name)}</h3>${esc(x.data.relationship)} · ${x.email?'Verified':'Unlisted'} · ${labels[answerIndex(x)]}
 <p>${esc(x.replies?.wish)}</p><button data-edit="${i}">Edit</button><a href="${link(x)}" target="_blank" rel="noreferrer">View</a><button data-copy="${i}">Copy link</button><button data-reset="${i}">Replace link</button></article>`).join('')
 desk.querySelector('#eventEdit').onclick=()=>edit(true)
 desk.querySelector('#newGuest').onclick=()=>edit(false)
 desk.querySelector('#refresh').onclick=list
 desk.querySelector('#csv').onclick=()=>{
 let rows=[['Guest','Relationship','RSVP','Wish','Updated'],...guests.map(x=>[x.data.name,x.data.relationship,labels[answerIndex(x)],x.replies?.wish,x.replies?.updated])]
 let a=document.createElement('a')
 a.href='data:text/csv;charset=utf-8,'+encodeURIComponent('\ufeff'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^([\s=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n'))
 a.download='guest-list.csv';a.click()
 }
 desk.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(false,guests[b.dataset.edit]))
 desk.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(link(guests[b.dataset.copy]));b.textContent='Copied'})
 desk.querySelectorAll('[data-reset]').forEach(b=>b.onclick=async()=>{if(confirm('Stop the old link working and generate a new one?')){await request('admin.rotate',{id:guests[b.dataset.reset].id});list()}})
}
function fields(obj){
 return Object.entries(obj).filter(([k])=>k!=='memories').map(([k,v])=>{
 const media=['logo','portrait','photo','voice','music'].includes(k)
 return `<label>${esc(k)}${['letter','story','why','closing','greeting','secret','instructions'].includes(k)?`<textarea name="${k}">${esc(v)}</textarea>`:`<input name="${k}" value="${esc(v)}" ${['name','graduate','start','end','zone'].includes(k)?'required':''}>`}</label>${media?`<input type="file" aria-label="Upload ${k}" accept="${['music','voice'].includes(k)?'audio/mpeg,audio/mp4':'image/jpeg,image/png,image/webp'}">`:''}`
 }).join('')
}
function edit(shared,x){
 msg.textContent=shared?'Use ISO dates with time offsets. Map must use https. Contact accepts mailto, tel or https.':'Leave email empty for an unlisted link. For a verified invitation, enter the guest email. Language is en or vi.'
 const data=shared?(eventData||example):(x?.data||{...Object.fromEntries(Object.keys(friends.mia).map(k=>[k,''])),language:'en',number:String(guests.length+1).padStart(3,'0'),memories:[]})
 desk.innerHTML=`<form>${shared?'':`<label>Verification email<input id="email" type="email" value="${esc(x?.email)}"></label>`}<div>${fields(data)}</div><section style="padding:0"></section>${shared?'':'<button type="button" id="add">+ Memory</button>'}<button class="primary">Save</button><button id="back" type="button">Cancel</button></form>`
 const form=desk.firstChild
 function memory(m){
 let block=document.createElement('fieldset')
 block.innerHTML=fields(m)+'<button type="button">Remove memory</button>'
 block.lastChild.onclick=()=>block.remove()
 form.querySelector('section').append(block)
 }
 if(!shared){data.memories.forEach(memory);form.querySelector('#add').onclick=()=>memory({date:'',photo:'',caption:'',story:''})}
 form.querySelector('#back').onclick=list
 form.onchange=async e=>{
 let f=e.target.files?.[0];if(!f)return
 if(f.size>5242880){msg.textContent='Choose a file under 5 MB.';e.target.value='';return}
 const target=e.target.previousElementSibling.firstElementChild
 form.inert=true;msg.textContent='Uploading…'
 try{
 // Resize photographs once, before sending them to private storage.
 if(['portrait','photo'].includes(target.name))f=await smallerPhoto(f,target.closest('fieldset')?1600:1100)
 const bytes=new Uint8Array(await f.arrayBuffer())
 let binary=''
 for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
 target.value=(await request('admin.upload',{bytes:btoa(binary),type:f.type})).path
 msg.textContent='Uploaded. Save to apply.'
 }finally{form.inert=false}
 }
 function read(node){return Object.fromEntries([...node.querySelectorAll('[name]')].map(i=>[i.name,i.value.trim()]))}
 form.onsubmit=async e=>{
 e.preventDefault()
 let obj=read(form.querySelector('div'))
 if(shared){
 try{new Intl.DateTimeFormat('en',{timeZone:obj.zone})}catch{msg.textContent='Invalid time zone';return}
 if(!(Date.parse(obj.start)<Date.parse(obj.end))||!/^https:\/\//.test(obj.map)||!/^(mailto:|tel:|https:\/\/)/.test(obj.contact)){msg.textContent='Check dates, map and contact.';return}
 }else obj.memories=[...form.querySelectorAll('fieldset')].map(read)
 form.inert=true
 try{await request(shared?'admin.event':'admin.save',{data:obj,id:x?.id,email:form.querySelector('#email')?.value});await list()}finally{form.inert=false}
 }
 scrollTo(0,0)
}

// Preserve logos, audio and small originals. Keep the original on codec failure.
async function smallerPhoto(file,limit){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<170000)return file
 const url=URL.createObjectURL(file)
 try{
  const image=new Image()
  image.src=url
  await image.decode()
  const ratio=Math.min(1,limit/Math.max(image.naturalWidth,image.naturalHeight))
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio))
  canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio))
  const context=canvas.getContext('2d')
  context.imageSmoothingQuality='high'
  context.drawImage(image,0,0,canvas.width,canvas.height)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.86))
  return blob&&blob.size<file.size?blob:file
 }catch{return file}
 finally{URL.revokeObjectURL(url)}
}
