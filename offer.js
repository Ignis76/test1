function createOffer(text,theme,preview=false,d={}){
 const card=document.createElement('aside')
 card.className='lp-offer'+(preview?'':' lp-live')+(text.length>50?' long':'')
 card.setAttribute('aria-label','Специальное предложение')
 card.dataset.layout=d.layout||'classic'
 card.dataset.position=d.position||'right'
 for(const [name,value] of Object.entries({paper:d.paper||'#fbf5e9',ink:d.ink||'#37291e',cta:d.buttonColor||'#432f21',ctaText:d.buttonText||'#fff7ea',x:(d.focus??50)+'%',y:(d.crop??50)+'%',zoom:(d.zoom||100)/100}))card.style.setProperty('--'+name,value)
 card.innerHTML=`<div class="lp-photo"><img alt=""></div><div class="lp-label">Спецпредложение</div>
 <div class="lp-message"></div>
 <a class="lp-link" href="index.html#collection">Выбрать домик<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7" stroke="currentColor" stroke-width="1.5" fill="none"/></svg></a>
 <button type="button" class="lp-close" aria-label="Закрыть предложение"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M1 1l14 14M15 1 1 15" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>`
 card.querySelector('.lp-message').textContent=text
 card.querySelector('img').src=d.photo||('assets/'+(theme==='summer'?'summer-meadow.jpg':'valley.png'))
 card.querySelector('.lp-label').textContent=d.badge??'Спецпредложение'
 const link=card.querySelector('a')
 link.firstChild.textContent=d.cta||'Выбрать домик'
 if(document.getElementById('collection'))link.href='#collection'
 if(['pine.html#calculate','dawn.html#calculate','contacts.html'].includes(d.target))link.href=d.target
 if(preview)card.inert=true
 else{
  const dismiss=()=>{sessionStorage.setItem('dismissed',String(d.revision||text));card.remove()}
  card.querySelector('button').onclick=dismiss
 }
 return card
}
