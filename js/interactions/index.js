import {mountBurn} from './zhou-burn.js'
import {mountSaberReforge} from './saber-reforge.js'
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))

export function mountInteraction(mode,api){
 if(mode==='burn')return mountBurn(api)
 if(mode==='bamboo')return mountBamboo(api)
 if(mode==='align')return mountDockPush(api)
 if(mode==='trace')return mountBladeForge(api)
 if(mode==='trace-reforge')return mountSaberReforge(api)
 if(mode==='head')return mountBloodPoem(api)
 return null
}

function mountBamboo({el,act,burst,guide,win,later,listen,drag,ctr,clearParticles}){
 el.innerHTML='<div class="bamboo-stage touch"><div class="bamboo-letter"><div class="letter-fold fold-a"></div><div class="letter-fold fold-b"></div><div class="letter-fold fold-c"></div><div class="ink-route"></div><button class="anchor" data-anchor="gate">后角门</button><button class="anchor" data-anchor="window">窗缝</button><button class="anchor" data-anchor="fish">鱼担</button><div class="pigeon-shadow">◒</div></div><div class="folds"><button class="fold-piece" data-fold="0">折痕一</button><button class="fold-piece" data-fold="1">折痕二</button><button class="fold-piece" data-fold="2">折痕三</button></div><button class="bamboo-slip" aria-label="竹签"><i></i><i></i><i></i></button><div class="bamboo-evidence"><span>十景有名</span><span>码头有刀</span></div></div>'
 const scene=el.firstChild,letter=scene.querySelector('.bamboo-letter'),anchors=[...scene.querySelectorAll('.anchor')],pieces=[...scene.querySelectorAll('.fold-piece')],slip=scene.querySelector('.bamboo-slip'),evidence=scene.querySelector('.bamboo-evidence')
 let phase=0,anchorIndex=0,folds=[false,false,false],completed=false
 function step(){scene.dataset.phase=phase;pieces.forEach((p,i)=>p.classList.toggle('available',phase===1&&!folds[i]));slip.classList.toggle('available',phase===2)}
 function finish(){if(completed)return;completed=true;phase=3;step();burst(letter,30);evidence.classList.add('on');act.expression('Exp_Y03');later(350,()=>act.expression('Exp_Y05'));later(900,()=>win('十景有名　码头有刀',900))}
 function hitAnchor(name){if(phase!==0||name!==['gate','window','fish'][anchorIndex])return false;const a=anchors[anchorIndex++];a.classList.add('hit');burst(a,12);if(anchorIndex===3){phase=1;step();guide('三片折痕，请依次校回信面')}return true}
 anchors.forEach(a=>a.onclick=()=>{if(!hitAnchor(a.dataset.anchor))guide('沿冷金线依次触碰后角门、窗缝、鱼担')})
 drag(letter,(x,y)=>{if(phase!==0)return;letter.style.setProperty('--route',clamp(x/letter.clientWidth)*100+'%');const target=anchors[anchorIndex];if(target){const [tx,ty]=ctr(target);if(Math.hypot(x-tx,y-ty)<86)hitAnchor(target.dataset.anchor)}},()=>{})
 pieces.forEach((p,i)=>{
  const place=()=>{if(phase!==1||folds[i])return;folds[i]=true;p.classList.add('placed');burst(p,10);if(folds.every(Boolean)){phase=2;step();guide('拖动竹签，让三枚刻痕对准信背缺口')}}
  p.onclick=place
  drag(p,(_,__,dx,dy)=>{if(phase!==1)return;p.style.translate=dx+'px '+dy+'px'},place)
 })
 drag(slip,(_,__,dx)=>{if(phase!==2)return;slip.style.translate=dx+'px 0';if(Math.abs(dx)>70)finish()},()=>{if(phase===2&&Math.abs(parseFloat(slip.style.translate||0))>40)finish()})
 slip.onclick=()=>{if(phase===2)finish()}
 step();guide('沿金线依次触碰后角门、窗缝、鱼担')
 return ()=>{clearParticles();scene.remove()}
}

