const $=id=>document.getElementById(id), main=$('main'), tools=$('tools')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
let token=location.hash.slice(1)||(!API?'mia':'')
window.addEventListener('hashchange',()=>location.reload())
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let g,r,vi,reply={},session='',sound,muted=false
const t=(en,vn)=>vi?vn:en
const nameOf=()=>esc(r.nickname||r.name)
const btn=(id,title,style='')=>`<button id="${id}" class="${style}">${title}</button>`
const img=(src,alt,cls='')=>`<img loading="${cls==='portrait'?'eager':'lazy'}" decoding="async" fetchpriority="${cls==='portrait'?'high':'auto'}" class="${cls}" src="${esc(src||'sea.svg')}" alt="${esc(alt)}">`
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&!e.target.src.endsWith('sea.svg'))e.target.src='sea.svg'},true)
// Fetch the envelope while the private invitation request is in flight.
const background=new Image()
background.fetchPriority='high'
background.src='vintage.jpg'
let portraits=[],fitObserver,storyObserver
function preparePhotos(){
 portraits=[...new Set([r.photo,g.portrait].filter(Boolean))].map(url=>{
  const image=new Image()
  image.fetchPriority='high'
  image.decoding='async'
  image.src=url
  image.decode?.().catch(()=>{})
  return image
 })
}
function addStars(){
 if($('sky').childElementCount)return
 const fragment=document.createDocumentFragment()
 const total=matchMedia('(max-width: 640px)').matches?56:165
 for(let i=0;i<total;i++){
 let star=document.createElement(i%13?'i':'b'),size=Math.random()*2+.6
 if(i%13===0)star.textContent='✦'
 star.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*100}%;width:${size}px;height:${size}px;font-size:${size*6}px;animation-delay:-${Math.random()*5}s`
 fragment.append(star)
 }
 $('sky').append(fragment)
}
async function call(action,data={}){
 const res=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,session,...data})})
 if(!res.ok)throw Error('Please check your invitation or try again. / Vui lòng thử lại.')
 return res.json()
}
async function init(){
 try{
 if(API){
 const result=await call('open')
 if(result.verify){
 main.innerHTML=`<section class="center"><h2>Private invitation</h2><p>Thư mời riêng tư</p><form><input type="email" placeholder="Email" aria-label="Email" required><button>Send code · Gửi mã</button></form><p role="status"></p></section>`
 let form=main.querySelector('form'),email
 form.onsubmit=async e=>{
 e.preventDefault()
 try{
 if(!email){let address=form.elements[0].value;await call('send',{email:address});email=address;form.innerHTML='<input required aria-label="Code" placeholder="Code · Mã" autocomplete="one-time-code"><button>Verify · Xác nhận</button>'}
 else{session=(await call('verify',{email,code:form.elements[0].value})).session;await init()}
 }catch(err){main.querySelector('[role=status]').textContent=err.message}
 }
 return
 }
 g=result.event;r=result.guest;reply=result.reply||{}
 }else{
 await loadDraft();g=draft.event;r=draft.guests[guestKey]
 try{reply=JSON.parse(localStorage.getItem('demo-'+token))||{}}catch{}
 }
 vi=r.language==='vi';document.documentElement.lang=vi?'vi':'en'
 $('brand').textContent=API?t('Class of ','Khóa ')+g.classYear:t('Local preview','Xem thử')
 tools.innerHTML=(!API?btn('switch',vi?'Chỉnh sửa':'Edit invitation'):'')+btn('music',t('♫ Music','♫ Nhạc'))+'<button id="mute" hidden>Mute</button>'
 if(!API)$('switch').onclick=openEditor
 $('music').onclick=music;$('mute').onclick=()=>{muted=!muted;fade();$('mute').textContent=muted?t('Unmute','Bật tiếng'):t('Mute','Tắt tiếng')}
 cover()
 armMusic()
 }catch(err){main.innerHTML='<section class="center"><h3>Invitation unavailable · Không thể mở thư</h3><p>Please check your link or contact the graduate.</p></section>'}
}
// Vintage stationery. Cover layers share the same aspect ratio and photo.
function cover(){
 if(!sound)disarm()
 storyObserver?.disconnect()
 fitObserver?.disconnect()
 preparePhotos()
 document.body.classList.remove('reading')
 main.innerHTML=`<section class="center cover">
 <div class="rule label">${t('Especially for','Thân gửi')}</div><h1>${nameOf()}</h1>
 <div class="inside" aria-hidden="true"></div>
 <div class="insert" aria-hidden="true"><small>✦</small><br>${t('A Day to Remember','Một ngày đáng nhớ')}</div>
 <div class="flap" aria-hidden="true"></div>
 <button class="seal" aria-label="${t('Open seal','Mở thư')}"></button>
 <blockquote>${t('Every milestone has a story,<br>and you are part of mine.','Mỗi cột mốc đều có một câu chuyện,<br>và bạn là một phần trong câu chuyện của tôi.')}</blockquote>
 ${btn('open',t('Open Your Invitation','Mở thiệp mời'),'primary')}</section>`
 const heading=main.querySelector('h1')
 function fit(){
 if(!heading.isConnected)return
 heading.style.fontSize=''
 while(heading.scrollWidth>heading.clientWidth && parseFloat(getComputedStyle(heading).fontSize)>24)heading.style.fontSize=(parseFloat(getComputedStyle(heading).fontSize)-2)+'px'
 }
 if(window.ResizeObserver){
  fitObserver=new ResizeObserver(fit)
  fitObserver.observe(main.firstElementChild)
 }else fit()
 document.fonts.ready.then(fit)
 let opening=false
 $('open').onclick=main.querySelector('.seal').onclick=()=>{
 if(opening)return;opening=true;main.firstElementChild.classList.add('opening')
 fitObserver?.disconnect()
 addStars()
 setTimeout(story,reduced?0:1300)
 }
}
const fmt=(date,options)=>new Intl.DateTimeFormat(vi?'vi-VN':'en-GB',{timeZone:g.zone,...options}).format(new Date(date))
const dateText=()=>fmt(g.start,{dateStyle:'full'})
const time=d=>fmt(d,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
let timer
function story(){
 document.body.classList.add('reading')
 const n=nameOf(),mem=r.memories||[],responses=vi?['Mình sẽ đến!','Mình sẽ cố gắng đến.','Tiếc quá, mình không đến được.']:["I’ll be there!","I’ll try my best to come.","Unfortunately, I can’t make it."]
 const fields=[[t('Date','Ngày'),dateText()],[t('Ceremony','Buổi lễ'),time(g.start)+' – '+time(g.end)+' · '+g.zone],[t('Arrive by','Có mặt lúc'),g.arrival],[t('Venue','Địa điểm'),g.venue+' · '+g.address],[t('Meet for photos','Điểm hẹn chụp ảnh'),g.meet],[t('Dress code','Trang phục'),g.dress],[t('Guest notes','Lưu ý'),g.instructions]]
 main.innerHTML=`<nav>${btn('detailsLink',t('Ceremony','Buổi lễ'))}${btn('replyLink','RSVP')}</nav>
 <section class="reveal"><div class="split">${img(g.portrait,g.graduate,'portrait')}<div>
 <small>${t('Class of','Khóa')} ${esc(g.classYear)}</small><h2 tabindex="-1" id="first">${esc(g.graduate)}</h2>
 <h3>${esc(g.school)}</h3>${esc(g.faculty)}<br>${esc(g.degree)}<p>${esc(r.greeting)}</p>↓</div></div></section>
 <section class="paper"><div class="split"><div><small>${esc(r.relationship)}</small><h2>${n}</h2><h3>${t('You’re part of my journey','Một phần trong hành trình của mình')}</h3><p>${esc(r.why)}</p></div>${img(r.photo,r.name,'portrait')}</div></section>
 ${mem.length?`<section class="paper"><small>✦ &nbsp; ${esc(g.initials)} &amp; ${n} &nbsp; ✦</small><h2>${t('Our Memory Book','Album kỷ niệm')}</h2><div class="gallery">${mem.map((m,i)=>`<button class="polaroid" data-i="${i}">${img(m.photo,m.caption)}<span>${esc(m.caption)}</span><small>${esc(m.date)}</small></button>`).join('')}</div></section>`:''}
 <section><article class="letter"><small>✦</small><h2>${t('A Letter From Me','Lá thư gửi riêng')}</h2>${btn('read',t('Read My Letter','Đọc thư'))}
 <div id="letter" tabindex="-1" hidden><span class="script">${t('Dear ','Thân gửi ')}${n},</span><p class="prose">${esc(r.letter)}</p><span class="script">${t('With heartfelt gratitude,','Thương mến,')}<br>${esc(g.graduate)}</span>${r.voice?`<audio style="max-width:100%" controls preload="none" src="${esc(r.voice)}"></audio>`:''}</div></article></section>
 <section id="details" tabindex="-1">${g.logo?`<img width="84" src="${esc(g.logo)}" alt="${esc(g.school)}">`:'✦'}<h2>${t('Graduation Ceremony','Lễ tốt nghiệp')}</h2><h3>${esc(g.school)}</h3>${esc(g.graduate)} · ${esc(g.degree)}
 <div id="clock"></div><dl>${fields.filter(f=>f[1]).map(([k,v])=>`<dt>◇ &nbsp; ${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
 <div class="row"><a target="_blank" rel="noreferrer" href="${esc(g.map)}">↗ Google Maps</a>${btn('ics',t('Add to Calendar','Thêm vào lịch'),'primary')}<a id="google" target="_blank" rel="noreferrer">Google Calendar</a><a href="${esc(g.contact)}">${t('Contact me','Liên hệ')}</a></div></section>
 <section class="paper" id="rsvp" tabindex="-1"><h2>${t('Will you join me?','Bạn sẽ đến chứ?')}</h2>
 ${!API?t('Demo only · Responses stay in this browser.','Bản mẫu · Chỉ lưu trên trình duyệt này.'):''}
 <form id="form">${responses.map((v,i)=>`<label class="choice"><input type="radio" required name="answer" value="${i}" ${reply.answer===i?'checked':''}>${v}</label>`).join('')}
 <label>${t('A private wish or note (optional)','Lời chúc riêng (không bắt buộc)')}<textarea rows="4" maxlength="2000" name="wish">${esc(reply.wish)}</textarea></label>
 <button id="save">${reply.answer==null?t('Send RSVP','Xác nhận'):t('Update RSVP','Cập nhật')}</button><p role="status" id="status"></p></form></section>
 <section><small>✦</small><h2>${t('One more thing…','Còn một điều nữa…')}</h2>
 ${r.secret?`<div class="ticket">${esc(r.secret)}<canvas width="800" height="320" id="scratch"></canvas></div>${btn('reveal',t('Reveal message','Xem lời nhắn'))}`:''}
 <div class="ticket"><small style="color:#79542b">${t('Graduation keepsake','Vé kỷ niệm')} · ${esc(g.classYear)}</small><h3>${n}</h3>${esc(dateText())}<br>${esc(g.venue)}</div>${btn('ticket',t('Download my ticket','Tải vé kỷ niệm'),'primary')}</section>
 <section class="center"><small>✧ &nbsp; ✦ &nbsp; ✧</small><h2>${t('Thank you, ','Cảm ơn ')}${n}</h2><blockquote class="narrow">${esc(r.closing)}</blockquote><span class="script">${esc(g.graduate)}</span><p>${btn('again',t('Revisit invitation','Xem lại thiệp'))}</p></section>`
 window.scrollTo(0,0);$('first').focus({preventScroll:true})
 for(const [button,id] of [['detailsLink','details'],['replyLink','rsvp']])$(button).onclick=()=>{$(id).focus({preventScroll:true});$(id).scrollIntoView({behavior:reduced?'instant':'smooth'})}
 $('again').onclick=()=>{clearInterval(timer);cover();scrollTo(0,0);$('open').focus({preventScroll:true});fade()}
 $('read').onclick=()=>{$('read').hidden=true;$('letter').hidden=false;$('letter').className='reveal';$('letter').focus()}
 const voice=main.querySelector('audio');if(voice)voice.onplay=voice.onpause=()=>fade()
 let index=0,x=0
 function view(i){
 index=(i+mem.length)%mem.length
 let m=mem[index],d=$('zoom')
 d.querySelector('div').innerHTML=img(m.photo,m.caption)+`<h3>${esc(m.caption)}</h3><p>${esc(m.story)}</p>${btn('prev','←')+btn('next','→')}`
 $('prev').onclick=()=>view(index-1);$('next').onclick=()=>view(index+1)
 $('prev').ariaLabel=t('Previous','Trước');$('next').ariaLabel=t('Next','Tiếp')
 if(!d.open)d.showModal()
 d.onkeydown=e=>{if(e.key==='ArrowRight')view(index+1);if(e.key==='ArrowLeft')view(index-1)}
 d.ontouchstart=e=>x=e.touches[0].clientX;d.ontouchend=e=>{let dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>50)view(index-Math.sign(dx))}
 }
 document.querySelectorAll('.polaroid').forEach(b=>b.onclick=()=>view(+b.dataset.i))
 if(!reduced&&window.IntersectionObserver){
 storyObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('reveal');storyObserver.unobserve(e.target)}}),{rootMargin:'90px 0px'})
 main.querySelectorAll('section:not(:first-of-type),.polaroid').forEach(el=>storyObserver.observe(el))
 }
 extras()
}

