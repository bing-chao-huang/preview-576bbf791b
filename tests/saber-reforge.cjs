// Start server.cjs on 8960. Run with playwright-core and a local Chrome.
// OUT selects the capture folder. VIDEO=1 also keeps time-stamped frames.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const dir=process.env.OUT||'/tmp/saber-review'
const url=process.env.SITE||'http://127.0.0.1:8960/?cast=duel'
const recording=!!process.env.VIDEO
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  for(const [width,height] of [[1440,810],[844,390],[390,844]]){
   const mobile=width!==1440,turned=height>width, w=Math.max(width,height),h=Math.min(width,height)
   if(process.env.ONLY&&+process.env.ONLY!==width)continue
   const folder=dir+'/'+width
   fs.mkdirSync(folder,{recursive:true})
   const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   p.setDefaultTimeout(5200)
   const c=await p.context().newCDPSession(p)
   const wait=ms=>p.waitForTimeout(ms)
   const phase=name=>p.waitForSelector('.saber-reforge-stage[data-phase='+name+']')
   const shot=n=>recording?null:p.screenshot({path:folder+'/'+n+'.png'})
   const touch=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:1}]})
   const down=async(x,y)=>mobile?touch('touchStart',x,y):(await p.mouse.move(x,y),await p.mouse.down())
   const move=(x,y)=>mobile?touch('touchMove',x,y):p.mouse.move(x,y)
   const up=()=>mobile?touch('touchEnd'):p.mouse.up()
   const pos=(x,y)=>turned?[h-y,x]:[x,y]
   async function swipe([x,y],[tx,ty],n=9){
    for(let i=1;i<=n;i++){await move(x+(tx-x)*i/n,y+(ty-y)*i/n); if(recording)await wait(15)}
   }
   const box=sel=>p.locator(sel).boundingBox()
   await p.goto(url)
   if(turned)await p.locator('#rotate button').click()
   await phase('idle')
   await wait(1000)
   const hilt=await box('.saber-hilt'), sheath=await box('.saber-sheath')
   const onAxis=x=>pos(x*w,.49*h+(x-.5)*w*.48)
   const start=onAxis(.43)
   await shot('idle')
   await down(...onAxis(.675));await move(...onAxis(.56));await up()
   await phase('idle')
   await down(...start);await move(...onAxis(.47));await up();await phase('idle')
   assert.deepEqual(await box('.saber-sheath'),sheath)
   if(mobile){
    await down(...start);await move(...onAxis(.365));await touch('touchCancel');await phase('idle')
    assert.deepEqual(await box('.saber-sheath'),sheath)
   }
   if(recording){
    const prefix=folder+'/video/'
    fs.mkdirSync(prefix,{recursive:true})
    let t0
    c.on('Page.screencastFrame',({data,sessionId,metadata})=>{
     c.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
     t0??=metadata.timestamp
     fs.writeFileSync(prefix+String(Math.round(1000*(metadata.timestamp-t0))).padStart(7,'0')+'.jpg',Buffer.from(data,'base64'))
    })
    await c.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:width,maxHeight:height,everyNthFrame:1})
    await wait(600)
   }
   // Inspect actual composed transforms throughout the flight, including a
   // deliberately off-axis swipe. Sample the effect against the painted alpha.
   await p.evaluate(()=>{
    const root=document.querySelector('.saber-reforge-stage')
    const sheath=root.querySelector('.saber-sheath'),grip=root.querySelector('.saber-hilt')
    const b=grip.getBoundingClientRect(), r=sheath.getBoundingClientRect()
    const result=window.review={drift:0,offAxis:0,travel:0,phases:[],flight:[],cuts:[]}
    const check=()=>{
     if(!root.isConnected)return
     const phase=root.dataset.phase
     if(phase!==result.phases.at(-1))result.phases.push(phase)
     if(!['read','turn','done'].includes(phase)){
      const g=grip.getBoundingClientRect()
      result.drift=Math.max(result.drift,Math.abs(b.x-g.x),Math.abs(b.y-g.y))
     }
     if(!sheath.hidden&&['pulling','throw'].includes(phase)){
      const a=sheath.getBoundingClientRect()
      const [dx,dy]=innerWidth>innerHeight?[a.left-r.left,a.top-r.top]:[a.top-r.top,r.left-a.left]
      result.offAxis=Math.max(result.offAxis,Math.abs(dx*.48-dy))
      result.travel=Math.min(result.travel,dx)
      if(phase==='throw')result.flight.push(Math.round(dx))
     }
     if(phase!=='done')requestAnimationFrame(check)
    }
    check()
   })
   await down(...start)
   const partial=pos(.245*w,.49*h-.07*w*.48)
   await swipe(start,partial,16)
   await phase('pulling')
   const moved=await box('.saber-sheath')
   assert.ok(Math.hypot(moved.x-sheath.x,moved.y-sheath.y)>w*.14)
   assert.deepEqual(await box('.saber-hilt'),hilt)
   assert.deepEqual(await box('.saber-reveal'),hilt)
   await shot('partial')
   await wait(240)
   await swipe(partial,onAxis(.19),5)
   await up()
   await phase('crack')
   const crackStart=await p.evaluate(()=>performance.now())
   const sample=()=>p.evaluate(()=>{
    if(!document.querySelector('[data-phase=crack]'))throw Error('missed crack frame')
    const canvas=document.querySelector('.saber-base')
    const source=document.createElement('canvas')
    source.width=canvas.width
    source.height=canvas.height
    const ctx=source.getContext('2d')
    ctx.drawImage(document.querySelector('.saber-reveal'),0,0)
    const blade=ctx.getImageData(0,0,source.width,source.height).data
    const fx=canvas.getContext('2d').getImageData(0,0,source.width,source.height).data
    let inside=0,outside=0,extent=0
    for(let i=3;i<fx.length;i+=4)if(fx[i]>10){
     if(!blade[i])outside++
     else inside++
     extent=Math.max(extent,(i>>2)%source.width)
    }
    window.review.cuts.push({inside,outside,extent})
   })
   for(const [at,name] of [[280,'early'],[875,'late']]){
    await p.waitForFunction(t=>performance.now()>=t,crackStart+at)
    await sample()
    await shot(name)
   }
   await phase('scatter');await wait(82);await shot('scatter')
   await phase('puzzle');await wait(340);await shot('puzzle')
   const parts=p.locator('.saber-piece')
   assert.equal(await parts.count(),6)
   for(let i=0;i<6;i++){
    const part=parts.nth(i)
    const [x,y,dx,dy]=await part.evaluate(el=>{
     const b=el.getBoundingClientRect()
     const m=new DOMMatrix(getComputedStyle(el).transform)
     const a=new DOMMatrix(getComputedStyle(el.closest('.saber-axis')).transform)
     return [b.x+b.width/2,b.y+b.height/2,m.m41*a.a+m.m42*a.c,m.m41*a.b+m.m42*a.d]
    })
    assert.ok(x>0&&x<width&&y>0&&y<height)
    const target=turned?[x+dy-6,y-dx+4]:[x-dx+6,y-dy+4]
    if(await part.locator('.flipped').count()){
     if(!recording&&i===1){
      await down(x,y);await swipe([x,y],target);await up();await wait(350)
      assert.equal(await p.locator('.placed').count(),1)
     }
     await down(x,y);await up();await wait(395)
     assert.equal(await part.locator('.flipped').count(),0)
    }
    await down(x,y)
    await swipe([x,y],target,12)
    if(i===2)await shot('snap')
    await up()
    await p.waitForFunction(n=>document.querySelectorAll('.saber-piece.placed').length===n,i+1)
    if(i<5)await wait(310)
   }
   await phase('reforge');await wait(380);await shot('repair')
   await phase('read');await wait(450);await shot('read')
   assert.equal(await p.locator('.saber-piece').count(),0)
   const a=pos(w*.36,h*.35),b=pos(w*.63,h*.37)
   await down(...a);await swipe(a,b,16);await up();await phase('read');await wait(360)
   assert.ok(await p.locator('.saber-reverse').isVisible())
   await p.locator('.saber-poem button').nth(3).click()
   assert.match(await p.locator('.saber-guide').innerText(),/越过/)
   await shot('reverse')
   await wait(recording?900:100)
   await p.locator('.saber-confirm').click()
   await p.waitForSelector('#stage[data-node="duel-04"]')
   await wait(620)
   if(recording)await c.send('Page.stopScreencast')
   await shot('story')
   assert.equal(await p.locator('.saber-reforge-stage').count(),0)
   const report=await p.evaluate(()=>window.review)
   console.log(width,report,errors)
   assert.deepEqual(errors,[])
   assert.ok(report.drift<.1&&report.offAxis<.1)
   assert.ok(report.flight.length>=2&&report.flight.every((d,i)=>i===0||d<=report.flight[i-1]))
   assert.ok(report.cuts.every(c=>c.inside>500&&c.outside===0))
   assert.ok(report.cuts[1].extent>report.cuts[0].extent)
   fs.writeFileSync(folder+'/result.json',JSON.stringify(report,null,2))
   await p.close()
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
