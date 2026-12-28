(()=>{
const slot=document.querySelector('[data-room]')
slot.innerHTML=`<section class="sheet" aria-labelledby="headline">
<div class="sheet-top"><h3 id="headline">Бронирование</h3><small id="progress">01 / 02</small></div>
<form id="stay">
<div id="plan">
<div class="datebar">
<button type="button" id="checkin"><span>Заезд</span><strong>Выбрать дату</strong></button>
<svg><use href="#arrow"/></svg>
<button type="button" id="checkout"><span>Выезд</span><strong>Выбрать дату</strong></button>
</div>
<div class="calendar">
<div class="month"><button type="button" aria-label="Предыдущий месяц" id="earlier"><svg><use href="#arrow"/></svg></button><strong></strong><button type="button" aria-label="Следующий месяц" id="later"><svg><use href="#arrow"/></svg></button></div>
<div id="days"></div>
</div>
<div class="count"><span>Гости</span><div><button type="button" id="less" aria-label="Уменьшить число гостей">-</button><output id="guests">2</output><button type="button" id="plus" aria-label="Увеличить число гостей">+</button></div></div>
</div>
<fieldset id="contacts" hidden disabled>
<div class="trip-room"><img alt="" width="76" height="76"><div><strong></strong><small></small></div></div>
<div class="trip-grid">
<button type="button" class="edit"><span>Заезд<b id="arrival"></b></span><span>Выезд<b id="departure"></b></span><u>Изменить даты</u></button>
<label>Гости<select id="party"></select></label>
<label>Ваше имя<input spellcheck="false" id="guestName" autocomplete="given-name" placeholder="Имя" maxlength="80" required></label>
<label class="full">Номер телефона<input spellcheck="false" type="tel" id="phone" autocomplete="tel" placeholder="+7 (___) ___-__-__" maxlength="25" required></label>
<label class="full">Пожелания (необязательно)<textarea lang="ru" spellcheck="true" id="wishes" rows="2" maxlength="500" placeholder="Например, приедем с питомцем"></textarea></label>
</div>
<div class="bill"><div><span id="rate"></span><span id="subtotal"></span></div><div>Дополнительные сборы<span>0 ₸</span></div></div>
<label class="permission"><input type="checkbox" id="consent" required><span>Согласен сохранить демонстрационную заявку только в этом браузере. Используйте вымышленные данные.</span></label>
</fieldset>
<div id="sum" aria-live="polite"></div>
<p role="alert"></p>
<button type="submit" class="action" disabled><span>Продолжить</span><svg><use href="#arrow"/></svg></button>
</form><div class="sheet-foot"><small>Демо-режим</small><button id="history" type="button">Мои брони</button></div>
<section id="mine" hidden></section></section>`
const $=selector=>document.querySelector(selector)
const form=$('#stay'), guests=$('#guests'), error=$('#stay [role=alert]')
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Almaty'}).format(new Date())
let month=new Date(today.slice(0,7)+'-01T00:00Z')
let rooms=[], start='', end='', room, ready=false, page='plan'
const stamp=d=>d.toISOString().slice(0,10)
const local=d=>d.split('-').reverse().join('.')
const price=n=>n.toLocaleString('ru-RU')+' ₸'
const nights=()=> (Date.parse(end)-Date.parse(start))/86400000
let mine=[],busy=[],sending=false
async function refresh(){
 const r=await demoApi('/api/rooms')
 if(!r.ok)throw Error('Сервер бронирования недоступен')
 const data=await r.json()
 mine=data.mine
 busy=data.busy.filter(x=>x.cabin===room.id)
 ready=true
}
function available(a,b){
 return [1,2,3].some(u=>!busy.some(x=>x.unit===u&&x.arrival<b&&x.departure>a))
}
function animate(el,x=0,y=12){
 if(!reduced.matches)el.animate([{opacity:0,transform:'translate('+x+'px,'+y+'px)'},{opacity:1,transform:'translate(0,0)'}],{duration:530,easing:'cubic-bezier(.19,.76,.16,1)'})
}
function setPage(next,scroll=true){
 const panel=$('.sheet')
 const before=panel.offsetHeight
 const history=next==='mine'
 page=next
 error.textContent=''
 form.hidden=history
 $('#plan').hidden=next!=='plan'
 $('#contacts').hidden=$('#contacts').disabled=next!=='contacts'
 slot.classList.toggle('review',next==='contacts')
 if(next!=='mine')draw()
 $('#mine').hidden=!history
 $('#headline').textContent=history?'Мои брони':next==='contacts'?'Ваша поездка':'Бронирование'
 $('#progress').textContent=history?String(mine.length).padStart(2,'0'):next==='plan'?'01 / 02':'02 / 02'
 $('#history').textContent=history?'К календарю':'Мои брони'
 $('#stay .action span').textContent=next==='contacts'?'Сохранить демо-заявку':'Продолжить'
 const after=panel.offsetHeight
 const top=panel.getBoundingClientRect().top
 if(!reduced.matches){
  const easing='cubic-bezier(.22,.7,.2,1)'
  panel.animate([{height:before+'px'},{height:after+'px'}],{duration:500,easing})
  for(const part of [$('.sheet-top'),$('#'+next),$('#sum'),$('.sheet-foot'),$('.action')]){
   part.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],
     {duration:450,delay:80,fill:'backwards',easing})
  }
 }
 if(scroll&&(top<72||top>innerHeight*.42)){
  window.scrollTo({top:window.scrollY+top-88,behavior:reduced.matches?'instant':'smooth'})
 }
}
function showMine(saved=false){
 const list=$('#mine')
 list.replaceChildren()
 const message=document.createElement('p')
 message.className='fine'
 message.textContent=saved?'Заявка сохранена. Подтвердите её в админке этого браузера.':mine.length?'Заявки с этого устройства':'Заявок пока нет'
 list.append(message)
 for(const x of mine){
  const line=document.createElement('div')
  line.className='ticket'
  const name=document.createElement('h3')
  name.textContent=rooms.find(r=>r.id===x.cabin).name+(x.unit?' №'+x.unit:'')
  line.append(name,local(x.arrival)+' - '+local(x.departure)+' · '+price(x.total)+'\n'+({new:'На рассмотрении',confirmed:'Подтверждено',cancelled:'Отменено'})[x.status])
  list.append(line)
 }
 setPage('mine')
}
$('#history').onclick=async()=>{try{await refresh();page==='mine'?setPage('plan'):showMine()}catch{error.textContent='Нет связи с сервером'}}
function setGuests(n){
 guests.value=Math.max(1,Math.min(n,room.guests))
 $('#less').disabled=Number(guests.value)<=1
 $('#plus').disabled=Number(guests.value)>=room.guests
 animate(guests,0,5)
}
$('#less').onclick=()=>setGuests(Number(guests.value)-1)
$('#plus').onclick=()=>setGuests(Number(guests.value)+1)
function draw(){
 if(!room)return
 $('#earlier').disabled=stamp(month).slice(0,7)<=today.slice(0,7)
 $('.month strong').textContent=month.toLocaleDateString('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'})
 const days=$('#days')
 days.replaceChildren()
 for(const label of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']){
  const cell=document.createElement('span')
  cell.textContent=label
  days.append(cell)
 }
 const date=new Date(month)
 while(date.getUTCMonth()===month.getUTCMonth()){
  const d=stamp(date), btn=document.createElement('button')
  btn.type='button'
  btn.dataset.day=d
  btn.textContent=date.getUTCDate()
  if(date.getUTCDate()===1)btn.style.gridColumnStart=(date.getUTCDay()+6)%7+1
  btn.setAttribute('aria-label',local(d))
  btn.disabled=d<today||!(start&&!end&&d>start?available(start,d):available(d,stamp(new Date(+date+86400000))))
  if(d===start||d===end)btn.className='chosen'
  else if(start&&d>start&&d<end)btn.className='range'
  if(d===today)btn.classList.add('today')
  btn.onpointerenter=()=>{
   if(!start||end)return
   for(const day of days.querySelectorAll('button'))day.classList.toggle('previewed',!btn.disabled&&day.dataset.day>start&&day.dataset.day<d)
  }
  btn.onclick=()=>{
   error.textContent=''
   if(!start||end||d<=start){start=d;end=''}else end=d
   draw()
   animate(end?$('#checkout strong'):$('#checkin strong'))
   if(end)animate($('#sum'))
  }
  days.append(btn)
  date.setUTCDate(date.getUTCDate()+1)
 }
 $('#checkin strong').textContent=start?local(start):'Выбрать дату'
 $('#checkout strong').textContent=end?local(end):'Выбрать дату'
 $('#checkout').disabled=!start
 $('#checkout').classList.toggle('focused',!!start&&!end)
 $('#checkin').classList.toggle('focused',!start)
 const label=document.createElement('span'),total=document.createElement('strong')
 label.textContent=page==='contacts'?'Итого':end?'Ночей - '+nights():start?'Выберите дату выезда':'Выберите дату заезда'
 total.textContent=end?price(nights()*room.price):''
 $('#sum').replaceChildren(label,total)
 $('#stay .action').disabled=!end||!ready||sending||!available(start,end)
}
$('#days').onpointerleave=()=>document.querySelectorAll('.previewed').forEach(el=>el.classList.remove('previewed'))
$('#checkin').onclick=()=>{
 if(start)month=new Date(start.slice(0,7)+'-01T00:00Z')
 start=end=''
 draw()
}
$('#checkout').onclick=()=>{end='';draw()}
for(const [id,step] of [['#earlier',-1],['#later',1]])$(id).onclick=()=>{
 month.setUTCMonth(month.getUTCMonth()+step)
 draw()
 animate($('#days'),step*45,0)
 animate($('.month strong'),step*20,0)
}
$('.edit').onclick=()=>setPage('plan')
$('#party').onchange=e=>setGuests(Number(e.target.value))
const guestName=$('#guestName'),phone=$('#phone')
guestName.oninput=()=>guestName.setCustomValidity(guestName.value.trim()?'':'Укажите имя')
phone.oninput=()=>phone.setCustomValidity(/^\+?[0-9]{7,15}$/.test(phone.value.replace(/[ ()-]/g,''))?'':'Проверьте номер телефона')
form.onsubmit=async e=>{
 e.preventDefault()
 if(!end||!ready)return
 if(page==='plan'){
  $('.trip-room img').src=document.querySelector('.shell-landscape img')?.src || (document.body.classList.contains('summer') ? (room.id==='pine'?'assets/summer-outside.jpg':'assets/summer-meadow.jpg') : room.id==='pine'?'assets/af-outside.webp':'assets/dawn-wide.jpg')
  $('.trip-room strong').textContent=room.name
  $('.trip-room small').textContent='До '+room.guests+' гостей · '+room.area+' м² · '+price(room.price)+' за ночь'
  $('#party').replaceChildren(...Array.from({length:room.guests},(_,i)=>new Option((i+1)+(i?' гостя':' гость'),i+1)))
  $('#party').value=guests.value
  $('#arrival').textContent=local(start)
  $('#departure').textContent=local(end)
  const unit=new Intl.PluralRules('ru').select(nights())
  $('#rate').textContent=price(room.price)+' × '+nights()+' '+({one:'ночь',few:'ночи',many:'ночей'})[unit]
  $('#subtotal').textContent=price(room.price*nights())
  setPage('contacts')
  return
 }
 if(sending)return
 sending=true
 draw()
 try{
  const data={consent:$('#consent').checked,cabin:room.id,guestName:guestName.value.trim(),phone:phone.value.trim(),wishes:$('#wishes').value.trim(),arrival:start,departure:end,guests:Number(guests.value)}
  const res=await demoApi('/api/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!res.ok){
   const msg=(await res.json()).error
   await refresh()
   if(res.status===409){start=end='';setPage('plan')}
   error.textContent=msg
   return
  }
  form.reset();setGuests(room.guests);start=end=''
  await refresh().catch(()=>{})
  showMine(true)
 }catch{error.textContent='Проверьте связь и раздел «Мои брони» перед повторной отправкой.'}
 finally{sending=false;draw()}
}
async function init(){
 rooms=await (await fetch('cabins.json?v=0a6db4cc6527')).json()
 const params=new URLSearchParams(location.search)
 room=rooms.find(r=>r.id===slot.dataset.room)
 setGuests(room.guests)
 await refresh()
 const a=params.get('arrival'),b=params.get('departure')
 const valid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&stamp(new Date(d))===d
 if(params.get('house')===room.id&&valid(a)&&valid(b)&&b>a&&a>=today&&available(a,b)){
  setGuests(Number(params.get('guests'))||2)
  month=new Date(a.slice(0,7)+'-01T00:00Z')
  start=a;end=b
  history.replaceState(null,'',room.id+'.html#calculate')
 }
 draw()
}
async function syncAvailability(){
 if(!ready||sending||document.hidden)return
 const previous=JSON.stringify(busy),orders=JSON.stringify(mine)
 try{
  await refresh()
  if(page==='mine'){
   if(orders!==JSON.stringify(mine))showMine()
   return
  }
  if(previous===JSON.stringify(busy))return
  if(start&&!available(start,end||stamp(new Date(Date.parse(start)+86400000)))){
   start=end=''
   setPage('plan',false)
   error.textContent='Эти даты уже заняты. Выберите другие даты.'
  }else draw()
 }catch{}
}
watchDemo(syncAvailability)
document.addEventListener('visibilitychange',syncAvailability)
init().catch(()=>error.textContent='Не удалось загрузить календарь. Разрешите локальное хранение данных.')


})()
document.querySelector('#nav a[href="#calculate"]')?.addEventListener('click',()=>document.querySelector('#nav').close())
