/**
 * GalGame 视觉小说播放器 — 核心组件。
 * 功能:打字机效果 + 角色立绘 + 场景背景 + 点击推进 + 选项系统。
 * 基于参照卡(租借男友)StoryView 精简而来,去掉 NSFW/成就/天气/楼层导航等。
 */
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useGameContext, getChatMessages } from '../state/GameContext'
import { parseScriptContent, parseOptions, type ScriptLine } from './scriptParser'
import { getCharacterSprite, getCharacterAvatar, getCharacterColor } from '../data/characterData'
import { cn } from '../utils'

// Mock 剧本(开发环境无宿主时使用)
const MOCK_SCRIPT = `<content>
[scene:藤泽市/染川千纱家]
千纱[微笑]:"ねぇ、悠一——今天放学跟我去那个新开的粗点心店吧。"
她的声音带着一点撒娇的味道，但眼神里闪过的是笃定——对方不可能拒绝。
阳光从教室窗户斜射进来，照得千纱额角碎发一圈金色的边，空气里混着粉笔灰和她身上淡淡的柑橘味。
千纱[得意]:"反正你也没别的事做吧？就这么定了。"
<user>:"好啊，不过你请客。"
千纱[惊讶]:"哈？为什么是我请客！"
千纱[嘟嘴]:"……算了，这次就当作庆祝新学期好了。下次换你。"
</content>`

function displayName(name: string, playerName?: string): string {
  if (name === '<user>') return playerName || '我'
  return name
}

/** 情绪对应的屏幕特效 */
const EMOTION_EFFECTS: Record<string, { shake?: boolean; vignette?: string }> = {
  '生气': { shake: true, vignette: 'rgba(255,0,0,0.08)' },
  '惊讶': { shake: true },
  '害羞': { vignette: 'rgba(255,105,180,0.1)' },
  '害怕': { vignette: 'rgba(0,0,0,0.25)' },
  '伤心': { vignette: 'rgba(0,0,139,0.15)' },
  '开心': { vignette: 'rgba(255,215,0,0.08)' },
}

