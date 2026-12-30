const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const root=process.env.FEIGE_SITE||'http://127.0.0.1:8940/'
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
p.setDefaultTimeout(6000)
p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>399)errors.push(r.url())})
const sleep=t=>p.waitForTimeout(t),click=sel=>p.locator(sel).first().tap(),see=s=>p.waitForSelector(s),save=async s=>{await sleep(160);if(process.env.FEIGE_SHOTS)await p.screenshot({path:process.env.FEIGE_SHOTS+'/'+s+'.jpg',quality:90})}
const log=async s=>{console.log(s,await p.locator('#loc').textContent())}
const read=async()=>{
 for(let i=0;i<60;i++){
 const mode=await p.locator('#stage').getAttribute('data-mode')
 if(mode!=='read'){await sleep(160);return mode}
 if(await p.locator('#caption.ready').count()){
 const ok=await p.evaluate(()=>{let c=document.querySelector('#words').getBoundingClientRect();return c.x>0&&c.y>0&&c.bottom<=innerHeight&&c.right<innerWidth})
 assert.ok(ok)
 await p.touchscreen.tap(100,170)}
 await sleep(78)
 }
 throw Error('stuck')
}
const branch=async n=>{await see('.menu');await p.locator('.option').nth(n).tap();await sleep(310)}
const star=async t=>{await click('[data-id=tree]');await p.locator('.map button').filter({hasText:t}).tap();await sleep(300)}
const heads=async()=>{for(const c of ['00','10','20','30','40','50','60','70'])await click('[data-key="'+c+'"]');assert.equal(await p.locator('.g.hit').count(),8);await sleep(750)}
const finish=async expected=>{
 assert.equal(await read(),'end')
 await see('.epilogue')
 assert.equal(await p.locator('.epilogue h2').textContent(),expected)
 console.log(expected,await p.locator('footer').textContent())
}
const duel=async(fail=false)=>{
 assert.equal(await read(),'game')
 await click('[data-key="03"]')
 await click('[data-id=tree]');await sleep(250)
 const bar=()=>p.locator('#clock i').getAttribute('style')
 const a=await bar();await sleep(550);assert.equal(await bar(),a);await click('.close')
 await click('[data-key="01"]');await sleep(740)
 await read();await see('.mini')
 await branch(1);await sleep(1170);await branch(0);await sleep(560)
 await read();await see('.narrow')
 for(const k of ['01','13','05','33'])await click('[data-key="'+k+'"]')
 await sleep(770);await finish('长舟破雾')
}
const burn=async()=>{await read();await click('.hot');await sleep(3010);await read();await see('.menu')}
const wan=async()=>{await read();await click('button.rod');await see('#play .gilt');await save('newWan');await click('#play .gilt');await sleep(850);await read()}
const roster=async()=>{await read();await see('.folio');await click('[data-line="1"]');await click('[data-line="2"]');await see('#play .gilt');await save('newRoll');await click('#play .gilt');await sleep(840);await finish('诗卷未焚')}
await p.goto(root);await click('#start');await sleep(210);await read();await heads();await read()
await click('[data-id=log]');await save('history');await click('.close')
await branch(0);await duel();await star('一念生死')
await branch(1);await burn();await branch(0);await duel();await star('烛下盟约')
await burn();await branch(1);await roster();await star('一念生死')
await branch(2);await wan();await branch(1);await roster();await star('折翅的鸽')
await wan();await branch(0);await duel()
await star('换令交锋');await read();await click('[data-key="01"]');console.log('timer running');await sleep(25400);await finish('孤臣长夜');await save('failed')
await click('#other');await sleep(420);await click('[data-key="01"]');assert.equal(await p.locator('#clock.on').count(),0)
for(let k of ['13','05','33'])await click('[data-key="'+k+'"]')
await sleep(800);await finish('长舟破雾')
await p.setViewportSize({width:390,height:844});await p.goto(root+'?start=poem');await click('#rotate button');await sleep(600);await save('rot');await heads()
await p.reload();await sleep(340);await click('#rotate button');await save('reset')
assert.equal(await p.locator('.g.hit').count(),0)
assert.deepEqual(errors,[]);console.log('全部路线通过')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
