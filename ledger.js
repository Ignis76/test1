// Same validation for the static demo and the local SQLite service.
globalThis.Ledger=(()=>{
 const day=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)
 const validHouse=x=>['pine','dawn'].includes(x.cabin)&&[1,2,3].includes(x.unit)
 const money=n=>Number.isSafeInteger(n)&&n>0&&n<=1e10
 const paid=(entries,code)=>entries.reduce((n,e)=>e.booking===code?n+(e.kind==='refund'?-e.amount:e.amount):n,0)
 function booking(d,orders){
  if(!validHouse(d)||!day(d.arrival)||!day(d.departure)||d.arrival>=d.departure||!money(d.total))return 'Проверьте дом, даты и стоимость'
  if(typeof d.guestName!=='string'||!d.guestName.trim()||d.guestName.length>80||typeof d.phone!=='string'||d.phone.length>25||!/^\+?\d{7,15}$/.test(d.phone.replace(/[ ()-]/g,''))||![1,2].includes(d.guests))return 'Проверьте имя, телефон и количество гостей'
  if(orders.some(x=>['block','confirmed'].includes(x.status)&&x.cabin===d.cabin&&x.unit===d.unit&&x.arrival<d.departure&&d.arrival<x.departure))return 'Дом занят на эти даты'
 }
 function entry(d,order,entries,today){
  if(!validHouse(d)||!day(d.date)||d.date>today||!money(d.amount)||typeof d.note!=='string'||d.note.length>160)return 'Проверьте дату, дом и сумму'
  if(d.kind==='expense')return d.booking||!d.note.trim()?'Укажите назначение расхода':null
  if(!order||!order.phone||order.unit!==d.unit||order.cabin!==d.cabin||order.code!==d.booking)return 'Выберите бронь'
  const net=paid(entries,d.booking)
  if(d.kind==='payment'&&order.status==='confirmed'&&net+d.amount<=order.total)return
  if(d.kind==='refund'&&d.amount<=net)return
  return 'Проверьте статус брони и доступную сумму'
 }
 function report(orders,entries,from,to,key){
  const nights=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000
  const matches=x=>!key||x.cabin+x.unit===key
  const rows=orders.filter(x=>x.status==='confirmed'&&matches(x)&&x.arrival<to&&x.departure>from).map(x=>{
   const start=x.arrival>from?x.arrival:from,end=x.departure<to?x.departure:to
   // Round cumulative shares so splitting a stay preserves every tenge.
   const share=d=>Math.round(x.total*nights(x.arrival,d)/nights(x.arrival,x.departure))
   return {order:x,nights:nights(start,end),value:share(end)-share(start)}
  })
  const items=entries.filter(e=>matches(e)&&e.date>=from&&e.date<to)
  const sum=k=>items.reduce((n,e)=>n+(e.kind===k?e.amount:0),0)
  const payment=sum('payment'),refund=sum('refund'),expense=sum('expense')
  const sold=rows.reduce((n,x)=>n+x.nights,0)
  return {rows,items,nights:sold,value:rows.reduce((n,x)=>n+x.value,0),payment,refund,expense,net:payment-refund-expense,load:Math.round(sold*100/(nights(from,to)*(key?1:6)))}
 }
 return {entry,booking,paid,report}
})()
