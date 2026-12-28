const demoPrices={"dawn":55000,"pine":49000}
// Static preview. No personal data is sent to a server.
const demoKey='lesnoy-preview-v1:'+new URL('.',location.href).pathname
async function demoApi(path,options={}){
 const send=(body,status=200)=>new Response(JSON.stringify(body),{status})
 const fail=error=>send({error},409)
 const run=()=>{
 const state=JSON.parse(localStorage.getItem(demoKey)||'null')||{orders:[],settings:{theme:'winter',banner:'',visible:false}}
 const {orders,settings}=state
 state.entries??=[]
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Almaty'}).format(new Date())
 const busy=orders.filter(x=>['block','confirmed'].includes(x.status)&&x.departure>today)
 if(path==='/api/site')return send(settings)
 if(path==='/api/rooms')return send({busy,mine:orders.filter(x=>x.phone&&!x.manual)})
 if(path==='/api/admin')return send({...state,today})
 const d=JSON.parse(options.body||'{}')
 const row=orders.find(x=>x.code===d.code)
 if(path==='/api/note'||path==='/api/delete'){
  const remove=path==='/api/delete'
  state.notes??={}
  const result=Crm.change(d,orders,state.entries,state.notes,remove)
  if(result.error)return fail(result.error)
  if(remove)orders.splice(orders.indexOf(row),1)
  if(result.text)state.notes[result.id]=result.text
  else for(const id of result.clear||[result.id])delete state.notes[id]
 }else if(path==='/api/manual'){
  const err=Ledger.booking(d,orders)
  if(err)return fail(err)
  orders.unshift({...d,manual:true,wishes:'',status:'confirmed',code:crypto.randomUUID(),created:new Date().toISOString()})
 }else if(path==='/api/entry'){
  const err=Ledger.entry(d,orders.find(x=>x.code===d.booking),state.entries,today)
  if(err)return fail(err)
  state.entries.unshift({...d,id:crypto.randomUUID()})
 }else if(path==='/api/settings'){
  if(d.visible&&!d.banner.trim())return fail('Введите текст баннера')
  state.settings={theme:d.theme,banner:d.banner.trim(),visible:d.visible,design:d.design||{}}
 }else if(path==='/api/cancel'){
  if(!row)return fail('Заявка не найдена')
  row.status='cancelled'
 }else{
  const assign=path==='/api/assign',block=path==='/api/block'
  if(assign&&row?.status!=='new')return fail('Заявка уже обработана')
  const {cabin,arrival,departure}=assign?row:d
  if(!['pine','dawn'].includes(cabin)||!arrival||!departure||arrival<today||arrival>=departure)return fail('Проверьте даты')
  const free=[1,2,3].filter(u=>!busy.some(x=>x.cabin===cabin&&x.unit===u&&x.arrival<departure&&x.departure>arrival))
  if(!free.length||((assign||block)&&!free.includes(d.unit)))return fail('Дом занят на эти даты')
  if(assign){row.unit=d.unit;row.status='confirmed'}
  else if(block||path==='/api/request'){
   const nights=(Date.parse(departure)-Date.parse(arrival))/86400000
   orders.unshift({code:crypto.randomUUID(),created:new Date().toISOString(),arrival,departure,cabin,
    unit:block?d.unit:null,status:block?'block':'new',guestName:block?'Закрыто':d.guestName,
    phone:block?'':d.phone,guests:block?0:d.guests,wishes:d.wishes||'',total:block?0:nights*demoPrices[cabin]})
  }else return fail('Неизвестная команда')
 }
 localStorage.setItem(demoKey,JSON.stringify(state))
 return send({})
 }
 return options.body&&navigator.locks?navigator.locks.request(demoKey,run):run()
}
function watchDemo(update){
 window.addEventListener('storage',e=>{if(e.key===demoKey)update()})
}
