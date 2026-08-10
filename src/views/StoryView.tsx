/**
 * GalGame 视觉小说播放器(ui.html 新设计版)。
 * 布局:全屏舞台 + 立绘 + 顶部 HUD + 右侧角色状态卡 + 底部双语对话框 + 快捷菜单。
 * 交互:打字机 + 点击/空格/回车推进 + Auto/Skip/HideUI 快捷菜单 + 场景自动推进。
 */
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useGameContext, getChatMessages } from '../state/GameContext'
import { parseScriptContent, parseOptions, parseMvuSet, type ScriptLine } from './scriptParser'
import { getCharacterSprite } from '../data/characterData'
import { HUD } from '../components/HUD'
import { StatusCard } from '../components/StatusCard'
import { DialogueBox, displayName } from '../components/DialogueBox'
import type { OpeningItem } from '../data/openings'

export { displayName }

// Mock 剧本(开发环境无宿主时使用)
const MOCK_SCRIPT = `<content>
[scene:藤泽市/片濑小学]
千纱[微笑]:"ねぇ、悠一——今天放学跟我去那个新开的粗点心店吧。|呐，悠一——今天放学陪我去那家新开的粗点心店吧。"
她的声音带着一点撒娇的味道，但眼神里闪过的是笃定——对方不可能拒绝。
阳光从教室窗户斜射进来，照得千纱额角碎发一圈金色的边，空气里混着粉笔灰和她身上淡淡的柑橘味。
千纱[得意]:"ふふ、返事は聞いてないよ。|嘻嘻，你的回答我就当是同意咯。"
<user>:"好啊，不过你请客。"
千纱[惊讶]:"えっ、なんで私が！|哈？为什么是我请客！"
千纱[嘟嘴]:"……まあいいわ。新学期のお祝いってことで。|……算了，这次就当作庆祝新学期好了。下次换你。"
</content>
<options>去粗点心店|拒绝她|先逗逗她</options>`

/** 情绪对应的屏幕特效 */
const EMOTION_EFFECTS: Record<string, { shake?: boolean; vignette?: string }> = {
  '生气': { shake: true, vignette: 'rgba(255,0,0,0.08)' },
  '惊讶': { shake: true },
  '害羞': { vignette: 'rgba(255,105,180,0.1)' },
  '害怕': { vignette: 'rgba(0,0,0,0.25)' },
  '伤心': { vignette: 'rgba(0,0,139,0.15)' },
  '开心': { vignette: 'rgba(255,215,0,0.08)' },
  '得意': { vignette: 'rgba(255,117,140,0.08)' },
}

/** 场景 → 背景渐变(占位 CG) */
const SCENE_GRADIENTS: Record<string, string> = {
  '小学': 'linear-gradient(135deg, #1d3a6e, #7fb3d5)',
  '初中': 'linear-gradient(135deg, #2b5663, #87b9a4)',
  '高中': 'linear-gradient(135deg, #2b1055, #7597de)',
  '大学': 'linear-gradient(135deg, #4a1d55, #c96b8f)',
}

/** 学段代码 → 标签 */
function stageTag(stage?: string): string {
  if (!stage) return 'HX高中阶段'
  const map: Record<string, string> = {
    PX小学: 'PX小学阶段', JX初中: 'JX初中阶段', HX高中: 'HX高中阶段', UX大学: 'UX大学阶段',
    小学: 'PX小学阶段', 初中: 'JX初中阶段', 高中: 'HX高中阶段', 大学: 'UX大学阶段',
  }
  return map[stage] || `${stage}阶段`
}

/** 去掉姓氏前缀,取常用称呼名 */
function shortName(name: string): string {
  return name.replace(/^染川/, '').replace(/^天海/, '').replace(/^四宫/, '').replace(/^安谷/, '').replace(/^柊/, '')
}

