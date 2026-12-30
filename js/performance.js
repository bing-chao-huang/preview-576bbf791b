import {lines} from '../assets/cast/lines.js'
import {pose} from '../assets/cast/curves.js'

// 同一份节点表用于运行、导出及测试。不要把对白内容和动作文件的名称混用。
export const bindings=new Map(lines.map(([node,who,mood,text,type])=>[node,{who,mood,text,type}]))
export const nodeId=(key,index)=>key+'-'+String(index+1).padStart(2,'0')
export const actionNames={quiet:'沉静',read:'凝神',fear:'惊觉',down:'忍悲',firm:'决绝',talk:'说话',blink:'缓眨',hesitate:'欲言又止'}

// 只改变 talk 的播放时间。单字采用原曲线中的一次开合，长句重复整条曲线。
export function talking(clip,ms,spans){
 for(const [from,to,count] of spans){
  if(ms<from)break
  if(ms>=to)continue
  const u=(ms-from)/(to-from)
  const cycles=Math.max(1,Math.round(count/4))
  const seconds=count===1?u*.50:(u*cycles%1)*clip.Meta.Duration
  return pose(clip,seconds)
 }
 return pose(clip,0)
}

export function evaluate(clips,mood,seconds,{speech,hesitation,blink}={}){
 const face=clips[mood]
 const v=pose(face,Math.min(seconds,face.Meta.Duration))
 if(hesitation!=null){
  const gesture=pose(clips.hesitate,hesitation)
  for(const [id,value] of Object.entries(gesture))v[id]=(v[id]??0)+value
 }else if(speech)Object.assign(v,talking(clips.talk,speech.ms,speech.spans))
 if(blink!=null){
  const eyes=pose(clips.blink,blink)
  for(const [id,value] of Object.entries(eyes))v[id]=(v[id]??1)*value
 }
 return v
}
