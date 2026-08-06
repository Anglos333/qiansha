/**
 * 剧本解析器 — 从 AI 消息文本中提取 <content> 内的结构化剧本。
 * 基于参照卡(租借男友)的格式,适配本卡(千纱)。
 *
 * AI 输出格式:
 *   [scene:父地点/子地点]
 *   角色名[情绪]:"对话内容"
 *   <user>:"对话内容"
 *   角色名[情绪]:*内心独白*
 *   纯旁白/叙述文本
 */

export interface ScriptLine {
  type: 'dialog' | 'thought' | 'narration'
  speaker?: string
  emotion?: string
  text: string
  location?: { parent: string; spot?: string }
}

/** 角色名[情绪]:"对话内容" */
const DIALOG_RE = /^(.+?)\[(.+?)\]:"(.+)"$/s
/** <user>:"对话内容" */
const USER_DIALOG_RE = /^<user>:"(.+)"$/s
/** 角色名[情绪]:*内心独白* */
const THOUGHT_RE = /^(.+?)\[(.+?)\]:\*(.+)\*$/s
/** <user>:*内心独白* */
const USER_THOUGHT_RE = /^<user>:\*(.+)\*$/s
/** [scene:父地点/子地点] */
const SCENE_RE = /^\[scene:([^/\]]+)(?:\/([^\]]+))?\]$/

/** 需要清除的思维标签对 */
const STRIP_PAIRS: [string, string][] = [
  ['<Chain_of_Thought>', '</Chain_of_Thought>'],
  ['<draft>', '</draft>'],
  ['<think>', '</think>'],
  ['<thinking>', '</thinking>'],
  ['<simple_thinking>', '</simple_thinking>'],
]

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function stripThinkingZones(raw: string): string {
  let text = raw
  const konatanEnd = text.indexOf('</konatan_planning~>')
  if (konatanEnd !== -1) {
    text = text.slice(konatanEnd + '</konatan_planning~>'.length)
  }
  for (const [open, close] of STRIP_PAIRS) {
    const re = new RegExp(escapeRegExp(open) + '[\\s\\S]*?' + escapeRegExp(close), 'gi')
    text = text.replace(re, '')
  }
  return text
}

function isUser(speaker: string, playerName?: string): boolean {
  if (speaker === '<user>' || speaker === '我') return true
  if (playerName && speaker === playerName) return true
  return false
}

/**
 * 解析 AI 消息文本中 <content> 标签内的剧本。
 */
export function parseScriptContent(rawText: string, playerName?: string): ScriptLine[] {
  const cleaned = stripThinkingZones(rawText)
  const contentMatch = cleaned.match(/<content>([\s\S]*?)<\/content>/)
  if (!contentMatch) return []

  const content = contentMatch[1].trim()
  const segments = content.split(/\n/).filter(s => s.trim())
  const result: ScriptLine[] = []
  let currentLocation: { parent: string; spot?: string } | undefined

  for (const segment of segments) {
    const trimmed = segment.trim()

    // 场景标签
    const sceneMatch = trimmed.match(SCENE_RE)
    if (sceneMatch) {
      currentLocation = {
        parent: sceneMatch[1].trim(),
        spot: sceneMatch[2]?.trim() || undefined,
      }
      continue
    }

    // 用户对话
    const userDialogMatch = trimmed.match(USER_DIALOG_RE)
    if (userDialogMatch) {
      result.push({
        type: 'dialog',
        speaker: '<user>',
        text: userDialogMatch[1],
        location: currentLocation,
      })
      continue
    }

    // 用户内心独白
    const userThoughtMatch = trimmed.match(USER_THOUGHT_RE)
    if (userThoughtMatch) {
      result.push({
        type: 'thought',
        speaker: '<user>',
        text: userThoughtMatch[1],
        location: currentLocation,
      })
      continue
    }

    // 角色对话
    const dialogMatch = trimmed.match(DIALOG_RE)
    if (dialogMatch) {
      result.push({
        type: 'dialog',
        speaker: dialogMatch[1].trim(),
        emotion: dialogMatch[2].trim(),
        text: dialogMatch[3],
        location: currentLocation,
      })
      continue
    }

    // 角色内心独白
    const thoughtMatch = trimmed.match(THOUGHT_RE)
    if (thoughtMatch) {
      result.push({
        type: 'thought',
        speaker: thoughtMatch[1].trim(),
        emotion: thoughtMatch[2].trim(),
        text: thoughtMatch[3],
        location: currentLocation,
      })
      continue
    }

    // 旁白
    if (trimmed) {
      result.push({
        type: 'narration',
        text: trimmed,
        location: currentLocation,
      })
    }
  }

  return result
}

/**
 * 解析选项: <options>选项1|选项2|选项3</options>
 */
export function parseOptions(rawText: string): string[] {
  const cleaned = stripThinkingZones(rawText)
  const match = cleaned.match(/<options>([\s\S]*?)<\/options>/)
  if (!match) return []
  return match[1].split('|').map(s => s.trim()).filter(Boolean)
}
