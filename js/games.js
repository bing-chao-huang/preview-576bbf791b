import {$,ctr,xy,burst,fx,cue} from './fx.js'
import {poems} from './story.js'
import {act} from './actors.js'
const stage=$('stage'),el=$('play')
const clamp=v=>Math.min(1,Math.max(v,0))
export function options(items,choose,heading='一念生死',mini=false){
 el.innerHTML='<div class="menu '+(mini?'mini':'')+'"><div class="heading">'+heading+'</div>'+items.map((v,i)=>'<button class="option" style="animation-delay:'+i*.085+'s"><i>'+'壹贰叁'[i]+'</i>'+v[0]+'</button>').join('')+'</div>'
 el.querySelectorAll('.option').forEach((btn,i)=>btn.onclick=()=>{
 if(el.querySelector('.chosen')||fx.paused)return
 btn.classList.add('chosen');cue('step');burst(btn.querySelector('i').offsetWidth?btn.querySelector('i'):btn,46);choose(items[i],i)
 })
}
export function puzzle(mode,finish,fail,relaxed){
 let jobs=[],cleanups=[],dead=false,done=false,deadline=0,elapsed=0,clock=false,previous=performance.now()
 const W=()=>stage.clientWidth,H=()=>stage.clientHeight
 function later(duration,cb){jobs.push({at:elapsed+duration,cb})}
 const head=mode==='head',line=mode==='align',trace=mode==='trace'
 let frame,anim
 function loop(time){
 const dt=Math.min(90,time-previous);previous=time
 if(!fx.paused){
 elapsed+=dt
 if(clock&&!done){
 deadline-=dt
 if(deadline<=0){done=true;fail();return}
 $('clock').firstChild.style.transform='scaleX('+deadline/24000+')'
 }
 if(anim)anim()
 for(const j of jobs.slice())if(!dead&&j.at<=elapsed){jobs.splice(jobs.indexOf(j),1);j.cb()}
 }
 if(!dead)frame=requestAnimationFrame(loop)
 }
 frame=requestAnimationFrame(loop)
 function startTimer(){
 if(clock||relaxed||(!line&&!trace))return
 deadline=24000;clock=true;$('clock').firstChild.style.transform='none';$('clock').classList.add('on');$('danger').classList.add('on')
 }
 function guide(txt){
 let g=el.querySelector('.guide')
 if(!g){g=document.createElement('div');g.className='guide';el.append(g)}
 g.innerHTML=txt
 }
 function win(txt,wait=1500){
 if(done)return;done=true;act.look=0
 $('danger').classList.remove('on');$('clock').classList.remove('on')
 guide(txt?'<em>'+txt+'</em>':'');cue('step')
 later(fx.low?550:wait,finish)
 }
 function listen(t,k,fn){t.addEventListener(k,fn);cleanups.push(()=>t.removeEventListener(k,fn))}
 function drag(t,move,up,down){
 let held=null,a,b
 const coords=e=>{const [x,y]=xy(e);return [x,y,x-a,y-b,e]}
 listen(t,'pointerdown',e=>{
 if(held!==null||done||fx.paused||e.button>0)return
 held=e.pointerId;t.setPointerCapture(held);[a,b]=xy(e);startTimer();down?.(...coords(e))
 })
 listen(t,'pointermove',e=>{if(!done&&!fx.paused&&e.pointerId===held)move(...coords(e))})
 const release=e=>{if(held===e.pointerId){held=null;if(!done&&!fx.paused)up?.(...coords(e))}}
 listen(t,'pointerup',release);listen(t,'pointercancel',release)
 }
 const dist=(a,b,x,y)=>Math.hypot(a-x,b-y)
 function strike(node,hard=false){
 burst(node,hard?44:23);cue()
 if(!fx.low&&hard)$('world').animate([{translate:'0px'},{translate:'-3px 1px'},{translate:'2px -1px'},{translate:'0px'}],150)
 }
 if(head||line||trace){
 const [title,...cols]=poems[head?0:line?1:2]
 el.innerHTML='<div class="touch verse '+(head?'':'narrow')+'"><div class="title">'+title+'<i>'+(line?'杜甫':'李白')+'</i></div>'+cols.map((row,i)=>'<div class="col">'+Array.from(row,(c,j)=>'<button class="g" data-key="'+i+j+'">'+c+'</button>').join('')+'</div>').join('')+'<svg id="thread"><polyline stroke="#ffda7e" stroke-width="1.4" opacity=".8" fill="none"/></svg></div>'
 const v=el.firstChild,cell=k=>v.querySelector('[data-key="'+k+'"]'),col=v.querySelector('.col')
 function dot(k){return ctr(cell(k))}
 if(line){
 const beam=document.createElement('span');beam.className='beam';v.append(beam)
 let row=-1
 function align(y){
 const dy=(y-dot('00')[1])/cell('00').offsetHeight
 row=Math.round(clamp(dy/6)*6)
 beam.style.top=row*cell('00').offsetHeight+'px'
 beam.style.width=col.offsetLeft+col.offsetWidth+'px'
 v.querySelectorAll('.lit').forEach(g=>g.classList.remove('lit'))
 for(let i=0;i<4;i++)cell(''+i+row).classList.add('lit')
 }
 const check=()=>{
 if(row!==1){cue('paper');guide('这四个字对不上。将金线移到每句第二字。');return}
 for(let i=0;i<4;i++)later(i*165,()=>strike(cell(''+i+row),true))
 win('王九是花',1870)
 }
 align(dot('04')[1])
 drag(v,(_,y)=>align(y),check,(_,y)=>align(y))
 listen(window,'resize',()=>requestAnimationFrame(()=>{if(!dead)align(dot('0'+row)[1])}))
 v.querySelectorAll('.g').forEach(g=>g.onclick=e=>{if(!e.detail&&!done){startTimer();align(ctr(g)[1]);check()}})
 guide('上下移金线，取每句第二字，松手发令')
 }else{
 const keys=head?cols.map((_,i)=>i+'0'):['01','13','05','33']
 let step=0
 function update(){
 const points=keys.slice(0,step).map(k=>{const g=cell(k);return [g.parentElement.offsetLeft+g.offsetLeft+g.offsetWidth/2,g.offsetTop+g.offsetHeight/2].join(',')})
 $('thread').firstChild.setAttribute('points',points.join(' '))
 }
 listen(window,'resize',update)
 function next(){
 if(step===keys.length){if(head)act.solve();win(head?'金玉停拔欲将闲忽':'辞陵云过',1850);return}
 cell(keys[step]).classList.add('wanted')
 act.look=(step+1)/keys.length
 }
 function slide(x,y,moving=true){
 while(step<keys.length){
 const node=cell(keys[step]),[cx,cy]=ctr(node),r=node.offsetWidth
 if(!(Math.abs(cy-y)<node.offsetHeight*.77&&(moving&&head&&step>0?x<cx+r*.6:Math.abs(cx-x)<r*.66)))break
 node.classList.replace('wanted','hit');strike(node,trace);step++;update();next()
 }
 }
 drag(v,(x,y)=>slide(x,y),(x,y,dx,dy)=>slide(x,y,Math.abs(dx)>6),(x,y)=>{slide(x,y,false);if(!step)guide(head?'从「金」起，沿首字向左划过':'从「辞」起，沿着金光换令')})
 v.querySelectorAll('.g').forEach(g=>g.onclick=e=>{if(!done&&!e.detail){startTimer();slide(...ctr(g),false)}})
 guide(head?'从右向左，划过每句首字':'取字之法已变，循金光连成新令')
 next()
 }
 }else if(mode==='burn'){
 el.innerHTML='<button class="touch note" aria-label="拖动诗笺">'+poems[1].slice(1).map(l=>'<span>'+l[0]+'<strong>'+l[1]+'</strong>'+l.slice(2)+'</span>').join('')+'</button><button class="hot" aria-label="烛火"></button>'
 const note=el.firstChild,flame=el.lastChild
 function target(){
 let ratio=Math.max(W()/1874,H()/1050)
 flame.style.left=(W()*.5+.22*1874*ratio)+'px'
 flame.style.top=(H()*.45-.15*1050*ratio)+'px'
 }
 target();listen(window,'resize',target)
 let burning=false
 function burn(){
 if(burning||done)return;burning=true
 const [x,y]=ctr(note),[a,b]=ctr(flame)
 note.style.transition='translate .4s';note.style.translate=(a-x+Number(note.dataset.dx||0)-note.offsetWidth*.35)+'px '+(b-y+Number(note.dataset.dy||0)-note.offsetHeight*.25)+'px'
 flame.style.opacity=0;guide('')
 later(390,()=>{
 cue('fire');note.style.transition='';note.classList.add('burning')
 const start=elapsed
 anim=()=>{
 let k=clamp((elapsed-start)/1650),[cx,cy]=ctr(note),w=note.offsetWidth,h=note.offsetHeight
 const points=['0 0']
 for(let j=0;j<=16;j++){
 let v=(1-k)*1.27-.23*j/16+.035*Math.sin(j*13.6+k*15)
 points.push(100*v+'% '+(j/16*100)+'%')
 if(Math.random()>.82)burst([cx+w*(v-.5),cy+h*(j/16-.5)],2,.66,true)
 }
 note.style.clipPath='polygon('+points.join(',')+',0 100%)'
 if(k===1){anim=null;note.hidden=true;win('王九是花',1780)}
 }
 })
 }
 function move(x,y,dx,dy){
 if(burning)return
 note.style.transition='none';note.style.translate=dx+'px '+dy+'px';note.dataset.dx=dx;note.dataset.dy=dy
 const [a,b]=ctr(flame),[u,v]=ctr(note)
 if(dist(x,y,a,b)<.115*H()||Math.abs(u-a)<note.offsetWidth*.52&&Math.abs(v-b)<note.offsetHeight*.5)burn()
 }
 drag(note,move,()=>{if(!burning){
 note.style.transition='translate .36s';note.style.translate='0px 0px';note.dataset.dx=note.dataset.dy=0
 guide('把诗笺拖向火苗，或轻点烛火')
 }})
 flame.onclick=burn;note.onclick=e=>{if(!e.detail)burn()}
 guide('拖动诗笺，让纸角触到烛火')
 }else if(mode==='roster'){
 el.innerHTML='<div class="folio touch"><div class="leaf"><small>闽中十景诗　·　其一</small>'+
 ['潮退空洲见白沙','暮云收尽客还家','沈舟夜泊青溪渡','一岸渔灯照荻花'].map((l,i)=>'<button data-line="'+i+'">'+l+'</button>').join('')+
 '</div><div class="marginNote">每篇第三句<br>藏一人，一渡。</div></div>'
 const leaf=el.querySelector('.leaf'),margin=el.querySelector('.marginNote')
 let found=false
 leaf.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  if(found)return
  if(i!==2){cue('paper');guide('暗记落在第三句，再循诗行细看。');return}
  found=true;strike(b);b.innerHTML='<strong>沈舟</strong>夜泊<strong>青溪渡</strong>';leaf.classList.add('found')
  margin.innerHTML='人名　沈舟<br>渡口　青溪渡'
  margin.animate([{opacity:0},{opacity:1}],{duration:1100})
  guide('十篇相合，暗桩尽现')
  later(650,()=>{const btn=document.createElement('button');btn.className='gilt';btn.style='position:absolute;bottom:5%;font-size:var(--text);height:8cqh';btn.textContent='合上诗卷';el.querySelector('.guide').remove();el.append(btn);btn.onclick=()=>win('',100)})
 })
 guide('查阅第三句，找出接应人与渡口')
 }else if(mode==='bamboo'){
 el.innerHTML='<div class="strip touch"><small>飞鸽急信</small><strong>十景有名，码头有刀</strong><span>三更换防　·　柳下接应</span></div><div class="rod"></div><button class="rod" aria-label="向右展开"></button>'
 const strip=el.firstChild,bar=el.lastChild
 let progress=0,from=0,opening=false
 function reveal(p){progress=p;strip.style.clipPath='inset(0 '+(1-p)*100+'% 0 0)';bar.style.left=strip.offsetLeft+p*strip.offsetWidth+'px'}
 reveal(.085)
 function open(){
 if(opening||done)return;opening=true;cue('paper')
 const begin=elapsed,p0=progress
 anim=()=>{const k=clamp((elapsed-begin)/800);reveal(1-(1-p0)*(1-k)**3)
 if(k===1){
 anim=null;bar.classList.add('open');bar.disabled=true;strike(strip);guide('')
 const btn=document.createElement('button');btn.className='gilt';btn.style='position:absolute;bottom:7%;font-size:var(--text);height:8cqh';btn.textContent='收起密信';el.append(btn)
 btn.onclick=()=>win('',100)
 }}
 }
 drag(bar,(_,y,dx)=>{if(!opening)reveal(clamp(from+dx/strip.offsetWidth))},open,()=>{from=progress})
 bar.onclick=open;strip.onclick=open
 listen(window,'resize',()=>reveal(progress))
 guide('向右抽出竹签，展开密信')
 }else if(mode==='silence'){
 act.mood='fear';act.hit=performance.now()/1000;cue('step')
 guide('柳成荫指节收紧，张了张嘴。')
 later(1500,()=>{act.talk=true})
 later(1780,()=>{act.talk=false;act.mood='down';guide('雨声里，没听见一个字。')})
 later(3190,()=>{
 options([['听懂了，却不知怎么回令'],['没有听懂，正要拔刀']],(_,i)=>{
 if(i===0){win('只知去令',1150)}
 else{guide('若没听懂，为何张口回令？');later(1160,()=>{el.querySelector('.chosen')?.classList.remove('chosen');el.querySelector('.guide')?.remove()})}
 },'他为何迟疑',true)
 })
 }
 return ()=>{dead=true;anim=null;act.look=0;act.talk=false;cancelAnimationFrame(frame);cleanups.forEach(f=>f());$('danger').classList.remove('on');$('clock').classList.remove('on')}
}

