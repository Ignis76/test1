globalThis.Albums=(()=>{
 const labels={pine:'A-frame',dawn:'Shell House',home:'Главная'}
 const slots=['Обложка домика','Терраса','Фон бронирования']
 const banners=['Первый экран','Выше города','Малое фото','Утро','День','Вечер','Нижний баннер']
 const files={
  pine:['af-outside.webp','af-deck.webp','af-inside.webp','af-inside.webp','af-outside.webp','af-detail.webp','af-deck.webp'],
  dawn:['valley.png','coffee.jpg','sunrise.png','sunrise.png','hero.png','dawn-moment.jpg','coffee.jpg'],
  home:['winter.png','af-detail.webp','af-outside.webp','sunrise.png','af-deck.webp','valley.png','valley.png']
 }
 const summer={
  pine:['outside','deck','inside','inside','outside','coffee','deck'],
  dawn:['meadow','coffee','morning','morning','evening','hero','coffee'],
  home:['hero','outside','coffee','morning','deck','evening','forest']
 }
 function defaults(key){
  const [season,page]=key.split('-')
  const names=page==='home'?banners:[...slots,...(page==='pine'?['Спальня A-frame','Архитектура A-frame',season==='winter'?'Вход в домик':'Кофе на террасе','Терраса A-frame']:['Спальня с видом на горы','Архитектура Shell House','Тихое утро в домике','Кофе на террасе'])]
  return names.map((caption,i)=>{
   const name=summer[page][i]
   const file=season==='winter'?files[page][i]:name==='forest'?'forest.jpg':'summer-'+name+'.jpg'
   return {src:'assets/'+file,caption}
  })
 }
 const validKey=k=>/^(summer|winter)-(pine|dawn|home)$/.test(k)
 const isDemo=()=>typeof demoApi==='function'
 function demoStore(key,value){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('lp-albums:'+new URL('.',location.href).pathname,1)
   req.onupgradeneeded=()=>req.result.createObjectStore('photos')
   req.onerror=()=>reject(req.error)
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('photos',value===undefined?'readonly':'readwrite'),store=tx.objectStore('photos')
    const op=value===undefined?store.get(key):value===null?store.delete(key):store.put(value,key)
    tx.oncomplete=()=>resolve(op.result)
    tx.onabort=()=>reject(tx.error)
    db.close()
   }
  })
 }
 async function read(key){
  if(isDemo())return demoStore(key)
  const res=await fetch('/api/photos/'+key,{signal:AbortSignal.timeout(5000)})
  if(!res.ok)throw Error('Обновите сервер для управления фото')
  return res.json()
 }
 async function save(key,items){
  if(isDemo())return demoStore(key,items)
  await api('photos',{key,items})
 }
 return {labels,slots,banners,defaults,read,save,validKey}
})()
