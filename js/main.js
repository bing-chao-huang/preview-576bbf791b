import {names,chapter,flow,sequence} from './story.js'
import {roles,prepare,show,pauseActors,act} from './actors.js'
import {$,cue,fx,mix,sound,speak,warmVoice,syncSound,burst,xy} from './fx.js'
import {stopVoice,voice,trial,isLocal,narration,yangTrial,castVoice} from './voice.js'
import {nodeId} from './performance.js'
import {puzzle,options,warmBurn} from './games.js'
const root=$('stage'),cap=$('caption'),play=$('play'),log=[],path=[],checkpoints={},images={},panel=$('panel')
let key='',index=0,row={},vars={},live=true,auto=true,relaxed=false,locked=false,cleanup,art='',token=0,liveSeq=0,retry,loading=false,debugMode=false
const params=new URLSearchParams(location.search)
const audition=trial&&params.get('start')==='yang'
const localCast=isLocal&&params.get('cast')
const shortcuts={burn:['zhou',10],wan:['letter',11],zhou:['zhou',4],lin:['dock',3],liu:['dock',12],duel:['duel',2],yang:['letter',2]}
let muteChosen=false,firstStart=true
const here=()=>nodeId(key,index)
const hasAudio=()=>!!(narration[here()]||castVoice[here()]||isLocal&&yangTrial[here()])
const wait=t=>new Promise(r=>setTimeout(r,fx.low?Math.min(60,t):t))
const icons={
 replay:'<path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6"/><path d="M10 9l5 3-5 3Z"/>',
 tree:'<path d="M4 12h7V5h7M11 12v7h7"/><circle cx="4" cy="12" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="20" cy="19" r="2"/>',
 log:'<path d="M4 4h15v16H4zM7 4v16M10 9h6M10 13h5"/>',
 audio:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 auto:'<path d="M4 6l8 6-8 6zm9 0 8 6-8 6z"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',
 turn:'<path d="M5 3h14v18H5zM9 17h6"/>',
 x:'<path d="M5 5l14 14M5 19L19 5"/>'
}
const icon=n=>'<svg class="icon" viewBox="0 0 24 24">'+icons[n]+'</svg>'
function buttons(){
 const home=!key
 const list=[['live','Live2D',null,live],['log','回看','log'],['auto','自动',auto?'pause':'auto',auto],['audio',fx.sound?'静音':'声音',fx.sound?'audio':'mute'],['tree','星轨','tree'],['turn','竖屏','turn']]
 if(!home&&hasAudio())list.splice(2,0,['replay','重听本句','replay'])
 $('tools').innerHTML=list.filter(([i])=>(!home||['audio','live','turn'].includes(i))&&(i!=='turn'||document.body.classList.contains('turned')&&innerWidth<innerHeight)).map(([id,n,ic,on])=>'<button data-id="'+id+'" title="'+n+'" class="'+(on?'active':'')+'" aria-label="'+n+'" aria-pressed="'+!!on+'">'+(ic?icon(ic):'')+(!ic||id==='tree'?n:'')+'</button>').join('')
}
let noticeId
function tip(text){
 $('notice').textContent=text;clearTimeout(noticeId)
 $('notice').animate([{opacity:0,translate:'0 -12px'},{opacity:1,translate:'0 0',offset:.18},{opacity:1,offset:.75},{opacity:0}],{duration:2000,fill:'both'})
 noticeId=setTimeout(()=>$('notice').textContent='',2030)
}
function autoHint(){
 const el=$('auto-hint'); if(!el)return
 el.hidden=false; el.classList.remove('hide');
 const close=()=>{el.classList.add('hide');setTimeout(()=>{el.hidden=true},260);clearTimeout(close.timer)}
 el.querySelector('button').onclick=close
 close.timer=setTimeout(close,5000)
}
function load(a){
 if(!images[a]){const img=new Image();img.src='art/'+a+'.webp';images[a]=img.decode().catch(()=>{delete images[a]})}
 return images[a]
}
function warm(list){for(const r of list)if(r?.art)load(r.art)}
const persons=Object.keys(names)
function backdrop(){
 if(key==='zhou')return 'zhouRoomClean'
 if(!live||!roles[row.who]||!persons.includes(row.art))return row.art
 return ['dock','duel','escape'].includes(key)?'dock':'study'
}
async function paint(){
 const gen=++liveSeq,who=live&&roles[row.who]&&row.who||null
 let a=backdrop(),m=null
 if(who){
 try{[m]=await Promise.all([prepare(who),load(a)])}
 catch(e){console.warn('Live2D',e);if(gen!==liveSeq)return;tip('模型未能载入，已切回宋装原画');live=false;buttons();a=row.art}
 }
 await load(a)
 if(gen!==liveSeq)return
 if(!images[a]){tip('原画未载入，继续使用上一镜');a=art}
 try{show(m?who:null,m)}
 catch(e){console.warn('Live2D',e);show(null,null);live=false;buttons();a=row.art;await load(a);if(gen!==liveSeq)return;tip('使用宋装原画继续')}
 if(a!==art){
 const layer=document.createElement('div'),img=new Image()
 layer.className='shot'+(persons.includes(a)?' actor':'');layer.dataset.a=a
 img.src='art/'+a+'.webp';img.alt=''
 layer.append(img)
 const old=Array.from($('shots').children)
 $('shots').append(layer);layer.offsetWidth;layer.classList.add('on')
 setTimeout(()=>old.forEach(o=>o.remove()),930)
 if(!fx.low&&!persons.includes(a)&&key&&!row.game&&a!=='fire'){
  const dir=['city','dock','alley','boat'].includes(a)?1:-1
  img.animate([{transform:'scale(1.043) translateX('+dir*1.32+'%)'},{transform:'scale(1.043) translateX('+dir*-.9+'%)'}],{duration:11200,easing:'cubic-bezier(.16,.57,.31,.99)',fill:'forwards'})
 }
 fx.art=art=a;mix()
 // 周府底图已去掉烛光，暖光只由烛台机关自己的 warmth 层负责。
 $('light').style.visibility=['study','fire','pigeon','yang','zhouRoom','zhou','archive','roll','wan'].includes(a)?'visible':'hidden'
 $('light').style.setProperty('--lx',({study:15,fire:72,zhouRoomClean:19,zhouRoom:19,wan:94,yang:94,pigeon:96,archive:46})[a]+'%')
 $('light').style.setProperty('--ly',({study:53,fire:30,zhouRoomClean:69,zhouRoom:69,pigeon:39})[a]+'%')
 if(a==='blade')cue('blade')
 if(a==='pipa'&&key==='letter')cue('string')
 if(['cloth','pipa','roll'].includes(a))cue('paper')
 }
}
let printing=false,age=0,autoWait=0,page=0,pages=[],cursor=0,letters=[],ready=0,seen=0
const text=$('words')
function paginate(source){
 const style=getComputedStyle(text),ctx=document.createElement('canvas').getContext('2d')
 ctx.font=style.fontSize+' '+style.fontFamily
 const advance=s=>ctx.measureText(s).width+parseFloat(style.letterSpacing)*s.length
 const max=cap.clientWidth-5,stop=/[，。……！？、」）》；：]/
 let lines=[]
 while(source.length){
 let size=source.length
 while(size>1&&advance(source.slice(0,size))>max)size--
 if(size<source.length){
 const mid=source.slice(0,size),split=Math.max(...Array.from('，。！？……').map(c=>mid.lastIndexOf(c)))+1
 if(split>size*.48&&(source.length>size*2||advance(source.slice(split))<max))size=split
 while(size>1&&(stop.test(source[size])||/[「《（]/.test(source[size-1])))size--
 }
 lines.push(source.slice(0,size));source=source.slice(size)
 }
 const out=[];for(let i=0;i<lines.length;i+=2)out.push(lines.slice(i,i+2).join('\n'))
 return out
}
let offset=0
function beginPage(){
 offset=pages.slice(0,page).join('').replaceAll('\n','').length
 printing=true;cursor=0;age=0;cap.classList.remove('ready')
 letters=Array.from(pages[page]);ready=0;autoWait=0;seen=performance.now()
 text.replaceChildren(...letters.map(c=>{
 const part=document.createElement('span');part.textContent=c;part.style.opacity=0;return part
 }))
 if(row.who&&!voice())act.speak(pages[page])
 if(fx.low)fill()
}
function fill(){
 if(!printing)return
 for(const c of text.children){c.className='';c.style.opacity=1}
 printing=false;cap.classList.add('ready');autoWait=voice()?290:1200+letters.length*68
}
function print(dt){
 if(fx.paused||!row.text||row.end||locked)return
 const line=voice()
 age+=dt
 if(printing){
  // 字幕使用独立的打字机节奏。语音继续播放并驱动口型，但不会把文字卡在录音切点上。
  const ms=age
  while(cursor<letters.length){
   const ch=letters[cursor],time=ready
   if(ms<time)break
   const span=text.children[cursor++];span.className='ink';span.style.opacity=1
   if(ch!=='\n')offset++
   ready=time+(/[。！？]/.test(ch)?135:/[，……、]/.test(ch)?88:row.who?64:52)
  }
  if(cursor===letters.length&&(ms>=ready+90||line?.done))fill()
 }else if(auto){
  if(line&&!line.done){
   if(page+1<pages.length&&line.ms>=(line.times?.[offset]??Infinity))advance()
   return
  }
  if((autoWait-=dt)<=0)advance()
 }
}
function readLine(){
 if(row.text&&!row.end)speak(here(),row.text,()=>tip('语音未能载入，可点重听'))
}
function replay(){
 if(locked||fx.paused||!hasAudio()||!row.text)return
 if(!fx.sound){sound(true);muteChosen=false;buttons()}
 stopVoice();act.stop();readLine();page=0;beginPage()
}
function animate(t){print(Math.min(100,t-seen));seen=t;requestAnimationFrame(animate)}
requestAnimationFrame(animate)
function advance(){
 if(locked||fx.paused||!key||!row.text||row.end)return
 if(printing)fill()
 else if(page+1<pages.length){page++;beginPage()}
 else next()
}
function enter(k,save=true){
 if(k==='escape'&&vars.flaw<1)throw Error('缺少破绽')
 if(k==='safe'&&!(vars.via==='zhou'&&vars.trust||vars.via==='wan'&&vars.clue))throw Error('缺少通行线索')
 key=k;index=0
 if(save){
 if(k!=='lost')checkpoints[k]={key:k,index:0,vars:{...vars},log:log.slice(),path:path.slice()}
 path.push(k)
 }
}
function shot(){return sequence(key,vars)[index]}
function snapshot(){return {key,index,vars:{...vars},log:log.slice(),path:path.slice()}}
function restore(p,easy=false){
 if(!p)return
 relaxed=easy;vars={...p.vars};key=p.key;index=p.index
 log.splice(0,log.length,...p.log);path.splice(0,path.length,...p.path)
 if(path.at(-1)!==key)path.push(key)
 auto=false;close();render()
}
function next(){
 if(locked||fx.paused)return
 if(audition&&here()==='letter-08'){auto=false;return}
 if(index+1<sequence(key,vars).length)index++
 else enter(flow[key])
 render()
}
async function jump([label,to]){
 locked=true; const stamp=token
 log.push(['抉择',label])
 if(key==='cross'){vars.via=to;if(to==='dock'){vars.trust++;tip('飞鸽信任　＋一')}}
 await wait(530);if(stamp!==token)return
 enter(to);render()
}
function reward(r){
 if(r==='trust'){vars.trust++;tip('飞鸽信任　＋一')}
 if(r==='clue'){vars.clue++;vars.flaw++;tip('竹签入手　·　已识破柳下埋伏')}
 if(r==='flaw'){vars.flaw++;tip('柳成荫露出破绽')}
}
function ending(){
 const lost=key==='lost'
 play.innerHTML='<div class="epilogue"><div class="proem"><i></i>'+(lost?'失手':'终局')+'<i></i></div><h2>'+row.name+'</h2><p>'+row.text+'</p><button class="gilt" id="again">'+(lost?'重试本招':'回到抉择')+'</button><button class="gilt" id="other">'+(lost?'从容解令':'查看星轨')+'</button><footer><span>信任　'+vars.trust+'</span><span>线索　'+vars.clue+'</span><span>破绽　'+vars.flaw+'</span></footer><button id="back" style="margin-top:3cqh;font-size:var(--ui)">返回卷首</button></div>'
 $('again').onclick=()=>restore(lost?retry:checkpoints.cross)
 $('other').onclick=()=>lost?restore(retry,true):open('tree')
 $('back').onclick=home
}
async function render(){
 stopVoice()
 const seq=++token
 locked=true;cleanup?.();cleanup=null;act.stop();printing=false
 const prev=row
 const seamlessBurnHandoff=prev.game==='burn'&&here()==='zhou-12'
 if(play.children.length&&!seamlessBurnHandoff){play.classList.add('leave');await wait(315)}
 if(seq!==token)return
 play.replaceChildren();play.classList.remove('leave');cap.classList.remove('ready');text.textContent=''
 row=shot()
 root.dataset.node=here()
 warmVoice(here())
 root.classList.remove('cover');root.classList.toggle('final',!!row.end)
 root.dataset.mode=row.game?'game':row.options?'choice':row.end?'end':'read'
 $('loc').innerHTML=chapter[key][1]+(key==='cross'?'':'<i></i>'+chapter[key][0])
 if(row.end)$('loc').innerHTML=''
 const tag=$('tag'),name=names[row.who]||''
 if(tag.textContent!==name){tag.textContent=name;if(name)tag.animate([{opacity:0},{opacity:1}],{duration:530})}
 act.scene={id:here(),text:row.text}
 const changed=backdrop()!==art
 buttons()
 await paint()
 if(seq!==token)return
 const ahead=sequence(key,vars).slice(index+1,index+2)
 warm(ahead)
 if(ahead[0]?.game==='burn')warmBurn().catch(()=>{})
 if(!ahead.length&&flow[key])warm(sequence(flow[key],vars).slice(0,1))
 if(row.options)for(const [,k] of row.options)warm(sequence(k,vars).slice(0,1))
 if(ahead.length)warmVoice(nodeId(key,index+1))
 else if(flow[key])warmVoice(nodeId(flow[key],0))
 if(live){const upcoming=ahead.find(r=>r.who&&r.who!==row.who);if(upcoming)prepare(upcoming.who).catch(()=>{})}
 if(changed)await wait(prev.game?330:245)
 if(seq!==token)return
 locked=false
 if(index===0&&['zhou','wan','dock','safe','escape'].includes(key)&&!fx.low){
  $('loc').animate([{opacity:0,letterSpacing:'.6em'},{opacity:1,letterSpacing:'.2em'}],{duration:1200})
  cue('step')
 }
 if(row.reward)reward(row.reward)
 if(row.game){
 const challenge=snapshot()
 cleanup=puzzle(row.game,()=>{
 const record={head:'金玉停拔欲将闲忽',align:'王九是花',trace:'辞陵云过 · 此令已过', 'trace-reforge':'辞陵云过 · 此令已过',bamboo:'十景有名，码头有刀。三更换防，柳下接应。',burn:'诗笺焚尽，王九是花。',silence:'听懂了，却不知怎么回令。',roster:'十篇第三句，合为暗桩名册。'}
 log.push(['诗谶',record[row.game]]);next()
 },()=>{retry=challenge;checkpoints.lost={...challenge,key:'lost',index:0};enter('lost');render()},relaxed)
 }else if(row.options){options(row.options,jump)}
 else if(row.end){ending();cue('step')}
 else{
 log.push([name||'旁白',row.text])
 readLine();pages=paginate(row.text);page=0;beginPage()
 }
}
function home(){
 stopVoice();token++;cleanup?.();cleanup=null;key='';row={art:'pigeon'};act.stop();auto=true;printing=locked=false;delete root.dataset.node
 root.className='cover';root.dataset.mode='home';$('tag').textContent=$('loc').textContent=text.textContent='';play.replaceChildren();cap.classList.remove('ready');buttons();paint();warm(sequence('pre',{}).slice(0,3))
}
async function start(){
 if(key||locked)return
 locked=true
 if(!fx.sound&&!muteChosen)sound(true)
 cue('paper');vars={via:'',trust:0,clue:0,flaw:0};log.length=path.length=0;relaxed=false;Object.keys(checkpoints).forEach(k=>delete checkpoints[k])
 if(live)prepare('yang').catch(()=>{})
 const test=firstStart&&audition;firstStart=false
 if(trial)auto=true
 warmVoice(test?'letter-03':'pre-01')
 root.classList.remove('cover');await wait(385)
 if(test){
  enter('pre');enter('letter');index=2
  $('start').innerHTML='<b></b>启&nbsp; 卷<b></b>'
  document.querySelector('#home p').textContent='一句诗落定，生死已判。'
 }else {enter('pre');index=0}
 render();autoHint()
}
function pause(){
 fx.paused=!!document.hidden||!panel.hidden||(matchMedia('(orientation:portrait)').matches&&!document.body.classList.contains('turned'))
 pauseActors(fx.paused);syncSound();mix()
}
function close(){panel.hidden=true;panel.innerHTML='';pause()}
function open(kind){
 if(!panel.hidden||!key||locked)return
 panel.hidden=false;pause()
 panel.dataset.panel=kind
 panel.classList.toggle('debugging',kind==='tree'&&debugMode)
 panel.innerHTML='<h2>'+(kind==='tree'?'金丝星轨':'前情回看')+'</h2>'+
  (kind==='tree'?'<button class="debug-toggle" id="debug-toggle" aria-pressed="'+debugMode+'">'+(debugMode?'调试中':'调试')+'</button>':'')+
  '<button class="close" aria-label="返回">'+icon('x')+'</button>'
 panel.querySelector('.close').onclick=close
 if(kind==='tree')panel.querySelector('#debug-toggle').onclick=()=>{debugMode=!debugMode;close();open('tree')}
 if(kind==='log'){
 const div=document.createElement('div');div.className='log';panel.append(div)
 for(const [who,line] of log){const r=document.createElement('div'),b=document.createElement('b');b.textContent=who;r.append(b,line);div.append(r)}
 div.scrollTop=div.scrollHeight;return
 }
 const nodes={pre:[6,47],letter:[20,47],cross:[34,47],zhou:[50,14],wan:[50,80],dock:[63,47],duel:[77,47],escape:[93,47],safe:[77,80],lost:[93,14]}
 const nodeKinds={pre:'story',letter:'interaction',cross:'choice',zhou:'interaction',wan:'interaction',dock:'interaction',duel:'interaction',escape:'ending',safe:'ending',lost:'ending'}
 const kindMarks={story:'◇',interaction:'✦',choice:'◈',ending:'●'}
 const kindNames={story:'剧情',interaction:'互动',choice:'分支',ending:'结局'}
 const edges=['pre letter','letter cross','cross zhou','cross wan','cross dock','zhou dock','wan dock','zhou safe','wan safe','dock duel','duel escape','duel lost','dock lost']
 const tree=document.createElement('div');tree.className='map';panel.append(tree)
 tree.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none">'+edges.map(e=>{
 const [a,b]=e.split(' '),[x,y]=nodes[a],[u,v]=nodes[b],mid=(x+u)/2
 let curve='M'+x+' '+y+' C'+mid+' '+y+' '+mid+' '+v+' '+u+' '+v
 if(e==='zhou safe')curve='M50 14 C68 14 67 80 77 80'
 if(e==='dock lost')curve='M63 47 C76 10 82 14 93 14'
 return '<path class="'+(path.includes(a)&&path[path.indexOf(a)+1]===b?'now':'')+'" d="'+curve+'"/>'
 }).join('')+'</svg>'
 for(const [k,[x,y]] of Object.entries(nodes)){
 const btn=document.createElement('button')
 btn.style.cssText='left:'+x+'%;top:'+y+'%';btn.className=(path.includes(k)?'now ':'')+(k===key?'here':'')
  btn.dataset.kind=nodeKinds[k];btn.title=kindNames[nodeKinds[k]]+(debugMode?' · 调试直达':'')
  btn.disabled=!debugMode&&!checkpoints[k]
  btn.innerHTML='<b><em>'+kindMarks[nodeKinds[k]]+'</em></b><span>'+chapter[k][0]+'<small>'+kindNames[nodeKinds[k]]+'</small></span>'
  btn.onclick=()=>debugMode?((nodeKinds[k]==='interaction'||nodeKinds[k]==='choice')?debugBubble(btn,k):debugGoto(k,0)):restore(checkpoints[k]);tree.append(btn)
 }
 const legend='<div class="map-legend"><span class="story">◇ 剧情</span><span class="interaction">✦ 互动</span><span class="choice">◈ 分支</span><span class="ending">● 结局</span></div>'
 const stats='<div class="map-stats"><span>飞鸽信任 '+vars.trust+'</span><span>线索 '+vars.clue+'</span><span>柳成荫破绽 '+vars.flaw+'</span></div>'
 const footer='<div class="map-footer">'+legend+'<span class="map-hint">点亮的星位可回溯　·　✦ 表示含游戏式互动的节点</span></div>'
 panel.insertAdjacentHTML('beforeend',stats+footer)

}

