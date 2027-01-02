// PORT=8961 node server.cjs   /   node tests/dock-blade-trace.cjs
// SITE overrides the local ?cast=lin URL. OUT keeps the visual checkpoints.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.env.SITE||'http://127.0.0.1:8961/?cast=lin'
const out=process.env.OUT
const selector='.dock-blade-stage'
const sizes=[[1440,810],[844,390],[390,844]]

// Only instrument this node in the test browser. No debug API in production.
function observeTrace(){
 const review=window.traceReview={states:[],nodes:[],win:[],frames:0,observers:0}
 const active=()=>document.querySelector('.dock-blade-stage')
 const events=new Map()
 const proto=EventTarget.prototype,add=proto.addEventListener,remove=proto.removeEventListener
 proto.addEventListener=function(name,fn,...args){
  if(active()&&[window,document,active()].includes(this)){
   if(!events.has(fn))events.set(fn,new Set())
   events.get(fn).add(name)
  }
  return add.call(this,name,fn,...args)
 }
 proto.removeEventListener=function(name,fn,...args){
  events.get(fn)?.delete(name)
  return remove.call(this,name,fn,...args)
 }
 window.remainingTraceEvents=()=>Array.from(events.values(),e=>[...e]).flat()
 window.ResizeObserver=class extends ResizeObserver{
  observe(node,...args){
   if(node.matches('.dock-blade-stage')){this.dock=true;review.observers++}
   super.observe(node,...args)
  }
  disconnect(){if(this.dock)review.observers--;super.disconnect()}
 }
 const clear=CanvasRenderingContext2D.prototype.clearRect
 CanvasRenderingContext2D.prototype.clearRect=function(...args){
  if(this.canvas.classList.contains('dock-trace-canvas'))review.frames++
  return clear.apply(this,args)
 }
 new MutationObserver(()=>{
  const stage=active(),node=document.querySelector('#stage')?.dataset.node
  if(node&&review.nodes.at(-1)!==node)review.nodes.push(node)
  if(stage&&review.states.at(-1)!==stage.dataset.phase)review.states.push(stage.dataset.phase)
  const result=document.querySelector('#play>.guide em')
  if(result&&stage&&!result.dataset.observed){
   result.dataset.observed='yes'
   review.win.push(result.textContent)
  }
 }).observe(document,{attributes:true,attributeFilter:['data-node','data-phase'],childList:true,subtree:true})
}