function mountDockPush({el,act,burst,cue,guide,win,later,listen,drag,ctr,clearParticles}){
 el.innerHTML='<div class="dock-push-stage touch"><div class="dock-grid" role="application" aria-label="推箱封刀机关"></div><div class="dock-pad"><button data-dir="up">↑</button><button data-dir="left">←</button><button data-dir="down">↓</button><button data-dir="right">→</button></div><div class="dock-result"><span>令牌碎片</span><span>刀鞘碎片</span></div></div>'
 const scene=el.firstChild,grid=scene.querySelector('.dock-grid'),pad=scene.querySelector('.dock-pad'),result=scene.querySelector('.dock-result')
 const boxes=[{id:'sealBox',x:2,y:2,target:[1,0],mark:'封'},{id:'sheathBox',x:4,y:2,target:[4,0],mark:'刃'}],selected=0
 let completed=false
 for(let y=0;y<3;y++)for(let x=0;x<5;x++){const c=document.createElement('i');c.className='dock-cell';c.dataset.x=x;c.dataset.y=y;grid.append(c)}
 const targets=boxes.map(b=>{const t=document.createElement('i');t.className='dock-target';t.textContent=b.mark;t.style.setProperty('--x',b.target[0]);t.style.setProperty('--y',b.target[1]);grid.append(t);return t})
 const els=boxes.map((b,i)=>{const bEl=document.createElement('button');bEl.className='dock-box';bEl.textContent='木'+b.mark;bEl.dataset.id=b.id;grid.append(bEl);bEl.onclick=()=>{selected=i;scene.classList.add('active');const dx=Math.sign(b.target[0]-b.x),dy=dx?0:Math.sign(b.target[1]-b.y);move(i,dx,dy)};return bEl})
 function render(){boxes.forEach((b,i)=>{els[i].style.setProperty('--x',b.x);els[i].style.setProperty('--y',b.y);els[i].classList.toggle('solved',b.x===b.target[0]&&b.y===b.target[1])})}
 function move(i,dx,dy){if(completed)return;const b=boxes[i],nx=Math.max(0,Math.min(4,b.x+dx)),ny=Math.max(0,Math.min(2,b.y+dy));if(nx===b.x&&ny===b.y){els[i].animate([{translate:'-3px 0'},{translate:'3px 0'},{translate:'0'}],120);burst(els[i],4);return}const occupied=boxes.some((o,j)=>j!==i&&o.x===nx&&o.y===ny);if(occupied)return;b.x=nx;b.y=ny;cue('step');burst(els[i],5);render();if(boxes.every(o=>o.x===o.target[0]&&o.y===o.target[1])){completed=true;result.classList.add('on');burst(grid,36);act.expression('Exp_Y05');later(520,()=>win('刀口已封，退路现形',900))}}
 pad.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{const d={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]}[btn.dataset.dir];move(selected,...d)})
 const solveStep=()=>{if(completed)return;const b=boxes[selected];const dx=Math.sign(b.target[0]-b.x),dy=dx?0:Math.sign(b.target[1]-b.y);move(selected,dx,dy)}
 els.forEach(b=>b.addEventListener('dblclick',solveStep))
 listen(window,'keydown',e=>{const d={ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0]}[e.key];if(d){e.preventDefault();move(selected,...d)}})
 boxes.forEach((b,i)=>{drag(els[i],(x,y,dx,dy)=>{if(Math.abs(dx)+Math.abs(dy)>30){const horizontal=Math.abs(dx)>Math.abs(dy);move(i,horizontal?Math.sign(dx):0,horizontal?0:Math.sign(dy))}},()=>{selected=i})})
 render();guide('按住木箱，推向两个刀尖；也可使用方向键')
 return ()=>{els.forEach(b=>b.removeEventListener('dblclick',solveStep));clearParticles();scene.remove()}
}

