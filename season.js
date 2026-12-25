demoApi('/api/site').then(r=>r.json()).then(s=>{
 if(s.theme==='summer'){
  document.body.classList.add('summer')
  const css=document.createElement('style')
  css.textContent=`.summer canvas{display:none!important}
  .summer .sky{background:linear-gradient(#101917ac,#10191733),url(assets/forest.jpg) center/cover}
  .summer #night{height:126svh;object-fit:cover;mask-image:linear-gradient(transparent 12%,black 42%)}
  .summer .hero-brand{background:radial-gradient(ellipse 62% 27% at 50% 25%,#071613ab,transparent)}
  .summer #calculate{background:linear-gradient(#111d19b0,#0b1715bf),url(assets/forest.jpg) center/cover}
  .summer .mast{--metal:#efcf96}`
  document.head.append(css)
  const hero=document.querySelector('#night')
  if(hero){hero.src='assets/hero.png';hero.alt='Домик в горах Алматы'}
  for(const img of document.querySelectorAll('.pass-intro img,.pass-scene img,.finale>img,.choices img,.cabin img,.shell-landscape img')){
   const file=img.getAttribute('src').split('/').pop()
   const sub={'af-outside.webp':'a-frame.png','af-detail.webp':'a-frame.png','valley.png':'hero.png','sunrise.png':'coffee.jpg','af-deck.webp':'forest.jpg'}[file]
   if(sub){img.src='assets/'+sub;img.alt='Lesnoy Pereval'}
  }
  for(const p of document.querySelectorAll('.pass-caption p'))if(p.textContent.includes('снег'))p.textContent='У A-frame есть своя терраса с двумя креслами. Возьмите чай и послушайте, как шумят деревья.'
 }
 if(s.visible&&s.banner&&sessionStorage.getItem('dismissed')!==String(s.design?.revision||s.banner)){
  const card=createOffer(s.banner,s.theme,false,s.design)
  const anchor=document.querySelector('#winter,.shell-hero,.cabin-pair,.detail')
  if(!anchor)return
  anchor.after(card)
  const wide=matchMedia('(min-width:761px) and (min-height:541px)')
  function updateOffer(){
   card.hidden=wide.matches && (anchor.getBoundingClientRect().bottom<innerHeight*.8||!!location.hash&&location.hash!=='#top')
  }
  updateOffer()
  window.addEventListener('scroll',updateOffer,{passive:true})
  window.addEventListener('resize',updateOffer)
  window.addEventListener('hashchange',updateOffer)
 }
}).catch(()=>{})
