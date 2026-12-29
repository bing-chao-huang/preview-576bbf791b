// 专用于 Yang-Stage 这一次导出的网格，坐标沿用 1024 × 1536 原稿。
// 下半身、衣袖仍由 Cubism 渲染。Ink 的闭眼底、手帕与唇缘补在同一角色坐标系中。
const sat=t=>Math.max(0,Math.min(t,1))
const smooth=t=>sat(t)**2*(3-2*sat(t))
const ease=(a,b,k)=>a+(b-a)*k
const seam=x=>240.5+2.2*smooth((438-x)/8)+1.15*smooth((x-451)/11)

function closeUp(m){
 const core=m.internalModel.coreModel
 const visible=core.getDrawableDynamicFlagIsVisible.bind(core)
 // Stage 的 Eyes 与 Mouth 网格在下颌和衣领处。只在这个版本启用替代层。
 core.getDrawableDynamicFlagIsVisible=i=>i<9&&visible(i)
 const tex=m.textures[1]
 if(!tex||tex.width!==768||tex.height!==768||core.getModel().drawables.count!==23)throw Error('Yang-Stage 模型已更换，请重新校对近景图层或移除 stage 适配器')
 function patch(parent,x,y,u,v,w,h){
  const sprite=new PIXI.Sprite(new PIXI.Texture(tex.baseTexture,new PIXI.Rectangle(u,v,w,h)))
  sprite.position.set(x,y);parent.addChild(sprite)
  return sprite
 }
 const neck=patch(m,270,184,190,5,432,307)
 const head=new PIXI.Container()
 head.pivot.set(479,262);head.position.set(479,262);m.addChild(head)
 patch(head,426,235,109,268,41,16)
 // 同一个唇缝设上下两排顶点，张口时只露出唇内。沿用 Ink 模型的唇形分区。
 const xs=[410,415,419,424,428,430,433,436,439,442,446,450,453,456,459,462,465,469,474,480,488,498,516,538,562]
 const ys=[80,110,141,154,165,171,176,181,185,189,193,197,201,208,218,225,230,234,237.5,240.5,243.5,247,251,257,264,274,286,298,310,323]
 const nodes=[],indices=[],uv=[]
 function add(x,y,lower){
  const ry=y+(seam(x)-240.5)*smooth(1-Math.abs(y-240.5)/13)
  const edge=y===240.5&&x>430&&x<462?(lower?.12:-.12):0
  uv.push((x-410+8)/768,(ry+edge-80+8)/768)
  const u=(x-446)/16,arc=Math.max(0,1-u*u)
  const jaw=smooth((y-240.5)/16)*(1-smooth((x-457)/54))*smooth((x-407)/23)
  const corner=Math.exp(-(((Math.abs(u)-1)/.54)**2)-((y-241)/8)**2)
  const lip=lower?4.7*arc**1.18*(1-smooth((y-240.5)/16)):-.92*arc**1.2*smooth((y-228)/12.5)
  const brow=Math.exp(-(((y-167)/9)**2))*smooth((x-411)/8)*smooth((492-x)/17)
  nodes.push({x,y:ry,lip:lip+3.35*jaw*(1-.39*smooth((y-263)/60)),jaw,
   corner,brow,inner:Math.exp(-(((x-441)/18)**2)),u})
  return nodes.length-1
 }
 let prev
 for(const y of ys){
  const row=xs.map(x=>add(x,y,y>240.5))
  if(prev)for(let i=0;i<row.length-1;i++)indices.push(prev[i],row[i],prev[i+1],prev[i+1],row[i],row[i+1])
  prev=y===240.5?row.map((j,i)=>xs[i]>430&&xs[i]<462?add(xs[i],y,true):j):row
 }
 const skin=new PIXI.SimpleMesh(tex,new Float32Array(nodes.length*2),new Float32Array(uv),new Uint16Array(indices))
 head.addChild(skin)
 // 眼睑的开合与水平方向的视线独立，眼角固定。
 function eye(x,y,u,v,w,h,cy){
  const pts=[],uv=[],idx=[]
  for(let j=0;j<=6;j++)for(let i=0;i<=10;i++){
   const dx=w*i/10,dy=h*j/6,k=pts.length
   const weight=Math.sin(i*Math.PI/10)**1.4*Math.sin(j*Math.PI/6)
   pts.push([x+dx,y+dy,weight])
   uv.push((u+dx)/768,(v+dy)/768)
   if(i&&j)idx.push(k-12,k-1,k-11,k-1,k,k-11)
  }
  const layer=new PIXI.SimpleMesh(tex,new Float32Array(pts.length*2),new Float32Array(uv),new Uint16Array(idx))
  head.addChild(layer)
  return (open,dx,dy)=>{
   layer.alpha=smooth(open*2.3)
   let j=0
   for(const [px,py,f] of pts){
    layer.vertices[j++]=px+dx*f
    layer.vertices[j++]=cy+(py-cy)*(.18+.82*open)+dy*f+1.8*(1-open)
   }
  }
 }
 const left=eye(448,180,60,268,38,23,191)
 const right=eye(413,182,8,268,29,21,192)
 return ({mouth,read,shock,sad,firm,open})=>{
  // 身体、脖子和头部保持固定，只让眼睑、眉眼和口型随表情变化。
  let i=0
  for(const p of nodes){
   const brow=p.brow*(read*2.6-shock*6+firm*(7*p.inner-2)+sad*(4.5-10*p.inner))
   skin.vertices[i++]=p.x+.75*p.jaw*mouth-Math.sign(p.u)*p.corner*mouth
   skin.vertices[i++]=p.y+brow+mouth*p.lip+p.corner*(sad*3+firm*1.3)
  }
  left(open,0,0);right(open,0,0)
 }
}

