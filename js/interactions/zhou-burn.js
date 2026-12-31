import {heatedPaper,makeEmbers} from './zhou-fire.js'
import {fx,xy} from '../fx.js'

const base='art/interactions/zhou-'
export const assetsConfig={
 paper:base+'letter-paper.png',lamp:base+'candle-lamp.png',
 flame:base+'candle-flame.png',ash:base+'ash-sprite.png'
}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const box=(node,x,y,w,h)=>Object.assign(node.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
let resources
export function warmBurn(){
 if(!resources)resources=Promise.all(Object.values(assetsConfig).map(async src=>{
  const img=new Image()
  img.src=src
  await img.decode()
  return img
 })).catch(e=>{resources=null;throw e})
 return resources
}

// Text and the paper fibres share one alpha mask, including each vermilion stroke.
function writeLetter(canvas,paper,poem){
 const n=canvas.width,ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.save()
 ctx.scale(n/800,n/800)
 ctx.drawImage(paper,0,0,800,800)
 ctx.globalCompositeOperation='source-atop'
 const light=ctx.createLinearGradient(0,0,680,800)
 light.addColorStop(0,'#421e0645');light.addColorStop(.56,'#9a5d1b22');light.addColorStop(1,'#f3b85442')
 ctx.fillStyle=light;ctx.fillRect(0,0,800,800)
 function glyph(ch,x,y,size,ink){
  ctx.font=size+'px Fei, STKaiti, serif'
  const m=ctx.measureText(ch)
  ctx.fillStyle=ink
  ctx.fillText(ch,x-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
 }
 function circle(x,y,j){
  ctx.save();ctx.translate(x,y);ctx.rotate(-.3+j*.16)
  ctx.strokeStyle='#992e1be0';ctx.lineCap='round'
  ctx.beginPath();ctx.moveTo(-9,-45)
  ctx.bezierCurveTo(-63,-34,-57,46,-2,46);ctx.bezierCurveTo(56,46,64,-52,-5,-45)
  ctx.lineWidth=5.6;ctx.stroke()
  ctx.beginPath();ctx.moveTo(19,-41);ctx.bezierCurveTo(-33,-64,-69,-8,-37,28)
  ctx.lineWidth=2;ctx.stroke();ctx.restore()
 }
 Array.from(poem[0]).forEach((c,i)=>glyph(c,703,138+i*77,67,'#653018'))
 ctx.fillStyle='#78381a77';ctx.fillRect(633,99,1.5,589)
 for(let i=1;i<poem.length;i++){
  const x=551-(i-1)*122
  Array.from(poem[i]).forEach((c,j)=>{
   const y=109+j*95+(j>1?6:0)
   glyph(c,x,y,j===1?76:82,'#28180f')
   if(j===1)circle(x,y,i)
  })
 }
 ctx.restore()
 return ctx
}

export function mountBurn(api){
 const {el,poems,win,setAnim}=api
 el.innerHTML='<div class="zhou-burn" data-phase="idle"><div role="status">展笺中…</div></div>'
 const root=el.firstChild
 let disposed=false,zhouBurn
 async function start(){
  try{
   const [[paper,lamp,flame,ash]]=await Promise.all([warmBurn(),document.fonts.load('64px Fei',poems[1].join(''))])
   if(disposed)return
   root.innerHTML='<div class="lamp-foot"></div><img draggable="false" class="lamp" alt="铜烛台"><div class="warmth"></div><img class="flame" alt="烛火"><button class="zhou-sheet" aria-label="按住诗笺，移向烛火"><canvas></canvas></button><canvas class="embers" aria-hidden="true"></canvas><div class="zhou-lead">将诗笺移至烛火</div><button hidden class="zhou-borrow">借火</button>'
   root.querySelector('.zhou-sheet').setAttribute('aria-label',poems[1].join('，')+'。拖向烛火')
   root.querySelector('.lamp').src=lamp.src
   root.querySelector('.flame').src=flame.src
   zhouBurn=createBurn(root,paper,ash,api)
   zhouBurn.onComplete(()=>win('王九是花',1780))
   setAnim(zhouBurn.tick)
  }catch(err){
   if(disposed)return
   root.innerHTML='<div role="status"><button>诗笺载入失败，点此重试</button></div>'
   root.querySelector('button').onclick=()=>{root.querySelector('button').disabled=true;start()}
   console.error('zhou-11',err)
  }
 }
 start()
 return ()=>{disposed=true;setAnim(null);zhouBurn?.destroy()}
}

function createBurn(root,paper,ash,api){
 const {poems,act,cue,W,H,elapsed}=api
 const get=s=>root.querySelector('.'+s)
 const sheet=get('zhou-sheet'),lamp=get('lamp'),foot=get('lamp-foot'),flame=get('flame'),glow=get('warmth'),lead=get('zhou-lead'),assist=get('zhou-borrow')
 const canvas=sheet.firstChild,effects=get('embers')
 const ctx=effects.getContext('2d')
 const zhouBurnState={phase:'idle',dragStarted:false,heat:0,overlap:0,burnProgress:0,revealIndex:0,completed:false,rewardApplied:false}
 const s=zhouBurnState
 let w,h,pw,ph,x,y,homeX,homeY,wickX,wickY,flameH,ink
 let lampX,lampY,lampEntryStart=0,lampEntry=0
 function layout(){
  w=W();h=H()
  pw=Math.min(w*.248,h*.47);ph=h*.44
  homeX=w*.204-pw/2;homeY=h*.235
  x=homeX;y=homeY
  wickX=w*.44;wickY=h*.59;flameH=h*.123
  // 烛台直接在案头目标位置出现，避免从左侧平移造成舞台感断裂。
  lampX=wickX;lampY=wickY
  placeLamp(lampX,lampY)
  box(sheet,0,0,pw,ph)
  const ratio=Math.min(2,devicePixelRatio||1)
  canvas.width=canvas.height=Math.round(clamp(ph*ratio,370,680))
  ink=writeLetter(canvas,paper,poems[1])
  surface=heatedPaper(ink)
  effects.width=Math.round(w*ratio);effects.height=Math.round(h*ratio)
  ctx.setTransform(ratio,0,0,ratio,0,0)
 }
 function placeLamp(cx,cy){
  const lh=h*.245,lw=lh*lamp.naturalWidth/lamp.naturalHeight
  const fh=flameH*1.73,fw=fh*flame.naturalWidth/flame.naturalHeight
  box(foot,cx-lw*.69,cy+lh*.665,lw*1.5,lh*.20)
  box(lamp,cx-lw*.5,cy-lh*.216,lw,lh)
  box(flame,cx-fw*.5,cy-fh*.976,fw,fh)
  box(glow,cx-.34*h,cy-.413*h,.68*h,.72*h)
 }
 function updateLampEntry(now){
  lampEntry=ease((now-lampEntryStart)/760)
  const body=ease((lampEntry-.14)/.86)
  const flameIn=ease((lampEntry-.06)/.94)
  const glowIn=ease(lampEntry/.68)
  lamp.style.opacity=body
  foot.style.opacity=body*.86
  flame.style.opacity=flameIn
  lamp.style.transform='scale('+(0.94+.06*body)+')'
  glow.style.setProperty('--entry',glowIn)
 }
 function place(scale=1){
  sheet.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+') rotate('+(-1.8*(1-s.heat))+'deg)'
 }
 function light(now,lean=0){
  const flicker=.032*Math.sin(now/133)+.015*Math.cos(now/39)
  flame.style.transform='rotate('+(-6*lean+(.95-.65*lean)*Math.sin(now/214))+'deg) scaleY('+(1+flicker+s.heat*.22)+')'
  glow.style.opacity=clamp((.69+flicker*2+s.heat*.24)*lampEntry)
 }
 const message=makeCipher(ctx,ash)
 const embers=makeEmbers(ctx,ash)
 const stop=new AbortController()
 const listen=(t,type,fn)=>t.addEventListener(type,fn,{signal:stop.signal})
 let surface,held=null,contact=null,started=null,animation=null,misses=0
 let callback,dead=false,lastGlow=-1,smokeUntil=0
 let pose='',wasBurning=false,lastTick=performance.now(),contactTime=0
 function phase(name){s.phase=name;root.dataset.phase=name}
 function expression(name){
  if(pose!==name){pose=name;act.expression(name)}
 }
 function release(){
  const id=held?.id
  held=null
  if(id!=null&&sheet.hasPointerCapture(id))sheet.releasePointerCapture(id)
 }
 function reset(){
  if(dead)return
  release()
  animation=contact=started=null;lastGlow=-1;misses=smokeUntil=0;wasBurning=false
  Object.assign(s,{dragStarted:false,heat:0,overlap:0,burnProgress:0,revealIndex:0,completed:false,rewardApplied:false})
  if(pose)expression('Exp_Y04')
  phase('idle');delete root.dataset.revealed
  surface.reset();embers.reset();ctx.clearRect(0,0,w,h)
  sheet.disabled=sheet.hidden=lead.hidden=false;assist.hidden=true
  sheet.style.removeProperty('filter');lamp.style.removeProperty('filter')
  flame.style.removeProperty('filter')
  lead.style.opacity=1
  x=homeX;y=homeY;place();lampX=wickX;lampY=wickY;placeLamp(lampX,lampY);lampEntryStart=performance.now();lampEntry=0;updateLampEntry(lampEntryStart);light(0)
 }
 function beginDrag(e){
  if(dead||fx.paused||s.phase!=='idle'||held||animation||e.button!==0||!e.isPrimary)return
  const [a,b]=xy(e)
  sheet.setPointerCapture(e.pointerId)
  held={id:e.pointerId,a,b,travel:0}
  phase('dragging')
 }
 // Intersection is relative to the small hot rectangle inside the visible flame.
 // Both the paper's deckle and the thin halo are excluded from the hit area.
 function move(left,top,now){
  // Keep the whole sheet inside a generous stage-safe area. The player can
  // approach the flame from any direction instead of following a short rail.
  x=clamp(left,-pw*.16,w-pw*.84)
  y=clamp(top,h*.085,h-ph-Math.max(18,h*.055))
  const hotW=h*.026,hotH=flameH*.54,hotX=wickX-hotW*.5,hotY=wickY-flameH*.78
  const edge=x+pw*.976
  const dx=Math.max(0,Math.min(hotX+hotW,edge)-Math.max(hotX,x+pw*.025))
  const dy=Math.max(0,Math.min(hotY+hotH,y+ph*.96)-Math.max(hotY,y+ph*.035))
  s.overlap=clamp(dx*dy/(hotW*hotH))
  const gap=Math.max(0,wickX-edge)
  s.heat=1-ease(gap/(h*.245))
  if(s.overlap>=.35){
   if(started===null){
    contactTime=performance.now()
    started=now+clamp(contactTime-lastTick,0,80)
    phase('heating');expression('Exp_Y02')
   }
  }else if(started!==null){
   started=null;phase('dragging');expression('Exp_Y04')
  }
  contact={x:clamp((wickX-x)/pw,.9,.976),y:clamp((wickY-flameH*.54-y)/ph,.08,.94)}
  surface.reflect(s.heat,contact.y)
  sheet.style.filter='drop-shadow('+(-.5-s.heat*1.5)+'cqh '+(1.4-s.heat*.6)+'cqh 1.2cqh #0d040378)'
  place()
 }
 function updateDrag(e){
  if(!held||e.pointerId!==held.id||fx.paused)return
  const [a,b]=xy(e),dx=a-held.a,dy=b-held.b
  held.travel=Math.max(held.travel,Math.hypot(dx,dy))
  if(held.travel<5)return
  if(!s.dragStarted){
   s.dragStarted=true;lead.style.opacity=0;assist.hidden=true;cue('paper')
  }
  move(homeX+dx,homeY+dy,elapsed())
 }
 function rebound(missed){
  const now=elapsed()
  if(missed){
   misses++;embers.smoke(x+.9*pw,y+.9*ph,now);smokeUntil=now+680
  }
  animation={x,y,heat:s.heat,start:now,kind:'back'}
  s.overlap=0;started=null;phase('dragging')
  if(pose)expression('Exp_Y04')
 }
 function releaseDrag(e){
  if(!held||held.id!==e.pointerId)return
  const cancel=e.type!=='pointerup'||fx.paused
  if(!cancel)updateDrag(e)
  release()
  if(!s.dragStarted){phase('idle');return}
  if(cancel||s.overlap<.35)rebound(!cancel)
  // Releasing inside the flame leaves the sheet in place for the rest of the dwell.
 }
 function borrow(){
  if(dead||fx.paused||s.phase!=='idle'||misses<2||animation)return
  assist.hidden=true;lead.style.opacity=0;cue('paper')
  s.dragStarted=true;animation={start:elapsed(),kind:'auto'};phase('dragging')
 }
 function animateMove(now){
  const a=animation
  if(a.kind==='auto'){
   const t=ease((now-a.start)/630)
   move(homeX+(wickX-pw*.966-homeX)*t,homeY-h*.026*t,now)
   if(t===1)animation=null
  }else{
   const t=ease((now-a.start)/360)
   x=a.x+(homeX-a.x)*t;y=a.y+(homeY-a.y)*t
   s.heat=a.heat*(1-t);surface.reflect(s.heat,contact.y);place()
   if(t===1){
    s.dragStarted=false;animation=null;phase('idle')
    sheet.style.removeProperty('filter');assist.hidden=misses<2
   }
  }
 }
 function tick(){
  if(dead)return
  const now=elapsed()
  lastTick=performance.now()
  updateLampEntry(performance.now())
  if(s.completed)return
  if(animation)animateMove(now)
  const t=started===null?0:Math.max(0,now-started)
  if(t>=260&&s.phase==='heating'&&performance.now()-contactTime<260)return
  if(t>=260&&s.phase==='heating'){
   release();animation=null;phase('burning')
   surface.ignite(contact);sheet.disabled=true
   cue('fire')
  }
  if(t||s.heat||now-lastGlow>=40){
   light(now,ease(t/240)*(1-ease((t-2800)/680)))
   lastGlow=now
  }
  if(t>=260||smokeUntil){
   ctx.clearRect(0,0,w,h)
   if(now>smokeUntil)smokeUntil=0
   if(t>=260){
    s.burnProgress=clamp((t-260)/3100)
    flame.style.filter='brightness('+(1+.1*ease((t-230)/360)*(1-ease((t-2900)/650)))+')'
    if(t<3460){
     place();surface.paint(t)
     if(t<1600){
      // Light spills around the deckled edge and dies away as the hole opens.
      const r=h*.115
      ctx.save();ctx.globalCompositeOperation='lighter'
      ctx.globalAlpha=(1-ease((t-880)/720))*.82
      ctx.drawImage(flame,wickX-r*.34,wickY-r*1.88,r*.69,r*1.9)
      ctx.restore()
     }
     if(t>900&&!wasBurning){wasBurning=true;sheet.style.filter='none'}
    }else{sheet.hidden=true}
    embers.feed(t,now,()=>{
     const p=surface.point()
     return {x:x+pw*(.5+(p.x-.5)),y:y+ph*(.5+(p.y-.5))}
    })
    s.heat=1-ease((t-2860)/670)
   }
   embers.draw(now,clamp(h/600,.7,1.45),1-ease((t-3860)/340))
  }
  if(t>=revealStart){
   if(s.phase!=='revealing'){phase('revealing');expression('Exp_Y03')}
   if(t>=3380)expression('Exp_Y05')
   const count=Math.min(4,1+Math.floor((t-revealStart)/letterGap))
   if(count>s.revealIndex){
    s.revealIndex=count;root.dataset.revealed=cipher.slice(0,count)
   }
  }
  if(t>=revealStart-230)message.draw(t,x+pw*.5,y+ph*.378,Math.min(.228*pw,h*.105))
  if(t>=revealEnd&&!s.rewardApplied){
   phase('complete');s.completed=true;s.rewardApplied=true
   callback?.()
  }
 }
 function resize(){
  if(dead||w===W()&&h===H()||!W()||!H())return
  const ox=wickX,oldWidth=pw,oldHeight=h,ax=x,ay=y
  layout()
  if(s.phase==='burning'||s.phase==='revealing'||s.phase==='heating'){
   release();animation=null
   x=wickX-(ox-ax)/oldWidth*pw;y=h*ay/oldHeight
   surface.ignite(contact);place()
  }else reset()
 }
 function destroy(){
  if(dead)return
  dead=true;release();stop.abort();observer.disconnect();embers.destroy()
  animation=callback=contact=surface=null
  message.destroy()
  assist.hidden=true;sheet.disabled=true
 }
 layout();reset()
 const observer=new ResizeObserver(resize);observer.observe(root)
 const zhouBurn={beginDrag,updateDrag,releaseDrag,reset,destroy,tick,onComplete(fn){callback=fn}}
 listen(sheet,'pointerdown',beginDrag);listen(sheet,'pointermove',updateDrag)
 for(const ev of ['pointercancel','pointerup','lostpointercapture'])listen(sheet,ev,releaseDrag)
 listen(assist,'click',borrow)
 return zhouBurn
}

// Stroke centre lines in the existing 168px Fei face, on a 200px tile.
// They only time the fire. The actual font supplies every visible pixel.
const cipher='王九是花'
const penPaths=[
 [[51,55,124,47],[94,50,92,133],[60,94,120,86],[25,151,94,135,169,140]],
 [[82,34,72,84,55,127,26,158],[39,94,106,76,96,117,107,144,157,155,170,129]],
 [[67,38,69,89],[66,39,111,34,106,83],[70,61,95,56],[74,83,106,79],[34,116,98,99,141,95],[94,99,94,145],[95,123,121,121],[74,113,56,148,30,172],[64,131,104,150,154,161,168,158]],
 [[57,68,81,61],[75,30,81,80],[110,56,136,56],[119,26,112,60,96,84],[82,80,61,117,25,158],[70,116,68,167],[134,87,109,115,82,143],[105,82,101,146,111,162,150,170,165,156,164,129]]
]
const revealStart=3000,letterGap=120,scatterStart=4520,revealEnd=5080
function emberLetter(ch,index){
 const tile=document.createElement('canvas'),n=200
 tile.width=tile.height=n
 const ink=tile.getContext('2d',{willReadFrequently:true})
 ink.font='168px Fei,STKaiti,serif'
 const m=ink.measureText(ch)
 ink.fillText(ch,100-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2,100+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
 const source=ink.getImageData(0,0,n,n).data
 const frame=ink.createImageData(n,n),out=frame.data
 const halo=document.createElement('canvas')
 halo.width=halo.height=n
 const shade=halo.getContext('2d')
 shade.shadowColor='#110907e6';shade.shadowBlur=12;shade.shadowOffsetY=3
 shade.drawImage(tile,0,0)
 shade.shadowColor='#421806ba';shade.shadowBlur=5
 shade.drawImage(tile,0,0)
 const path=[],dots=[]
 // Compact the 200² mask down to ink pixels. No path searches during playback.
 const count=source.reduce((sum,v,k)=>sum+((k%4===3&&v>0)?1:0),0)
 const ids=new Uint32Array(count),arrival=new Float32Array(count)
 const departure=new Float32Array(count),gold=new Float32Array(count)
 let cursor=0
 let seed=451+index*97,total=0
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(const line of penPaths[index]){
  for(let i=2;i<line.length;i+=2){
   const x=line[i-2],y=line[i-1],dx=line[i]-x,dy=line[i+1]-y,len=Math.hypot(dx,dy)
   path.push({x,y,dx,dy,len,at:total})
   total+=len
  }
 }
 // Reuse the same fibre texture for the glowing front and the crumbling edge.
 for(let j=3;j<source.length;j+=4){
  if(!source[j])continue
  const x=(j>>2)%n,y=Math.floor((j>>2)/n)
  let nearest=Infinity,along=0
  for(const line of path){
   const a=x-line.x,b=y-line.y
   const u=clamp((a*line.dx+b*line.dy)/(line.len*line.len))
   const d=(a-u*line.dx)**2+(b-u*line.dy)**2
   if(d<nearest){nearest=d;along=line.at+u*line.len}
  }
  const fibre=.5*Math.sin(.21*x+.14*y)+.25*Math.sin(.27*y-.54*x)+rand()-.5
  const arrive=clamp(along/total*.87+Math.sqrt(nearest)*.006+fibre*.026)*314
  const depart=clamp(.09+.55*x/n+.27*(1-y/n)+.14*fibre+.055*Math.sin(y*.1+x*.04))*332
  ids[cursor]=j;arrival[cursor]=arrive;departure[cursor]=depart
  gold[cursor]=Math.sin(.047*y+.013*x)*12-rand()*24-fibre*10
  cursor++
 }
 for(let i=0;i<20&&count;i++){
  const k=Math.floor((i+rand())*count/20),j=ids[k]
  dots.push({x:((j>>2)%n-100)/168,y:(Math.floor((j>>2)/n)-100)/168,
   inAt:arrival[k],outAt:departure[k],speed:.45+rand()*.6,wind:rand()-.42,r:.035+rand()*.074})
 }
 let cooled=false
 function paint(age,fade){
  if(age>420&&fade<0&&cooled)return
  cooled=age>420&&fade<0
  for(let k=0;k<count;k++){
   const j=ids[k],a=age-arrival[k],d=fade-departure[k]
   if(a<0||d>55){out[j]=0;continue}
   const hot=clamp(1-a/105),coal=clamp((d+50)/75)
   const light=hot*hot,metal=gold[k]
   out[j-3]=249+metal*.47+light*80-coal*64
   out[j-2]=218+metal+light*98-hot*54-coal*150
   out[j-1]=149+metal*1.6+light*115-hot*132-coal*118
   out[j]=source[j]*clamp(a/14)*clamp(1-d/55)
  }
  ink.putImageData(frame,0,0)
 }
 // Warm up the hot, settled and cold paths while the letter is on the desk.
 paint(190,-1);paint(600,130);paint(600,-1)
 return {tile,halo,paint,dots}
}

function makeCipher(ctx,ash){
 const letters=Array.from(cipher,emberLetter)
 const glow=document.createElement('canvas')
 glow.width=glow.height=48
 const brush=glow.getContext('2d'),radial=brush.createRadialGradient(24,24,0,24,24,24)
 for(const [pos,col] of [[0,'#fffbd8'],[.13,'#ffd57c'],[.26,'#ff812cb0'],[.57,'#f33b0e36'],[1,'#e82e0000']])radial.addColorStop(pos,col)
 brush.fillStyle=radial;brush.fillRect(0,0,48,48)
 function draw(t,cx,cy,size){
  ctx.save()
  ctx.translate(cx,cy);ctx.scale(size,size)
  for(let i=0;i<letters.length;i++){
   const age=t-revealStart-i*letterGap,fade=t-scatterStart-i*48
   if(age< -230)continue
   const letter=letters[i],x=(i-1.5)*1.22
   if(age>0&&fade<390){
    letter.paint(age,fade)
    const offset=x-100/168,top=-100/168,side=200/168
    const contact=ease((age-240)/130)*(1-ease((fade+30)/104))
    if(contact){
     ctx.globalAlpha=contact
     ctx.drawImage(letter.halo,offset,top,side,side)
     ctx.globalAlpha=1
    }
    ctx.drawImage(letter.tile,offset,top,side,side)
   }
   if(age>402&&fade<0)continue
   // The same particles fall into actual ink pixels, then lift free of them.
   for(const p of letter.dots){
    const scatter=fade>=0,ms=scatter?fade-p.outAt:age-p.inAt
    if(scatter?(ms<0||ms>310):(ms< -230||ms>88))continue
    const u=scatter?ms/310:clamp(-ms/230)
    const drift=u*u*p.speed
    const dx=scatter?(.35+p.wind*.6)*u:p.wind*drift
    const dy=scatter?-p.speed*u*.62:drift*.67
    const a=x+p.x+dx+.055*Math.sin(5*u)*p.wind,b=p.y+dy
    const alpha=scatter?(1-u*u)*(1-ease((t-revealEnd+110)/110)):1-u
    const r=p.r*(scatter?1.46-u:1.7-u)
    ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=alpha*(scatter?1-ease(u*1.32):1-ease(ms/88))
    ctx.drawImage(glow,a-r,b-r,r*2,r*2)
    if(scatter){
     ctx.globalCompositeOperation='screen'
     ctx.globalAlpha=alpha*ease(u*3)*.9
     ctx.drawImage(ash,a-r*.46,b-r*.3,r*.92,r*.6)
    }
   }
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
  }
  ctx.restore()
 }
 return {draw,destroy(){letters.length=0}}
}
