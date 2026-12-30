import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { sequence, names, chapter } from '../js/story.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const project = path.resolve(here, '..')
const docs = path.join(project, 'docs')
fs.mkdirSync(docs, { recursive: true })

const roleConfig = {
  yang: { model: 'Yang-Ink', path: 'cast/yang/Yang-Ink', live2d: true },
  wan: { model: 'Wan-Ink', path: 'cast/wan/Wan-Ink', live2d: true },
  zhou: { model: 'Zhou-Ink', path: 'cast/zhou/Zhou-Ink', live2d: true },
  liu: { model: 'Liu-Ink', path: 'cast/liu/Liu-Ink', live2d: true },
  lin: { model: 'Lin-Ink', path: 'cast/lin/Lin-Ink', live2d: true }
}

const typeNames = { narration: '旁白', dialogue: '人物对话', choice: '选项', interaction: '互动', ending: '结局' }
const moodNames = { quiet: '平静', read: '凝神阅读', fear: '惊觉', down: '低声压抑', firm: '坚定' }
const gameNames = {
  head: '藏头诗·首字解谜',
  burn: '烛火焚诗笺',
  bamboo: '竹签密记',
  align: '藏头诗·第二字对齐',
  silence: '沉默辨破绽',
  trace: '金光连字',
  roster: '诗卷第三句查验'
}
const sceneNames = {
  city: '临安雨城', alley: '城西暗巷', study: '诚斋书房', pigeon: '染血灰鸽', roll: '密令诗卷',
  cloth: '血帕诗笺', pipa: '琵琶入室', yang: '杨万里近景', fire: '烛下诗笺', zhouRoom: '周府内室',
  zhou: '周必大近景', wan: '陆婉儿近景', dock: '北码头', lin: '林子方远景', liu: '柳成荫近景',
  blade: '刀光湿石', boat: '钱塘江船', archive: '藏卷暗室'
}
const transitionNames = {
  narration: '背景缓慢推近，文本以墨迹逐字显现',
  dialogue: '人物从景深中轻入，Live2D保留呼吸与微表情，口型跟随对白',
  choice: '选项题签从画面留白处错落浮入，选中后盖印并转场',
  interaction: '互动组件聚焦入场，完成后以墨晕或金光反馈',
  ending: '诗签收束，卷页缓合，印章落下后停留结局画面'
}
const routeNames = {
  pre: '开篇主线', letter: '开篇主线', cross: '到达第一次选择',
  zhou: '选择「先去见周必大」', wan: '选择「追问婉儿府中异状」',
  dock: '选择码头路线或援助路线', duel: '码头互动成功后',
  escape: '对决成功后', safe: '选择查诗卷，或周必大暗中助行', lost: '码头限时失败'
}

const keys = ['pre', 'letter', 'cross', 'zhou', 'wan', 'dock', 'duel', 'escape', 'safe', 'lost']
const state = { via: '', trust: 0, clue: 0, flaw: 0 }
const rows = []

