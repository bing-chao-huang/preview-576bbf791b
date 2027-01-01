// 换令交锋 · 诗刃重铸. All lengths below are in the registered art's
// coordinate system (tools/split_saber.py), with +u pointing toward the grip.
import {fx,xy} from '../fx.js'

const U=1650, V=320, angle=Math.atan(.48), C=Math.cos(angle), S=Math.sin(angle)
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const ease=t=>1-(1-t)**3
const GLOSS={辞:'告别、辞别。',云:'彩云，指白帝城上空的云霞。',陵:'江陵，今湖北荆州一带。',过:'经过、越过。'}

// Each primary fault goes from the cutting edge to the spine. Its two sides
// belong to adjacent pieces. Only the short tributaries are surface detail.
const faults=[
 [[148,235],[169,189],[166,171],[187,152],[180,143],[203,127],[207,111],[236,72]],
 [[393,235],[372,201],[374,188],[349,166],[355,146],[326,136],[313,113],[286,72]],
 [[499,235],[514,202],[509,183],[540,161],[541,142],[560,139],[553,124],[595,72]],
 [[783,235],[758,202],[731,187],[735,167],[702,145],[709,134],[683,121],[661,72]],
 [[858,235],[876,207],[869,190],[889,176],[894,152],[920,130],[911,123],[937,72]]
]
// Fine chips are baked into the shared edge once, so the bright fault and
// the two halves still register exactly as the fragments part.
function chip(points,seed){
 const out=[points[0]]
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1], [u,v]=points[i]
  const rough=Math.min(5,Math.hypot(u-x,v-y)*.16)
  const d=rough*Math.sin(i*37+seed*7)
  out.push([x+.42*(u-x)+d, y+.42*(v-y)-d*.27],
           [x+.58*(u-x)-d*.73,y+.58*(v-y)],points[i])
 }
 return out
}
const seams=faults.map(chip)
const veins=[
 [[0,235],[0,72]],...seams,[[1110,235],[1110,72]]
]
const homes=[ // Landing positions in the stage, then deviation from the blade angle.
 [.102,.53,-43],[.211,.746,12],[.365,.665,-31],
 [.39,.226,11],[.563,.268,-52],[.508,.794,-15]
]
function polygon(i){
 const path=new Path2D()
 const points=[...veins[i],...veins[i+1].slice().reverse()]
 points.forEach(([x,y],k)=>k?path.lineTo(x,y):path.moveTo(x,y))
 path.closePath()
 return path
}
function trace(ctx,points,t){
 const end=clamp(t)*(points.length-1)
 let [x,y]=points[0]
 ctx.beginPath()
 ctx.moveTo(x,y)
 for(let i=1;i<=Math.ceil(end);i++){
  const f=Math.min(1,end-i+1)
  x+=(points[i][0]-x)*f
  y+=(points[i][1]-y)*f
  ctx.lineTo(x,y)
 }
 return [x,y]
}
function stroke(ctx,width,color){
 ctx.lineWidth=width
 ctx.strokeStyle=color
 ctx.stroke()
}
function glint(ctx,x,y,r){
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'#ffffff')
 g.addColorStop(.12,'#d6fcffed')
 g.addColorStop(.36,'#7ad9ff80')
 g.addColorStop(1,'#509cff00')
 ctx.fillStyle=g
 ctx.fillRect(x-r,y-r,r*2,r*2)
 ctx.beginPath()
 ctx.moveTo(x-r*1.9,y+2)
 ctx.lineTo(x,y-2)
 ctx.lineTo(x+r*1.9,y-2)
 ctx.lineTo(x,y+2)
 ctx.fillStyle='#f1ffffba'
 ctx.fill()
}
const branches=faults.map((line,i)=>{
 const dir=i%2?-1:1
 const [x,y]=line[3], [a,b]=line[5], [c,d]=line[2]
 return [
  {path:chip([[x,y],[x-dir*23,y-9],[x-dir*27,y-21],[x-dir*50,y-24],[x-dir*(65+i*7),y-49]],i),at:.43},
  {path:chip([[a,b],[a+dir*16,b+3],[a+dir*38,b-16],[a+dir*(53+i*6),b-20]],i+5),at:.72},
  {path:chip([[c,d],[c+dir*30,d+2],[c+dir*47,d-9],[c+dir*67,d-8]],i+8),at:.29}
 ]
})
function fracture(ctx,line,i,t,heat){
 if(t<=0||heat<=0)return
 const dir=i%2?-1:1
 ctx.save()
 ctx.lineJoin='round'
 ctx.lineCap='round'
 ctx.globalAlpha=heat
 const tip=trace(ctx,seams[i],t)
 // The dark side of the cut survives after the moving specular highlight.
 stroke(ctx,10,'#000715cb')
 stroke(ctx,6,'#030915')
 ctx.save()
 ctx.translate(-2*dir,0)
 stroke(ctx,28,'#2084ed20')
 stroke(ctx,16,'#56cfff4a')
 stroke(ctx,7,'#67ceffac')
 stroke(ctx,3.5,'#e4fcff')
 ctx.restore()
 for(const {path,at} of branches[i]){
  if(t<=at)continue
  const k=clamp((t-at)*3.3)
  trace(ctx,path,k)
  stroke(ctx,3,'#021026c2')
  stroke(ctx,1.5,'#c6eaff')
  trace(ctx,path,k*.52)
  stroke(ctx,3.2,'#d6faff')
 }
 if(t<1)glint(ctx,...tip,57)
 else if(t<1.58)glint(ctx,...line[3],(1.58-t)*59)
 ctx.restore()
}
function sweep(ctx,x,width,strength,gold=false){
 ctx.save()
 ctx.globalAlpha=clamp(strength)
 const light=ctx.createLinearGradient(x-width,115,x+width,115+width*.55)
 light.addColorStop(0,'#fff0')
 light.addColorStop(.31,gold?'#ffad3838':'#138aff38')
 light.addColorStop(.49,gold?'#fff0aeef':'#d2fbffec')
 light.addColorStop(.52,'white')
 light.addColorStop(.62,gold?'#ffe48e95':'#95d7ff93')
 light.addColorStop(1,'#fff0')
 ctx.fillStyle=light
 ctx.fillRect(x-width-90,0,2*width+180,V)
 ctx.restore()
}
function cutFace(img,path,x,w,bevel=true){
 const cv=document.createElement('canvas')
 cv.width=w
 cv.height=166
 const ctx=cv.getContext('2d')
 ctx.translate(-x,-72)
 ctx.clip(path)
 ctx.drawImage(img,0,0)
 if(!bevel)return cv
 ctx.globalCompositeOperation='source-atop'
 ctx.strokeStyle='#091531cd'
 ctx.lineWidth=11
 ctx.stroke(path)
 const highlight=ctx.createLinearGradient(0,90,0,213)
 highlight.addColorStop(0,'#7d94b4')
 highlight.addColorStop(.27,'#f7ffff')
 highlight.addColorStop(.53,'#9fb5c9')
 highlight.addColorStop(.83,'#e6faff')
 highlight.addColorStop(1,'#6c7896')
 ctx.strokeStyle=highlight
 ctx.lineWidth=3.4
 ctx.stroke(path)
 return cv
}
const template=`
 <div class="saber-reforge-stage touch" data-phase="loading">
  <div class="saber-reforge-title">诗刃重铸 · 取辞陵云过</div>
  <div class="saber-axis" hidden>
   <img class="saber-reveal" alt="诗刃正面" draggable="false">
   <img class="saber-reverse" alt="诗刃背面" hidden draggable="false">
   <canvas class="saber-base" width="1650" height="320"></canvas>
   <img class="saber-sheath" alt="刀鞘" draggable="false">
   <img class="saber-hilt" alt="刀柄" draggable="false">
   <div class="saber-pieces" hidden></div>
  </div>
  <div class="saber-read" hidden>
   <div class="saber-poem">
    <div><small>正面 · 旧令</small>朝<button>辞</button>白帝彩<button>云</button>间<br>千里江<button>陵</button>一日还</div>
    <div><small>背面 · 新令</small>两岸猿声啼不住<br>轻舟已<button>过</button>万重山</div>
   </div>
   <button class="saber-confirm">收起诗刃，继续交锋</button>
  </div>
  <div class="saber-guide" role="status"></div>
 </div>`

