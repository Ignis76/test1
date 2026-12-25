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
 f.theme.value=s.settings.theme;f.banner.value=s.settings.banner;f.visible.checked=s.settings.visible;previewOffer()
 }
 state=s;first??=s.today
 $('main').hidden=$('#exit').hidden=false
 render()
 }catch(e){notice(e.message)}
}
$('#exit').onclick=()=>{if(confirm('Очистить заявки и настройки демонстрации в этом браузере?')){localStorage.removeItem(demoKey);location.reload()}}
watchDemo(()=>refresh(true))
tabs.forEach((b,i)=>b.onclick=()=>{
 tabs.forEach(t=>t.classList.toggle('active',t===b))
 document.querySelectorAll('section').forEach((s,n)=>s.hidden=n!==i)
})
tabs[0].click()
const active=x=>['confirmed','block'].includes(x.status)
const hit=(c,u,d)=>state.orders.find(x=>active(x)&&x.cabin===c&&x.unit===u&&x.arrival<=d&&x.departure>d)
const title=x=>types[x.cabin]+(x.unit?' №'+x.unit:'')
const range=x=>fmt(x.arrival)+' - '+fmt(x.departure)
function render(){
 const all=state.orders,count=s=>all.filter(x=>x.status===s).length
 const busy=all.filter(x=>active(x)&&x.arrival<=state.today&&state.today<x.departure)
 tabs[1].textContent='Заявки · '+count('new')
 $('#stats').innerHTML=[['Новые заявки',count('new')],['Свободно сегодня',6-busy.length],['Занято сегодня',busy.filter(x=>x.status==='confirmed').length],['Закрыто сегодня',busy.filter(x=>x.status==='block').length]].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')
 const days=Array.from({length:14},(_,i)=>add(first,i))
 $('#period').textContent=fmt(first)+' - '+fmt(days.at(-1))
 let html='<b>Домик</b>'+days.map(d=>'<div class="'+(d===state.today?'today':'')+'">'+new Date(d).toLocaleDateString('ru',{weekday:'short',timeZone:'UTC'})+'<br>'+d.slice(8)+'</div>').join('')
 for(const c in types)for(const u of units){
 const current=hit(c,u,state.today)
 html+='<b>'+types[c]+' №'+u+'<small>'+(current?'До '+fmt(current.departure):'Сегодня свободен')+'</small></b>'
 for(const d of days){
 const x=hit(c,u,d)
 html+=x?'<button data-id="'+x.code+'" class="'+x.status+'" title="'+esc(x.guestName).replaceAll('"','&quot;')+'">'+(x.status==='block'?'×':'●')+'</button>':'<button data-cell="'+[c,u,d].join(',')+'" aria-label="'+types[c]+' '+u+' '+fmt(d)+'">+</button>'
 }
 }
 $('#grid').innerHTML=html
 const list=all.filter(x=>!$('#filter').value||x.status===$('#filter').value)
 $('#orders').innerHTML=list.map(x=>'<article><div><b>'+esc(x.guestName)+'</b><small>'+esc(x.phone)+'</small></div><div>'+title(x)+'<small>'+range(x)+'</small></div><div>'+labels[x.status]+'<small>'+new Date(x.created).toLocaleString('ru')+'</small></div><button data-id="'+x.code+'">Открыть ↗</button></article>').join('')||'<p>Заявок пока нет</p>'
 guests()
}
function guests(){
 const groups=new Map()
 for(const x of state.orders.filter(x=>x.phone)){
 const key=x.phone.replace(/\D/g,'')
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(x)
 }
 $('#people').innerHTML=[...groups.values()].filter(a=>a.some(x=>(x.guestName+' '+x.phone+' '+x.phone.replace(/\D/g,'')).toLowerCase().includes($('#search').value.toLowerCase()))).map(a=>'<article><div><b>'+esc(a[0].guestName)+'</b><small>'+esc(a[0].phone)+'</small></div><div>Заявок: '+a.length+'<small>Подтверждено на '+amount(a.reduce((n,x)=>n+(x.status==='confirmed'?x.total:0),0))+'</small></div><div>'+a.map(x=>'<button data-id="'+x.code+'">'+fmt(x.arrival)+' ↗</button>').join(' ')+'</div></article>').join('')||'<p>Гостей не найдено</p>'
}
$('#search').oninput=guests;$('#filter').onchange=render
$('#prev').onclick=()=>{first=add(first,-14);render()}
$('#next').onclick=()=>{first=add(first,14);render()}
$('#now').onclick=()=>{first=state.today;render()}
async function update(path,data){
 try{await api(path,data);dlg.close();await refresh();notice('Сохранено')}catch(e){notice(e.message)}
}
$('#settings').onsubmit=e=>{e.preventDefault();const f=e.target;update('settings',{theme:f.theme.value,visible:f.visible.checked,banner:f.banner.value})}
function modal(html){
 $('#detail').innerHTML=html;dlg.showModal()
}
$('#close').onclick=()=>dlg.close()
function block(c='dawn',u=1,d=state.today){
 if(d<state.today)return notice('Выберите будущие даты')
 modal('<h2>Закрыть даты</h2><form><label>Домик<select name="house">'+Object.keys(types).flatMap(k=>units.map(n=>'<option value="'+k+n+'">'+types[k]+' №'+n+'</option>')).join('')+'</select></label><label>С<input name="arrival" type="date" required min="'+state.today+'" value="'+d+'"></label><label>До (день выезда)<input name="departure" type="date" required value="'+add(d,1)+'"></label><label>Причина<input name="wishes" maxlength="150" placeholder="Например, ремонт"></label><button>Закрыть даты</button></form>')
 const f=$('#detail form');f.house.value=c+u
 f.onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(f));update('block',{...data,cabin:data.house.slice(0,-1),unit:+data.house.at(-1)})}
}
$('#block').onclick=()=>block()
document.onclick=e=>{
 const {id,cell}=e.target.dataset
 if(cell)return block(...cell.split(','))
 if(!id)return
 const x=state.orders.find(y=>y.code===id)
 const free=units.filter(u=>!state.orders.some(y=>active(y)&&x.cabin===y.cabin&&y.unit===u&&y.arrival<x.departure&&x.arrival<y.departure))
 modal('<small>'+labels[x.status]+'</small><h2>'+esc(x.guestName)+'</h2><p>'+esc(x.phone)+'</p><b>'+title(x)+'</b><p>'+range(x)+(x.phone?'<br>Гостей: '+x.guests+' · '+amount(x.total):'')+'</p><p>'+esc(x.wishes)+'</p>'+(x.status==='new'?(free.length&&x.arrival>=state.today?'<form><label>Свободные домики<select name="unit">'+free.map(n=>'<option value="'+n+'">'+types[x.cabin]+' №'+n+'</option>').join('')+'</select></label><button>Подтвердить бронь</button></form>':'<p>Нет доступных домов на эти даты</p>'):'')+(x.status!=='cancelled'?'<button id="cancel">'+(x.status==='block'?'Открыть даты':'Отменить')+'</button>':''))
 if($('#detail form'))$('#detail form').onsubmit=e=>{e.preventDefault();update('assign',{code:id,unit:+e.target.unit.value})}
 if($('#cancel'))$('#cancel').onclick=()=>{if(confirm('Подтвердить отмену?'))update('cancel',{code:id})}
}
function previewOffer(){
 const f=$('#settings')
 $('#offer-preview').replaceChildren(createOffer(f.banner.value.trim()||'Скидка 15% на отдых в будни',f.theme.value,true))
}
$('#settings').oninput=previewOffer
refresh();setInterval(()=>{if(state&&!document.hidden)refresh()},4000)
