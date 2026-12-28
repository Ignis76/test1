const panel=document.querySelector('#analytics')
const icons={
 calendar:'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2',
 requests:'M5 4h14v17H5z M9 3h6v3H9zM9 11h6m-6 4h4',
 guests:'M15 21v-2a6 6 0 0 0-12 0v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M17 4a4 4 0 0 1 0 7m1 3q4 1 4 7',
 analytics:'M4 20V10h3v10zm7 0V4h3v16zm7 0v-7h3v7z',
 design:'M3 6h3m5 0h10M3 17h10m5 0h3M6 4h5v4H6zm7 11h5v4h-5z',
 wallet:'M20 8V5H4v15h16V8H4m16 4h-6v4h6',in:'M5 19 19 5M6 5h13v13',out:'M5 19 19 5M5 6v13h13',
 home:'M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7'
}
function icon(key){return '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'}
const houses=['dawn1','dawn2','dawn3','pine1','pine2','pine3']
const houseName=k=>types[k.slice(0,-1)]+' №'+k.at(-1)
const houseOptions=()=>houses.map(k=>'<option value="'+k+'">'+houseName(k)+'</option>').join('')
const periodMonth=(month,n)=>{const d=new Date(month+'-01T00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)}
const monthName=m=>new Date(m+'-01').toLocaleDateString('ru',{month:'long',year:'numeric',timeZone:'UTC'}).replace(' г.','')
const kinds={payment:'Оплата',expense:'Расход',refund:'Возврат'}
function setupOffice(){
 const pages=[...document.querySelectorAll('main>section')]
 const sections=pages.map(s=>s.id)
 function navigate(i){
  if(i<0)i=0
  tabs.forEach((t,j)=>{
   t.classList.toggle('active',j===i)
   t.setAttribute('aria-pressed',j===i)
   pages[j].hidden=i!==j
  })
  $('#stats').hidden=i!==0
  window.scrollTo(0,0)
 }
 tabs.forEach((b,i)=>{
  b.innerHTML=icon(sections[i])+'<span>'+b.textContent+'</span>'
  b.onclick=()=>{history.pushState(null,'','#'+sections[i]);navigate(i)}
 })
 const restore=()=>navigate(sections.indexOf(location.hash.slice(1)))
 window.addEventListener('popstate',restore);restore()
 $('#manual').onclick=()=>manualBooking()
 setupStaff()
 panel.innerHTML=`
 <div class="row"><h1>Аналитика</h1><div class="actions"><button id="download">↓ Скачать CSV</button><button id="spend">+ Расход</button><button id="collect" class="primary">+ Оплата</button></div></div>
 <div class="filters"><div class="segments">${[1,2,3].map(n=>'<button data-months="'+n+'" aria-pressed="'+(n===1)+'">'+n+(n===1?' месяц':' месяца')+'</button>').join('')}</div>
 <label>Последний месяц <input type="month" min="2000-01" max="2100-12" id="monthPick"></label>
 <select id="housePick" aria-label="Домик"><option value="">Все 6 домов</option>${houseOptions()}</select></div>
 <div id="report"></div>`
 panel.querySelectorAll('[data-months]').forEach(b=>b.onclick=()=>{
  panel.querySelectorAll('[data-months]').forEach(el=>el.setAttribute('aria-pressed',el===b));renderReport()
 })
 $('#monthPick').onchange=$('#housePick').onchange=renderReport
 $('#spend').onclick=()=>record('expense')
 $('#collect').onclick=()=>record('payment')
}
const netPaid=x=>Ledger.paid(state.entries||[],x.code)
function metric(name,value,key,details){
 return `<div class="metric"><span>${icon(key)}${name}</span><strong>${value}</strong><small>${details}</small></div>`
}
function reportTable(headers,rows){
 return '<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((c,i)=>'<td data-label="'+headers[i]+'">'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function renderReport(){
 const input=$('#monthPick')
 if(!input.value||!input.validity.valid)input.value=state.today.slice(0,7)
 const last=input.value,n=+panel.querySelector('[data-months][aria-pressed=true]').dataset.months
 const key=$('#housePick').value,months=Array.from({length:n},(_,i)=>periodMonth(last,i-n+1))
 const from=months[0]+'-01',to=periodMonth(last,1)+'-01'
 const report=(a,b,k)=>Ledger.report(state.orders,state.entries||[],a,b,k)
 const total=report(from,to,key)
 const breakdown=(key?[key]:houses).map(k=>[k,report(from,to,k)])
 const monthly=months.map(m=>[m,report(m+'-01',periodMonth(m,1)+'-01',key)])
 const heading=['Дом','Ночи','Загрузка','Брони, ₸','Оплаты, ₸','Возвраты, ₸','Расходы, ₸','Баланс, ₸']
 const values=r=>[r.nights,r.load+'%',r.value,r.payment,r.refund,r.expense,r.net]
 const numbers=r=>values(r).map(x=>typeof x==='number'?x.toLocaleString('ru-RU'):x)
 const ops=total.items.slice().sort((a,b)=>b.date.localeCompare(a.date))
 const orderFor=e=>state.orders.find(x=>x.code===e.booking)
 const max=Math.max(1,...breakdown.map(([,r])=>r.value))
 const bar=v=>'<div class="load"><i style="width:'+v+'%"></i></div>'
 const host=k=>'<button class="house-button" data-house="'+k+'"><img alt="" src="assets/'+(k.startsWith('pine')?'summer-outside.jpg':'summer-meadow.jpg')+'">'+houseName(k)+'</button>'
 const dates=fmt(from)+' - '+fmt(add(to,-1))
 $('#report').innerHTML=`
 <div class="period-note">${dates} · ${key?houseName(key):'Все дома'}</div>
 <div class="metrics">
 ${metric('Стоимость броней',amount(total.value),'home',total.nights+' ноч. · загрузка '+total.load+'%')}
 ${metric('Оплаты',amount(total.payment),'in','Возвращено '+amount(total.refund))}
 ${metric('Расходы',amount(total.expense),'out','По дате расхода')}
 ${metric('Баланс за период',amount(total.net),'wallet','Оплаты за вычетом возвратов и расходов')}
 </div>
 <div class="box"><h2>Показатели по домам</h2>
 ${reportTable(heading,breakdown.map(([k,r])=>[host(k),r.nights,r.load+'%'+bar(r.load),numbers(r)[2]+bar(100*r.value/max),...numbers(r).slice(3)]))}
 <small>Стоимость подтверждённых броней распределена по ночам. Оплаты и возвраты учитываются в день операции. Загрузка рассчитана по всем календарным ночам.</small></div>
 <div class="box"><h2>По месяцам</h2>${reportTable(['Месяц',...heading.slice(1)],monthly.map(([m,r])=>[monthName(m),...numbers(r)]))}</div>
 <div class="box"><h2>Брони за период</h2>${total.rows.length?reportTable(['Гость','Дом','Проживание','Ночи в периоде','За период','Остаток по всей брони'],total.rows.map(({order:x,nights,value})=>['<button class="link" data-id="'+x.code+'">'+esc(x.guestName)+' ↗</button>',title(x),range(x),nights,amount(value),amount(x.total-netPaid(x))])):'<p>Подтверждённых броней за этот период нет.</p>'}</div>
 <div class="box"><h2>Журнал операций</h2>${ops.length?reportTable(['Дата','Дом','Операция','Назначение','Сумма'],ops.map(e=>[fmt(e.date),title(e),kinds[e.kind],(orderFor(e)?'<button class="link" data-id="'+e.booking+'">'+esc(orderFor(e).guestName)+' ↗</button> ':'')+esc(e.note),amount(e.kind==='payment'?e.amount:-e.amount)])):'<p>Нет операций. Внесите оплату гостя или расход по дому.</p>'}</div>`
 $('#report').querySelectorAll('[data-house]').forEach(b=>b.onclick=()=>{$('#housePick').value=b.dataset.house;renderReport()})
 $('#download').onclick=()=>exportCsv([['Период',dates,key?houseName(key):'Все дома'],heading,...breakdown.map(([k,r])=>[houseName(k),...values(r)]),['Всего',...values(total)],[],['Месяц',...heading.slice(1)],...monthly.map(([m,r])=>[m,...values(r)]),[],['Дата','Дом','Операция','Сумма, ₸','Комментарий'],...ops.map(e=>[e.date,title(e),kinds[e.kind],e.kind==='payment'?e.amount:-e.amount,e.note])],from+'_'+last)
}
function exportCsv(rows,name){
 const cell=x=>'"'+(typeof x==='string'&&/^\s*[=+@-]/.test(x)?"'":'')+String(x).replaceAll('"','""')+'"'
 const a=document.createElement('a')
 a.download='Lesnoy_'+name+'.csv'
 a.href=URL.createObjectURL(new Blob(['\uFEFF',rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function manualBooking(key='dawn1',date=state.today){
 modal(`<h2>Добавить бронь</h2><p>Дом будет занят сразу после сохранения.</p><form>
 <label>Дом<select name="house">${houseOptions()}</select></label>
 <div class="fields"><label>Заезд<input required type="date" name="arrival" value="${date}"></label><label>Выезд<input required type="date" name="departure" value="${add(date,1)}"></label></div>
 <label>Имя гостя<input spellcheck="false" required name="guestName" maxlength="80"></label>
 <label>Телефон<input required type="tel" name="phone" maxlength="25" placeholder="+7"></label>
 <div class="fields"><label>Гости<select name="guests"><option>2</option><option>1</option></select></label>
 <label>Стоимость, ₸<input required type="number" min="1" max="10000000000" name="total"></label></div>
 <button>Создать бронь</button></form>`)
 const f=$('#detail form')
 f.house.value=key
 let custom=false
 const calc=()=>{
  const nights=(Date.parse(f.departure.value)-Date.parse(f.arrival.value))/86400000
  if(!custom)f.total.value=nights>0?nights*(f.house.value.startsWith('pine')?49000:55000):''
 }
 f.arrival.onchange=()=>{if(f.arrival.value>=f.departure.value)f.departure.value=add(f.arrival.value,1);calc()}
 f.departure.onchange=f.house.onchange=calc
 f.total.oninput=()=>custom=!!f.total.value
 calc()
 f.onsubmit=e=>{
  e.preventDefault()
  const d=Object.fromEntries(new FormData(f))
  update('manual',{...d,cabin:d.house.slice(0,-1),unit:+d.house.at(-1),guests:+d.guests,total:+d.total})
 }
}
function record(kind,order){
 const expense=kind==='expense',key=$('#housePick').value
 const choices=order?[order]:state.orders.filter(x=>x.status==='confirmed'&&netPaid(x)<x.total&&(!key||x.cabin+x.unit===key))
 if(!expense&&!choices.length)return notice('Нет неоплаченных броней для выбранных домов')
 modal(`<h2>${kinds[kind]}</h2>
 <form><label>${expense?'Дом':'Бронь'}<select required name="source">${expense?'<option value="">Выберите дом</option>'+houseOptions():choices.map((x,i)=>'<option value="'+i+'">'+title(x)+' · '+esc(x.guestName)+' · '+fmt(x.arrival)+'</option>').join('')}</select></label>
 <small id="remaining"></small>
 <div class="fields"><label>Дата<input required type="date" name="date" max="${state.today}" value="${state.today}"></label>
 <label>Сумма, ₸<input required type="number" min="1" max="10000000000" name="sum"></label></div>
 <label>${expense?'Назначение расхода':'Комментарий (необязательно)'}<input lang="ru" spellcheck="true" name="note" maxlength="160" ${expense?'required placeholder="Например, уборка"':''}></label>
 <button>Записать</button></form>`)
 const f=$('#detail form')
 if(expense)f.source.value=key
 else{
  f.source.onchange=()=>{
   const x=choices[f.source.value],paid=netPaid(x),cap=kind==='refund'?paid:x.total-paid
   f.sum.value=f.sum.max=cap
   $('#remaining').textContent='Стоимость '+amount(x.total)+' · оплачено '+amount(paid)
  }
  f.source.onchange()
 }
 f.onsubmit=e=>{
  e.preventDefault()
  const source=f.source.value,x=expense?{cabin:source.slice(0,-1),unit:+source.at(-1)}:choices[source]
  update('entry',{kind,cabin:x.cabin,unit:x.unit,booking:x.code||'',amount:+f.sum.value,date:f.date.value,note:f.note.value})
 }
}
const paymentLabels={unpaid:'Без оплаты',partial:'Частично',paid:'Оплачено'}
const paymentMarks={unpaid:'',partial:'◐',paid:'✓'}
function paymentState(x,paid=netPaid(x)){
 return paid>=x.total?'paid':paid>0?'partial':'unpaid'
}
function paymentTag(x){
 if(x.status!=='confirmed')return ''
 const key=paymentState(x)
 return '<b class="pay-tag '+key+'">'+(paymentMarks[key]?paymentMarks[key]+' ':'')+paymentLabels[key]+'</b>'
}
function paymentControls(x){
 if(!x.phone||!x.unit)return
 const paid=netPaid(x),remaining=x.total-paid,confirmed=x.status==='confirmed'
 const account=document.createElement('div')
 account.className='account'
 account.innerHTML='<div class="pay-heading"><strong>Оплата брони</strong>'+paymentTag(x)+'</div>'+
 '<div class="pay-values"><div>Внесено<b>'+amount(paid)+'</b></div>'+
 (confirmed?'<div>Осталось<b>'+amount(remaining)+'</b></div>':'')+'</div>'+
 (confirmed?'<progress aria-label="Оплаченная часть" value="'+paid+'" max="'+x.total+'"></progress>':paid?'<p>Бронь отменена. Проверьте возврат оплаты.</p>':'')
 $('#detail').append(account)
 if(confirmed&&remaining>0){
  const settle=document.createElement('button')
  settle.className='primary settle'
  settle.textContent='✓ Оплачено'
  settle.onclick=async()=>{
   if(settle.disabled||!confirm('Записать оплату '+amount(remaining)+' за '+title(x)+' от '+fmt(state.today)+'? Сумма попадёт в аналитику.'))return
   settle.disabled=true
   try{
    await update('entry',{kind:'payment',cabin:x.cabin,unit:x.unit,booking:x.code,amount:remaining,date:state.today,note:''})
   }finally{settle.disabled=false}
  }
  account.append(settle)
 }
 for(const [kind,name] of [['payment','Внести оплату'],['refund','Возврат']]){
  if(kind==='payment'&&(remaining<=0||!confirmed)||kind==='refund'&&!paid)continue
  const button=document.createElement('button')
  button.textContent=name;button.onclick=()=>record(kind,x)
  account.append(button)
 }
 if(confirmed&&remaining>0)account.insertAdjacentHTML('beforeend','<small>«Оплачено» закроет остаток сегодня. Для другой суммы или даты нажмите «Внести оплату».</small>')
}
function cellActions(c,u,d){
 modal('<h2>'+types[c]+' №'+u+'</h2><p>'+fmt(d)+'</p><button id="newStay" class="primary">Добавить бронь</button><button id="hold">Закрыть даты</button>')
 $('#newStay').onclick=()=>manualBooking(c+u,d)
 $('#hold').onclick=()=>block(c,u,d)
}