function mountBladeForge({el,act,burst,cue,guide,win,later,listen,drag,clearParticles}){
 el.innerHTML='<div class="blade-forge-stage touch"><div class="saber"><button class="saber-handle">拔剑</button><div class="saber-edge"></div></div><div class="blade-shards"></div><div class="blade-slots"><i data-slot="0">辞</i><i data-slot="1">陵</i><i data-slot="2">云</i><i data-slot="3">过</i></div><div class="blade-order">辞　陵　云　过</div></div>'
 const scene=el.firstChild,handle=scene.querySelector('.saber-handle'),edge=scene.querySelector('.saber-edge'),shardWrap=scene.querySelector('.blade-shards'),slots=[...scene.querySelectorAll('.blade-slots i')],order=scene.querySelector('.blade-order')
 const letters=['辞','陵','云','过'],shards=letters.map((letter,i)=>{const b=document.createElement('button');b.className='blade-shard';b.dataset.id=i;b.innerHTML='<span>'+letter+'</span><small>旧令残痕</small>';shardWrap.append(b);return {el:b,side:'front',slot:null}})
 let phase=0,drawProgress=0,completed=false
 function enterShards(){if(phase>0)return;phase=1;scene.classList.add('shattered');guide('点击碎刃翻面，再将四片放入剑槽')}
 function flip(s){if(phase!==1||s.slot!==null)return;s.side=s.side==='front'?'back':'front';s.el.classList.toggle('back',s.side==='back');s.el.querySelector('small').textContent=s.side==='back'?'王淮印痕':'旧令残痕';cue('step')}
 function place(s){if(phase!==1||s.slot!==null)return;if(s.side!=='back')flip(s);s.slot=Number(s.el.dataset.id);s.el.classList.add('placed');slots[s.slot].classList.add('filled');burst(slots[s.slot],9);if(shards.every(x=>x.slot!==null)){completed=true;phase=2;order.classList.add('on');burst(order,30);act.expression('Exp_Y05');later(520,()=>win('辞陵云过',900))}}
 drag(handle,(_,__,dx)=>{if(phase!==0)return;drawProgress=Math.max(0,Math.min(1,Math.abs(dx)/handle.parentElement.clientWidth*2));edge.style.transform=`scaleX(${drawProgress})`;if(drawProgress>.75)enterShards()},()=>{if(drawProgress>.45)enterShards()})
 const tapHandle=()=>{if(phase===0){drawProgress=1;edge.style.transform='scaleX(1)';enterShards()}}
 handle.onclick=tapHandle
 handle.addEventListener('mouseup',tapHandle,{capture:true})
 handle.setAttribute('data-action','draw-saber')
 handle.addEventListener('pointerdown',tapHandle,{capture:true})
 shards.forEach(s=>{s.el.onclick=()=>s.slot===null&& (s.side==='front'?flip(s):place(s));drag(s.el,()=>{},()=>place(s))})
 slots.forEach((slot,i)=>slot.onclick=()=>{const s=shards[i];if(s.slot===null)place(s)})
 guide('沿剑柄方向拔出短剑')
 return ()=>{handle.removeEventListener('mouseup',tapHandle,{capture:true});clearParticles();scene.remove()}
}

