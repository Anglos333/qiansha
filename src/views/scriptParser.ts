/**
 * 剧本解析器 — 从 AI 消息文本中提取并结构化为渲染行。
 *
 * 支持两种格式:
 * 1. 新格式(结构化): <content> 内含 [scene:], 角色[情绪]:"对话", <user>:"对话", 旁白
 * 2. 原始格式(小说体): 自由叙述 + 「日文|中文」对话 + <status> 块
 *
 * 解析器会自动检测使用哪种格式。
 */

export interface ScriptLine {
  type: 'dialog' | 'thought' | 'narration' | 'scene'
  speaker?: string      // 角色名 or '<user>'
  emotion?: string
  text: string
  location?: { parent: string; spot?: string }
}

// ============ 新格式正则 ============
/** 角色名[情绪]:"对话内容" */
const DIALOG_RE = /^(.+?)\[(.+?)\]:\s*"(.+)"$/s
/** <user>:"对话内容" */
const USER_DIALOG_RE = /^<user>:\s*"(.+)"$/s
/** 角色名[情绪]:*内心独白* */
const THOUGHT_RE = /^(.+?)\[(.+?)\]:\s*\*(.+)\*$/s
/** <user>:*内心独白* */
const USER_THOUGHT_RE = /^<user>:\s*\*(.+)\*$/s
/** [scene:父地点/子地点] */
const SCENE_RE = /^\[scene:([^/\]]+)(?:\/([^\]]+))?\]$/

// ============ 原始格式正则 ============
/** 「日文|中文」 or 「中文」 — 独立对话行 */
const BRACKET_DIALOG_RE = /^[「『](.+?)[」』](.*)$/s
/** 行内嵌入的 「对话」—— 可能穿插在叙述中 */
const INLINE_BRACKET_RE = /[「『](.+?)[」』]/g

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

/** 从双语 "日文|中文" 中取中文部分 */
function extractChinese(text: string): string {
  if (text.includes('|')) {
    const parts = text.split('|')
    return parts[parts.length - 1].trim()
  }
  if (text.includes('｜')) {
    const parts = text.split('｜')
    return parts[parts.length - 1].trim()
  }
  return text
}

/** 判断是否为用户说的话(启发式) */
function likelyUserSpeech(text: string, precedingNarration: string): boolean {
  // 如果前面叙述含有 "我" 开头的动作词
  const userCues = ['我说', '我问', '我叫', '我喊', '我答', '我回']
  if (userCues.some(cue => precedingNarration.includes(cue))) return true
  return false
}

// ============ 新格式解析 ============
function parseStructured(content: string): ScriptLine[] {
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
      result.push({
        type: 'scene',
        text: currentLocation.spot
          ? `${currentLocation.parent}/${currentLocation.spot}`
          : currentLocation.parent,
        location: currentLocation,
      })
      continue
    }

    // 用户对话
    const userDialogMatch = trimmed.match(USER_DIALOG_RE)
    if (userDialogMatch) {
      result.push({
        type: 'dialog',
        speaker: '<user>',
        text: extractChinese(userDialogMatch[1]),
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
        text: extractChinese(userThoughtMatch[1]),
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
        text: extractChinese(dialogMatch[3]),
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
        text: extractChinese(thoughtMatch[3]),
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

// ============ 原始格式解析(小说体) ============
function parseNovelStyle(text: string): ScriptLine[] {
  // Remove <status>...</status> block
  const statusIdx = text.indexOf('<status>')
  const bodyText = statusIdx !== -1 ? text.slice(0, statusIdx).trim() : text.trim()

  // Remove ## title line if present
  const lines = bodyText.split('\n')
  const startIdx = lines[0]?.startsWith('## ') ? 1 : 0

  const result: ScriptLine[] = []
  let lastNarration = ''

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue

    // Check if entire line is a bracket dialog
    const bracketMatch = line.match(BRACKET_DIALOG_RE)
    if (bracketMatch) {
      const dialogContent = extractChinese(bracketMatch[1])
      const suffix = bracketMatch[2]?.trim() || ''

      // Determine speaker from suffix or context
      // Common patterns: "「台词」千纱说" or "「台词」加奈低声道" etc.
      const knownChars = ['千纱', '加奈', '理菜', '雪乃', '彩花', '柚叶', '稻穗',
                          '凛子', '诗织', '璃音', '花音', '阳葵', '绫', '明日香', '雪',
                          '智和', '彩香', '直章', '青叶', '阳太']
      let speaker: string | undefined
      if (suffix) {
        for (const char of knownChars) {
          if (suffix.includes(char)) {
            speaker = char
            break
          }
        }
      }

      // If no speaker found in suffix, use heuristic
      if (!speaker) {
        if (likelyUserSpeech(dialogContent, lastNarration)) {
          speaker = '<user>'
        }
      }

      result.push({
        type: 'dialog',
        speaker: speaker || undefined,
        text: dialogContent,
      })

      // If suffix has narration beyond the speaker attribution
      if (suffix && !knownChars.some(c => suffix === c || suffix.startsWith(c))) {
        // It's narration-like suffix
        if (suffix.length > 4) {
          result.push({ type: 'narration', text: suffix })
        }
      }
      lastNarration = ''
      continue
    }

    // Check for inline dialogs within narration
    const inlineMatches = [...line.matchAll(INLINE_BRACKET_RE)]
    if (inlineMatches.length > 0) {
      // Split line into narration + dialog segments
      let cursor = 0
      for (const match of inlineMatches) {
        const before = line.slice(cursor, match.index).trim()
        if (before) {
          result.push({ type: 'narration', text: before })
          lastNarration = before
        }
        const dialogText = extractChinese(match[1])
        // Try to determine speaker from preceding text
        let speaker: string | undefined
        const knownChars = ['千纱', '加奈', '理菜', '雪乃', '彩花', '柚叶', '稻穗',
                            '凛子', '诗织', '璃音', '花音', '阳葵', '绫', '明日香', '雪',
                            '智和', '彩香', '直章', '青叶', '阳太']
        for (const char of knownChars) {
          if (before.includes(char)) {
            speaker = char
            break
          }
        }
        result.push({ type: 'dialog', speaker, text: dialogText })
        cursor = (match.index || 0) + match[0].length
      }
      const after = line.slice(cursor).trim()
      if (after) {
        result.push({ type: 'narration', text: after })
        lastNarration = after
      }
    } else {
      // Pure narration line
      result.push({ type: 'narration', text: line })
      lastNarration = line
    }
  }

  return result
}

// ============ 主解析入口 ============
/**
 * 解析 AI 消息文本,返回渲染行列表。
 * 自动检测格式:有 <content> 用结构化解析,否则用小说体解析。
 */
export function parseScriptContent(rawText: string, _playerName?: string): ScriptLine[] {
  const cleaned = stripThinkingZones(rawText)

  // 检测是否有 <content> 标签
  const contentMatch = cleaned.match(/<content>([\s\S]*?)<\/content>/)
  if (contentMatch) {
    return parseStructured(contentMatch[1].trim())
  }

  // 降级:用小说体解析
  return parseNovelStyle(cleaned)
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

/**
 * 从消息中提取 <status> 块内容(MVU _.set JSON)
 */
export function parseStatusBlock(rawText: string): string | null {
  const match = rawText.match(/<status>([\s\S]*?)<\/status>/)
  return match ? match[1].trim() : null
}
