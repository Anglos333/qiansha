/**
 * 底部对话框(ui.html 新设计) — 快捷菜单 + 姓名牌 + 双语字幕 + NEXT 指示 + 选项。
 */
import React from 'react'
import type { ScriptLine } from '../views/scriptParser'
import { cn } from '../utils'

interface DialogueBoxProps {
  line: ScriptLine | undefined
  displayedText: string
  isTyping: boolean
  isLastLine: boolean
  options: string[]
  playerName?: string
  autoMode: boolean
  skipMode: boolean
  onToggleAuto: () => void
  onToggleSkip: () => void
  onToggleHideUi: () => void
  onSelectOption: (opt: string, i: number) => void
  shake?: boolean
}

export function displayName(name: string, playerName?: string): string {
  if (name === '<user>') return playerName || '我'
  return name
}

function QuickMenu(props: DialogueBoxProps) {
  const { autoMode, skipMode, onToggleAuto, onToggleSkip, onToggleHideUi } = props
  return (
    <nav className="absolute -top-[42px] right-[10px] glass-panel rounded-t-[20px] border-b-0 px-3 py-1.5 flex gap-1.5">
      <button onClick={onToggleAuto} className={cn('menu-btn', autoMode && 'text-accent-pink font-bold')} title="自动播放">Auto</button>
      <button onClick={onToggleSkip} className={cn('menu-btn', skipMode && 'text-accent-pink font-bold')} title="快进">Skip</button>
      <button className="menu-btn" title="对话记录">Log</button>
      <button className="menu-btn" title="存档(待接入)">Save</button>
      <button className="menu-btn" title="读档(待接入)">Load</button>
      <button onClick={onToggleHideUi} className="menu-btn text-accent-pink" title="隐藏界面">Hide UI</button>
    </nav>
  )
}

export function DialogueBox(props: DialogueBoxProps) {
  const { line, displayedText, isTyping, isLastLine, options, playerName } = props
  const { onSelectOption } = props
  const showJp = !!line?.jpText && line?.type === 'dialog'
  const speaker = line?.speaker
  const isScene = line?.type === 'scene'

  return (
    <div
      className="absolute bottom-[25px] left-1/2 -translate-x-1/2 z-20 select-none"
      style={{ width: 'calc(100% - 80px)', maxWidth: 1100 }}
      onClick={e => e.stopPropagation()}
    >
      <QuickMenu {...props} />

      <main
        className={cn(
          'relative glass-panel rounded-[0_16px_16px_16px] border-t-2 border-accent-pink',
          'px-10 pt-[30px] pb-[36px] min-h-[160px] shadow-glow-dialog',
          props.shake && 'animate-shake',
        )}
      >
        {!isScene && speaker && (
          <div className="absolute -top-[24px] left-[-1px] bg-gradient-to-r from-accent-pink to-accent-purple
                          text-white font-bold text-lg px-8 py-1.5 rounded-t-[12px] shadow-glow-pink tracking-wide">
            {displayName(speaker, playerName)}
          </div>
        )}

        {isScene && (
          <div className="flex items-center justify-center gap-3 h-full py-6">
            <span className="text-accent-pink text-2xl">📍</span>
            <span className="text-2xl font-bold text-white/90 tracking-wide">{displayedText}</span>
          </div>
        )}

        {!isScene && (
          <div className="flex flex-col gap-2">
            {showJp && (
              <p className="italic text-accent-purple/90 text-[15px] tracking-wide opacity-90">{line!.jpText}</p>
            )}
            <p className={cn(
              'text-[20px] leading-[1.6] text-text-main font-medium',
              line?.type === 'thought' && 'italic text-text-sub',
              line?.type === 'narration' && 'text-[15px] text-text-main/90 font-normal',
            )}>
              {displayedText}
              {isTyping && <span className="animate-pulse text-accent-pink">▌</span>}
            </p>
          </div>
        )}

        {!isTyping && !isLastLine && !isScene && (
          <div className="absolute bottom-[15px] right-[25px] text-accent-pink font-bold
                          animate-bounce-soft text-[15px] flex items-center gap-1.5 cursor-pointer">
            NEXT ▲
          </div>
        )}
      </main>

      {isLastLine && !isTyping && options.length > 0 && (
        <div className="absolute -top-3 translate-y-[-100%] inset-x-4 flex flex-col gap-2 z-30">
          {options.map((opt, i) => (
            <button
              key={i}
              onClick={() => onSelectOption(opt, i)}
              className="glass-panel w-full py-3 px-4 text-left rounded-xl text-[15px] text-text-main
                         shadow-glass hover:border-accent-pink hover:text-accent-pink
                         hover:scale-[1.02] active:scale-95 transition-all backdrop-blur-xl"
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}