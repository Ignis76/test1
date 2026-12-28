async function displayPhotos(season){
 const room=document.querySelector('[data-room]')?.dataset.room
 const q=s=>document.querySelector(s)
 const get=page=>Albums.read(season+'-'+page).catch(()=>null)
 const [pine,dawn,home]=await Promise.all([get('pine'),get('dawn'),room?null:get('home')])
 function set(img,item){
  if(!img||!item)return
  img.removeAttribute('data-scene')
  img.src=item.src
  img.alt=item.caption
 }
 if(home){
  const slots=[q('#night'),q('.pass-arch img'),q('.pass-peaks img'),...document.querySelectorAll('.pass-scene img[data-scene]'),q('.finale > img')]
  if(!home[0].src.startsWith('assets/')){
   slots[0].style.aspectRatio='1'
   slots[0].style.objectFit='cover'
   slots[0].style.maskImage='linear-gradient(transparent,black 14%)'
  }
  slots.forEach((el,i)=>set(el,home[i]))
 }
 for(const [key,album] of Object.entries({pine,dawn})){
  if(!album)continue
  set(q('#collection a[href="'+key+'.html"] img'),album[0])
  set(q('.shell-other[href="'+key+'.html"] .other-photo img'),album[0])
  if(room!==key)continue
  set(q('.shell-landscape img'),album[0])
  set(q('.terrace-frame img'),album[1])
  q('#calculate')?.style.setProperty('--booking-photo','url("'+album[2].src+'")')
  const stage=q('.shell-gallery-stage'),strip=q('.shell-thumbnails')
  stage.querySelectorAll(':scope > img').forEach(el=>el.remove())
  strip.replaceChildren()
  const slides=document.createDocumentFragment()
  for(const item of album.slice(3)){
   const img=new Image(),button=document.createElement('button')
   img.loading='lazy'
   set(img,item)
   slides.append(img)
   button.type='button'
   button.setAttribute('aria-label',item.caption)
   button.append(img.cloneNode())
   strip.append(button)
  }
  stage.prepend(slides)
  strip.style.gridTemplateColumns='repeat('+Math.min(4,album.length-3)+',minmax(0,1fr))'
  strip.style.maxHeight='180px'
  strip.style.overflowY='auto'
  document.dispatchEvent(new Event('albumready'))
 }
}
