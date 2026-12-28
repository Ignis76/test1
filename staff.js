const staffNote=(x,scope)=>state.notes?.[Crm.key(x,scope)]||''
const previewNote=(x,scope)=>staffNote(x,scope)?'<small class="memo">'+esc(staffNote(x,scope))+'</small>':''
const debt=x=>x.status==='confirmed'?x.total-netPaid(x):0
const confirmedTotal=a=>a.reduce((n,x)=>n+(x.status==='confirmed'?x.total:0),0)
function setupStaff(){
 for(const isGuest of [false,true]){
  const section=$(isGuest?'#guests':'#requests')
  const form=document.createElement('form')
  form.className='staff-filter'
  form.innerHTML=`
   <label>Поиск<input spellcheck="false" type="search" name="query" placeholder="Имя, телефон, заметка"></label>
   <label>Статус<select name="status"><option value="">Все статусы</option>${Object.entries(labels).filter(([k])=>!isGuest||k!=='block').map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')}</select></label>
   <label>Дом<select name="house"><option value="">Все дома</option><option value="pine">Все A-frame</option><option value="dawn">Все Shell House</option>${houseOptions()}</select></label>
   <label>Оплата<select name="pay"><option value="">Все варианты</option><option value="due">Есть долг</option><option value="part">Частичная</option><option value="full">Полная</option><option value="none">Без оплаты</option></select></label>
   <label>Заезд с<input type="date" name="start"></label><label>Заезд по<input type="date" name="end"></label>
   <label>Заметки<select name="memo"><option value="">Все</option><option value="yes">С заметкой</option><option value="no">Без заметки</option></select></label>
   ${isGuest?'<label>Брони гостя<select name="visits"><option value="">Любое число</option><option value="repeat">Две и больше</option><option value="one">Одна бронь</option><option value="zero">Нет броней</option></select></label>':'<label>Порядок<select name="sort"><option>Сначала новые</option><option value="arrival">По дате заезда</option><option value="total">По сумме ↓</option></select></label>'}
   <div><small></small><button type="reset">Сбросить фильтры</button></div>`
  section.querySelector('h1').after(form)
  form.onsubmit=e=>e.preventDefault()
  form.oninput=()=>staffList(isGuest)
  form.onreset=()=>queueMicrotask(()=>staffList(isGuest))
 }
}
function staffList(isGuest){
 const f=$(isGuest?'#guests form':'#requests form'),v=Object.fromEntries(new FormData(f))
 const q=v.query.trim().toLowerCase(),digits=q.replace(/\D/g,'')
 const groups=new Map()
 for(const x of state.orders){
  if(isGuest&&!x.phone)continue
  const id=isGuest?Crm.phone(x):x.code
  if(!groups.has(id))groups.set(id,[])
  groups.get(id).push(x)
 }
 const found=[...groups.values()].filter(a=>{
  const n=a.filter(x=>x.status==='confirmed').length
  if(v.visits&&!(v.visits==='repeat'?n>=2:v.visits==='one'?n===1:n===0))return false
  return a.some(x=>{
   const note=staffNote(x,isGuest?'guest':'order')
   if(v.memo&&(v.memo==='yes')!==!!note)return false
   if(q&&!(x.guestName+' '+x.phone+' '+note).toLowerCase().includes(q)&&!(digits&&/^[+\d ()-]+$/.test(q)&&Crm.phone(x).includes(digits)))return false
   if(v.status&&x.status!==v.status||v.house&&![x.cabin,x.cabin+x.unit].includes(v.house))return false
   if(v.start&&x.arrival<v.start||v.end&&x.arrival>v.end)return false
   if(!v.pay)return true
   if(x.status!=='confirmed')return false
   const paid=netPaid(x)
   return v.pay==='due'?paid<x.total:v.pay==='part'?paid>0&&paid<x.total:v.pay==='full'?paid===x.total:paid===0
  })
 })
 if(v.sort==='arrival')found.sort(([a],[b])=>a.arrival.localeCompare(b.arrival))
 if(v.sort==='total')found.sort(([a],[b])=>b.total-a.total)
 f.querySelector('small').textContent='Найдено '+found.length+' из '+groups.size
 $(isGuest?'#people':'#orders').innerHTML=found.map(a=>{
  const x=a[0],identity='<div><b>'+esc(x.guestName)+'</b><small>'+esc(x.phone)+'</small>'+previewNote(x,isGuest?'guest':'order')+'</div>'
  if(isGuest)return '<article>'+identity+'<div>Всего заявок: '+a.length+'<small>Брони на '+amount(confirmedTotal(a))+'</small></div><div>К оплате '+amount(a.reduce((n,o)=>n+debt(o),0))+'</div><button data-person="'+x.code+'">Карточка ↗</button></article>'
  return '<article>'+identity+'<div>'+title(x)+'<small>'+range(x)+'</small></div><div><b class="tag '+x.status+'">'+labels[x.status]+'</b> '+paymentTag(x)+'<small>'+(x.total?amount(x.total)+(x.status==='confirmed'&&debt(x)>0?' · остаток '+amount(debt(x)):''):'')+'</small><small>'+new Date(x.created).toLocaleString('ru')+'</small></div><button data-id="'+x.code+'">Открыть ↗</button></article>'
 }).join('')||'<p>'+(v.start&&v.end&&v.start>v.end?'Проверьте диапазон дат':groups.size?'Нет совпадений. Измените фильтры.':isGuest?'Гостей пока нет':'Заявок пока нет')+'</p>'
}
function showPerson(x){
 const a=state.orders.filter(o=>Crm.phone(o)===Crm.phone(x))
 modal('<small>Карточка гостя</small><h2>'+esc(x.guestName)+'</h2><p>'+esc(x.phone)+'</p><b>Все брони на '+amount(confirmedTotal(a))+'</b>')
 memoEditor(x,'guest')
 $('#detail').insertAdjacentHTML('beforeend','<h2>Все заявки</h2>'+a.map(o=>'<button class="history-item" data-id="'+o.code+'">'+title(o)+' · '+labels[o.status]+' '+paymentTag(o)+' ↗<br>'+range(o)+' · '+amount(o.total)+'</button>').join(''))
}
function memoEditor(x,scope){
 const guest=scope==='guest',before=staffNote(x,scope)
 const wrap=document.createElement('div')
 wrap.className='memo-editor'
 wrap.innerHTML='<label>Заметка персонала '+(guest?'о госте':'к заявке')+'<textarea lang="ru" spellcheck="true" rows="3" maxlength="1000" placeholder="'+(guest?'Предпочтения гостя':'Что учесть при заезде')+'"></textarea></label><button class="primary" disabled>Сохранить заметку</button>'
 const input=wrap.querySelector('textarea'),save=wrap.querySelector('button')
 input.value=before
 input.oninput=()=>{
  save.disabled=input.value.trim()===before
  save.textContent=input.value.trim()?'Сохранить заметку':'Удалить заметку'
 }
 save.onclick=()=>update('note',{scope,code:x.code,text:input.value,before})
 $('#detail').append(wrap)
}
function staffDetails(x){
 if(x.phone)$('#detail').insertAdjacentHTML('beforeend','<button class="link" data-person="'+x.code+'">Карточка гостя ↗</button>'+previewNote(x,'guest'))
 memoEditor(x,'order')
 if(state.entries.some(e=>e.booking===x.code)){
  $('#detail').insertAdjacentHTML('beforeend','<small>Удаление недоступно, есть финансовые операции.</small>')
  return
 }
 const del=document.createElement('button')
 del.className='remove-order'
 del.textContent=x.phone?'Удалить заявку':'Удалить закрытие'
 del.onclick=()=>{
  const last=x.phone&&!state.orders.some(o=>o.code!==x.code&&Crm.phone(o)===Crm.phone(x))
  if(confirm(del.textContent+' навсегда? '+title(x)+', '+range(x)+'.'+(active(x)?' Даты освободятся.':'')+(last?' Последняя заявка гостя. Его карточка и заметка также удалятся.':'')))update('delete',{code:x.code,status:x.status})
 }
 $('#detail').append(del)
}
