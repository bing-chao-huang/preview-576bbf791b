// 柳下伏刀 · 雨痕寻锋. One water plane shared by the glints, blade and hit tests.
import {fx,xy} from '../fx.js'

const anchors=[
 {id:'a',x:.31,y:.58},
 {id:'b',x:.48,y:.47},
 {id:'c',x:.64,y:.62}
]
const clamp=t=>Math.max(0,Math.min(1,t))
const ease=t=>1-(1-clamp(t))**3
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
const position=({x,y})=>'left:'+100*x+'%;top:'+100*y+'%'
const art='art/interactions/dock-'
const markup=`
 <div class="dock-blade-stage touch" data-phase="idle" data-hits="0">
  <div class="dock-shore" aria-hidden="true">
   <img class="dock-stone" src="${art}wet-stone-detail.webp" alt="">
   <img class="dock-willow" src="${art}shadow-willow.webp" alt="">
   <img class="dock-bough" src="${art}shadow-willow.webp" alt="">
  </div>
  <img class="dock-glint" style="${position(anchors[0])}" src="${art}blade-glint.webp" alt="">
  ${anchors.map((a,i)=>`<i class="dock-mark" style="${position(a)};--row:${i*50}%"></i>`).join('')}
  <canvas class="dock-trace-canvas" aria-hidden="true"></canvas>
  ${anchors.map(a=>`<i class="dock-trace-anchor" data-anchor="${a.id}" style="${position(a)}"></i>`).join('')}
  <div class="dock-trace-guide" role="status">沿水痕寻锋</div>
 </div>`