async function check(browser,width,height){
 const mobile=width!==1440,turn=width<height
 const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,
  reducedMotion:process.env.REDUCED?'reduce':'no-preference'})
 page.setDefaultTimeout(6500)
 const errors=[],assets=new Set()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{
  if(r.status()>=400)errors.push([r.status(),r.url()])
  if(r.url().includes('art/interactions/dock-'))assets.add(r.url().split('/').pop())
 })
 await page.addInitScript(observeTrace)
 const cdp=await page.context().newCDPSession(page)
 const stage=page.locator(selector)
 const wait=ms=>page.waitForTimeout(ms)
 const shot=name=>out&&page.screenshot({path:out+'/'+width+'/'+name+'.png',scale:'css'})
 const trace=()=>page.evaluate(()=>window.traceReview)
 const expect=async(phase,hits,held)=>{
  const actual=await stage.evaluate(s=>[s.dataset.phase,+s.dataset.hits,s.hasAttribute('data-held')])
  assert.deepEqual(actual,[phase,hits,held])
 }
 const t=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1],id:1}]:[]})
 const down=async p=>mobile?t('touchStart',p):(await page.mouse.move(...p),page.mouse.down())
 const move=p=>mobile?t('touchMove',p):page.mouse.move(...p)
 const up=()=>mobile?t('touchEnd'):page.mouse.up()
 const at=(u,v)=>turn?[(1-v)*width,u*height]:[u*width,v*height]
 const a=at(.31,.58),b=at(.48,.47),c=at(.64,.62)
 const swipe=async(from,to,n=7)=>{
  for(let i=1;i<=n;i++)await move(from.map((v,k)=>v+(to[k]-v)*i/n))
 }
 const clear=async()=>{
  assert.equal(await stage.count(),0)
  assert.equal(await page.locator('.dock-trace-canvas').count(),0)
  assert.equal(await page.locator('#play>.guide').count(),0)
  assert.equal((await trace()).observers,0)
  assert.deepEqual(await page.evaluate(()=>window.remainingTraceEvents()),[])
 }
 const advance=async()=>{
  // Enter from the actual dialogue without replacing the router or its clock.
  for(let i=0;i<30;i++){
   if(await stage.count())return
   await page.mouse.click(...at(.12,.52))
   await wait(120)
  }
  throw Error('No dock-09 after dock-08')
 }
 const revisit=async()=>{
  await page.click('[data-id=tree]')
  if(await page.locator('#debug-toggle[aria-pressed=false]').count())await page.click('#debug-toggle')
  await page.locator('.map button').filter({hasText:'柳下伏刀'}).click()
  await page.click('[data-action=direct]')
  await page.waitForSelector('#stage[data-node=dock-08]')
  await clear()
  await advance()
  await expect('idle',0,false)
 }
 try{
  await page.goto(url)
  if(turn)await page.click('#rotate button')
  await page.waitForSelector('#stage[data-node=dock-04]')
  await page.click('[data-id=auto][aria-pressed=true]')
  await advance()
  await stage.waitFor()
  assert.equal(await page.locator('#stage').getAttribute('data-node'),'dock-09')
  assert.equal(await page.locator('.dock-grid,.dock-box,.dock-pad,.dock-target,.saber-reforge-stage').count(),0)
  await wait(1050)
  await expect('idle',0,false)
  assert.equal(assets.size,5)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const frames=(await trace()).frames
  await wait(180)
  assert.equal((await trace()).frames,frames,'idle canvas must sleep')
  await shot('idle')
  for(const [i,p] of [a,b,c].entries()){
   const box=await page.locator('.dock-trace-anchor').nth(i).boundingBox()
   assert.ok(Math.hypot(box.x+box.width/2-p[0],box.y+box.height/2-p[1])<1)
  }
  await down(b);await move(c);await up()
  await expect('idle',0,false)
  await down(a);await expect('seek',0,true);await up()
  await expect('idle',0,false)
  await down(a);await swipe(a,c);await up();await wait(210)
  await expect('trace',1,false)
  await shot('return')
  await down(a);await move(at(.39,.53))
  if(mobile)await t('touchCancel')
  else{
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
   await up()
  }
  await expect('trace',1,false)
  await down(a);await move(at(.04,.93));await up()
  await expect('trace',1,false)
  // Moving past the x coordinate alone must never count as contact.
  await down(a);await move(at(.58,.72));await up()
  await expect('trace',1,false)
  await down(a);await swipe(a,b)
  await expect('trace',2,true)
  if(mobile)await t('touchCancel')
  else{
   await stage.evaluate(el=>el.releasePointerCapture(1))
   await move(at(.49,.47));await up()
  }
  await wait(410)
  await expect('trace',2,false)
  assert.ok(await page.locator('.dock-trace-canvas').evaluate(el=>{
   const x=Math.round(el.width*.395),y=Math.round(el.height*.518)
   return el.getContext('2d').getImageData(x-3,y-5,6,10).data.some((v,i)=>i%4===3&&v>100)
  }),'first edge must remain after release')
  await down(b);await move(at(.52,.52))
  await page.setViewportSize(mobile?{width:height,height:width}:{width:width-32,height:height-18})
  await wait(180);await up()
  await page.setViewportSize({width,height});await wait(250)
  await expect('trace',2,false)
  assert.ok(await page.locator('.dock-mark').nth(1).evaluate(el=>el.classList.contains('next')))
  await down(b);await move(at(.51,.50))
  await page.keyboard.press('m')
  await page.waitForSelector('#panel:not([hidden])')
  await expect('trace',2,false)
  await up();await page.keyboard.press('Escape')
  await page.waitForSelector('#panel[hidden]',{state:'attached'})
  await down(b);await move(c);await up()
  await page.waitForSelector(selector+'[data-hits="3"]')
  // Leave during lock/done. A pending win must not fire in the fresh visit.
  await revisit()
  await wait(950)
  await expect('idle',0,false)
  assert.deepEqual((await trace()).win,[])
  await down(a);await wait(280);await expect('seek',0,true);await shot('seek')
  await swipe(a,b,12)
  await expect('trace',2,true)
  await wait(60);await shot('bend')
  await swipe(b,at(.577,.547))
  await shot('drag')
  await swipe(at(.577,.547),c,5)
  await up();await shot('lock')
  await down(a);await move(c);await up()
  await page.waitForSelector(selector+'[data-phase=done]')
  await page.waitForSelector('#play>.guide em')
  await shot('result')
  await page.waitForSelector('#stage[data-node=dock-10] #caption.ready')
  await clear()
  await shot('story')
  assert.equal(await page.locator('#words').innerText(),'柳探事！')
  const r=await trace()
  assert.deepEqual(r.win,['刀光已露，柳探事！'])
  assert.deepEqual(r.nodes.slice(-3),['dock-08','dock-09','dock-10'])
  assert.deepEqual(r.states.slice(-5),['idle','seek','trace','lock','done'])
  assert.deepEqual(errors,[])
  console.log(width+'x'+height,'PASS',r.states.slice(-5).join(' → '),r.nodes.slice(-3).join(' → '),assets.size+' assets')
 }catch(e){
  console.error(width,await trace(),errors)
  await shot('error')
  throw e
 }finally{await page.close()}
}
;(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  for(const size of sizes)if(!process.env.ONLY||size[0]===+process.env.ONLY)await check(browser,...size)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
