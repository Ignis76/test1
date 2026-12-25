const editor=document.querySelector('#settings')
const palettes=[
 ['Песок','#fbf5e9','#37291e','#432f21','#fff7ea'],
 ['Хвоя','#132d26','#fff7e9','#efd1a0','#26211a'],
 ['Ночь','#1b2333','#fffaff','#bcd7fa','#132233'],
 ['Терракота','#68392e','#fff4df','#ffe3b0','#46281c']
]
const colors=['paper','ink','buttonColor','buttonText']
const defaults={layout:'classic',badge:'Спецпредложение',cta:'Выбрать домик',target:'houses.html',position:'right',crop:50,focus:50,zoom:100,photo:'',...Object.fromEntries(colors.map((k,i)=>[k,palettes[0][i+1]]))}
let photo='',uploadId=0
editor.insertAdjacentHTML('beforeend',`
<div class="builder">
<div class="tools">
<h2>Баннер</h2>
<div class="layouts">${[['classic','Открытка'],['cover','Панорама'],['arch','Арка'],['side','Мини']].map(([v,t])=>'<label><input type="radio" name="layout" value="'+v+'"><i class="'+v+'"></i>'+t+'</label>').join('')}</div>
<label>Метка<input name="badge" maxlength="32" placeholder="Без метки"></label>
<label>Текст предложения<textarea name="banner" rows="2" maxlength="140" placeholder="Скидка 15% на отдых в будни"></textarea></label>
<div class="fields"><label>Текст кнопки<input name="cta" maxlength="28" required></label>
<label>Куда ведёт кнопка<select name="target"><option value="houses.html">Домики</option><option value="pine.html#calculate">Бронь A-frame</option><option value="dawn.html#calculate">Бронь Shell House</option><option value="contacts.html">Контакты</option></select></label></div>
<h3>Фотография</h3>
<div class="upload"><label>Загрузить фото<input type="file" accept="image/jpeg,image/png,image/webp" name="file"></label><button type="button" id="removePhoto">Вернуть сезонное</button></div>
<small id="fileInfo">JPG, PNG или WebP до 12 МБ</small>
<div class="fields">${[['focus','По горизонтали'],['crop','По вертикали'],['zoom','Масштаб']].map(([key,name])=>'<label>'+name+'<input type="range" name="'+key+'" '+(key==='zoom'?'min="100" max="220"':'min="0" max="100"')+'></label>').join('')}</div>
<h3>Палитра</h3><div class="palettes">${palettes.map(([name,paper,ink,accent],i)=>'<button type="button" data-palette="'+i+'" style="background:'+paper+';color:'+ink+'"><i style="background:'+accent+'"></i>'+name+'</button>').join('')}</div>
<div class="fields">${colors.map((key,i)=>'<label class="tone"><input type="color" name="'+key+'">'+['Фон','Текст','Кнопка','Текст кнопки'][i]+'</label>').join('')}</div>
<label>Положение на компьютере<select name="position"><option value="right">Справа внизу</option><option value="left">Слева внизу</option></select></label>
</div>
<div class="proof"><small>Предпросмотр</small><div class="stage"><div id="offer-preview"></div></div>
<label><input type="checkbox" name="visible"> Показывать на сайте</label>
<button type="submit">Сохранить оформление</button>
<small id="hint" role="status"></small></div></div>`)
const field=k=>editor.elements.namedItem(k)
function readDesign(){
 const design={photo}
 for(const k in defaults)if(k!=='photo')design[k]=field(k).value
 return design
}
function loadDesign(settings){
 const d={...defaults,...settings.design}
 for(const k in defaults)if(k!=='photo')field(k).value=d[k]
 photo=d.photo
 previewOffer()
}
function previewOffer(){
 const design=readDesign()
 const card=createOffer(field('banner').value.trim()||'Скидка 15% на отдых в будни',field('theme').value,true,design)
 document.querySelector('#offer-preview').replaceChildren(card)
 document.querySelector('#removePhoto').disabled=!photo
 document.querySelector('#hint').textContent=!field('banner').value.trim()?'В предпросмотре показан пример текста.':''
 field('banner').required=field('visible').checked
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
 editor.querySelector('[type=submit]').disabled=false
 previewOffer()
}
field('file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 const id=++uploadId,save=editor.querySelector('[type=submit]'),info=document.querySelector('#fileInfo')
 save.disabled=true;info.textContent='Подготовка фотографии...'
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
 finally{if(id===uploadId){save.disabled=false;e.target.value=''}}
}
editor.onsubmit=e=>{
 e.preventDefault()
 if(!field('cta').value.trim())return notice('Укажите текст кнопки')
 update('settings',{theme:field('theme').value,visible:field('visible').checked,banner:field('banner').value.trim(),design:{...readDesign(),revision:Date.now()}})
}
