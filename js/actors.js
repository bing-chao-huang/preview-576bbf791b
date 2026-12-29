import {setupYang} from './yang.js'
// 相对 assets 的模型路径、高度倍数、纵向偏移、专用表演适配器。
export const roles={
 yang:['yang/runtime/Yang-Stage',2.5,0,'stage'],
 wan:['hiyori/runtime/hiyori_free_t08',2.26,-.063],
 zhou:['runtime/natori_pro_t06',2.71,-.045],
 liu:['ren/runtime/ren',2.68,.002],
 lin:null // 林子方位于远处的船上，后续可替换为宋装定制模型
}
const box=document.querySelector('#cast'),cache=new Map()
let engine,model,id,boot,paused=false
export const act={mood:'quiet',talk:false,look:0,hit:0,touch:0,scene:{},solve(){model?.performanceRig?.solve()}}
const script=name=>new Promise((resolve,reject)=>{
 const s=document.createElement('script');s.src='vendor/'+name+'.min.js';s.onload=resolve;s.onerror=reject;document.head.append(s)
})
async function init(){
 for(const f of ['pixi','live2dcubismcore','cubism4'])await script(f)
 engine=new PIXI.Application({view:document.querySelector('#face'),backgroundAlpha:0,resolution:Math.min(devicePixelRatio,2),autoDensity:true,antialias:true})
 engine.ticker.maxFPS=40;engine.stop()
 engine.ticker.add(()=>{
  if(!model||paused)return
  const ms=Math.min(80,engine.ticker.deltaMS)
  model.performanceRig?.tick(ms)
  model.update(ms)
 })
}
function pose(){
 if(!model)return
 const t=performance.now()/1000,{mood,look,hit,touch}=act
 const see=Math.max(0,1-(t-touch)/1.3),jolt=Math.max(0,1-(t-hit)/.65),tilt=mood==='read'?-13:mood==='down'?-21:mood==='fear'?7:0
 const core=model.internalModel.coreModel
 const set=(p,v)=>core.setParameterValueById('Param'+p,v)
 const sway=Math.sin(t*1.44),pressure=mood==='firm'?-.78:mood==='fear'?.74:-.26
 set('AngleX',-6-look*10+sway*2+see*17+jolt*12)
 set('AngleY',tilt+1.5*sway+jolt*11+see*5)
 set('EyeBallX',-.32-look*.56+see*.87+jolt*.66)
 set('EyeBallY',tilt/28+see*.34)
 set('BrowLY',pressure+jolt*.65);set('BrowRY',pressure+jolt*.55)
 set('MouthForm',mood==='quiet'?-.28:-.74);set('MouthOpenY',act.talk?.08+.58*Math.abs(Math.sin(t*13)):.24*jolt)
}
function resize(){
 if(!model)return
 const w=box.clientWidth,h=box.clientHeight
 if(!w||!h)return
 const [,scale,y]=roles[id]
 engine.renderer.resize(w,h)
 if(model.performanceRig){model.performanceRig.resize(w,h,document.getElementById('stage').clientWidth);return}
 model.anchor.set(.5,0);model.scale.set(h*scale/model.internalModel.height);model.position.set(w*.51,y*h)
}
new ResizeObserver(resize).observe(box)
new ResizeObserver(resize).observe(document.getElementById('stage'))
export async function prepare(who){
 if(!roles[who])return
 await(boot??=init().catch(e=>{boot=null;throw e}))
 if(!cache.has(who))cache.set(who,PIXI.live2d.Live2DModel.from('assets/'+roles[who][0]+'.model3.json',{autoUpdate:false,autoFocus:false,autoHitTest:false,motionPreload:'IDLE'}).then(async m=>{
 const wrapper=m.internalModel.coreModel,raw=wrapper.getModel()
 // Cubism Core 6 moved drawing order to Model and reserves positions for offscreen passes.
 if(!raw.drawables.renderOrders && raw.getRenderOrders){
  // Ren uses offscreen compositing for cut-out masks. Do not paint those masks as face art in the legacy PIXI renderer.
  if(who==='liu' && roles[who][0]==='ren/runtime/ren'){
   const visible=wrapper.getDrawableDynamicFlagIsVisible.bind(wrapper)
   const masks=new Set(['PartHairBackOut','PartHairShadowOut','PartBodyOut'])
   wrapper.getDrawableDynamicFlagIsVisible=i=>visible(i)&&!masks.has(raw.parts.ids[raw.drawables.parentPartIndices[i]])
  }
  const count=raw.drawables.count,ranks=new Int32Array(count)
  const indices=Array.from(ranks,(_,i)=>i)
  wrapper.getDrawableRenderOrders=()=>{
   const order=raw.getRenderOrders()
   if(order.length===count)return order
   indices.sort((a,b)=>order[a]-order[b]);indices.forEach((i,rank)=>ranks[i]=rank)
   return ranks
  }
 }
 if(roles[who][3]==='stage')m.performanceRig=await setupYang(m,act)
 else m.internalModel.on('beforeModelUpdate',pose)
 return m}).catch(e=>{cache.delete(who);throw e}))
 return cache.get(who)
}
export function show(who,m){
 if(who===id){m?.performanceRig?.enter(act.scene,false);return}
 const was=model;id=who;model=m
 if(was)engine.stage.removeChild(was)
 if(!m){box.classList.remove('on');engine?.stop();return}
 box.dataset.role=who
 m.performanceRig?.enter(act.scene,true)
 engine.stage.addChild(m);resize();m.update(1);pauseActors(paused);engine.render()
 box.classList.add('on')
}
export function pauseActors(value){
 paused=value
 if(model){value?engine.stop():engine.start()}
}
box.onclick=e=>{e.stopPropagation();if(!paused){act.touch=performance.now()/1000;model?.performanceRig?.touch()}}

