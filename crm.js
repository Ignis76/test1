globalThis.Crm=(()=>{
 const phone=x=>x.phone.replace(/\D/g,'')
 const key=(x,scope)=>scope==='guest'?'guest:'+phone(x):'order:'+x.code
 function change(d,orders,entries,notes,remove){
  const x=orders.find(o=>o.code===d.code)
  if(!x)return {error:'Заявка уже удалена'}
  if(remove){
   if(entries.some(e=>e.booking===x.code))return {error:'Есть финансовые операции. Можно только отменить бронь.'}
   if(x.status!==d.status)return {error:'Статус изменился. Откройте заявку заново.'}
   const clear=[key(x)]
   if(x.phone&&!orders.some(o=>o.code!==x.code&&phone(o)===phone(x)))clear.push(key(x,'guest'))
   return {clear}
  }
  if(!['guest','order'].includes(d.scope)||(!x.phone&&d.scope==='guest')||typeof d.text!=='string'||d.text.length>1000)return {error:'Проверьте заметку'}
  const id=key(x,d.scope)
  if((notes[id]||'')!==d.before)return {error:'Заметка изменилась. Откройте карточку заново.'}
  return {id,text:d.text.trim()}
 }
 return {key,phone,change}
})()