function csvCell(value) {
  const text = value == null ? '' : String(value)
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function targetText(options) {
  return (options || []).map(([label, target], index) => `${String.fromCharCode(65 + index)}. ${label} → ${target}`).join('\n')
}

for (const key of keys) {
  const list = sequence(key, state) || []
  list.forEach((node, index) => {
    const role = node.who ? roleConfig[node.who] : null
    const type = node.end ? 'ending' : node.options ? 'choice' : node.game ? 'interaction' : node.who ? 'dialogue' : 'narration'
    const art = node.art || ''
    const live2d = Boolean(role?.live2d)
    const mood = node.mood || ''
    const actionCode = node.motion == null ? '' : String(node.motion)
    const action = actionCode ? `动作${actionCode}` : live2d ? '静止半身' : ''
    const expression = live2d ? (moodNames[mood] || mood || '平静') : ''
    const performance = [action, expression].filter(Boolean).join(',')
    const next = node.options ? '见选项' : node.end ? '结束' : (index + 1 < list.length ? `${key}-${String(index + 2).padStart(2, '0')}` : '按流程表')
    rows.push({
      节点ID: `${key}-${String(index + 1).padStart(2, '0')}`,
      幕: key,
      幕标题: chapter[key]?.[0] || '',
      地点: chapter[key]?.[1] || '',
      进入条件: routeNames[key] || '',
      序号: index + 1,
      节点类型: typeNames[type],
      背景图: art ? `${art}.webp` : '',
      背景素材路径: art ? `art/${art}.webp` : '',
      场景说明: sceneNames[art] || art,
      人物代码: node.who || '',
      人物名: node.who ? (names[node.who] || node.who) : '旁白',
      文本: node.text || node.name || '',
      旁白文本: ['旁白', '结局'].includes(typeNames[type]) ? (node.text || node.name || '') : '',
      对话文本: typeNames[type] === '人物对话' ? (node.text || '') : '',
      选项: targetText(node.options),
      互动代码: node.game || '',
      互动说明: node.game ? (gameNames[node.game] || node.game) : '',
      过渡动画: transitionNames[type] || '',
      环境声音效: '',
      是否加载Live2D: live2d ? '是' : '否',
      Live2D模型名: live2d ? role.model : (node.who ? role?.model || '' : ''),
      Live2D模型路径: live2d ? `assets/${role.path}.model3.json` : '',
      动作表情: performance,
      动作代码: actionCode,
      表情代码: mood,
      奖励状态: node.reward || '',
      下一节点: next,
      策划备注: '',
      验收状态: '待策划复核',
      原始数据: JSON.stringify({ key, index, art, who: node.who || '', mood, motion: node.motion || '', game: node.game || '', options: node.options || [], reward: node.reward || '', end: Boolean(node.end) })
    })
  })
}

const fields = Object.keys(rows[0])
const csv = [fields, ...rows.map(row => fields.map(field => csvCell(row[field])))]
  .map(line => line.join(',')).join('\n') + '\n'
fs.writeFileSync(path.join(docs, '飞鸽谣-剧情节点.csv'), '\uFEFF' + csv, 'utf8')
fs.writeFileSync(path.join(docs, '飞鸽谣-剧情节点.json'), JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), fields, rows }, null, 2), 'utf8')