function download(href,file){
 let a=document.createElement('a');a.href=href;a.download=file;a.click()
}
function extras(){
 function count(){
 const s=Math.floor((Date.parse(g.start)-Date.now())/1000)
 $('clock').textContent=s>0?[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map((n,i)=>String(n).padStart(2,'0')+' '+(vi?['ngày','giờ','phút','giây']:['d','h','m','s'])[i]).join('  ·  '):Date.now()<Date.parse(g.end)?t('Happening now','Đang diễn ra'):t('Thank you for celebrating!','Cảm ơn bạn đã chung vui!')
 }
 count();timer=setInterval(count,1000)
 const stamp=d=>new Date(d).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 const start=stamp(g.start),end=stamp(g.end),title=g.graduate+' · '+t('Graduation','Lễ tốt nghiệp'),place=g.venue+', '+g.address
 $('google').href='https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:title,dates:start+'/'+end,location:place,details:g.map})
 $('ics').onclick=()=>{
 const quote=s=>s.replace(/[\\,;]/g,c=>'\\'+c).replace(/\r?\n/g,'\\n')
 const file=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Midnight Letter//EN','BEGIN:VEVENT','UID:'+start+'@'+(location.hostname||'example.org'),'DTSTAMP:'+stamp(Date.now()),'DTSTART:'+start,'DTEND:'+end,'SUMMARY:'+quote(title),'LOCATION:'+quote(place),'DESCRIPTION:'+quote(g.map),'END:VEVENT','END:VCALENDAR',''].join('\r\n')
 download('data:text/calendar;charset=utf-8,'+encodeURIComponent(file),'graduation.ics')
 }
 $('form').onsubmit=async e=>{
 e.preventDefault();$('save').disabled=true
 let data=new FormData(e.target),answer=Number(data.get('answer')),wish=data.get('wish')
 try{
 if(API)await call('rsvp',{answer,wish})
 else localStorage.setItem('demo-'+token,JSON.stringify({answer,wish}))
 $('status').textContent=(r.nickname||r.name)+', '+(vi?['hẹn gặp bạn hôm ấy nhé!','hy vọng bạn đến được!','cảm ơn bạn đã luôn đồng hành!']:['thank you for joining me. I look forward to celebrating together.','I hope we get to celebrate together!','I’ll miss you. Thank you for being part of my journey.'])[answer]
 $('save').textContent=t('Update RSVP','Cập nhật')
 if(!answer&&!reduced)for(let i=0;i<52;i++){
 const f=document.createElement('i');f.style.cssText=`position:fixed;pointer-events:none;top:-10px;left:${Math.random()*100}%;width:6px;height:12px;background:#ce9f48;z-index:9`
 document.body.append(f);f.animate([{transform:'translateY(0)'},{transform:'translate(55px,105vh) rotate(520deg)',opacity:.15}],1300+Math.random()*1300).onfinish=()=>f.remove()
 }
 }catch{$('status').textContent=t('Not saved. Check your connection or browser storage and try again.','Chưa lưu được. Vui lòng kiểm tra kết nối và thử lại.')}
 finally{$('save').disabled=false}
 }
 if(r.secret){
 const c=$('scratch'),ctx=c.getContext('2d')
 ctx.fillStyle='#d4b478';ctx.fillRect(0,0,800,320);ctx.fillStyle='#0b1d3a';ctx.font='italic 44px Georgia';ctx.textAlign='center';ctx.fillText(t('✧ Scratch here ✧','✧ Cào nhẹ ở đây ✧'),400,174)
 ctx.globalCompositeOperation='destination-out'
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);c.onpointermove(e)}
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){ctx.beginPath();ctx.arc(e.offsetX*800/c.clientWidth,e.offsetY*320/c.clientHeight,48,0,Math.PI*2);ctx.fill()}}
 $('reveal').onclick=()=>{c.remove();$('reveal').hidden=true}
 }
 $('ticket').onclick=()=>{
 let c=document.createElement('canvas');c.width=1300;c.height=820
 let a=c.getContext('2d');a.fillStyle='#0b1d3a';a.fillRect(0,0,1300,820);a.strokeStyle='#d4b478';a.lineWidth=3
 for(let k of [32,44])a.strokeRect(k,k,1300-2*k,820-2*k)
 a.textAlign='center'
 ;[t('G R A D U A T I O N','L Ễ   T Ố T   N G H I Ệ P')+'   ·   '+g.classYear,'✦',r.nickname||r.name,title,dateText()+'   ·   '+time(g.start),g.venue,t('Commemorative ticket · Not valid for entry','Vé kỷ niệm · Không dùng để vào cửa')+'   № '+(r.number||'001')].forEach((s,i)=>{
 a.font=[38,54,105,50,39,39,28][i]+'px Georgia';a.fillStyle=i===2?'#fff8ed':'#e5c58e';a.fillText(s,650,[125,222,356,455,560,622,735][i],1150)})
 download(c.toDataURL(),'keepsake.png')
 }
}
// Original, gently decaying arpeggios.
let melody,playing=false,level,stepper,fadeTimer
function fade(){
 if(!sound)return
 if(!level)sound.muted=muted
 let v=playing&&!muted?(main.querySelector('audio')?.paused === false ? .045 : .38):0
 if(level)level.gain.setTargetAtTime(v,sound.currentTime,.12)
 else{
  clearInterval(fadeTimer)
  let ticks=0
  fadeTimer=setInterval(()=>{
   sound.volume+=(v-sound.volume)*.25
   // Some mobile browsers let only the device buttons control volume.
   if(Math.abs(v-sound.volume)<.005||++ticks>=16){
    clearInterval(fadeTimer)
    if(!playing)sound.pause()
    sound.volume=v
   }
  },40)
 }
}
function buildSound(){
 if(!sound){
 if(g.music){sound=new Audio(g.music);sound.loop=true;sound.volume=.01;sound.playsInline=true}
 else{sound=new (window.AudioContext||window.webkitAudioContext)();level=sound.createGain();level.gain.value=0;level.connect(sound.destination)
 let i=0
 stepper=()=>{if(!playing)return
 const f=[261,392,493,587,220,330,392,523,175,261,330,440,196,294,392,493][i++%16]
 for(const h of [1,2,3]){
 const o=sound.createOscillator(),a=sound.createGain(),now=sound.currentTime
 o.frequency.value=f*h;a.gain.setValueAtTime(0,now);a.gain.linearRampToValueAtTime(.22/h**2,now+.025);a.gain.exponentialRampToValueAtTime(.0001,now+3)
 o.connect(a).connect(level);o.start();o.stop(now+3)}
 };melody=setInterval(stepper,590)}
 }
}

