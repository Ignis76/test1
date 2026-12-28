const editor=document.querySelector('#settings')
const palettes=[
 ['Песок','#fbf5e9','#37291e','#432f21','#fff7ea'],
 ['Хвоя','#132d26','#fff7e9','#efd1a0','#26211a'],
 ['Ночь','#1b2333','#fffaff','#bcd7fa','#132233'],
 ['Терракота','#68392e','#fff4df','#ffe3b0','#46281c']
]
const colors=['paper','ink','buttonColor','buttonText']
const defaults={layout:'classic',badge:'Спецпредложение',cta:'Выбрать домик',target:'index.html#collection',position:'right',crop:50,focus:50,zoom:100,photo:'',...Object.fromEntries(colors.map((k,i)=>[k,palettes[0][i+1]]))}
let photo='',uploadId=0
editor.innerHTML=`
<div class="studio-head"><h1>Оформление сайта</h1><a id="checkTheme" target="_blank" rel="noopener">Посмотреть выбранный сезон ↗</a></div>
<div class="season-grid">${[['winter','Зима','valley.png'],['summer','Лето','summer-meadow.jpg']].map(([v,name,img])=>`
<label style="background-image:url(assets/${img})"><input type="radio" name="theme" value="${v}"><span>${name}</span><b>✓</b></label>`).join('')}</div>
<div class="save-row"><span id="changeNote" role="status"></span><button type="button" id="undo">Отменить</button><button type="submit">Сохранить изменения</button></div>
<div class="studio-banner">
<div class="switch-row"><div><h2>Баннер на сайте</h2><small id="visibilityNote"></small></div>
<label class="toggle"><span>Показывать</span><input type="checkbox" name="visible" role="switch"></label></div>
<div class="builder">
<div class="tools">
<div class="tool-tabs" role="group" aria-label="Настройки баннера">${['Текст','Макет','Фото','Цвета'].map((name,i)=>`<button type="button" aria-pressed="${!i}" aria-controls="panel${i}">${name}</button>`).join('')}</div>
<div id="panel0">
<label>Заголовок баннера <small id="count"></small><textarea lang="ru" spellcheck="true" name="banner" rows="2" maxlength="140" placeholder="Скидка 15% на отдых в будни"></textarea></label>
<label>Надпись над заголовком <small>Необязательно</small><input lang="ru" spellcheck="true" name="badge" maxlength="32" placeholder="Например, акция"></label>
<div class="fields"><label>Текст кнопки<input lang="ru" spellcheck="true" name="cta" maxlength="28" required></label>
<label>Куда ведёт кнопка<select name="target"><option value="index.html#collection">Выбор дома на главной</option><option value="pine.html#calculate">Бронь A-frame</option><option value="dawn.html#calculate">Бронь Shell House</option><option value="contacts.html">Контакты</option></select></label></div>
</div>
<div id="panel1" hidden><h3>Вид баннера</h3>
<div class="layouts">${[['classic','Открытка'],['cover','На фото'],['arch','Арка'],['side','Мини']].map(([v,t])=>`<label><input type="radio" name="layout" value="${v}"><i class="${v}"></i>${t}</label>`).join('')}</div>
<label>Где показывать на компьютере<select name="position"><option value="right">Справа внизу</option><option value="left">Слева внизу</option></select></label>
<small>На телефоне баннер появится внизу экрана.</small></div>
<div id="panel2" hidden><h3 id="photoSource"></h3>
<div class="upload"><label>Загрузить фото<input type="file" accept="image/jpeg,image/png,image/webp" name="file"></label><button type="button" id="removePhoto">Вернуть фото сезона</button></div>
<small id="fileInfo" role="status">JPG, PNG или WebP до 12 МБ</small>
${[['focus','По горизонтали'],['crop','По вертикали'],['zoom','Масштаб']].map(([key,name])=>`<label>${name}<small id="${key}Value"></small><input type="range" name="${key}" ${key==='zoom'?'min="100" max="220"':'min="0" max="100"'}></label>`).join('')}
</div>
<div id="panel3" hidden><h3>Готовые палитры</h3>
<div class="palettes">${palettes.map(([name,paper,ink,accent],i)=>`<button type="button" data-palette="${i}" style="background:${paper};color:${ink}"><i style="background:${accent}"></i>${name}</button>`).join('')}</div>
<h3>Свои цвета</h3><div class="fields">${colors.map((key,i)=>`<label class="tone"><input type="color" name="${key}">${['Фон','Текст','Кнопка','Текст кнопки'][i]}</label>`).join('')}</div>
</div>
</div>
<div class="proof"><div class="proof-title">Предпросмотр <small id="locationHint"></small></div><div class="stage"><div id="offer-preview"></div></div><small id="hint"></small></div>
</div></div>
`
const panels=[...editor.querySelectorAll('.tool-tabs button')]
function choosePanel(selected){
 for(const button of panels){
  button.setAttribute('aria-pressed',button===selected)
  document.getElementById(button.getAttribute('aria-controls')).hidden=button!==selected
 }
}
panels.forEach(b=>b.onclick=()=>choosePanel(b))
editor.addEventListener('invalid',e=>{
 if(['banner','cta'].includes(e.target.name))choosePanel(panels[0])
},true)
const saveButton=editor.querySelector('[type=submit]')
const undo=editor.querySelector('#undo')
let saved,saving=false,uploading=false
function snapshot(){
 return {theme:field('theme').value,visible:field('visible').checked,banner:field('banner').value,design:readDesign()}
}
function syncSave(){
 const dirty=saved&&JSON.stringify(snapshot())!==JSON.stringify(saved)
 saveButton.disabled=!!(saving||uploading||!dirty)
 undo.disabled=saving||(!dirty&&!uploading)
 editor.querySelector('#changeNote').textContent=saving?'Сохраняем...':uploading?'Загружаем фото...':dirty?'Есть несохранённые изменения':'Все изменения сохранены'
}
undo.onclick=()=>{
 uploadId++;uploading=false
 field('theme').value=saved.theme
 field('visible').checked=saved.visible
 field('banner').value=saved.banner
 field('file').value=''
 editor.querySelector('#fileInfo').textContent='JPG, PNG или WebP до 12 МБ'
 loadDesign(saved)
}
const field=k=>editor.elements.namedItem(k)
function readDesign(){
 const design={photo}
 for(const k in defaults)if(k!=='photo')design[k]=field(k).value
 return design
}
function loadDesign(settings){
 const d={...defaults,...settings.design}
 if(d.target==='houses.html')d.target=defaults.target
 for(const k in defaults)if(k!=='photo')field(k).value=d[k]
 photo=d.photo
 saved=snapshot()
 previewOffer()
}
function previewOffer(){
 const design=readDesign()
 const card=createOffer(field('banner').value.trim()||'Скидка 15% на отдых в будни',field('theme').value,true,design)
 document.querySelector('#offer-preview').replaceChildren(card)
 document.querySelector('#removePhoto').disabled=!photo
 document.querySelector('#hint').textContent=!field('banner').value.trim()?'В предпросмотре показан пример текста.':''
  const summer=field('theme').value==='summer'
 const visible=field('visible').checked
 editor.querySelector('#checkTheme').href='index.html?season='+field('theme').value
 editor.querySelector('#visibilityNote').textContent=visible?'Включён. Гости видят баннер на всех страницах, пока не закроют его.':'Выключен. Можно настроить баннер, пока он скрыт от гостей.'
 editor.querySelector('#photoSource').textContent=photo?'Ваше фото':'Фото по сезону'
 editor.querySelector('#locationHint').textContent=design.position==='left'?'Слева внизу':'Справа внизу'
 editor.querySelector('#count').textContent=field('banner').value.length+' / 140'
 editor.style.setProperty('--backdrop',summer?'url(summer-evening.jpg)':'url(af-outside.webp)')
 editor.style.setProperty('--scene','url('+(summer?'summer-meadow.jpg':'valley.png')+')')
 for(const k of ['focus','crop','zoom'])editor.querySelector('#'+k+'Value').textContent=field(k).value+'%'
 editor.querySelectorAll('[data-palette]').forEach(b=>b.setAttribute('aria-pressed',colors.every((k,i)=>field(k).value===palettes[b.dataset.palette][i+1])))
 field('banner').setCustomValidity(visible&&!field('banner').value.trim()?'Введите заголовок баннера':'')
 field('cta').setCustomValidity(field('cta').value.trim()?'':'Введите текст кнопки')
 syncSave()
}
editor.oninput=previewOffer
editor.querySelectorAll('[data-palette]').forEach(b=>b.onclick=()=>{
 colors.forEach((k,i)=>field(k).value=palettes[b.dataset.palette][i+1])
 previewOffer()
})
function resetCrop(){
 for(const k of ['focus','crop','zoom'])field(k).value=defaults[k]
}
document.querySelector('#removePhoto').onclick=()=>{
 uploadId++;photo='';field('file').value='';resetCrop()
 document.querySelector('#fileInfo').textContent='Сезонное фото'
 uploading=false
 previewOffer()
}
field('file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 const id=++uploadId,info=document.querySelector('#fileInfo')
 uploading=true;syncSave();info.textContent='Подготовка фотографии...'
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error()
  const img=await createImageBitmap(file)
  if(id!==uploadId){img.close();return}
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,1280/Math.max(img.width,img.height))
  canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=field('paper').value;ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close()
  let url=canvas.toDataURL('image/jpeg',.86)
  if(url.length>1000000)url=canvas.toDataURL('image/jpeg',.64)
  if(url.length>1000000||!url.startsWith('data:image/jpeg;base64,'))throw Error()
  photo=url;resetCrop();info.textContent=file.name;previewOffer()
 }catch{if(id===uploadId)info.textContent='Не удалось загрузить фото. Выберите JPG, PNG или WebP до 12 МБ.'}
 finally{if(id===uploadId){uploading=false;syncSave();e.target.value=''}}
}
editor.onsubmit=async e=>{
 e.preventDefault()
 if(saveButton.disabled)return
 const data=snapshot()
 data.banner=data.banner.trim()
 saving=true
 syncSave()
 try{
  await api('settings',{...data,design:{...data.design,revision:Date.now()}})
  if(field('banner').value.trim()===data.banner)field('banner').value=data.banner
  saved=data
  previewOffer()
  notice('Оформление сохранено')
 }catch(error){notice(error.message)}
 finally{saving=false;syncSave()}
}
