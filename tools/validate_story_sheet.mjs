import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const project = path.resolve(here, '..')
const input = process.argv[2] || path.join(project, 'docs', '飞鸽谣-剧情节点.json')
const payload = JSON.parse(fs.readFileSync(input, 'utf8'))
const rows = payload.rows || []
const ids = new Set()
const sceneFiles = new Set(fs.readdirSync(path.join(project, 'art')).filter(x => x.endsWith('.webp')))
const issues = []
const warnings = []
const add = (level, row, message) => (level === 'error' ? issues : warnings).push({ id: row?.节点ID || '', message })

for (const row of rows) {
  if (!row.节点ID) add('error', row, '缺少节点ID')
  if (ids.has(row.节点ID)) add('error', row, '节点ID重复')
  ids.add(row.节点ID)
  if (!row.节点类型) add('error', row, '缺少节点类型')
  if (!row.文本 && !['选项', '互动'].includes(row.节点类型)) add('error', row, '缺少文本')
  if (row.背景图 && !sceneFiles.has(row.背景图)) add('error', row, `背景图不存在：${row.背景图}`)
  if (row.是否加载Live2D === '是' && !row.Live2D模型路径) add('error', row, 'Live2D开关为是，但模型路径为空')
  if (row.文本 && ['旁白', '人物对话'].includes(row.节点类型) && [...row.文本].length > 90) add('warn', row, '文本超过90字，建议拆成两个节点')
  if (row.节点类型 === '选项' && !row.选项) add('error', row, '选项节点缺少选项')
  if (row.节点类型 === '互动' && !row.互动代码) add('warn', row, '互动节点没有互动代码，需要确认是否为纯策划占位')
}

const result = { input, count: rows.length, errors: issues, warnings }
console.log(JSON.stringify(result, null, 2))
process.exitCode = issues.length ? 1 : 0
