// Let the browser restore a fragment immediately on entry, then smooth in-page links.
addEventListener('pageshow',()=>requestAnimationFrame(()=>document.documentElement.classList.add('interactive')))
const nav=document.querySelector('#nav')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
document.querySelector('#menu').onclick=()=>nav.showModal()
function hideMenu(e){
 e.preventDefault()
 nav.classList.add('leaving')
 setTimeout(()=>{nav.close();nav.classList.remove('leaving')},reduced.matches?0:420)
}
nav.addEventListener('click',event=>{
 if(event.target.closest('a[href^="#"]'))nav.close()
})
nav.oncancel=hideMenu
nav.querySelector('button').onclick=hideMenu
document.querySelectorAll('a[href]').forEach(a=>{
 if(a.pathname===location.pathname && !a.hash) a.setAttribute('aria-current','page')
})
const hero=document.querySelector('#home')
const title=document.querySelector('.title')
if(title){
 const heading=title.querySelector('h1')
 const text=heading.textContent
 heading.setAttribute('aria-label',text)
 heading.replaceChildren()
 let index=0
 for(const word of text.split(' ')){
  const wrap=document.createElement('span')
  for(const letter of word){
   const ch=document.createElement('span')
   ch.textContent=letter
   ch.style.setProperty('--i',index++)
   wrap.append(ch)
  }
  heading.append(wrap,' ')
 }
}
const reveal=new IntersectionObserver(entries=>{
 for(const entry of entries) if(entry.isIntersecting){
  entry.target.classList.add('visible')
  reveal.unobserve(entry.target)
 }
},{threshold:.08})
document.querySelectorAll('.split > *, .panorama div, article, #rules > *,details, .reserve > *').forEach(el=>{
 if(el.matches(".detail > img, article"))return
 el.classList.add('reveal')
 reveal.observe(el)
})
const header=document.querySelector('header')
const landscapes=document.querySelectorAll('.panorama img')
let ticking=false
function motion(){
 ticking=false
 const y=window.scrollY
 header.classList.toggle('scrolled',y>65)
 if(reduced.matches)return
 if(hero&&y<hero.offsetHeight+50){
  const progress=Math.min(1,y/hero.offsetHeight)
  hero.style.setProperty('--drift',progress*30+'%')
  title.style.translate='0 '+y*.15+'px'
  title.style.opacity=Math.max(0,1-progress*2)
 }
 for(const img of landscapes){
  const box=img.parentNode.getBoundingClientRect()
  if(box.top<innerHeight&&box.bottom>0)img.style.translate='0 '+(innerHeight/2-box.top-box.height/2)*.13+'px'
 }
}
function update(){
 if(!ticking)requestAnimationFrame(motion)
 ticking=true
}
addEventListener('scroll',update,{passive:true})
addEventListener('resize',update)
motion()

function startSnow(winter,sky,still){
const canvas=winter.querySelector('canvas'), brush=canvas.getContext('2d')
let flakes=[],frame=0,previous=0
function enabled(){
 return !still.matches&&!document.body.classList.contains('summer')
}
function size(){
 if(!enabled()){
  cancelAnimationFrame(frame)
  frame=previous=0
  brush.clearRect(0,0,canvas.width,canvas.height)
  return
 }
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 // Keep the same particles when the mobile address bar changes height.
 if(w!==canvas.width||h!==canvas.height||!flakes.length){
  const oldWidth=canvas.width,oldHeight=canvas.height
  for(const f of flakes){f.x*=w/oldWidth;f.y*=h/oldHeight}
  canvas.width=w;canvas.height=h
  const count=Math.round(w*h/3100)
  flakes.length=Math.min(count,flakes.length)
  while(flakes.length<count){
   const depth=Math.random()**3
   flakes.push({x:Math.random()*w,y:Math.random()*h,phase:Math.random()*6.28,speed:18+depth*74,r:.45+depth*2.6,alpha:.17+Math.random()*.5})
  }
 }
 resume()
}
function snow(t){
 frame=0
 if(!enabled()||document.hidden||scrollY>=winter.offsetHeight){previous=0;return}
 const dt=previous?Math.max(0,Math.min((t-previous)/1000,.055)):0
 previous=t
 brush.clearRect(0,0,canvas.width,canvas.height)
 brush.fillStyle='#fff'
 for(const f of flakes){
  f.y+=dt*f.speed
  f.x+=dt*(Math.sin(t*.001+f.phase)*12+f.speed*.13)
  if(f.y>canvas.height+4)f.y=-4
  if(f.x>canvas.width+5)f.x=-4
  if(f.x< -5)f.x=canvas.width+4
  brush.globalAlpha=f.alpha
  brush.beginPath()
  brush.arc(f.x,f.y,f.r,0,Math.PI*2)
  brush.fill()
 }
 frame=requestAnimationFrame(snow)
}
function resume(){
 if(!frame&&enabled()&&!document.hidden&&scrollY<winter.offsetHeight)frame=requestAnimationFrame(snow)
}
addEventListener('resize',size)
addEventListener('pageshow',size)
addEventListener('scroll',resume,{passive:true})
document.addEventListener('visibilitychange',resume)
still.addEventListener('change',size)
size()
}
const snowy=document.querySelector('#winter,.room-cover:has(canvas)')
if(snowy)startSnow(snowy,snowy.querySelector('.sky')||snowy,reduced)
