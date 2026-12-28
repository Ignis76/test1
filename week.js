const monday=d=>add(d,-((new Date(d).getUTCDay()+6)%7))
function renderWeek(){
 const days=Array.from({length:7},(_,i)=>add(first,i))
 const end=days[6]
 const dateText=(d,year)=>new Date(d).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:year?'numeric':undefined,timeZone:'UTC'}).replace(/ г\.$/,'')
 $('#period').textContent=(first.slice(0,7)===end.slice(0,7)?Number(first.slice(8)):dateText(first,first.slice(0,4)!==end.slice(0,4)))+' - '+dateText(end,true)
 $('#jumpDay').value=first
 const dayClass=(d,i)=>d===state.today?'current':i>4?'weekend':''
 const safe=s=>esc(s).replaceAll('"','&quot;')
 let grid='<div class="week-head">Домик</div>'
 days.forEach((d,i)=>{
  grid+='<div class="week-date '+dayClass(d,i)+'" '+(d===state.today?'aria-current="date"':'')+'>'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]+'<strong>'+Number(d.slice(8))+'</strong></div>'
 })
 const available=days.map(()=>6)
 for(const k of houses){
  const c=k.slice(0,-1),u=+k.at(-1),name=houseName(k)
  const slots=days.map(d=>hit(c,u,d))
  const count=slots.filter(Boolean).length
  grid+='<div class="week-house"><img alt="" src="assets/'+(c==='pine'?'summer-outside':'summer-meadow')+'.jpg"><div>'+types[c]+' <b>№'+u+'</b><small>Свободно '+(7-count)+' из 7</small></div></div>'
  for(let i=0;i<7;){
   const x=slots[i],d=days[i]
   if(!x){
    grid+='<button class="vacant '+dayClass(d,i)+'" data-cell="'+[c,u,d].join(',')+'" aria-label="'+name+', '+fmt(d)+', свободно">+</button>'
    i++;continue
   }
   let j=i
   while(j<7&&slots[j]===x)available[j++]--
   const blocked=x.status==='block',caption=blocked?'Закрыто':x.guestName
   const key=blocked?'':paymentState(x)
   const info=safe(name+', '+caption+', '+range(x)+(blocked?'':', '+paymentLabels[key]+', остаток '+amount(debt(x))))
   const badge=blocked?'':'<strong class="stay-pay">'+(paymentMarks[key]?'<i>'+paymentMarks[key]+'</i>':'')+'<span>'+paymentLabels[key]+'</span></strong>'
   grid+='<button data-id="'+x.code+'" title="'+info+'" aria-label="'+info+'" style="grid-column:span '+(j-i)+'" class="stay '+x.status+' '+key+(j-i===1?' single':'')+(x.arrival<first?' earlier':'')+(x.departure>add(end,1)?' later':'')+'"><span>'+esc(caption)+'</span><small>'+fmt(x.arrival).slice(0,5)+' - '+fmt(x.departure).slice(0,5)+'</small><em>'+esc(blocked?'×':caption.trim().charAt(0))+'</em>'+badge+'</button>'
   i=j
  }
 }
 $('#weekGrid').innerHTML=grid+'<div class="week-head">Свободно</div>'+available.map(n=>'<div class="free-count">'+n+'<span> из 6</span></div>').join('')
}
function showWeek(d){
 if(!d)return
 first=monday(d)
 renderWeek()
}
document.addEventListener('DOMContentLoaded',()=>{
$('#prev').onclick=()=>showWeek(add(first,-7))
$('#next').onclick=()=>showWeek(add(first,7))
$('#now').onclick=()=>showWeek(state.today)
$('#jumpDay').onchange=e=>{if(e.target.validity.valid)showWeek(e.target.value)}


})