// Autoplay may reject for HTML audio or remain suspended for Web Audio.
// Keep the gesture listener until playback succeeds or a manual control takes over.
const gestures=['pointerdown','touchend','keydown','click']
let attempt=0
function disarm(){
 for(const type of gestures)document.removeEventListener(type,firstGesture,true)
}
function firstGesture(e){
 if(!e.isTrusted||e.target.closest?.('#tools, #editor, audio')||e.repeat)return
 if(e.type==='pointerdown'&&e.pointerType!=='mouse')return
 if(e.type==='keydown'&&(e.ctrlKey||e.altKey||e.metaKey))return
 if(!playing)startSound()
}
function armMusic(){
 for(const type of gestures)document.addEventListener(type,firstGesture,{capture:true,passive:true})
 startSound()
}
function renderSound(){
 $('music').textContent=playing?t('Ⅱ Pause','Ⅱ Dừng'):t('♫ Music','♫ Nhạc')
 $('mute').hidden=!playing
 $('mute').textContent=muted?t('Unmute','Bật tiếng'):t('Mute','Tắt tiếng')
}
async function startSound(){
 const id=++attempt
 try{
  buildSound()
  clearInterval(fadeTimer)
  if(level)await sound.resume()
  else await sound.play()
  if(id!==attempt||!sound)return
  if(level&&sound.state!=='running')return
  playing=true
  disarm()
  if(level)stepper()
  fade()
  renderSound()
 }catch(err){
  if(id!==attempt)return
  playing=false
  renderSound()
  if(err.name!=='NotAllowedError'&&err.name!=='AbortError'){
   disarm()
   $('music').textContent=t('Retry music','Thử lại nhạc')
  }
 }
}
function music(){
 if(!playing){armMusic();return}
 ++attempt
 disarm()
 playing=false
 fade()
 renderSound()
}
init()