const editorData = JSON.stringify(rows).replace(/<\/script/gi, '<\\/script')
const editor = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>飞鸽谣·诗谶｜剧情节点编辑器</title>
<style>
:root{--ink:#203a37;--paper:#f4efe3;--paper2:#fbf8f0;--red:#a74443;--gold:#b58d4c;--line:#d7c8ac}*{box-sizing:border-box}body{margin:0;color:var(--ink);background:linear-gradient(135deg,#e9e0ce,#f8f5ed 45%,#d9e1dc);font-family:"Noto Serif CJK SC","Songti SC",serif}header{padding:22px 28px 14px;background:rgba(255,252,245,.9);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:3}h1{margin:0 0 8px;font-size:24px;letter-spacing:.12em}p{margin:5px 0;color:#6e665a}.tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:14px}button,input,select{font:inherit}button{border:1px solid #9f8060;background:#fffaf0;color:#473c31;padding:7px 13px;border-radius:4px;cursor:pointer}button.primary{background:var(--red);color:white;border-color:var(--red)}input#search{min-width:260px;padding:7px 10px;border:1px solid var(--line);border-radius:4px;background:#fffdf8}.wrap{padding:18px 22px 40px;overflow:auto}table{border-collapse:separate;border-spacing:0;min-width:2600px;width:100%;background:rgba(255,253,248,.94);box-shadow:0 9px 26px rgba(43,46,39,.12)}th,td{border-right:1px solid #e5dac6;border-bottom:1px solid #e8dece;padding:9px 10px;vertical-align:top;min-width:80px;max-width:310px;white-space:pre-wrap;word-break:break-word;line-height:1.45}th{position:sticky;top:98px;background:#314e49;color:#fff8e9;z-index:2;white-space:nowrap;font-weight:600}td[contenteditable=true]{outline:none}td[contenteditable=true]:focus{box-shadow:inset 0 0 0 2px #d3a153;background:#fffdf3}.id{background:#f1e6d2;color:#7d3e38;font-weight:700;white-space:nowrap}.type{white-space:nowrap;color:#6c3e35}.muted{color:#888}.count{margin-left:auto;color:#7e7061}.hint{font-size:13px;color:#82786b}@media(max-width:700px){header{padding:16px}h1{font-size:19px}.wrap{padding:10px}.tools{align-items:stretch}input#search{min-width:100%}}
</style></head><body><header><h1>飞鸽谣·诗谶｜剧情节点表</h1><p>直接编辑浅黄色单元格。修改后导出 CSV 或 JSON 发回，我会按节点 ID 校验分支、文本和 Live2D 配置。</p><div class="tools"><input id="search" placeholder="搜索节点、人物、对白、互动……"><button class="primary" id="csv">导出 CSV</button><button id="json">导出 JSON</button><button id="summary">复制修改摘要</button><button id="reset">恢复本次打开的数据</button><span class="count" id="count"></span></div><div class="hint">建议保持节点ID不变。动作/表情使用逗号分隔，例如“静止半身,凝神阅读”。</div></header><main class="wrap"><table id="sheet"><thead><tr>${fields.map(f => `<th>${f}</th>`).join('')}</tr></thead><tbody></tbody></table></main><script>
const FIELDS=${JSON.stringify(fields)};const INITIAL=${editorData};let data=structuredClone(INITIAL);const editable=new Set(['幕标题','地点','进入条件','节点类型','背景图','背景素材路径','场景说明','人物代码','人物名','文本','旁白文本','对话文本','选项','互动代码','互动说明','过渡动画','环境声音效','是否加载Live2D','Live2D模型名','Live2D模型路径','动作表情','动作代码','表情代码','奖励状态','下一节点','策划备注','验收状态']);
const tbody=document.querySelector('tbody'),search=document.querySelector('#search'),count=document.querySelector('#count');
function render(){const q=search.value.trim().toLowerCase();tbody.innerHTML='';let shown=0;data.forEach((row,i)=>{const hay=FIELDS.map(f=>row[f]??'').join(' ').toLowerCase();if(q&&!hay.includes(q))return;shown++;const tr=document.createElement('tr');FIELDS.forEach(f=>{const td=document.createElement('td');td.textContent=row[f]??'';if(f==='节点ID')td.className='id';if(f==='节点类型')td.className='type';if(editable.has(f)){td.contentEditable='true';td.dataset.row=i;td.dataset.field=f;td.addEventListener('input',e=>{data[i][f]=e.currentTarget.innerText})}else td.classList.add('muted');tr.append(td)});tbody.append(tr)});count.textContent=shown+' / '+data.length+' 节点'}
function csvText(){return '\uFEFF'+[FIELDS,...data.map(r=>FIELDS.map(f=>{const v=String(r[f]??'');return /[",\\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':v}))].map(x=>x.join(',')).join('\\n')+'\\n'}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
document.querySelector('#csv').onclick=()=>download('飞鸽谣-剧情节点-已修改.csv',csvText(),'text/csv;charset=utf-8');document.querySelector('#json').onclick=()=>download('飞鸽谣-剧情节点-已修改.json',JSON.stringify({version:1,fields,rows:data},null,2),'application/json;charset=utf-8');document.querySelector('#summary').onclick=async()=>{const s=data.map((r,i)=>'['+r['节点ID']+'] '+r['文本']).join('\\n');await navigator.clipboard?.writeText(s);alert('已复制当前节点摘要')};document.querySelector('#reset').onclick=()=>{data=structuredClone(INITIAL);render()};search.addEventListener('input',render);render();
</script></body></html>`
fs.writeFileSync(path.join(docs, '剧情节点编辑器.html'), editor, 'utf8')

console.log(JSON.stringify({ docs, count: rows.length, fields, rows }, null, 2))
