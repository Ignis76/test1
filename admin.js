const $=s=>document.querySelector(s), dlg=$('dialog'), tabs=[...document.querySelectorAll('nav button')]
const types={dawn:'Shell House',pine:'A-frame'},labels={new:'Новая',confirmed:'Подтверждена',cancelled:'Отменена',block:'Закрыто вручную'}
const units=[1,2,3],esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10)
const fmt=d=>d.split('-').reverse().join('.'),amount=n=>n.toLocaleString('ru-RU')+' ₸'
let state,first,timer
function notice(text){
 const o=$('output');(dlg.open?dlg:document.body).append(o);o.textContent=text;o.hidden=false
 clearTimeout(timer);timer=setTimeout(()=>o.hidden=true,4000)
}
async function api(path,data){
 const r=await demoApi('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 const j=await r.json()
 if(!r.ok)throw Error(j.error)
 return j
}
async function refresh(force=false){
 try{
 const s=await api('admin')
 if(!force&&JSON.stringify(s)===JSON.stringify(state))return
 if(!state||force){
 const f=$('#settings')
 f.theme.value=s.settings.theme;f.banner.value=s.settings.banner;f.visible.checked=s.settings.visible;loadDesign(s.settings)
 }
 state=s;first??=monday(s.today)
 $('main').hidden=$('#exit').hidden=false
 render()
 }catch(e){notice(e.message)}
}
$('#exit').onclick=async()=>{
 if(!confirm('Очистить заявки, финансы, фото и настройки демонстрации в этом браузере?'))return
 try{
  await Promise.all(['winter','summer'].flatMap(s=>Object.keys(Albums.labels).map(k=>Albums.save(s+'-'+k,null))))
  localStorage.removeItem(demoKey);location.reload()
 }catch{notice('Не удалось очистить фотографии')}
}
watchDemo(()=>refresh())
const active=x=>['confirmed','block'].includes(x.status)
const hit=(c,u,d)=>state.orders.find(x=>active(x)&&x.cabin===c&&x.unit===u&&x.arrival<=d&&x.departure>d)
const title=x=>types[x.cabin]+(x.unit?' №'+x.unit:'')
const range=x=>fmt(x.arrival)+' - '+fmt(x.departure)
function render(){
 const all=state.orders,count=s=>all.filter(x=>x.status===s).length
 const busy=all.filter(x=>active(x)&&x.arrival<=state.today&&state.today<x.departure)
 tabs[1].querySelector('span').textContent='Заявки · '+count('new')
 $('#clock').textContent=new Date(state.today).toLocaleDateString('ru',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
 renderReport()
 $('#stats').innerHTML=[['Новые заявки',count('new')],['Свободно сегодня',6-busy.length],['Занято сегодня',busy.filter(x=>x.status==='confirmed').length],['Закрыто сегодня',busy.filter(x=>x.status==='block').length]].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')
 renderWeek()
 staffList(false);staffList(true)
}
async function update(path,data){
 const form=$('#detail form')
 if(form?.inert)return
 if(form)form.inert=true
 try{await api(path,data);if(!form||form.isConnected)dlg.close();await refresh();notice('Сохранено')}catch(e){notice(e.message)}finally{if(form)form.inert=false}
}

function modal(html){
 $('#detail').innerHTML=html;dlg.showModal();dlg.scrollTop=0
}
$('#close').onclick=()=>dlg.close()
function block(c='dawn',u=1,d=state.today){
 if(d<state.today)return notice('Выберите будущие даты')
 modal('<h2>Закрыть даты</h2><form><label>Домик<select name="house">'+Object.keys(types).flatMap(k=>units.map(n=>'<option value="'+k+n+'">'+types[k]+' №'+n+'</option>')).join('')+'</select></label><label>С<input name="arrival" type="date" required min="'+state.today+'" value="'+d+'"></label><label>До (день выезда)<input name="departure" type="date" required value="'+add(d,1)+'"></label><label>Причина<input lang="ru" spellcheck="true" name="wishes" maxlength="150" placeholder="Например, ремонт"></label><button>Закрыть даты</button></form>')
 const f=$('#detail form');f.house.value=c+u
 f.onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(f));update('block',{...data,cabin:data.house.slice(0,-1),unit:+data.house.at(-1)})}
}
$('#block').onclick=()=>block()
document.onclick=e=>{
 const {id,cell,person}=e.target.dataset
 if(person)return showPerson(state.orders.find(o=>o.code===person))
 if(cell)return cellActions(...cell.split(','))
 if(!id)return
 const x=state.orders.find(y=>y.code===id)
 const free=units.filter(u=>!state.orders.some(y=>active(y)&&x.cabin===y.cabin&&y.unit===u&&y.arrival<x.departure&&x.arrival<y.departure))
 modal('<small>'+labels[x.status]+'</small><h2>'+esc(x.guestName)+'</h2><p>'+esc(x.phone)+'</p><b>'+title(x)+'</b><p>'+range(x)+(x.phone?'<br>Гостей: '+x.guests+' · '+amount(x.total):'')+'</p><p>'+esc(x.wishes)+'</p>'+(x.status==='new'?(free.length&&x.arrival>=state.today?'<form><label>Свободные домики<select name="unit">'+free.map(n=>'<option value="'+n+'">'+types[x.cabin]+' №'+n+'</option>').join('')+'</select></label><button>Подтвердить бронь</button></form>':'<p>Нет доступных домов на эти даты</p>'):'')+(x.status!=='cancelled'?'<button id="cancel">'+(x.status==='block'?'Открыть даты':'Отменить')+'</button>':''))
 if($('#detail form'))$('#detail form').onsubmit=e=>{e.preventDefault();update('assign',{code:id,unit:+e.target.unit.value})}
 paymentControls(x)
 if(x.status==='confirmed'&&$('#cancel')){
  $('#cancel').textContent='Отменить бронь'
  $('#detail').append($('#cancel'))
 }
 staffDetails(x)
 if($('#cancel'))$('#cancel').onclick=()=>{if(confirm(netPaid(x)>0?'Оплата останется в журнале. Возврат нужно внести отдельно. Отменить бронь?':'Подтвердить отмену?'))update('cancel',{code:id})}
}
setupOffice()
refresh();setInterval(()=>{if(state&&!document.hidden)refresh()},4000)