function debugEntry(route,previous=false){
 const seq=sequence(route,debugState(route))||[]
 const at=seq.findIndex(item=>item.game||item.options)
 if(at<0)return 0
 return Math.max(0,at-(previous?1:0))
}

function debugBubble(anchor,route){
 panel.querySelector('.debug-bubble')?.remove()
 const seq=sequence(route,debugState(route))||[]
 const at=seq.findIndex(item=>item.game||item.options)
 const kind=at>=0&&seq[at].options?'选项':'互动'
 const bubble=document.createElement('div');bubble.className='debug-bubble'
 bubble.innerHTML='<span>调试跳转</span><button data-action="play">剧情播放</button><button data-action="direct">直达'+kind+'</button>'
 panel.append(bubble)
 const p=panel.getBoundingClientRect(),r=anchor.getBoundingClientRect()
 bubble.style.left=Math.max(12,Math.min(p.width-190,r.left-p.left-30))+'px'
 bubble.style.top=Math.max(72,Math.min(p.height-82,r.bottom-p.top+10))+'px'
 bubble.querySelector('[data-action="play"]').onclick=()=>{bubble.remove();debugGoto(route,0)}
 bubble.querySelector('[data-action="direct"]').onclick=()=>{
  bubble.remove()
  if(route==='cross'){
   const prev=sequence('letter',debugState('letter'))||[]
   close();key='letter';index=Math.max(0,prev.length-1);vars=debugState('letter');log.length=path.length=0;path.push('debug','letter');relaxed=true;render()
  }else debugGoto(route,debugEntry(route,true))
 }
}

