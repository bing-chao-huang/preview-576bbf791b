// 台词切点相对于每段开头，单位为毫秒。每个时间窗包含的汉字数用于对齐字幕与已有说话动作。
export const narration = {
 'pre-01': [[110,1100,4],[1520,1990,2],[2710,4290,8]],
 'pre-02': [[170,2050,8],[2890,4360,8],[4580,5860,8]],
 'pre-03': [[160,1400,5],[1720,3280,8],[4100,5810,8]],
 'pre-04': [[150,1160,6],[1420,2700,7],[2930,4310,7]],
 'pre-05': [[150,1790,9],[2390,3200,4],[3430,5810,12]],
 'pre-06': [[150,630,2],[1250,2250,5],[2460,5330,13]],
 'pre-07': [[170,850,4],[1510,2130,3],[2310,3930,9]],
 'letter-01': [[160,850,3],[1070,2440,6],[2650,3530,3],[4350,5150,4],[5310,6680,7]],
 'letter-02': [[170,1580,7],[1800,2430,3],[2660,3840,6],[4620,5410,2]]
}
// 杨万里新增对白已进入正式语音资源。letter-05 等待玩家完成藏头诗，无录音。
export const yangTrial = {
 'letter-03': [[65,2055,7],[2580,3715,4],[3880,4830,3]],
 'letter-04': [[165,2065,7],[2510,3740,4],[3890,5020,3]],
 'letter-06': [[165,1070,4],[1680,2030,1],[2440,2680,1],[3180,3590,1],[4100,4410,1],
               [4800,5020,1],[5450,5790,1],[6190,6670,1],[6910,7180,1]],
 'letter-07': [[160,1160,4],[1350,2280,4],[2970,3460,2],[4200,5320,6]],
 'letter-08': [[190,1240,5]]
}
export const castVoice = {
 'dock-01': [[55,5085,16]],
 'dock-02': [[55,5645,22]],
 'dock-03': [[55,765,2]],
 'dock-04': [[55,5325,20]],
 'dock-05': [[55,4595,18]],
 'dock-06': [[55,5565,21]],
 'dock-07': [[55,4855,14]],
 'dock-08': [[55,4945,14]],
 'dock-10': [[55,1095,3]],
 'dock-11': [[55,8025,20]],
 'dock-12': [[55,3825,16]],
 'dock-13': [[55,2965,14]],
 'dock-14': [[55,5795,26]],
 'dock-16': [[55,4345,14]],
 'dock-17': [[55,6045,24]],
 'dock-18': [[55,3875,18]],
 'duel-01': [[55,5615,14]],
 'duel-02': [[55,5495,14]],
 'duel-04': [[55,7045,19]],
 'duel-05': [[55,5745,23]],
 'duel-06': [[55,6095,23]],
 'duel-07': [[55,7265,23]],
 'duel-08': [[55,6265,22]],
 'duel-09': [[55,5315,19]],
 'duel-10': [[55,3795,12]],
 'escape-01': [[55,5595,20]],
 'escape-02': [[55,2195,5]],
 'escape-03': [[55,4745,18]],
 'escape-04': [[55,6745,28]],
 'escape-05': [[55,4765,17]],
 'escape-06': [[55,3345,12]],
 'letter-09': [[55,5165,22]],
 'letter-10': [[55,5645,17]],
 'letter-11': [[55,3445,15]],
 'letter-12': [[55,2295,11]],
 'letter-13': [[55,3095,12]],
 'letter-14': [[55,2865,11]],
 'letter-15': [[55,3985,19]],
 'lost-01': [[55,4625,17]],
 'lost-02': [[55,2295,8]],
 'safe-01': [[55,4325,19]],
 'safe-02': [[55,6245,26]],
 'safe-04': [[55,8125,34]],
 'safe-05': [[55,6095,20]],
 'safe-06': [[55,5795,22]],
 'safe-07': [[55,4445,17]],
 'safe-08': [[55,3545,12]],
 'wan-01': [[55,3925,13]],
 'wan-02': [[55,6615,27]],
 'wan-03': [[55,3315,13]],
 'wan-04': [[55,3625,14]],
 'wan-05': [[55,3385,14]],
 'wan-06': [[55,5695,24]],
 'wan-08': [[55,5415,21]],
 'wan-09': [[55,2235,13]],
 'wan-10': [[55,5365,22]],
 'zhou-01': [[55,6345,23]],
 'zhou-02': [[55,4645,18]],
 'zhou-03': [[55,5395,19]],
 'zhou-04': [[55,4695,22]],
 'zhou-05': [[55,6665,23]],
 'zhou-06': [[55,3145,11]],
 'zhou-07': [[55,4985,21]],
 'zhou-08': [[55,5545,23]],
 'zhou-09': [[55,3105,11]],
 'zhou-10': [[55,6675,25]],
 'zhou-12': [[55,4085,14]],
}
export const isLocal=['127.0.0.1','localhost','[::1]'].includes(location.hostname)
export const trial=isLocal && new URLSearchParams(location.search).get('audition')==='yang'
const buffers=new Map()
function fetchClip(ctx,id,src){
 if(!buffers.has(id)){
  const cancel=new AbortController(),timer=setTimeout(()=>cancel.abort(),9000)
  buffers.set(id,fetch(src,{signal:cancel.signal}).then(response=>{
   if(!response.ok)throw Error('录音加载失败 '+id)
   return response.arrayBuffer()
  }).then(bytes=>ctx.decodeAudioData(bytes)).catch(err=>{buffers.delete(id);throw err}).finally(()=>clearTimeout(timer)))
 }
 return buffers.get(id)
}
const han=/[\u3400-\u9fff]/
function characterTimes(text,spans){
 const cues=[]
 for(const [start,end,n] of spans)for(let i=0;i<n;i++)cues.push(start+(end-start)*i/n)
 let idx=0
 const times=Array.from(text,ch=>{
  if(han.test(ch))return cues[idx++]
  return idx===0?0:Math.min(cues[idx]??Infinity,cues[idx-1]+90)
 })
 return idx===cues.length?times:null
}
let track
function info(id){
 if(narration[id])return ['assets/voice/'+id+'.mp3',narration[id]]
 if(yangTrial[id])return ['assets/voice/'+id+'.mp3',yangTrial[id]]
 if(castVoice[id])return ['assets/voice/'+id+'.mp3',castVoice[id]]
}
export function preloadVoice(ctx,id){
 const ref=info(id)
 if(ctx&&ref)fetchClip(ctx,id,ref[0]).catch(()=>{})
}
export function stopVoice(){
 if(track?.source){track.source.onended=null;track.source.stop();track.source.disconnect()}
 track=null
}
export function voice(){return track}
export function playVoice(ctx,destination,id,text,fail){
 stopVoice()
 const ref=info(id)
 if(!ctx||!ref)return
 const line=track={
  id,spans:ref[1],times:characterTimes(text,ref[1]),done:false,
  get ms(){return this.done?this.duration:this.source?Math.max(0,1000*(ctx.currentTime-this.start)):0}
 }
 fetchClip(ctx,id,ref[0]).then(buffer=>{
  if(track!==line)return
  const src=ctx.createBufferSource()
  src.buffer=buffer;src.connect(destination)
  line.start=ctx.currentTime;line.duration=buffer.duration*1000
  src.onended=()=>{src.disconnect();if(track===line){line.done=true;line.source=null}}
  src.start();line.source=src
 }).catch(err=>{if(track===line){track=null;console.warn(err);fail()}})
}
