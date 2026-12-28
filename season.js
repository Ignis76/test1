async function getSiteSettings(){
 try{
  const response=await demoApi('/api/site')
  if(response.ok)return await response.json()
 }catch{}
 return {theme:'winter'}
}
// Keep the offer dismissed across internal navigation until the visitor reloads.
if(performance.getEntriesByType('navigation')[0]?.type==='reload'){
 try{sessionStorage.removeItem('dismissed')}catch{}
}
getSiteSettings().then(async s=>{

 const heroImage=document.querySelector('#night,.shell-landscape img')
 if(heroImage){
  const reveal=()=>heroImage.classList.add('scene-loaded')
  heroImage.addEventListener('load',reveal,{once:true})
 }
 const preview=new URLSearchParams(location.search).get('season')
 if(preview==='summer'||preview==='winter'){
  s.theme=preview
  // Keep the preview local to this tab's navigation, without saving the theme.
  document.addEventListener('click',event=>{
   const link=event.target.closest('a[href]')
   if(!link||link.getAttribute('href').startsWith('#'))return
   const url=new URL(link.href)
   if(url.origin!==location.origin||!/(?:\/|\/(?:index|houses|pine|dawn|contacts|guide)\.html)$/.test(url.pathname))return
   url.searchParams.set('season',preview)
   link.href=url.href
  },true)
 }
 if(typeof displayPhotos==='function')await displayPhotos(s.theme).catch(console.error)
 if(s.theme==='summer'){
  document.body.classList.add('summer')
  const views={
   'winter.png':['summer-hero.jpg','Shell House на горном лугу'],
   'valley.png':['summer-meadow.jpg','Shell House в предгорьях Алматы'],
   'sunrise.png':['summer-morning.jpg','Панорамное окно Shell House с видом на долину'],
   'hero.png':['summer-evening.jpg','Shell House в вечернем свете'],
   'dawn-moment.jpg':['summer-hero.jpg','Терраса Shell House в лучах солнца'],
   'af-outside.webp':['summer-outside.jpg','A-frame среди зелёных елей'],
   'coffee.jpg':['summer-coffee.jpg','Кофе на террасе'],
   'pine.jpg':['summer-evening.jpg','Домики в сумерках'],
   'af-inside.webp':['summer-inside.jpg','Спальня A-frame с видом на лес'],
   'af-detail.webp':['summer-coffee.jpg','Кофе на террасе'],
   'af-deck.webp':['summer-deck.jpg','Летняя терраса A-frame']
  }
  for(const img of document.querySelectorAll('img[data-scene]')){
   let view=views[img.dataset.scene.split('/').pop()]
   if(!view)continue
   if(img.closest('.pass-arch'))view=views['af-outside.webp']
   if(img.closest('.pass-peaks'))view=['summer-coffee.jpg','Утро в горах']
   if(img.closest('.pass-scene')&&view===views['valley.png'])view=views['hero.png']
   if(img.closest('.finale'))view=['forest.jpg','Летний вид на домики в лесу']
   if(img.closest('dialog')&&view===views['af-detail.webp'])view=views['af-outside.webp']
   img.src='assets/'+view[0]
   if(img.alt)img.alt=view[1]
   img.closest('button[aria-label]')?.setAttribute('aria-label',view[1])
  }
  const active=document.querySelector('.shell-gallery-stage > img.is-active')
  const caption=document.querySelector('#shell-caption')
  if(active&&caption)caption.textContent=active.alt
  const lead=document.querySelector('.pine-page .shell-lead')
  if(lead)lead.textContent=lead.textContent.replace('заснеженные ветви','верхушки елей')
  const day=document.querySelector('#moment-1 p')
  if(day)day.textContent='На террасе A-frame пахнет нагретым деревом и хвоей. Заварите чай и устройтесь вдвоём в тени елей.'
 }
 // Resolve each photo once, before the browser requests the seasonal asset.
 for(const img of document.querySelectorAll('img[data-scene]:not([src])'))img.src=img.dataset.scene
 document.body.classList.add('season-ready')
 window.dispatchEvent(new Event('resize'))
 if(s.visible&&s.banner&&sessionStorage.getItem('dismissed')!==String(s.design?.revision||s.banner)){
  const card=createOffer(s.banner,s.theme,false,s.design)
  document.body.append(card)
  window.addEventListener('pageshow',()=>{
   if(sessionStorage.getItem('dismissed')===String(s.design?.revision||s.banner))card.remove()
  })
 }
}).catch(()=>{})