function debugState(route){
 const via=['zhou','wan','dock','duel','escape','safe','lost'].includes(route)?route:''
 return {via,trust:1,clue:1,flaw:1}
}
function debugGoto(route,at,previous=false){
 const seq=sequence(route,debugState(route))||[]
 const target=Math.max(0,Math.min(seq.length-1,at-(previous?1:0)))
 close();key=route;index=target;vars=debugState(route);log.length=path.length=0;path.push('debug',route);relaxed=true;render()
}
$('tools').onclick=async e=>{
 const id=e.target.closest('button')?.dataset.id
 if(id==='live'){
 if(loading||locked)return
 live=!live;buttons()
 if(live)tip('Live2D　·　已开启')
 else tip('宋装原画')
 if(!key&&live)prepare('yang').catch(()=>{})
 if(key&&row.who){loading=true;try{await paint()}finally{loading=false}}
 }
 if(id==='auto'){auto=!auto;tip(auto?'自动读句　·　机关处停下':'手动读句');buttons()}
 if(id==='replay')replay()
 if(id==='audio'){
  muteChosen=fx.sound;sound(!fx.sound)
  if(fx.sound&&hasAudio()&&!locked)replay()
  else if(!fx.sound&&printing){age=ready;autoWait=1200}
  buttons()
 }
 if(['log','tree'].includes(id))open(id)
 if(id==='turn')setLandscapeMode(false)
}
function setLandscapeMode(enabled){
 document.body.classList.toggle('turned',enabled)
 // CSS rotation is the reliable fallback for iOS/微信 WebView. Native locking
 // is attempted only after the user's tap and safely ignored when unsupported.
 try{
  if(enabled) window.screen?.orientation?.lock?.('landscape')?.catch(()=>{})
  else window.screen?.orientation?.unlock?.()
 }catch{}
 resized()
}
$('rotate').querySelector('button').onclick=()=>setLandscapeMode(true)
function resized(){
 pause();buttons()
 if(row.text&&!row.end&&cap.clientWidth&&!locked&&pages.length){
 const pos=pages.slice(0,page).join('').replaceAll('\n','').length
 pages=paginate(row.text);page=0;let p=0
 while(page<pages.length-1&&p+pages[page].replaceAll('\n','').length<=pos)p+=pages[page++].replaceAll('\n','').length
 beginPage();fill()
 }
}
new ResizeObserver(resized).observe(root)
window.addEventListener('resize',resized,{passive:true})
window.addEventListener('orientationchange',resized,{passive:true})
document.addEventListener('visibilitychange',pause)
root.onclick=e=>{if(e.target.closest('button,#panel,#play,#tools,#cast'))return;if(!key)start();else advance()}
$('start').onclick=start
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')close()
 if(e.target.closest('button')&&e.target.matches(':focus-visible'))return
 if((e.key===' '||e.key==='Enter'||e.key==='ArrowRight')&&!e.repeat){e.preventDefault();key?advance():start()}
 if(e.key==='m')open('tree')
})
// 可分享的入场位置，只改本次起点。所有回溯记录均只在内存中。
async function boot(){
 const mode=params.get('start')
 if(audition){
  home()
  $('start').innerHTML='<b></b>试&nbsp; 听<b></b>'
  document.querySelector('#home p').textContent='杨万里 · 血诗预警'
  prepare('yang').catch(()=>{})
  return
 }
 if(localCast&&Object.hasOwn(shortcuts,localCast)){
  const [scene,startAt]=shortcuts[localCast]
  if(localCast==='burn')load('pigeon') // Consume the cover preload for local return-to-title.
  vars={via:localCast==='burn'?'zhou':'',trust:0,clue:0,flaw:0};enter('cross');enter(scene);index=startAt
  await render();return
 }
 if(!['poem','live','yang'].includes(mode)){home();return}
 root.classList.remove('cover');live=mode!=='poem';vars={via:'',trust:0,clue:0,flaw:0}
 enter('pre')
 for(const r of sequence('pre',vars))log.push(['旁白',r.text])
 enter('letter')
 for(const r of sequence('letter',vars)){
  if(r.game||mode==='yang'&&r.who==='yang')break
  log.push([names[r.who]||'旁白',r.text]);index++
 }
 await render()
}
boot()