// A swept 12px touch stroke catches rapid swipes, even between two sparse samples.
// Only the distance to the actual segment counts, never its bounding box.
function contact(a,b,point,radius){
 const dx=b.x-a.x,dy=b.y-a.y
 const t=clamp(((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy||1))
 const p=mix(a,b,t)
 return Math.hypot(p.x-point.x,p.y-point.y)<=radius+6?p:null
}

// A low curve etched into the water. The return edge runs against the current.
function edge(a,b,bow,t){
 const p=mix(a,b,t)
 p.y+=bow*4*t*(1-t)
 return p
}
function silver(ctx,a,b,bow,from,to,alpha,width){
 if(to<=from||alpha<=0)return
 const p=edge(a,b,bow,from),q=edge(a,b,bow,to),m=edge(a,b,bow,(from+to)/2)
 ctx.save()
 ctx.globalCompositeOperation='screen'
 ctx.beginPath()
 ctx.moveTo(p.x,p.y)
 ctx.quadraticCurveTo(2*m.x-(p.x+q.x)/2,2*m.y-(p.y+q.y)/2,q.x,q.y)
 const sheen=ctx.createLinearGradient(p.x,p.y,q.x,q.y)
 sheen.addColorStop(0,'#b7e7ff')
 sheen.addColorStop(.32,'#6ec5f5bd')
 sheen.addColorStop(.84,'#b2e8ff')
 sheen.addColorStop(1,'#ffffff')
 for(const [size,color,opacity] of [[13,'#3ca3ff',.06],[7,'#54b8fe',.10],[3,'#7fd4ff',.26],[1,sheen,.97],[.36,'#ffffff',.92]]){
  ctx.strokeStyle=color
  ctx.globalAlpha=opacity*alpha
  ctx.lineWidth=width*size
  ctx.stroke()
 }
 // The image below the edge breaks into thin horizontal pieces in the rain.
 ctx.lineWidth=1
 ctx.strokeStyle='#a4deff'
 ctx.beginPath()
 for(let i=1;i<64;i++){
  const t=i/64
  if(t<from||t>to)continue
  const {x,y}=edge(a,b,bow,t),dy=2+(i*17%23)**1.09
  ctx.moveTo(x+(i%3-1)*3,y+dy)
  ctx.lineTo(x+(i*23%15)-3,y+dy)
 }
 ctx.globalAlpha=.31*alpha
 ctx.stroke()
 ctx.restore()
}
function glimmer(ctx,p,span,strength){
 if(strength<=0)return
 ctx.save()
 ctx.translate(p.x,p.y)
 ctx.globalCompositeOperation='screen'
 ctx.globalAlpha=clamp(strength)
 const lens=ctx.createRadialGradient(0,0,0,0,0,1)
 lens.addColorStop(0,'#ffffff')
 lens.addColorStop(.1,'#d9faff')
 lens.addColorStop(.38,'#68c6fc88')
 lens.addColorStop(1,'#319cff00')
 for(const [w,h] of [[span*.43,span*.23],[span,1.4],[span*.036,span*.22]]){
  ctx.save();ctx.scale(w,h);ctx.fillStyle=lens;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 ctx.restore()
}

export function mountDockBladeTrace({el,act,listen,setAnim,elapsed,later,win,burst,clearParticles,cue,W,H}){
 el.innerHTML=markup
 const root=el.firstElementChild
 const guide=root.querySelector('.dock-trace-guide')
 const marks=[...root.querySelectorAll('.dock-mark')]
 const targets=[...root.querySelectorAll('.dock-trace-anchor')]
 const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d')
 const splash=new Image()
 splash.src=art+'trace-splash.webp'
 let dead=false,held=null,count=0,phase='idle',lit=false
 let width,height,unit,radius,points
 let start,tip,back=null,lockedAt=0,flashAt=-Infinity
 const hits=[]
 // No dock recordings in the shared sound bank yet. Unknown IDs there play
 // the default UI chime, so leave these six cues silent until mapped.
 const sounds={
  dock_blade_glint:null, dock_trace_grab:null, dock_trace_snap:null,
  dock_trace_return:null, dock_blade_lock:null, dock_investigate_hit:null
 }
 function signal(id){if(sounds[id])cue(sounds[id])}
 function enter(next,message){
  phase=root.dataset.phase=next
  root.dataset.hits=count
  root.toggleAttribute('data-held',held!==null)
  guide.textContent=message
  // After a release, light up the point where the player can pick up the stroke.
  const grab=Math.max(0,count-1)
  const nextMark=held===null?grab:Math.max(1,count)
  for(let i=0;i<3;i++){
   targets[i].toggleAttribute('data-grab',count<3&&i===grab)
   marks[i].className='dock-mark'
   if(count===3||(!lit&&phase==='idle'))continue
   if(i<nextMark)marks[i].classList.add('etched')
   else if(i===nextMark)marks[i].classList.add('next')
   else if(phase!=='idle')marks[i].classList.add('waiting')
  }
 }
 function size(){
  const w=W(),h=H()
  if(!w||!h||dead)return
  const r=Math.min(2,devicePixelRatio||1)
  if(w===width&&h===height&&canvas.width===Math.round(w*r))return
  if(held!==null)cancel()
  back=null
  for(const hit of hits){
   hit.contact.x*=w/width
   hit.contact.y*=h/height
  }
  width=w;height=h;unit=Math.min(w/1440,h/700)
  canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  points=anchors.map(a=>({x:w*a.x,y:h*a.y}))
  radius=targets[0].offsetWidth/2
  draw()
 }
 function release(){
  if(held===null)return
  const id=held
  held=null
  if(root.hasPointerCapture(id))root.releasePointerCapture(id)
  root.removeAttribute('data-held')
 }
 function reveal(){
  if(lit||dead)return
  lit=true
  root.classList.add('lit')
  if(phase==='idle'){
   enter('idle','沿水痕寻锋')
   signal('dock_blade_glint')
   flashAt=elapsed()
   setAnim(draw)
  }
 }
 function press(e){
  if(dead||fx.paused||count===3||held!==null||e.button!==0||!e.isPrimary)return
  const [x,y]=xy(e)
  const pos={x,y}
  if(!points||!contact(pos,pos,points[Math.max(0,count-1)],radius))return
  e.preventDefault()
  root.setPointerCapture(e.pointerId)
  held=e.pointerId
  back=null
  start=tip=pos
  reveal()
  signal('dock_trace_grab')
  enter(count?'trace':'seek',count===2?'沿水痕划向船缆':'按住不放，循光向右上划')
  setAnim(draw)
 }
 function snap(id,contact){
  const point=points[id]
  count++
  hits.push({at:elapsed(),id,contact})
  signal('dock_trace_snap')
  // 3 contacts × (6 droplets + 4 gold flecks), plus 15 on the returning blade.
  burst([point.x,point.y],4,.28)
  later(390,()=>{if(!dead&&count===id+1)clearParticles()})
  if(count===3){
   release()
   lockedAt=elapsed()
   enter('lock','')
   signal('dock_blade_lock')
   act.expression('Exp_Y05')
   later(260,()=>{
    if(dead)return
    enter('done','')
    later(620,()=>{
     if(dead)return
     root.classList.add('recede')
     later(fx.low?535:885,()=>{if(!dead)signal('dock_investigate_hit')})
     win('刀光已露，柳探事！',900)
    })
   })
  }else enter('trace',count===1?'按住不放，循光向右上划':'沿水痕划向船缆')
 }
 function drag(e){
  if(dead||held!==e.pointerId)return
  if(fx.paused){cancel();return}
  const [x,y]=xy(e)
  if(x<0||x>width||y<height*.15||y>height*.84){cancel();return}
  const prev=tip
  tip={x,y}
  if(count===0){
   if(Math.hypot(x-start.x,y-start.y)<3)return
   // Down must be inside A. The first stroke, not the press, confirms it.
   snap(0,start)
  }
  const hit=contact(prev,tip,points[count],radius)
  if(hit)snap(count,hit)
  else if(contact(prev,tip,points[count===1?2:0],radius))cancel()
 }
 function cancel(e){
  if(held===null||e?.pointerId!=null&&held!==e.pointerId)return
  release()
  if(count){
   back={from:tip,at:elapsed()}
   signal('dock_trace_return')
   enter('trace',count===1?'按住刀尖，向右上续划':'按住折痕，向右下续划')
  }else enter('idle','按住刀尖，沿水痕寻锋')
  setAnim(draw)
 }
 function draw(){
  if(dead||!points)return
  const now=elapsed(),time=count===3?now-lockedAt:0
  const fade=count===3?1-clamp((time-260)/410):1
  let active=held!==null||count===3&&time<880
  ctx.clearRect(0,0,width,height)
  if(now-flashAt<180){
   glimmer(ctx,points[0],175*unit,Math.sin(Math.PI*(now-flashAt)/180))
   active=true
  }
  const bows=[-height*.007,-height*.049,height*.012]
  const drawEdge=(i,from,to,alpha,thickness)=>silver(ctx,points[i],points[(i+1)%3],bows[i],from,to,alpha,thickness)
  const sweep=clamp(time/260)
  const closing=clamp((time-260)/380)
  // First two edges are earned by the player. The third is the short return cut.
  for(const hit of hits){
   const age=now-hit.at
   const p=points[hit.id]
   const k=ease(age/120)
   const landed=mix(hit.contact,p,k)
   if(hit.id){
    const i=hit.id-1
    if(closing===0) silver(ctx,points[i],landed,bows[i],0,1,1-.24*k,2+k)
    else drawEdge(i,0,clamp(2-i-2*closing),.76*fade,3)
   }
   if(age>=300)continue
   active=true
   const t=age/300,s=unit*(66+110*ease(t))
   ctx.save()
   ctx.globalCompositeOperation='screen'
   ctx.globalAlpha=1-t
   if(splash.naturalWidth)ctx.drawImage(splash,p.x-s/2,p.y-s*.342,s,s*.5)
   for(let j=0;j<6;j++){
    const u=t/(.64+j*.069)
    if(u>=1)continue
    const dx=(j-2.5)*27*unit*u,dy=-(18+13*(j%3))*unit*4*u*(1-u)
    ctx.fillStyle='#d3f1ff'
    ctx.beginPath();ctx.ellipse(p.x+dx,p.y+dy,1+j%2,2.5,.24*(j-2),0,Math.PI*2);ctx.fill()
   }
   ctx.restore()
   glimmer(ctx,landed,122*unit,1-t)
  }
  if(held!==null||back){
   const last=hits[count-1]
   const a=count?mix(last.contact,points[count-1],ease((now-last.at)/120)):start
   let p=tip
   if(back){
    const t=clamp((now-back.at)/180)
    p=mix(back.from,a,ease(t))
    if(t>=1)back=null
    active=true
   }
   const d=Math.min(1,Math.hypot(p.x-a.x,p.y-a.y)/(.165*width))
   if(d>.01)silver(ctx,a,p,(bows[count-1]||0)*d,0,1,.88,2)
   if(held!==null||back)glimmer(ctx,p,85*unit,.94)
  }
  if(count===3&&time<880){
   drawEdge(2,closing,sweep,fade*.9,2)
   const lead=edge(points[2],points[0],bows[2],sweep)
   glimmer(ctx,lead,135*unit,1-closing)
   // Gold dust follows each arc back toward the willow instead of exploding across the shot.
   for(let i=0;i<15;i++){
    const t=(time-i%5*19)/500
    if(t<0||t>=1)continue
    const j=i%3, a=points[j],b=points[(j+1)%3]
    const offset=(i*.618+t*.52)%1
    const p=edge(a,b,bows[j],j===2?sweep*offset:1-offset)
    ctx.save();ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=Math.sin(t*Math.PI)*fade;ctx.fillStyle='#ffd886'
    const r=1.5+(i%3)*.45,y=p.y-9*Math.sin(i*8+t*5)
    ctx.beginPath();ctx.arc(p.x,y,r,0,Math.PI*2);ctx.fill()
    ctx.globalAlpha*=.17
    ctx.beginPath();ctx.arc(p.x,y,r*2.4,0,Math.PI*2);ctx.fill()
    ctx.restore()
   }
   if(time>260){
    const end={x:width*.185,y:height*.52}
    const q=edge(points[0],end,-height*.032,closing)
    silver(ctx,points[0],q,-height*.02,closing*.8,1,1-closing,2)
    glimmer(ctx,q,135*unit,1-closing)
    if(time>=590&&time<=810)glimmer(ctx,end,182*unit,Math.sin(Math.PI*(time-590)/220))
   }
  }
  if(!active)setAnim(null)
 }
 listen(root,'pointerdown',press)
 listen(root,'pointermove',drag)
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(root,event,cancel)
 listen(window,'blur',cancel)
 listen(window,'resize',cancel)
 listen(document,'visibilitychange',cancel)
 const resize=new ResizeObserver(size)
 resize.observe(root)
 const panel=document.getElementById('panel')
 const pause=new MutationObserver(()=>{if(fx.paused)cancel()})
 if(panel)pause.observe(panel,{attributes:true,attributeFilter:['hidden']})
 size()
 enter('idle','沿水痕寻锋')
 later(280,reveal)
 later(3500,()=>{if(!dead&&phase==='idle')guide.textContent='按住刀尖，沿水痕寻锋'})
 return ()=>{
  dead=true
  release()
  resize.disconnect()
  pause.disconnect()
  setAnim(null)
  clearParticles()
  // win() adds its line as a sibling. Remove it with the stage to avoid a
  // frame in which the default large guide style would appear over dock-10.
  if(root.nextElementSibling?.classList.contains('guide'))root.nextElementSibling.remove()
  root.remove()
 }
}
