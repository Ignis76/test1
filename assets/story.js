(()=>{
const find=s=>document.querySelector(s)
const clamp=n=>Math.min(1,Math.max(0,n))
const still=matchMedia('(prefers-reduced-motion:reduce)')
const sky=find('.sky'), winter=find('#winter'), night=find('#night'), words=find('.title')
const brand=find('.hero-brand')
const story=find('.mountain-story')
const last=find('.finale'), topbar=find('header')
const subtitle=words.querySelector('p'), invitation=find('.hero-scroll')
const ease=x=>x*x*x*(10+x*(-15+6*x))
let position=scrollY, lead=position, lastFrame=0

function drawHero(y,h,limit){
 const stop=h*.47
 const target=Math.max(0,Math.min(y,limit))
 const now=performance.now()
 const dt=Math.min(32,now-lastFrame)
 lastFrame=now
 // Two cascaded filters smooth wheel steps, including the one crossing the landing.
 const rate=1-Math.exp(-dt/53)
 if(still.matches || Math.max(Math.abs(target-lead),Math.abs(target-position))<.1){
  position=lead=target
 }else{
  lead+=(target-lead)*rate
  position+=(lead-position)*rate
  request()
 }
 const width=night.offsetWidth
 const distance=Math.max(0,width*.724-h*.54)
 const landing=Math.min(distance,width*.222,h*.45)
 const t=clamp(position/stop)
 const progress=still.matches ? 0 : ease(t)
 // Round the turn into upward motion without a stationary scroll interval.
 const past=Math.max(0,position-stop)
 const arc=h*.045
 const lift=past<arc ? past*past/(2*arc) : past-arc/2
 const pan=Math.min(1,(distance-landing)/(limit-stop))
 const move=still.matches ? distance*target/limit : landing*t*(1+t-t*t)+lift*pan
 const scale=1-.17*progress
 const shift=(h*.597-words.offsetTop*.83)*progress-lift
 night.style.transform='translate3d(-50%,calc(-27.6% - '+move+'px),0)'
 brand.style.transform='translate3d(0,'+shift+'px,0) scale('+scale+')'
 brand.style.setProperty('--shade',progress)
 // Follow the heading by a few pixels, returning to the original spacing at rest.
 const trail=still.matches ? 0 : 16*t*t*(1-t)*(1-t)
 subtitle.style.translate='0 '+(-trail*Math.min(8,h*.011))+'px'
 invitation.style.transform='translateY('+(-trail*Math.min(15,h*.02))+'px)'
}
function render(){
 const y=scrollY,h=sky.offsetHeight,limit=winter.offsetHeight-h
 if(y<=winter.offsetHeight)drawHero(y,h,limit)
 else position=lead=limit
 updateStory()
 const box=story.getBoundingClientRect()
 const end=last.getBoundingClientRect()
 // Let the pale edge leave with the FAQ as the panorama reaches the header.
 last.parentElement.style.setProperty('--mist-height',Math.max(0,end.top)*0.65+'px')
 const dark=box.bottom>36||end.top<36
 topbar.classList.toggle('light',!dark)
 if(still.matches){
  last.firstElementChild.style.removeProperty('translate')
  last.style.removeProperty('--haze')
  last.lastElementChild.style.removeProperty('opacity')
  last.lastElementChild.inert=false
 }else if(end.top<innerHeight&&end.bottom>0){
  const progress=clamp((innerHeight-find('footer').getBoundingClientRect().top)/innerHeight)
  last.firstElementChild.style.translate='0 '+(-end.top*.12)+'px'
  last.style.setProperty('--haze',progress*24+'px')
  last.lastElementChild.style.opacity=1-clamp(progress*2)
  last.lastElementChild.inert=progress>.45
 }
}
let pending=false
function request(){
 if(!pending)requestAnimationFrame(()=>{pending=false;render()})
 pending=true
}
addEventListener('scroll',request,{passive:true})
addEventListener('resize',render)
addEventListener('pageshow',render)
document.addEventListener('visibilitychange',request)
still.addEventListener('change',render)

for(const el of document.querySelectorAll('.answers h2,.choices a,.finale div')){
 el.classList.add('reveal')
 reveal.observe(el)
}

const moments=[...story.querySelectorAll('.pass-scene')]
const controls=[...story.querySelectorAll('.pass-times button')]
const day=find('.pass-day')
const track=find('.day-track')
const intro=find('.pass-intro')
const route=find('#pass-line')
const routeLength=route.getTotalLength()
const dot=find('.pass-dot')
const ink=find('.pass-ink')
function drawRoute(progress){
 const point=route.getPointAtLength(progress*routeLength)
 dot.setAttribute('transform','translate('+point.x+' '+point.y+')')
 ink.setAttribute('stroke-dashoffset',1-progress)
}
const pin=matchMedia('(min-height:600px) and (prefers-reduced-motion:no-preference)')
let active=0
function setMoment(index){
 if(active===index)return
 active=index
 moments.forEach((scene,i)=>{
  scene.inert=i!==index
  scene.setAttribute('aria-hidden',String(i!==index))
  controls[i].setAttribute('aria-pressed',String(i===index))
 })
}
function positionSun(p){
 const x=.05+p*.9+.05*clamp(6*p-5)
 day.style.setProperty('--sun-x',x*100+'%')
 day.style.setProperty('--sun-frac',(69-268*x*(1-x))/70)
}
function momentProgress(index){
 return index===2?1:(index+.5)/3
}
function updateStory(){
 const bounds=track.getBoundingClientRect()
 const vh=innerHeight
 if(!still.matches){
  const view=intro.getBoundingClientRect()
  if(view.top<vh&&view.bottom>0){
   const f=clamp((vh-view.top)/(vh+view.height))
   const center=view.bottom-find('.pass-route').getBoundingClientRect().height/2
   drawRoute(clamp((vh-center)/Math.max(1,vh-topbar.offsetHeight)))
   intro.style.setProperty('--drift',(f-.5)*14+'%')
  }
 }
 if(still.matches){
  intro.style.removeProperty('--drift')
  drawRoute(.35)
 }
 if(!pin.matches){
  for(const prop of ['--inset','--radius','--pan'])day.style.removeProperty(prop)
  positionSun(momentProgress(active))
  return
 }
 if(bounds.top>vh||bounds.bottom<0)return
 const range=bounds.height-day.offsetHeight
 const p=clamp(-bounds.top/Math.max(1,range))
 const open=clamp(1-bounds.top/(vh*.83))
 const ease=open*open*(3-2*open)
 day.style.setProperty('--inset',(1-ease)*16+'%')
 day.style.setProperty('--radius',(1-ease)*15+'vw')
 day.style.setProperty('--pan',(p-.5)*-5+'%')
 const next=Math.min(2,Math.floor(p*3))
 setMoment(next)
 positionSun(p)
}
function selectMoment(index){
 if(pin.matches){
  const bounds=track.getBoundingClientRect()
  const y=scrollY+bounds.top+(bounds.height-day.offsetHeight)*momentProgress(index)
  window.scrollTo({top:Math.ceil(y),behavior:'instant'})
 }
 setMoment(index)
 positionSun(momentProgress(index))
}
render()
controls.forEach((button,i)=>{
 button.onclick=()=>selectMoment(i)
 button.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  const next=(i+(e.key==='ArrowLeft'?-1:1)+controls.length)%controls.length
  controls[next].focus({preventScroll:true})
  selectMoment(next)
 }
})
let start
day.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
day.addEventListener('touchend',e=>{
 if(!start)return
 const dx=e.changedTouches[0].clientX-start.clientX
 const dy=e.changedTouches[0].clientY-start.clientY
 start=null
 if(Math.abs(dx)>Math.max(55,Math.abs(dy)*1.5)){
  const current=moments.findIndex(scene=>!scene.inert)
  selectMoment((current+(dx<0?1:-1)+moments.length)%moments.length)
 }
},{passive:true})
})()
