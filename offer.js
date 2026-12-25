function createOffer(text,theme,preview=false){
 const card=document.createElement('aside')
 card.className='lp-offer'+(preview?'':' lp-live')+(text.length>50?' long':'')
 card.setAttribute('aria-label','Специальное предложение')
 card.style.setProperty('--photo','url("'+new URL('assets/'+(theme==='summer'?'hero.png':'valley.png'),location.href).href+'")')
 card.innerHTML=`<div class="lp-label">Спецпредложение</div>
 <div class="lp-message"></div>
 <a class="lp-link" href="houses.html">Выбрать домик<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7" stroke="currentColor" stroke-width="1.5" fill="none"/></svg></a>
 <button type="button" class="lp-close" aria-label="Закрыть предложение"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M1 1l14 14M15 1 1 15" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>`
 card.querySelector('.lp-message').textContent=text
 if(preview)card.inert=true
 else{
  const dismiss=()=>{sessionStorage.setItem('dismissed',text);card.remove()}
  card.querySelector('button').onclick=dismiss
  card.querySelector('a').onclick=dismiss
 }
 return card
}