// 播放原包中的 YM1–YM4。模型的自动摇摆会盖过侧首曲线，因此由表演时钟统一更新。
export async function setupYang(m,act){
 const rig=m.internalModel,core=rig.coreModel,mm=rig.motionManager
 const get=p=>core.getParameterValueById('Param'+p)
 const set=(p,v)=>core.setParameterValueById('Param'+p,v)
 const draw=closeUp(m)
 // 不播放导出的 YM 动作。这个版本只保留面部表情、眨眼和对白口型。
 rig.breath=null;mm.stopAllMotions()
 const loaded=await Promise.all([0,1,2,3,4].map(i=>mm.expressionManager.loadExpression(i)))
 if(loaded.some(x=>!x))throw Error('杨万里表情文件缺失')
 let time=0,beat=0,emo=0,scene={},mouth=0,blinkAt=3.2,solved=false
 let W=0,H=0,screen=0,dt=0
 function expression(n){
  if(emo===n)return
  emo=n;m.expression('Exp_Y0'+n)
 }
 function frame(){
  if(!H)return
  const aspect=screen/H
  const top=Math.max(H*.105,Math.min(47,H*.15))
  // 固定半身比例，场景切换不再推近或拉远。
  const height=H*2.52
  m.scale.set(Math.min(height/1536,W/479))
  m.position.set(W*(aspect<1.53?.54:.5),top)
 }
 function enter(s,fresh){
  scene=s;solved=false;beat=time;mouth=0;blinkAt=time+2.75
  mm.stopAllMotions()
  set('AngleZ',0);set('HeadPitch',0);set('Breath',0);set('EyeBallX',0);set('EyeBallY',0);set('KerchiefVisible',0)
  expression(s.choice?5:s.exp||1)
  frame()
 }
 function solve(){
  if(!scene.cloth)return
  solved=true;beat=time;expression(3)
 }
 function tick(elapsed){
  dt=Math.min(.08,elapsed/1000);time+=dt
  if(solved&&time-beat>1.2)expression(scene.choice?5:2)
  frame()
 }
 rig.on('beforeModelUpdate',()=>{
  const choice=scene.choice,read=get('ExpY02'),shock=get('ExpY03'),sad=get('ExpY04'),firm=get('ExpY05')
  if(time>blinkAt+.21)blinkAt=time+3.1+1.2*Math.abs(Math.sin(time*1.62))
  const blink=smooth((time-blinkAt)/.079)*(1-smooth((time-blinkAt-.082)/.128))
  const open=(1-blink)*(.98-.27*read+.29*shock-.39*sad-.17*firm)
  const syllable=.14+.85*Math.abs(Math.sin(time*14.5))*(.80+.2*Math.cos(time*6.1))
  const speak=act.talk?syllable:0
  mouth=ease(mouth,speak,1-Math.exp(-dt*32))
  if(mouth<.01)mouth=0
  set('AngleZ',0);set('HeadPitch',0);set('Breath',0);set('EyeBallX',0);set('EyeBallY',0)
  set('MouthOpenY',mouth);set('KerchiefVisible',0);set('ExpY01',sat(1-read-shock-sad-firm))
  draw({mouth,read,shock,sad,firm,open})
 })
 return {enter,tick,solve,touch(){},resize(w,h,width){
  W=w;H=h;screen=width;m.pivot.set(479,82);frame()
 }}
}