function mountBloodPoem({el,poems,act,burst,cue,guide,win,later,listen,drag,ctr,clearParticles,setAnim}){
 const chars=['金','玉','停','拔','欲','将','闲','忽']
 el.innerHTML='<div class="blood-poem-stage touch"><div class="blood-cloth"><span>染血素帕</span></div><button class="blood-lamp" aria-label="烛台"></button><div class="blood-scroll"><div class="blood-title">行路难</div><div class="blood-columns">'+chars.map((c,i)=>'<button class="blood-char" data-index="'+i+'">'+c+'<small>'+((poems[0]||[])[i+1]||'')+'</small></button>').join('')+'</div></div><canvas class="blood-brush" aria-hidden="true"></canvas><button class="blood-brush-fallback">朱砂起笔</button><div class="blood-goldline"></div></div>'
 const scene=el.firstChild,cloth=scene.querySelector('.blood-cloth'),lamp=scene.querySelector('.blood-lamp'),charsEl=[...scene.querySelectorAll('.blood-char')],canvas=scene.querySelector('.blood-brush'),fallback=scene.querySelector('.blood-brush-fallback'),goldline=scene.querySelector('.blood-goldline')
 let phase='heat',heatStart=0,heatDone=false,marked=Array(8).fill(false),completed=false,points=[]
 function startHeat(){if(phase!=='heat')return;heatStart=performance.now();cloth.classList.add('heating');lamp.classList.add('ignited');act.expression('Exp_Y02');guide('保持素帕靠近烛台，烘出绢底隐字')}
 function reveal(){if(heatDone)return;heatDone=true;phase='brush';scene.classList.add('revealed');charsEl.forEach((c,i)=>setTimeout(()=>c.classList.add('revealed'),i*120));act.expression('Exp_Y03');guide('按住笔尖沿八个首字画圈，点击也可校令')}
 function mark(i){if(phase!=='brush'||marked[i])return;marked[i]=true;charsEl[i].classList.add('marked');burst(charsEl[i],12);if(marked.every(Boolean)){completed=true;phase='done';goldline.classList.add('on');act.expression('Exp_Y05');later(650,()=>win('金玉停拔欲将闲忽',900))}}
 function resize(){const d=window.devicePixelRatio||1;canvas.width=canvas.clientWidth*d;canvas.height=canvas.clientHeight*d;canvas.getContext('2d').setTransform(d,0,0,d,0,0)}
 resize();listen(window,'resize',resize)
 drag(cloth,(x,y)=>{const r=lamp.getBoundingClientRect();if(Math.hypot(x-(r.left+r.width/2),y-(r.top+r.height/2))<170)startHeat()},()=>{})
 const startByTap=()=>startHeat()
 lamp.onclick=startByTap
 lamp.addEventListener('pointerdown',startByTap)
 lamp.addEventListener('click',startByTap)
 cloth.addEventListener('click',e=>{if(!e.detail)startHeat()})
 const brush=canvas.getContext('2d');let drawing=false
 function draw(e){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;points.push([x,y]);brush.strokeStyle='#b13c35';brush.lineWidth=Math.max(3,canvas.clientHeight*.012);brush.lineCap='round';if(points.length>1){brush.beginPath();brush.moveTo(...points.at(-2));brush.lineTo(x,y);brush.stroke()}}
 listen(canvas,'pointerdown',e=>{if(phase!=='brush')return;drawing=true;points=[];canvas.setPointerCapture(e.pointerId);draw(e)})
 listen(canvas,'pointermove',e=>{if(drawing)draw(e)})
 listen(canvas,'pointerup',e=>{if(!drawing)return;drawing=false;const p=points.at(-1);let best=-1,bestD=Infinity;charsEl.forEach((c,i)=>{const r=c.getBoundingClientRect(),d=Math.hypot(p[0]-(r.left+ r.width/2-canvas.getBoundingClientRect().left),p[1]-(r.top+r.height/2-canvas.getBoundingClientRect().top));if(d<bestD){bestD=d;best=i}});if(best>=0&&bestD<100)mark(best);points=[]})
 charsEl.forEach((c,i)=>c.onclick=()=>mark(i));fallback.onclick=()=>{const i=marked.findIndex(v=>!v);if(i>=0)mark(i)}
 setAnim(()=>{if(phase==='heat'&&heatStart&&performance.now()-heatStart>900)reveal()})
 guide('拖动染血素帕靠近烛台，烘出隐字')
 return ()=>{setAnim(null);lamp.removeEventListener('pointerdown',startByTap);lamp.removeEventListener('click',startByTap);clearParticles();scene.remove()}
}
