import {act} from './actors.js'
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
let W,H,last=0,parts=[],audio,vol,amb,buffer
const voiceCache=new Map();let voiceChannel=null;let voiceToken=0;let voiceUnlocked=false
const flecks=Array.from({length:168},()=>[Math.random(),Math.random(),Math.random()])
new ResizeObserver(()=>{
 W=root.clientWidth;H=root.clientHeight
 const r=Math.min(devicePixelRatio,1.6)
 for(const c of [sky,front]){c.width=W*r;c.height=H*r;c.getContext('2d').scale(r,r)}
}).observe(root)
export function burst(el,n=26,force=1,fire=false){
 const [x,y]=Array.isArray(el)?el:ctr(el)
 if(parts.length>150)parts.splice(0,parts.length-150);if(!fire)act.hit=performance.now()/1000
 for(let i=0;i<n;i++){
 const a=Math.random()*Math.PI*2,v=(.07+Math.random()*.26)*H*force
 parts.push({x,y,u:Math.cos(a)*v,v:fire?-v*1.23:Math.sin(a)*v,d:0,life:.36+Math.random()*.58,r:.6+Math.random()*1.7,fire})}
 if(!fire&&n>15)parts.push({x,y,d:0,life:.54,ring:true})
}
function draw(t){
 requestAnimationFrame(draw)
 if(t-last<22||!W||fx.paused)return
 const dt=Math.min(.06,(t-last)/1000);last=t
 ctx.clearRect(0,0,W,H)
 const rain=['alley','dock','lin','liu','blade','city','study'].includes(fx.art)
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
 ink.fillStyle=p.fire?'#ff8b2a':'#f5ab36';ink.beginPath();ink.arc(p.x,p.y,p.r*2,0,7);ink.globalAlpha*=.32;ink.fill()
 ink.fillStyle='#ffe8a5';ink.globalAlpha*=3;ink.beginPath();ink.arc(p.x,p.y,p.r,0,7);ink.fill()
 }
 parts=parts.filter(p=>p.d<p.life)
}
requestAnimationFrame(draw)
// 现场合成风雨、纸响、刀声，不加载音轨。
function unlockVoice(){
 if(voiceUnlocked)return
 const probe=new Audio('assets/voice/pre-01.mp3');probe.muted=true;probe.preload='auto'
 probe.play().then(()=>{probe.pause();probe.currentTime=0;voiceUnlocked=true}).catch(()=>{})
}
export function playVoice(node){
 const key=typeof node==='string'?node:node?.id
 if(!key||!fx.sound)return
 const token=++voiceToken
 const src='assets/voice/'+key+'.mp3'
 let audioEl=voiceCache.get(key)
 if(!audioEl){audioEl=new Audio(src);audioEl.preload='auto';audioEl.volume=.92;voiceCache.set(key,audioEl)}
 if(voiceChannel&&voiceChannel!==audioEl){voiceChannel.pause();voiceChannel.currentTime=0}
 voiceChannel=audioEl;audioEl.currentTime=0
 audioEl.play().catch(()=>{})
 audioEl.onended=()=>{if(token===voiceToken)voiceChannel=null}
}
export function stopVoice(){voiceToken++;if(voiceChannel){voiceChannel.pause();voiceChannel.currentTime=0;voiceChannel=null}}
export function sound(toggle){
 if(toggle&&!audio){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return
 audio=new AC();vol=audio.createGain();vol.gain.value=0;vol.connect(audio.destination)
 buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const noise=audio.createBufferSource(),lp=audio.createBiquadFilter()
 noise.buffer=buffer;noise.loop=true;lp.frequency.value=1200;amb=audio.createGain();amb.gain.value=.08
 noise.connect(lp).connect(amb).connect(vol);noise.start()
 }
 fx.sound=toggle
 if(toggle)unlockVoice()
 if(!toggle)stopVoice()
 if(audio){if(toggle)audio.resume();vol.gain.setTargetAtTime(toggle?.76:0,audio.currentTime,.12)}
}
export function mix(){if(amb)amb.gain.setTargetAtTime(fx.paused?0:['dock','blade','liu','lin'].includes(fx.art)?.165:['boat','archive'].includes(fx.art)?.026:.068,audio.currentTime,.19)}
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