export function StoryView() {
  const [script, setScript] = useState<ScriptLine[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [displayedText, setDisplayedText] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [options, setOptions] = useState<string[]>([])
  const skipRef = useRef(false)

  const { viewingFloorId, lastAssistantFloorId, playerName } = useGameContext()
  const targetFloorId = viewingFloorId ?? lastAssistantFloorId

  // 加载楼层剧本
  useEffect(() => {
    if (targetFloorId == null) {
      // 开发环境用 mock
      const parsed = parseScriptContent(MOCK_SCRIPT, playerName)
      setScript(parsed)
      setOptions(parseOptions(MOCK_SCRIPT))
      setCurrentIndex(0)
      return
    }
    try {
      const msgs = getChatMessages(targetFloorId)
      if (msgs.length && msgs[0].message) {
        const parsed = parseScriptContent(msgs[0].message, playerName)
        const parsedOpts = parseOptions(msgs[0].message)
        setScript(parsed)
        setOptions(parsedOpts)
        setCurrentIndex(0)
        // 预加载立绘
        parsed.forEach(line => {
          if (line.speaker && line.emotion) {
            const url = getCharacterSprite(line.speaker, line.emotion)
            if (url) { const img = new Image(); img.src = url }
          }
        })
      } else {
        setScript(parseScriptContent(MOCK_SCRIPT, playerName))
      }
    } catch {
      setScript(parseScriptContent(MOCK_SCRIPT, playerName))
    }
  }, [targetFloorId, playerName])

  const currentLine = script[currentIndex]
  const isLastLine = currentIndex >= script.length - 1

  // 打字机效果
  useEffect(() => {
    if (!currentLine) return
    // Scene lines auto-advance after brief delay
    if (currentLine.type === 'scene') {
      setDisplayedText(currentLine.text)
      setIsTyping(false)
      return
    }
    const fullText = currentLine.text
    skipRef.current = false
    setIsTyping(true)
    setDisplayedText('')

    let i = 0
    const speed = 30 // ms per char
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
  }, [currentIndex, currentLine])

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
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [advance])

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

  // 情绪特效
  const effect = currentLine?.emotion ? EMOTION_EFFECTS[currentLine.emotion] : null

  return (
    <div
      className="relative w-full h-full flex flex-col overflow-hidden select-none cursor-pointer"
      onClick={advance}
    >
      {/* 场景背景 */}
      <div className="absolute inset-0 bg-gradient-to-b from-blue-100 to-pink-50 transition-all duration-700">
        {location && (
          <div className="absolute bottom-2 left-3 text-xs text-white/80 bg-black/30 px-2 py-0.5 rounded">
            📍 {location.parent}{location.spot ? ` / ${location.spot}` : ''}
          </div>
        )}
      </div>

      {/* 情绪暗角特效 */}
      {effect?.vignette && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            background: `radial-gradient(ellipse at center, transparent 50%, ${effect.vignette} 100%)`,
          }}
        />
      )}

      {/* 角色立绘 */}
      <div className="flex-1 relative flex items-end justify-center pb-4">
        <AnimatePresence mode="wait">
          {spriteUrl && (
            <motion.img
              key={`${currentLine?.speaker}-${currentLine?.emotion}`}
              src={spriteUrl}
              alt={currentLine?.speaker || ''}
              className="h-[70%] max-h-[400px] object-contain rounded-xl shadow-lg"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              draggable={false}
            />
          )}
        </AnimatePresence>
      </div>

      {/* 对话框 */}
      <div className={cn(
        "relative z-10 mx-3 mb-3 p-4 rounded-2xl backdrop-blur-md",
        "bg-black/70 text-white shadow-xl",
        "min-h-[120px] flex flex-col justify-end",
        effect?.shake && "animate-[shake_0.3s_ease-in-out]"
      )}>
        {/* Scene transition banner */}
        {currentLine?.type === 'scene' && (
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs text-qiansha-pink">📍 场景转换</span>
            <span className="text-sm font-medium text-white/90">{displayedText}</span>
          </div>
        )}

        {/* 说话人名字 */}
        {currentLine?.type !== 'scene' && currentLine?.speaker && (
          <div className="mb-2">
            <span className={cn(
              "inline-block px-3 py-0.5 rounded-full text-sm font-bold text-white",
              currentLine.speaker === '<user>' ? 'bg-pop-cyan' : getCharacterColor(currentLine.speaker)
            )}>
              {displayName(currentLine.speaker, playerName)}
            </span>
            {currentLine.emotion && currentLine.speaker !== '<user>' && (
              <span className="ml-2 text-xs text-white/60">[{currentLine.emotion}]</span>
            )}
          </div>
        )}

        {/* 文本内容 */}
        {currentLine?.type !== 'scene' && (
          <p className={cn(
            "text-base leading-relaxed whitespace-pre-wrap",
            currentLine?.type === 'thought' && "italic text-white/80",
            currentLine?.type === 'narration' && "text-white/90 text-sm"
          )}>
            {displayedText}
            {isTyping && <span className="animate-pulse">▌</span>}
          </p>
        )}

        {/* 点击提示 */}
        {!isTyping && !isLastLine && (
          <div className="absolute bottom-2 right-4 text-white/40 text-xs animate-bounce">
            ▼ Click
          </div>
        )}
      </div>

      {/* 选项(剧本结束后显示) */}
      {isLastLine && !isTyping && options.length > 0 && (
        <div className="absolute inset-x-4 bottom-[140px] flex flex-col gap-2 z-20">
          {options.map((opt, i) => (
            <button
              key={i}
              className="w-full py-3 px-4 bg-white/90 text-pop-black rounded-xl font-medium
                         shadow-lg hover:bg-pop-yellow hover:scale-[1.02] transition-all
                         active:scale-95 text-left"
              onClick={(e) => {
                e.stopPropagation()
                // 发送选项到 SillyTavern(后续联调实现)
                console.info('[StoryView] 选择选项:', opt)
              }}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