export function mountSaberReforge({el,listen,setAnim,elapsed,later,burst,clearParticles,cue,win,W,H}){
 el.innerHTML=template
 const root=el.firstElementChild
 const find=s=>root.querySelector('.saber-'+s)
 const axis=find('axis'), blade=find('reveal'), back=find('reverse')
 const sheath=find('sheath'), grip=find('hilt'), canvas=find('base'), ctx=canvas.getContext('2d')
 const tray=find('pieces'), read=find('read'), guide=find('guide')
 const pieces=[]
 let scale=1, phase, dead=false, held=null, pull=0, flipped=false, tipId=0
 function say(text){if(guide.textContent!==text)guide.textContent=text}
 function enter(next,text){
  phase=root.dataset.phase=next
  say(text)
 }
 function local(x,y){
  const dx=(x-W()/2)/scale,dy=(y-H()*.49)/scale
  return [U/2+C*dx+S*dy,V/2-S*dx+C*dy]
 }
 function stage(u,v){
  return [W()/2+scale*(C*(u-U/2)-S*(v-V/2)),H()*.49+scale*(S*(u-U/2)+C*(v-V/2))]
 }
 function animate(ms,update,done){
  const start=elapsed()
  setAnim(()=>{
   const t=clamp((elapsed()-start)/(fx.low?ms*.35:ms))
   update(t)
   if(t===1){setAnim(null);done()}
  })
 }
 const clear=()=>ctx.clearRect(0,0,U,V)
 function mask(image){
  ctx.globalCompositeOperation='destination-in'
  ctx.drawImage(image,0,0)
  ctx.globalCompositeOperation='source-over'
 }
 function moveSheath(distance){
  pull=clamp(distance,0,1120+W()/(2*scale*C))
  sheath.style.transform='translate3d('+(-pull/U*100)+'%,0,0)'
  clear()
  if(pull>0&&pull<1140){
   // A small reflection on the newly exposed steel follows the ferrule.
   sweep(ctx,1090-pull,80,Math.min(.68,pull/55))
   mask(blade)
  }
 }
 const instruction='沿刀身向左上方拖出刀鞘'
 function releaseSheath(speed,cancelled){
  const start=pull
  if(cancelled||start*scale<7||(start*scale<20&&speed*scale<.32)){
   enter('reset',instruction)
   animate(165,t=>moveSheath(start*(1-ease(t))),()=>enter('idle',instruction))
   return
  }
  enter('throw','')
  cue('blade')
  // Scalar travel only. Even a crosswise flick cannot yaw the scabbard.
  const end=Math.max(start,1110+W()/(2*scale*C)-U/2+90)
  const duration=clamp((end-start)/(2.35+Math.max(0,speed)*.68),240,650)
  animate(duration,t=>moveSheath(start+(end-start)*(t+.28*Math.sin(Math.PI*t))),()=>{
   sheath.hidden=true
   clear()
   later(135,crack)
  })
 }
 function crack(){
  enter('crack','裂纹沿刀刃蔓延，旧令正在崩解')
  cue('blade')
  // A traveling reflection, then the sharp cuts and their smaller forks.
  const onset=[.082,.206,.401,.493,.581],duration=[.175,.231,.145,.202,.247]
  animate(1380,t=>{
   clear()
   const wave=-65+t*1490
   sweep(ctx,wave,154,.72)
   // Tip chips first, then a short catch before the central break races
   // through the remaining steel.
   const flash=clamp((t-.875)/.125)**2
   faults.forEach((line,i)=>{
    const q=(t-onset[i])/duration[i]
    fracture(ctx,line,i,q,clamp(1-(q-1)*.105+flash,.56,1))
    if(q>0&&q<.46)glint(ctx,...line[1],54*(1-q/.46))
    if(flash)glint(ctx,...line[3],flash*108)
   })
   if(flash){
    ctx.fillStyle='rgba(185,234,255,'+flash*.6+')'
    ctx.fillRect(0,0,U,V)
    sweep(ctx,1150-(t-.875)*10000,255,flash)
   }
   mask(blade)
  },scatter)
 }
 function makePiece(i){
  const path=polygon(i)
  const xs=[...veins[i],...veins[i+1]].map(p=>p[0])
  const x=Math.min(...xs), w=Math.max(...xs)-x
  const node=document.createElement('div'), flip=document.createElement('div')
  node.className='saber-piece'
  flip.className='saber-flip'
  Object.assign(node.style,{left:x/U*100+'%',top:72/V*100+'%',width:w/U*100+'%',height:166/V*100+'%'})
  flip.append(cutFace(blade,path,x,w),cutFace(back,path,x,w))
  node.append(flip)
  tray.append(node)
  return {node,flip,path,x,w,u:x+w/2,v:155,i,placed:false,reversed:false}
 }
 function pose(p,x,y,deg){
  p.node.style.transform='translate('+100*x/p.w+'%,'+100*y/166+'%) rotate('+deg+'deg)'
 }
 function layout(){
  if(axis.hidden)return
  scale=parseFloat(getComputedStyle(axis).width)/U
  for(const p of pieces){
   const [x,y,r]=homes[p.i]
   const [u,v]=local(W()*x,H()*y)
   p.dx=u-p.u
   p.dy=v-p.v
   p.r=r
   if(phase==='puzzle'&&!p.placed&&p!==held?.piece)pose(p,p.dx,p.dy,r)
  }
 }
 function target(piece){
  clear()
  ctx.drawImage(blade,0,0)
  ctx.globalCompositeOperation='source-in'
  ctx.fillStyle='#1d1a19ae'
  ctx.fillRect(0,0,U,V)
  ctx.globalCompositeOperation='source-atop'
  for(const p of pieces){
   if(p===piece){
    ctx.fillStyle='#ffc2599c'
    ctx.fill(p.path)
   }
   ctx.strokeStyle=p===piece?'#ffeeb0':'#efc379a8'
   ctx.lineWidth=p===piece?7:2
   ctx.stroke(p.path)
  }
  // A fine metal rim on the exact exterior, not a rectangular drop zone.
  ctx.globalCompositeOperation='destination-over'
  ctx.globalAlpha=.52
  ctx.shadowColor='#ffda86'
  ctx.shadowBlur=4
  ctx.drawImage(blade,0,0)
  ctx.shadowBlur=0
  ctx.globalAlpha=1
  ctx.globalCompositeOperation='source-over'
 }
 const puzzleHint='轻点碎片翻面，拖近刀影自动吸附'
 function scatter(){
  enter('scatter','')
  blade.hidden=true
  // Preserve the last lit image across the swap, split along the same
  // cuts as the steel. Each ember fades with its piece in flight.
  for(const p of pieces){
   p.light=cutFace(canvas,p.path,p.x,p.w,false)
   p.light.className='saber-afterglow'
   p.node.append(p.light)
  }
  tray.hidden=false
  target()
  canvas.style.opacity='0'
  cue('blade')
  for(const line of faults)burst(stage(...line[3]),9,.8)
  animate(815,t=>{
   canvas.style.opacity=clamp(t*2.5)
   for(const p of pieces){
    const progress=clamp((t-p.i*.018)/.91)
    const k=ease(progress)
    if(p.light){
     p.light.style.opacity=clamp(1-progress/.21)
     if(progress>=.21){
      p.light.remove()
      p.light=null
     }
    }
    const loft=fx.low?0:Math.sin(k*Math.PI)
    pose(p,p.dx*k-55*loft,p.dy*k-98*loft,p.r*k+loft*(p.i%2?12:-15))
    if(!p.reversed&&k>.52&&(p.i===1||p.i===4))turnPiece(p)
   }
  },()=>enter('puzzle',puzzleHint))
 }
 function turnPiece(p){
  p.reversed=!p.reversed
  p.flip.classList.toggle('flipped',p.reversed)
 }
 function dragPiece(h,u,v){
  const p=h.piece
  const dx=u-h.u,dy=v-h.v
  if(!h.moved&&Math.hypot(dx,dy)*scale<5)return
  h.moved=true
  const x=p.dx+dx,y=p.dy+dy
  const d=Math.hypot(x,y)
  const attract=clamp(1-d/300)
  h.snap=d<205
  p.node.classList.toggle('magnetic',h.snap&&!p.reversed)
  const factor=p.reversed?1:1-.85*attract
  pose(p,x*factor,y*factor,p.r*(1-attract))
  say(p.reversed?'这一片是背面，轻点翻回正面':h.snap?'松手归位':'拖向亮起的刀影')
 }
 function releasePiece(h,cancelled){
  const p=h.piece
  p.node.classList.remove('dragging','magnetic')
  target()
  if(!cancelled&&!h.moved){
   turnPiece(p)
   cue('paper')
  }
  if(!cancelled&&h.snap&&!p.reversed){
   p.placed=true
   p.node.classList.add('placed')
   pose(p,0,0,0)
   cue('step')
   later(180,()=>burst(stage(p.u,p.v),11,.6))
   if(pieces.every(part=>part.placed)){
    enter('joining','')
    later(275,reforge)
    return
   }
  }else pose(p,p.dx,p.dy,p.r)
  if(!h.moved&&!cancelled){
   say(p.reversed?'已翻至背面，轻点翻回正面':'已翻至正面，拖入亮起的刀影')
   return
  }
  say(h.moved&&p.reversed&&!cancelled?'轻点翻回正面，再拖入刀影':puzzleHint)
 }
 function reforge(){
  enter('reforge','诗刃重铸')
  tray.replaceChildren()
  pieces.length=0
  blade.hidden=false
  canvas.style.zIndex=4
  const whole=document.createElement('canvas')
  whole.width=U
  whole.height=V
  const m=whole.getContext('2d')
  m.drawImage(blade,0,0)
  m.drawImage(grip,0,0)
  cue('blade')
  const mend=t=>{
   const wave=-130+(U+400)*t
   clear()
   faults.forEach((line,i)=>fracture(ctx,line,i,1,clamp((line[3][0]-wave+45)/80)*.8))
   sweep(ctx,wave,198,1,true)
   glint(ctx,wave,111,58)
   mask(whole)
  }
  mend(0)
  animate(1190,mend,()=>{
   clear()
   read.hidden=false
   enter('read',readHint)
  })
 }
 const readHint='左右滑动翻看刀身，轻点金字释义'
 function rotate(value){
  const radians=value*Math.PI
  axis.style.setProperty('--turn',Math.max(.025,Math.abs(Math.cos(radians))))
  blade.hidden=value>.5
  back.hidden=!blade.hidden
 }
 function down(e){
  if(held||fx.paused||e.button>0||e.target.closest('.saber-read'))return
  const [x,y]=xy(e), [u,v]=local(x,y)
  const h={id:e.pointerId,u,v,x,time:e.timeStamp,speed:0}
  if(phase==='idle'){
   const pad=12/scale
   if(u<0-pad||u>1060||v<70-pad||v>239+pad)return
   enter('pulling','')
  }else if(phase==='puzzle'){
   const piece=pieces.find(p=>!p.placed&&p.node.contains(e.target))
   if(!piece)return
   h.piece=piece
   piece.node.classList.add('dragging')
   target(piece)
  }else if(phase!=='read')return
  e.preventDefault()
  held=h
  root.setPointerCapture(h.id)
 }
 function move(e){
  if(!held||held.id!==e.pointerId||fx.paused)return
  const h=held,[x,y]=xy(e),[u,v]=local(x,y)
  if(phase==='pulling'){
   const distance=Math.max(0,h.u-u)
   const dt=e.timeStamp-h.time
   if(dt>0)h.speed=(distance-pull)/dt*.68+h.speed*.32
   h.time=e.timeStamp
   moveSheath(distance)
  }else if(phase==='puzzle')dragPiece(h,u,v)
  else if(phase==='read'){
   h.turn=clamp(Math.abs(x-h.x)/(W()*.26))
   rotate(flipped?1-h.turn:h.turn)
  }
 }
 function up(e){
  if(!held||held.id!==e.pointerId)return
  const cancelled=fx.paused||e.type!=='pointerup'
  const h=held
  // A pointerup at the same coordinate has no extra travel. Do not
  // attenuate the flick twice or keep a stale velocity after a long hold.
  if(phase==='pulling'){
   const u=local(...xy(e))[0]
   if(!cancelled&&Math.abs(h.u-u-pull)>.5)move(e)
   h.speed*=clamp(1-(e.timeStamp-h.time)/110)
  }else if(!cancelled)move(e)
  held=null
  if(root.hasPointerCapture(e.pointerId))root.releasePointerCapture(e.pointerId)
  if(phase==='pulling')releaseSheath(h.speed,cancelled)
  else if(phase==='puzzle')releasePiece(h,cancelled)
  else if(phase==='read'){
   const from=h.turn||0, to=!cancelled&&from>.34?1:0
   if(!from)return
   enter('turn',readHint)
   animate(250,t=>{
    const k=from+(to-from)*ease(t)
    rotate(flipped?1-k:k)
   },()=>{
    if(to)flipped=!flipped
    enter('read',readHint)
   })
  }
 }
 listen(root,'pointerdown',down)
 listen(root,'pointermove',move)
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(root,type,up)
 listen(read,'click',e=>{
  if(phase!=='read'||fx.paused||!e.target.closest('button'))return
  const id=++tipId
  if(e.target.closest('.saber-confirm')){
   enter('done','')
   read.hidden=true
   burst(stage(960,157),20)
   win('辞陵云过 · 此令已过',900)
  }else{
   const ch=e.target.textContent
   say(ch+'  ·  '+GLOSS[ch])
   later(2400,()=>{if(tipId===id&&phase==='read')say(readHint)})
  }
 })
 const observer=new ResizeObserver(layout)
 observer.observe(root)
 axis.style.setProperty('--tilt',angle+'rad')
 const layers={blade,reverse:back,sheath,grip}
 Promise.all(Object.entries(layers).map(([name,img])=>{
  img.src='art/interactions/saber-axis-'+name+'.webp'
  return img.decode()
 })).then(()=>{
  if(dead)return
  for(let i=0;i<homes.length;i++)pieces.push(makePiece(i))
  axis.hidden=false
  layout()
  enter('idle',instruction)
 }).catch(error=>{
  if(dead)return
  console.error(error)
  enter('error','诗刃载入失败，请刷新重试')
 })
 return ()=>{
  dead=true
  observer.disconnect()
  setAnim(null)
  clearParticles()
  el.replaceChildren()
 }
}