export function StoryView({ opening, onOpeningExit }: { opening?: OpeningItem | null; onOpeningExit?: () => void }) {
  const [script, setScript] = useState<ScriptLine[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [displayedText, setDisplayedText] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [options, setOptions] = useState<string[]>([])
  const [autoMode, setAutoMode] = useState(false)
  const [skipMode, setSkipMode] = useState(false)
  const [hideUi, setHideUi] = useState(false)
  const [worldState, setWorldState] = useState<any>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const skipRef = useRef(false)
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { viewingFloorId, lastAssistantFloorId, playerName } = useGameContext()
  const targetFloorId = viewingFloorId ?? lastAssistantFloorId

  // 加载楼层剧本
  useEffect(() => {
    let rawMsg: string | null = null
    let fromFloor = false
    try {
      if (targetFloorId != null) {
        const msgs = getChatMessages(targetFloorId)
        if (msgs.length && msgs[0].message) {
          rawMsg = msgs[0].message
          fromFloor = true
        }
      }
    } catch { /* 忽略 */ }

    // 楼层消息优先;无楼层时播放本地开场白(或 mock)
    if (!rawMsg) {
      rawMsg = opening ? opening.content : MOCK_SCRIPT
    }

    // AI 楼层到达 → 退出开场白模式,交还楼层
    if (fromFloor && opening) {
      onOpeningExit?.()
    }

    const parsed = parseScriptContent(rawMsg, playerName)
    setScript(parsed)
    setOptions(parseOptions(rawMsg))
    setWorldState(parseMvuSet(rawMsg))
    setCurrentIndex(0)

    parsed.forEach(line => {
      if (line.speaker && line.emotion) {
        const url = getCharacterSprite(line.speaker, line.emotion)
        if (url) { const img = new Image(); img.src = url }
      }
    })
  }, [opening, targetFloorId, playerName, onOpeningExit])

  const currentLine = script[currentIndex]
  const isLastLine = currentIndex >= script.length - 1

  // ==== MVU/默认状态 → HUD 数据 ====
  const hudData = useMemo(() => {
    const meta = worldState?.meta || {}
    const scene = worldState?.scene || {}
    return {
      stage: stageTag(meta.stage),
      date: meta.date
        ? `${meta.date} ${meta.weekday ? `(${meta.weekday.slice(0, 3).toUpperCase()})` : ''} ${meta.time || ''}`.trim()
        : '2024-10-24 (THU) 17:35',
      location: meta.location || '江之电 · 归家车厢',
      target: scene.goal || '避开同班同学的视线，与她达成秘密约定',
    }
  }, [worldState])

  // ==== 打字机效果 ====
  useEffect(() => {
    if (!currentLine) return
    if (currentLine.type === 'scene') {
      setDisplayedText(currentLine.text)
      setIsTyping(false)
      const t = setTimeout(() => setCurrentIndex(i => Math.min(i + 1, script.length - 1)), 900)
      return () => clearTimeout(t)
    }
    const fullText = currentLine.text
    skipRef.current = false
    setIsTyping(true)
    setDisplayedText('')

    let i = 0
    const speed = skipMode ? 2 : 30
    const timer = setInterval(() => {
      if (skipRef.current) {
        setDisplayedText(fullText)
        setIsTyping(false)
        clearInterval(timer)
        return
      }
      i++
      setDisplayedText(fullText.slice(0, i))
      if (i >= fullText.length) {
        setIsTyping(false)
        clearInterval(timer)
      }
    }, speed)

    return () => clearInterval(timer)
  }, [currentIndex, currentLine, skipMode, script.length])

  // Skip 模式:持续自动推进
  useEffect(() => {
    if (!skipMode) return
    const t = setInterval(() => {
      setCurrentIndex(i => (i >= script.length - 1 ? i : i + 1))
    }, 350)
    return () => clearInterval(t)
  }, [skipMode, script.length])

  // Auto 模式:打字结束后 1.6s 自动推进
  useEffect(() => {
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current)
    if (!autoMode || isTyping || isLastLine) return
    autoTimerRef.current = setTimeout(() => {
      setCurrentIndex(i => Math.min(i + 1, script.length - 1))
    }, 1600)
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current)
    }
  }, [autoMode, isTyping, isLastLine, currentIndex])

  // 推进(点击/空格/回车)
  const advance = useCallback(() => {
    if (isTyping) {
      skipRef.current = true
      return
    }
    if (!isLastLine) {
      setCurrentIndex(i => i + 1)
    }
  }, [isTyping, isLastLine])

  // 键盘事件
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        advance()
      }
      if (e.key.toLowerCase() === 'a') setAutoMode(a => !a)
      if (e.key.toLowerCase() === 's') setSkipMode(s => !s)
      if (e.key.toLowerCase() === 'h') setHideUi(h => !h)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [advance])

  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  // 当前立绘
  const spriteUrl = useMemo(() => {
    if (!currentLine?.speaker || currentLine.speaker === '<user>') return null
    return getCharacterSprite(currentLine.speaker, currentLine.emotion)
  }, [currentLine])

  // 当前场景 — 从当前行往回找最近的 scene 或带 location 的行
  const location = useMemo(() => {
    for (let i = currentIndex; i >= 0; i--) {
      if (script[i]?.type === 'scene' && script[i]?.location) return script[i].location
      if (script[i]?.location) return script[i].location
    }
    return currentLine?.location
  }, [currentIndex, script, currentLine])

  // 背景渐变
  const bgStyle = useMemo(() => {
    const key = location?.parent || ''
    for (const [k, v] of Object.entries(SCENE_GRADIENTS)) {
      if (key.includes(k)) return { background: v }
    }
    return { background: 'linear-gradient(135deg, #2b1055, #7597de)' }
  }, [location])

  // HUD 地点优先用场景行
  const hudLocation = location
    ? `${location.parent}${location.spot ? ` · ${location.spot}` : ''}`
    : hudData.location

  // ==== 状态卡数据:优先当前说话人 + MVU,否则演示默认 ====
  const statusData = useMemo(() => {
    const raw = currentLine?.speaker
    const speakerKey = raw && raw !== '<user>' ? shortName(raw) : null
    const charMvu = speakerKey
      ? (worldState?.characters?.[speakerKey] || worldState?.characters?.[raw])
      : null
    return {
      name: displayName(raw || '染川千纱', playerName),
      expression: currentLine?.emotion || '平静',
      affection: charMvu?.affection ?? 78,
      lust: charMvu?.lust ?? 45,
      notes: charMvu?.note || '表面上是高不可攀的班长，但似乎只有在放学后的电车后排，才会对你展现出毫无防备的依赖感。',
    }
  }, [currentLine, worldState, playerName])

  const effect = currentLine?.emotion ? EMOTION_EFFECTS[currentLine.emotion] : null

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none cursor-pointer"
      onClick={advance}
    >
      {/* 背景舞台(CG) */}
      <div className="absolute inset-0 transition-all duration-700" style={bgStyle} />

      {/* 情绪暗角特效 */}
      {effect?.vignette && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{ background: `radial-gradient(ellipse at center, transparent 50%, ${effect.vignette} 100%)` }}
        />
      )}

      {/* 顶部 HUD */}
      <HUD
        {...hudData}
        location={hudLocation}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => {
          if (document.fullscreenElement) {
            document.exitFullscreen()
          } else {
            document.documentElement.requestFullscreen()
          }
        }}
      />

      {/* 右侧角色状态卡 */}
      {!hideUi && <StatusCard {...statusData} />}

      {/* 角色立绘 */}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-center pointer-events-none" style={{ zIndex: 1 }}>
        <div className="relative" style={{ height: 'clamp(320px, 70vh, 640px)' }}>
          <AnimatePresence mode="wait">
            {spriteUrl ? (
              <motion.img
                key={`${currentLine?.speaker}-${currentLine?.emotion}`}
                src={spriteUrl}
                alt={currentLine?.speaker || ''}
                className="h-full object-contain rounded-t-[200px] border border-accent-pink/60
                           backdrop-blur-sm shadow-glow-pink"
                style={{ filter: 'drop-shadow(0 0 15px rgba(0,0,0,0.4))' }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                draggable={false}
              />
            ) : (
              <motion.div
                key={`holder-${currentLine?.speaker || 'none'}`}
                className="w-[380px] h-full rounded-t-[200px] bg-gradient-to-b from-accent-pink/30 to-glass-dark/80
                           border border-accent-pink/60 backdrop-blur-sm flex items-center justify-center"
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <span className="text-accent-pink tracking-[2px] text-lg">
                  {currentLine?.speaker ? `[ ${displayName(currentLine.speaker, playerName)} 立绘 ]` : '[ 角色动态立绘区域 ]'}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 底部对话框与快捷菜单 */}
      {!hideUi && (
        <>
          {/* 开场白播完:提示用户输入第一句话 */}
          {opening && isLastLine && !isTyping && (
            <div className="absolute inset-x-0 bottom-[210px] z-30 flex justify-center pointer-events-none">
              <div className="glass-panel rounded-full px-5 py-2 text-sm text-white/90 shadow-glow-pink
                              flex items-center gap-2 animate-bounce-soft">
                ✏️ 开场结束 —— 点击右下角输入你的第一句话
              </div>
            </div>
          )}
          <DialogueBox
            line={currentLine}
            displayedText={displayedText}
            isTyping={isTyping}
            isLastLine={isLastLine}
            options={options}
            playerName={playerName}
            autoMode={autoMode}
            skipMode={skipMode}
            onToggleAuto={() => setAutoMode(a => !a)}
            onToggleSkip={() => setSkipMode(s => !s)}
            onToggleHideUi={() => setHideUi(h => !h)}
            onSelectOption={(opt) => console.info('[StoryView] 选择选项:', opt)}
            shake={effect?.shake}
          />
        </>
      )}

      {/* 全屏 Text Is Visible 时点击隐藏? — 由 Hide UI 控制 */}
      {hideUi && (
        <div
          className="absolute inset-0 z-10"
          onClick={(e) => { e.stopPropagation(); setHideUi(false) }}
        />
      )}
    </div>
  )
}