(()=>{
const design=document.querySelector('#design'),settings=document.querySelector('#settings')
design.insertAdjacentHTML('afterbegin',`
<div class="album-tabs"><button aria-pressed="true">Сезон и промобаннер</button><button aria-pressed="false">Фотографии сайта</button></div>
<div id="album" hidden>
 <div class="row"><h1>Фотографии сайта</h1><select aria-label="Сезон фотографий"><option value="winter">Зима</option><option value="summer">Лето</option></select></div>
 <div class="album-pages">${Object.entries(Albums.labels).map(([id,label])=>'<button data-page="'+id+'">'+label+'</button>').join('')}</div>
 <div class="album-bar"><a target="_blank" rel="noopener">Открыть страницу ↗</a><small role="status"></small><button id="restorePhotos">Вернуть исходные</button><button id="savePhotos" class="primary">Сохранить фото</button></div>
 <div id="albumContent"></div>
</div>`)
const root=design.querySelector('#album'),find=s=>root.querySelector(s),content=find('#albumContent'),season=find('select'),status=find('[role=status]')
let key='',items=[],dirty=false,busy=false,reset=false
const page=()=>key.split('-')[1]
function sync(){
 find('#savePhotos').disabled=busy||!dirty
 find('#restorePhotos').disabled=busy
 season.disabled=busy
 root.querySelectorAll('[data-page]').forEach(b=>{b.disabled=busy;b.setAttribute('aria-pressed',page()===b.dataset.page)})
 content.inert=busy
 status.textContent=busy?'Подождите…':dirty?'Есть несохранённые фото':''
}
function changed(){
 dirty=true;reset=false;sync()
}
async function load(next){
 if(busy)return
 if(dirty&&!confirm('Отменить несохранённые изменения в этом альбоме?')){season.value=key.split('-')[0];return}
 busy=true;dirty=reset=false;key=next;sync()
 season.value=key.split('-')[0]
 find('a').href=(page()==='home'?'index':page())+'.html?season='+season.value
 try{
  items=await Albums.read(key)||Albums.defaults(key)
  draw()
 }catch(err){content.textContent=err.message+'. Для локальной версии перезапустите сервер.';key=''}
 finally{busy=false;sync();find('#restorePhotos').disabled=!key}
}
const tabs=design.querySelectorAll('.album-tabs button')
tabs.forEach((b,i)=>b.onclick=()=>{
 tabs.forEach(t=>t.setAttribute('aria-pressed',t===b))
 settings.hidden=!!i;root.hidden=!i
 if(i&&!key)load(settings.theme.value+'-pine')
})
root.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>load(season.value+'-'+b.dataset.page))
season.onchange=()=>load(season.value+'-'+(page()||'pine'))
async function prepare(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Выберите JPG, PNG или WebP до 20 МБ')
 const img=await createImageBitmap(file)
 try{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  for(const size of [2560,2048,1600,1280]){
   const scale=Math.min(1,size/Math.max(img.width,img.height))
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
   ctx.drawImage(img,0,0,canvas.width,canvas.height)
   const url=canvas.toDataURL('image/jpeg',.88)
   if(url.startsWith('data:image/jpeg;base64,')&&url.length<1600000)return url
  }
  throw Error('Слишком большой снимок')
 }finally{img.close()}
}
function upload(i){
 const picker=document.createElement('input')
 picker.type='file';picker.accept='image/jpeg,image/png,image/webp';picker.multiple=i===undefined
 picker.onchange=async()=>{
  if(!picker.files.length)return
  if(picker.multiple&&items.length+picker.files.length>15)return notice('В галерее может быть до 12 фото')
  busy=true;sync()
  try{
   const batch=[]
   for(const file of picker.files)batch.push(await prepare(file))
   if(picker.multiple)for(const src of batch)items.push({src,caption:Albums.labels[page()]})
   else items[i].src=batch[0]
   changed();draw()
  }catch(err){notice(err.message||'Не удалось прочитать файл')}
  finally{busy=false;sync()}
 }
 picker.click()
}
function draw(){
 const home=page()==='home',defaults=Albums.defaults(key)
 content.innerHTML='<p>'+(home?'Для первого экрана лучше выбрать квадратный снимок.':'Обложка также появится в выборе домиков на главной и в форме бронирования.')+'</p><div class="photo-list"></div>'
 let list=find('.photo-list')
 items.forEach((item,i)=>{
  const gallery=!home&&i>=3
  if(gallery&&i===3){
   content.insertAdjacentHTML('beforeend','<div class="row album-title"><h2>Галерея · '+(items.length-3)+' / 12</h2><button class="primary" id="addPhotos">+ Добавить фото</button></div><div class="photo-list gallery-list"></div>')
   list=find('.gallery-list')
   find('#addPhotos').disabled=items.length>=15;find('#addPhotos').onclick=()=>upload()
  }
  const card=document.createElement('div')
  card.className='shot'
  card.innerHTML='<img alt=""><b></b><input lang="ru" spellcheck="true" maxlength="90" placeholder="Подпись к фото" aria-label="Подпись к фото"><div></div>'
  card.querySelector('img').src=item.src
  card.querySelector('b').textContent=gallery?'Фото '+(i-2):(home?Albums.banners:Albums.slots)[i]
  const input=card.querySelector('input')
  input.value=item.caption
  input.oninput=()=>{item.caption=input.value;changed()}
  const button=(name,fn,disabled=false,label=name)=>{
   const b=document.createElement('button')
   b.textContent=name;b.title=label;b.setAttribute('aria-label',label)
   b.disabled=disabled;b.onclick=fn;card.querySelector('div').append(b)
  }
  button('Заменить',()=>upload(i))
  if(gallery){
   for(const n of [-1,1])button(n<0?'←':'→',()=>{
    const j=i+n;[items[i],items[j]]=[items[j],items[i]];changed();draw()
   },i+n<3||i+n>=items.length,n<0?'Переместить раньше':'Переместить позже')
   button('Удалить',()=>{items.splice(i,1);changed();draw()},items.length===4,items.length===4?'Оставьте хотя бы одно фото в галерее':'Удалить')
  }else button('Вернуть',()=>{items[i]=defaults[i];changed();draw()},item.src===defaults[i].src&&item.caption===defaults[i].caption)
  list.append(card)
 })
}
find('#restorePhotos').onclick=()=>{
 if(!confirm('Вернуть исходные фото этого раздела для выбранного сезона? Изменение применится после сохранения.'))return
 items=Albums.defaults(key);dirty=reset=true;draw();sync()
}
find('#savePhotos').onclick=async()=>{
 busy=true;sync()
 try{
  items.forEach((item,i)=>item.caption=item.caption.trim()||(i<3||page()==='home'?Albums.defaults(key)[i].caption:Albums.labels[page()]))
  await Albums.save(key,reset?null:items)
  dirty=reset=false
  notice('Фотографии сохранены')
  if(typeof demoApi!=='function')items=await Albums.read(key)||Albums.defaults(key)
  draw()
 }catch(err){notice(err.name==='QuotaExceededError'?'Недостаточно места в браузере':err.message)}
 finally{busy=false;sync()}
}
window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}})
})()
