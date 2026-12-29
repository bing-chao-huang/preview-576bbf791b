import {names,chapter,flow,sequence} from './story.js'
import {roles,prepare,show,pauseActors,act} from './actors.js'
import {$,cue,fx,mix,sound,playVoice,stopVoice,burst,xy} from './fx.js'
import {puzzle,options} from './games.js'
const root=$('stage'),cap=$('caption'),play=$('play'),log=[],path=[],checkpoints={},images={},panel=$('panel')
let key='',index=0,row={},vars={},live=true,auto=false,relaxed=false,locked=false,cleanup,art='',token=0,liveSeq=0,retry,loading=false
const wait=t=>new Promise(r=>setTimeout(r,fx.low?Math.min(60,t):t))
const icons={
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
 $('tools').innerHTML=list.filter(([i])=>(!home||['audio','live','turn'].includes(i))&&(i!=='turn'||document.body.classList.contains('turned')&&innerWidth<innerHeight)).map(([id,n,ic,on])=>'<button data-id="'+id+'" title="'+n+'" class="'+(on?'active':'')+'" aria-label="'+n+'" aria-pressed="'+!!on+'">'+(ic?icon(ic):'')+(!ic||id==='tree'?n:'')+'</button>').join('')
}
let noticeId
function tip(text){
 $('notice').textContent=text;clearTimeout(noticeId)
 $('notice').animate([{opacity:0,translate:'0 -12px'},{opacity:1,translate:'0 0',offset:.18},{opacity:1,offset:.75},{opacity:0}],{duration:2000,fill:'both'})
 noticeId=setTimeout(()=>$('notice').textContent='',2030)
}
function load(a){
 if(!images[a]){const img=new Image();img.src='art/'+a+'.webp';images[a]=img.decode().catch(()=>{delete images[a]})}
 return images[a]
}
function warm(list){for(const r of list)if(r?.art)load(r.art)}
const persons=Object.keys(names)
function backdrop(){
 if(!live||!roles[row.who]||!persons.includes(row.art))return row.art
 return key==='zhou'?'zhouRoom':['dock','duel','escape'].includes(key)?'dock':'study'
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
 $('light').style.visibility=['study','fire','pigeon','yang','zhouRoom','zhou','archive','roll','wan'].includes(a)?'visible':'hidden'
 $('light').style.setProperty('--lx',({study:15,fire:72,zhouRoom:19,zhou:34,wan:94,yang:94,pigeon:96,archive:46})[a]+'%')
 $('light').style.setProperty('--ly',({study:53,fire:30,zhouRoom:69,pigeon:39})[a]+'%')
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
function beginPage(){
 printing=true;cursor=0;age=0;cap.classList.remove('ready')
 letters=Array.from(pages[page]);ready=0;autoWait=0;seen=performance.now()
 text.replaceChildren(...letters.map(c=>{
 const part=document.createElement('span');part.textContent=c;part.style.opacity=0;return part
 }))
 if(fx.low)fill()
}
function fill(){
 if(!printing)return
 for(const c of text.children){c.className='';c.style.opacity=1}
 printing=act.talk=false;cap.classList.add('ready');autoWait=1200+letters.length*68
}
function print(dt){
 if(fx.paused||!row.text||row.end||locked)return
 age+=dt
 if(printing){
 while(age>=ready&&cursor<letters.length){
 const span=text.children[cursor],s=letters[cursor++];span.className='ink';span.style.opacity=1
 // 给扬声、压低声音和短句留出可见的口型与停顿。
 const cadence=row.who!=='yang'?51:row.motion===3?172:row.mood==='down'?131:row.motion===4?95:80
 ready+=/[。！？]/.test(s)?238:/[，……、]/.test(s)?135:cadence
 act.talk=!!row.who&&!/[，。！？、……]/.test(s)
 }
 if(cursor===letters.length&&age>ready+150)fill()
 }else if(auto&&(autoWait-=dt)<=0)advance()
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
 locked=true;cleanup?.();cleanup=null;act.talk=printing=false
 if(play.children.length){play.classList.add('leave');await wait(315)}
 if(seq!==token)return
 play.replaceChildren();play.classList.remove('leave');cap.classList.remove('ready');text.textContent=''
 const prev=row;row=shot()
 root.classList.remove('cover');root.classList.toggle('final',!!row.end)
 root.dataset.mode=row.game?'game':row.options?'choice':row.end?'end':'read'
 $('loc').innerHTML=chapter[key][1]+(key==='cross'?'':'<i></i>'+chapter[key][0])
 if(row.end)$('loc').innerHTML=''
 const tag=$('tag'),name=names[row.who]||''
 if(tag.textContent!==name){tag.textContent=name;if(name)tag.animate([{opacity:0},{opacity:1}],{duration:530})}
 act.mood=row.mood||'quiet';act.look=0
 act.scene={choice:!!row.options,cloth:key==='letter'&&row.who==='yang',
  exp:({quiet:1,read:2,fear:3,down:4,firm:5})[act.mood]||1}
 const changed=backdrop()!==art
 buttons()
 await paint()
 if(seq!==token)return
 const ahead=sequence(key,vars).slice(index+1,index+4)
 warm(ahead)
 if(!ahead.length&&flow[key])warm(sequence(flow[key],vars).slice(0,2))
 if(row.options)for(const [,k] of row.options)warm(sequence(k,vars).slice(0,1))
 if(fx.sound&&row.text&&!row.who){
  const voiceKey=key+'-'+String(index+1).padStart(2,'0')
  if(['pre-01','pre-02','pre-03','pre-04','pre-05','pre-06','pre-07','letter-01','letter-02'].includes(voiceKey))playVoice(voiceKey)
 }
 if(live){const upcoming=ahead.find(r=>r.who&&r.who!==row.who);if(upcoming)prepare(upcoming.who).catch(()=>{})}
 if(changed||row.motion===3)await wait(prev.game?330:row.motion===3?175:245)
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
 const record={head:'金玉停拔欲将闲忽',align:'王九是花',trace:'辞陵云过 · 此令已过',bamboo:'十景有名，码头有刀。三更换防，柳下接应。',burn:'诗笺焚尽，王九是花。',silence:'听懂了，却不知怎么回令。',roster:'十篇第三句，合为暗桩名册。'}
 log.push(['诗谶',record[row.game]]);next()
 },()=>{retry=challenge;checkpoints.lost={...challenge,key:'lost',index:0};enter('lost');render()},relaxed)
 }else if(row.options){options(row.options,jump)}
 else if(row.end){ending();cue('step')}
 else{
 log.push([name||'旁白',row.text])
 pages=paginate(row.text);page=0;beginPage()
 }
}
function home(){
 stopVoice();token++;cleanup?.();cleanup=null;key='';row={art:'pigeon'};act.talk=auto=printing=locked=false
 root.className='cover';root.dataset.mode='home';$('tag').textContent=$('loc').textContent=text.textContent='';play.replaceChildren();cap.classList.remove('ready');buttons();paint();warm(sequence('pre',{}).slice(0,3))
}
async function start(){
 if(key||locked)return
 locked=true
 if(!fx.sound)sound(true)
 cue('paper');vars={via:'',trust:0,clue:0,flaw:0};log.length=path.length=0;relaxed=false;Object.keys(checkpoints).forEach(k=>delete checkpoints[k])
 if(live)prepare('yang').catch(()=>{})
 root.classList.remove('cover');await wait(385);enter('pre');render()
}
function pause(){
 fx.paused=!!document.hidden||!panel.hidden||(matchMedia('(orientation:portrait)').matches&&!document.body.classList.contains('turned'))
 pauseActors(fx.paused);mix()
}
function close(){panel.hidden=true;panel.innerHTML='';pause()}
function open(kind){
 if(!panel.hidden||!key||locked)return
 panel.hidden=false;pause()
 panel.innerHTML='<h2>'+(kind==='tree'?'金丝星轨':'前情回看')+'</h2><button class="close" aria-label="返回">'+icon('x')+'</button>'
 panel.querySelector('button').onclick=close
 if(kind==='log'){
 const div=document.createElement('div');div.className='log';panel.append(div)
 for(const [who,line] of log){const r=document.createElement('div'),b=document.createElement('b');b.textContent=who;r.append(b,line);div.append(r)}
 div.scrollTop=div.scrollHeight;return
 }
 const nodes={pre:[0,45],letter:[16,45],cross:[32,45],zhou:[49,7],wan:[49,86],dock:[64,45],duel:[81,45],escape:[99,45],safe:[81,86],lost:[99,7]}
 const edges=['pre letter','letter cross','cross zhou','cross wan','cross dock','zhou dock','wan dock','zhou safe','wan safe','dock duel','duel escape','duel lost','dock lost']
 const tree=document.createElement('div');tree.className='map';panel.append(tree)
 tree.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none">'+edges.map(e=>{
 const [a,b]=e.split(' '),[x,y]=nodes[a],[u,v]=nodes[b],mid=(x+u)/2
 let curve='M'+x+' '+y+' C'+mid+' '+y+' '+mid+' '+v+' '+u+' '+v
 if(e==='zhou safe')curve='M49 7 C74 7 69 86 81 86'
 if(e==='dock lost')curve='M64 45 C78 0 85 7 99 7'
 return '<path class="'+(path.includes(a)&&path[path.indexOf(a)+1]===b?'now':'')+'" d="'+curve+'"/>'
 }).join('')+'</svg>'
 for(const [k,[x,y]] of Object.entries(nodes)){
 const btn=document.createElement('button')
 btn.style.cssText='left:'+x+'%;top:'+y+'%';btn.className=(path.includes(k)?'now ':'')+(k===key?'here':'')
 btn.disabled=!checkpoints[k];btn.innerHTML='<b></b><span>'+chapter[k][0]+'</span>';btn.onclick=()=>restore(checkpoints[k]);tree.append(btn)
 }
 panel.insertAdjacentHTML('beforeend','<p class="info">点亮的星位可回溯　·　长舟需破柳局，护卷需周府放行或竹签暗记，超时则失手<br>飞鸽信任 '+vars.trust+'　　线索 '+vars.clue+'　　柳成荫破绽 '+vars.flaw+'</p>')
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
 if(id==='audio'){sound(!fx.sound);cue();buttons()}
 if(['log','tree'].includes(id))open(id)
 if(id==='turn'){document.body.classList.remove('turned');resized()}
}
$('rotate').querySelector('button').onclick=()=>{document.body.classList.add('turned');resized()}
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
 const mode=new URLSearchParams(location.search).get('start')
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
