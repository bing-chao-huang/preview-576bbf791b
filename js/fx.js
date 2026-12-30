import {playVoice,preloadVoice,stopVoice} from './voice.js'
export const $=id=>document.getElementById(id)
const root=$('stage'),sky=$('weather'),front=$('spark'),ctx=sky.getContext('2d'),ink=front.getContext('2d')
export const fx={art:'pigeon',paused:false,sound:false,low:matchMedia('(prefers-reduced-motion:reduce)').matches}
export function xy(e){
 const b=root.getBoundingClientRect()
 return root.offsetWidth===Math.round(b.width)?[e.clientX-b.left,e.clientY-b.top]:[e.clientY-b.top,b.right-e.clientX]
}
export function ctr(el){
 const b=el.getBoundingClientRect();return xy({clientX:b.left+b.width/2,clientY:b.top+b.height/2})
}
let W,H,last=0,parts=[],audio,vol,amb,buffer,pixelRatio=1
const particlePool=Array.from({length:240},()=>({x:0,y:0,u:0,v:0,d:0,life:0,r:0,fire:false,ash:false,ring:false}))
let entryFlightState=null
let dialogue
const flecks=Array.from({length:168},()=>[Math.random(),Math.random(),Math.random()])
new ResizeObserver(()=>{
 W=root.clientWidth;H=root.clientHeight
 const r=Math.min(devicePixelRatio,1.6)
 const width=Math.round(W*r),height=Math.round(H*r)
 if(width===sky.width&&height===sky.height&&r===pixelRatio)return
 pixelRatio=r
 for(const c of [sky,front]){
  if(c.width!==width)c.width=width
  if(c.height!==height)c.height=height
  c.getContext('2d').setTransform(r,0,0,r,0,0)
 }
}).observe(root)
export function burst(el,n=26,force=1,fire=false,ash=false){
 const [x,y]=Array.isArray(el)?el:ctr(el)
 for(let i=0;i<n;i++){
  const p=particlePool.find(p=>!parts.includes(p));if(!p)break
  const a=Math.random()*Math.PI*2,v=(.07+Math.random()*.26)*H*force
  Object.assign(p,{x,y,u:Math.cos(a)*v,v:fire?-v*1.23:Math.sin(a)*v,d:0,life:.36+Math.random()*.58,r:.6+Math.random()*1.7,fire,ash,ring:false});parts.push(p)
 }
 if(!fire&&n>15){const p=particlePool.find(p=>!parts.includes(p));if(p)Object.assign(p,{x,y,d:0,life:.54,r:0,fire:false,ash:false,ring:true}),parts.push(p)}
}
export function clearParticles(){
 parts.length=0
 entryFlightState=null
 ink.clearRect(0,0,W,H)
}
export function entryFlight(duration=3500,onPhase=()=>{}){
 return new Promise(resolve=>{entryFlightState={start:performance.now(),duration,phase:false,onPhase,resolve}})
}
function drawEntry(t){
 const e=entryFlightState;if(!e)return
 const k=Math.min(1,Math.max(0,(t-e.start)/e.duration))
 if(!e.phase&&k>.64){e.phase=true;e.onPhase('cloth')}
 const sx=W*.78,sy=H*.25,ex=W*.48,ey=H*.58
 const q=u=>{const x=sx+(ex-sx)*u,y=sy+(ey-sy)*u- H*.16*Math.sin(Math.PI*u);return [x,y]}
 const u=Math.min(1,Math.max(0,(k-.06)/.70)),[x,y]=q(u)
 ink.save();ink.globalCompositeOperation='lighter'
 // 金色引导弧线，跟随飞鸽逐步显现
 ink.strokeStyle='rgba(239,194,92,.78)';ink.lineWidth=Math.max(1,W*.0012);ink.shadowBlur=12;ink.shadowColor='#e7a93f'
 ink.beginPath();for(let i=0;i<=36*u;i++){const p=q(i/36);i?ink.lineTo(...p):ink.moveTo(...p)}ink.stroke()
 // 灰羽粒子聚合成飞鸽轮廓，粒子固定池避免连续创建
 for(let i=0;i<62;i++){
  const seed=i*19.17%1, drift=(1-u)*(.35+seed*.65), px=x+(seed-.5)*W*.055*drift, py=y+(i%9-4)*H*.008*drift
  ink.globalAlpha=(.24+.55*seed)*(k<.22?k/.22:1)*(k>.87?(1-k)/.13:1)
  ink.fillStyle=i%4?'#aeb8b6':'#e1d7bb';ink.beginPath();ink.arc(px,py,Math.max(1,W*.0013+seed*W*.0022),0,Math.PI*2);ink.fill()
 }
 if(k>.18&&k<.9){
  ink.globalAlpha=.8*(k>.78?(1-k)/.12:1);ink.fillStyle='#d2d5c6';ink.beginPath();ink.ellipse(x,y,W*.014,H*.008,-.22,0,Math.PI*2);ink.fill()
  ink.strokeStyle='#ebe5c9';ink.lineWidth=Math.max(1,W*.0011);ink.beginPath();ink.moveTo(x-W*.008,y);ink.quadraticCurveTo(x-W*.025,y-H*.012,x-W*.039,y+H*.006);ink.moveTo(x+W*.008,y);ink.quadraticCurveTo(x+W*.025,y-H*.011,x+W*.039,y+H*.006);ink.stroke()
 }
 ink.restore()
 if(k>=1){entryFlightState=null;e.resolve()}
}
function draw(t){
 requestAnimationFrame(draw)
 if(t-last<1000/30||!W||fx.paused)return
 const dt=Math.min(.06,(t-last)/1000);last=t
 ctx.clearRect(0,0,W,H)
 const rain=['alley','dock','lin','liu','blade','city','study','pigeon','cloth','boat'].includes(fx.art)
 if(!fx.low){
 ctx.save()
 if(fx.art==='study'){ctx.beginPath();ctx.rect(W*.41,H*.06,W*.41,H*.41);ctx.clip()}
 if(rain){
 ctx.strokeStyle='rgba(179,211,243,.33)';ctx.lineWidth=.75;ctx.beginPath()
 for(const [a,b,c] of flecks){let y=((t*(.0011+.0011*c)+a)%1)*1.08-.08,x=b*1.15-y*.14;ctx.moveTo(x*W,y*H);ctx.lineTo(x*W-H*.005,y*H+H*(.012+c*.023))}
 ctx.stroke()
 }else{
 for(const [a,b,c] of flecks.slice(0,50)){
 ctx.fillStyle='rgba(255,213,141,'+(.13+.17*Math.sin(t*.001+a*160))+')'
 ctx.beginPath();ctx.arc(W*b+Math.sin(t*.00067+a*36)*24,H*(1-(t*.00003*c+a)%1),.5+c*1.2,0,7);ctx.fill()}
 }
 ctx.restore()
 }
 ink.clearRect(0,0,W,H)
 ink.globalCompositeOperation='lighter'
 for(const p of parts){
 p.d+=dt;let k=p.d/p.life;if(k>=1)continue
 ink.globalAlpha=(1-k)**1.5
 if(p.ring){
 const R=H*(.04+.22*Math.sqrt(k)),g=ink.createRadialGradient(p.x,p.y,0,p.x,p.y,R)
 g.addColorStop(0,'#ffd25cc9');g.addColorStop(.23,'#f8ba3844');g.addColorStop(1,'#ffb23300');ink.fillStyle=g
 ink.beginPath();ink.arc(p.x,p.y,R,0,7);ink.fill();ink.strokeStyle='#ffe499bb';ink.stroke();continue}
 p.x+=p.u*dt;p.y+=p.v*dt;p.u*=.936;p.v=p.v*.95+dt*H*.09
 ink.fillStyle=p.ash?'#a4a198':p.fire?'#ff8b2a':'#f5ab36';ink.beginPath();ink.arc(p.x,p.y,p.r*2,0,7);ink.globalAlpha*=.32;ink.fill()
 ink.fillStyle='#ffe8a5';ink.globalAlpha*=3;ink.beginPath();ink.arc(p.x,p.y,p.r,0,7);ink.fill()
 }
 parts=parts.filter(p=>p.d<p.life)
 drawEntry(t)
}
requestAnimationFrame(draw)
// 共用一次手势唤起的上下文。挂起时人声、音效和口型时钟一起暂停。
export function speak(id,text,fail){
 if(fx.sound)playVoice(audio,dialogue,id,text,fail)
}
export function warmVoice(id){if(fx.sound)preloadVoice(audio,id)}
export function syncSound(){
 if(!audio)return
 if(!fx.paused&&fx.sound)audio.resume().catch(e=>console.warn('音频恢复失败',e))
 else audio.suspend().catch(()=>{})
}
export function sound(toggle){
 if(toggle&&!audio){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return
 audio=new AC();dialogue=audio.createGain();dialogue.gain.value=.96;dialogue.connect(audio.destination);vol=audio.createGain();vol.gain.value=0;vol.connect(audio.destination)
 buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const noise=audio.createBufferSource(),lp=audio.createBiquadFilter()
 noise.buffer=buffer;noise.loop=true;lp.frequency.value=1200;amb=audio.createGain();amb.gain.value=.08
 noise.connect(lp).connect(amb).connect(vol);noise.start()
 }
 fx.sound=toggle
 syncSound()
 if(!toggle)stopVoice()
 if(audio){vol.gain.setTargetAtTime(toggle?.76:0,audio.currentTime,.12)}
}
export function mix(){if(!amb)return;const outdoor=['dock','blade','liu','lin','boat'].includes(fx.art);const level=fx.paused?0:outdoor?.165:fx.art==='archive'?.026:.045;amb.gain.setTargetAtTime(level,audio.currentTime,.19)}
export function cue(type='mark'){
 if(!fx.sound||!audio)return
 const t=audio.currentTime
 function tap(freq,amp,dur,wave=false){
 let src=wave?audio.createBufferSource():audio.createOscillator(),g=audio.createGain(),f=audio.createBiquadFilter()
 if(wave){src.buffer=buffer;f.type='bandpass';f.frequency.value=freq}
 else{src.frequency.value=freq;f.frequency.value=3800}
 g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(amp,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur)
 src.connect(f).connect(g).connect(vol);src.start(t);src.stop(t+dur+.02)
 }
 if(type==='paper')tap(1360,.2,.53,true)
 else if(type==='fire')tap(920,.43,2,true)
 else if(type==='blade'){tap(155,.32,.45);tap(2140,.4,.45,true);tap(1785,.084,1.3);tap(2315,.035,.95)}
 else if(type==='string'){tap(320,.12,1.6);tap(641,.04,.9);tap(963,.023,.56)}
 else if(type==='step'){tap(88,.25,.58);tap(470,.16,.36,true)}
 else{tap(1010,.04,.42);tap(1690,.03,.26);tap(380,.07,.12,true)}
}

