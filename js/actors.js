import {cast as roles} from '../assets/cast/cast.js'
import {bindings,evaluate} from './performance.js'
import {surface,ready} from './surface.js'
import {voice} from './voice.js'
export {roles}

const box=document.getElementById('cast'),canvas=document.getElementById('face')
const cache=new Map()
let core,renderer,actor,paused=false,raf=0,previous
let speech=null,elapsed=0,blinkAt,hesitateAt
export const act={
 scene:null,
 // 无录音时按显示节奏重放每个角色自己的说话文件。
 speak(text){
  let t=0
  const spans=[]
  for(const piece of text.match(/[\u3400-\u9fff]+|[^\u3400-\u9fff]+/g)||[]){
   const start=t
   if(/[\u3400-\u9fff]/.test(piece)){
    t+=piece.length*128
    spans.push([start,t,piece.length])
   }else t+=piece.length*115
  }
  speech={start:elapsed,spans}
 },
 stop(){speech=null},
 hesitate(){if(actor?.who==='liu')hesitateAt=elapsed},
 expression(name){
  const fallback={Exp_Y01:'quiet',Exp_Y02:'read',Exp_Y03:'fear',Exp_Y04:'down',Exp_Y05:'firm'}[name]
  if(actor&&fallback){
   if(actor.scene.id==='zhou-11'){
    actor.faceStart=elapsed
    if(name==='Exp_Y03')blinkAt=elapsed+2
   }
   actor.scene.mood=fallback;box.dataset.expression=name
  }
 }
}

function sdk(){
 if(!core)core=new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src='vendor/live2dcubismcore.min.js'
  s.onload=()=>ready().then(resolve,reject)
  s.onerror=()=>reject(Error('Cubism Core 未载入'))
  document.head.append(s)
 }).catch(err=>{core=null;throw err})
 return core
}
async function load(who){
 const get=async(name,type='json')=>{
  const r=await fetch('assets/cast/'+who+'/'+name)
  if(!r.ok)throw Error('缺少 '+name)
  return r[type]()
 }
 const info=roles[who],{FileReferences:refs}=await get(info.id+'.model3.json')
 const picture=new Image()
 picture.src='assets/cast/'+who+'/'+refs.Textures[0]
 const [C,binary,,motions]=await Promise.all([sdk(),get(refs.Moc,'arrayBuffer'),picture.decode(),
  Promise.all(refs.Motions.Ink.map(async({File})=>[File.split('.')[0],await get(File)]))])
 const moc=C.Moc.fromArrayBuffer(binary)
 const model=moc&&C.Model.fromMoc(moc)
 if(!model)throw Error('无法读取 '+info.id)
 return {who,info,moc,model,picture,clips:Object.fromEntries(motions)}
}
export function prepare(who){
 if(!roles[who])return
 if(!cache.has(who))cache.set(who,load(who).catch(err=>{cache.delete(who);throw err}))
 return cache.get(who)
}
function resize(){
 const ratio=Math.min(devicePixelRatio||1,1.5)
 const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
 if(w&&h&&(canvas.width!==w||canvas.height!==h)){
  canvas.width=w;canvas.height=h
  if(actor)draw()
 }
}
new ResizeObserver(resize).observe(canvas)
function draw(){
 const {model,clips,info,scene}=actor
 const p=model.parameters,line=voice()
 const ms=(elapsed-(actor.faceStart||0))*1000
 const dialogue=line?.id===scene.id ? line : speech&&{ms:(elapsed-speech.start)*1000,spans:speech.spans}
 const blink=elapsed-blinkAt,hesitation=elapsed-hesitateAt
 const values=evaluate(clips,scene.mood,ms/1000,{
  speech:scene.text?dialogue:null,
  blink:blink>=0&&blink<=clips.blink.Meta.Duration?blink:null,
  hesitation:hesitation>=0&&hesitation<=clips.hesitate.Meta.Duration?hesitation:null
 })
 if(blink>clips.blink.Meta.Duration)blinkAt=elapsed+3.8
 for(let i=0;i<p.ids.length;i++){
  const id=p.ids[i],target=values[id]??p.defaultValues[i]
  const v=elapsed<.095?actor.prev[i]+(target-actor.prev[i])*elapsed/.095:target
  p.values[i]=Math.max(p.minimumValues[i],Math.min(p.maximumValues[i],v))
 }
 model.update()
 renderer.draw(model.drawables,info)
}
function tick(t){
 if(!actor||paused)return
 raf=requestAnimationFrame(tick)
 if(t-previous<20)return
 elapsed+=Math.max(0,t-previous)/1000;previous=t
 draw()
}
export function show(who,m){
 cancelAnimationFrame(raf)
 if(!m){
  actor=null;box.classList.remove('on')
  return
 }
 const scene=bindings.get(act.scene.id)
 if(!scene||scene.who!==who||!m.clips[scene.mood])throw Error('请核对节点绑定 '+act.scene.id)
 const p=m.model.parameters
 const prev=actor===m?p.values.slice():p.defaultValues.slice()
 const previousScene=actor?.scene?.id
 const seamlessZhouDialogue=actor===m&&previousScene==='zhou-11'&&act.scene.id==='zhou-12'
 renderer??=surface(canvas)
 if(actor!==m)renderer.bind(m.picture,m.model.drawables)
 actor=m
 if(!seamlessZhouDialogue){
  actor.faceStart=0
  if(act.scene.id==='zhou-11'||box.dataset.role==='zhou')delete box.dataset.expression
  actor.prev=prev
  elapsed=0;blinkAt=3.46;hesitateAt=act.scene.gesture==='hesitate'?0:Infinity
 }
 actor.scene={...scene,id:act.scene.id,text:act.scene.text}
 box.dataset.role=who;box.dataset.model=m.info.id;box.dataset.mood=scene.mood
 resize();draw()
 box.classList.add('on')
 pauseActors(paused)
}
export function pauseActors(value){
 paused=value
 cancelAnimationFrame(raf)
 if(!paused&&actor){previous=performance.now();raf=requestAnimationFrame(tick)}
}
box.onclick=e=>{
 e.stopPropagation()
 if(actor&&!paused&&elapsed>actor.clips[actor.scene.mood].Meta.Duration)blinkAt=elapsed
}
