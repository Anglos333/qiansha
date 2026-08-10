/**
 * 开场白选择器(三级菜单,ui.html 玻璃拟态风格)。
 * ① 首页欢迎 + 输入用户名 → ② 选择阶段(小学/高中/大学) → ③ 选择开场白。
 */
import React, { useState } from 'react'
import { OPENINGS, type OpeningItem } from '../data/openings'
import { cn } from '../utils'
import { Play } from 'lucide-react'

export interface StartMenuProps {
  initialName: string
  onStart: (name: string, opening: OpeningItem) => void
}

const STAGES = [
  { key: 'PX小学', label: '小学', desc: '还不懂大人的世界', emoji: '🎒' },
  { key: 'HX高中', label: '高中', desc: '初夏的校服与心跳', emoji: '🏫' },
  { key: 'UX大学', label: '大学', desc: '离开家乡后的相遇', emoji: '🎓' },
]

function stageLabel(stage: string): string {
  return STAGES.find(s => s.key === stage)?.label || stage
}

export function StartMenu({ initialName, onStart }: StartMenuProps) {
  const [name, setName] = useState(initialName)
  const [step, setStep] = useState<'home' | 'stage' | 'opening'>('home')
  const [stage, setStage] = useState<string | null>(null)
  const [opening, setOpening] = useState<OpeningItem | null>(null)

  const stageOpenings = stage ? OPENINGS.filter(o => o.stage === stage) : []

  return (
    <div
      className="absolute inset-0 flex items-center justify-center overflow-hidden select-none"
      style={{ background: 'linear-gradient(135deg, #2b1055, #7597de)' }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-accent-purple/20 blur-3xl" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-accent-pink/20 blur-3xl" />

      <div key={step} className="relative z-10 w-full max-w-[560px] px-6 py-8 animate-[fadein_0.25s_ease-out]">
        {step === 'home' && (
          <div className="glass-panel rounded-2xl p-8 shadow-glass text-center">
            <div className="text-4xl mb-2">🌸</div>
            <h1 className="text-2xl font-bold text-white tracking-wide mb-1">青梅竹马の日常</h1>
            <p className="text-text-sub text-sm mb-6">与炮友系青梅竹马打情骂俏的夏天</p>

            <label className="block text-left text-text-sub text-xs mb-1">你的名字</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="输入你的名字…"
              autoFocus
              className="w-full bg-white/10 text-white rounded-xl px-4 py-2.5 mb-6
                         placeholder-white/30 outline-none focus:ring-2 focus:ring-accent-pink/50 text-sm"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) setStep('stage') }}
            />

            <button
              onClick={() => name.trim() && setStep('stage')}
              className={cn(
                'w-full py-3 rounded-xl bg-gradient-to-r from-accent-pink to-accent-purple text-white font-bold',
                'transition-all hover:scale-[1.02] active:scale-95 shadow-glow-pink',
                !name.trim() && 'opacity-50 pointer-events-none'
              )}
            >
              开始旅程 →
            </button>
            <p className="text-text-sub/70 text-xs mt-3">选择你的学段与开场白</p>
          </div>
        )}

        {step === 'stage' && (
          <div className="glass-panel rounded-2xl p-8 shadow-glass">
            <div className="flex items-center gap-2 mb-5">
              <button onClick={() => setStep('home')} className="text-text-sub hover:text-white transition-colors text-sm">← 返回</button>
              <span className="text-white font-bold text-lg">选择学段</span>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {STAGES.map(s => (
                <button
                  key={s.key}
                  onClick={() => { setStage(s.key); setStep('opening') }}
                  className="glass-panel flex items-center gap-4 p-4 rounded-xl text-left
                             transition-all hover:border-accent-pink/70"
                >
                  <span className="text-3xl">{s.emoji}</span>
                  <span className="flex-1">
                    <span className="block text-white font-bold">{s.label}</span>
                    <span className="block text-text-sub text-xs">{s.desc}</span>
                  </span>
                  <span className="text-text-sub text-sm">
                    {OPENINGS.filter(o => o.stage === s.key).length} 个开场
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'opening' && stage && (
          <div className="glass-panel rounded-2xl p-8 shadow-glass">
            <div className="flex items-center gap-2 mb-4">
              <button onClick={() => setStep('stage')} className="text-text-sub hover:text-white transition-colors text-sm">← 返回</button>
              <span className="text-white font-bold text-lg">选择{stageLabel(stage)}开场白</span>
            </div>

            <div className="flex flex-col gap-2 max-h-[45vh] overflow-y-auto pr-1 -mr-1">
              {stageOpenings.map(o => (
                <button
                  key={o.id}
                  onClick={() => setOpening(o)}
                  className={cn(
                    'glass-panel p-3 rounded-xl text-left transition-all text-sm leading-snug',
                    opening?.id === o.id ? 'border-accent-pink' : 'hover:border-accent-pink/50'
                  )}
                >
                  <span className="text-white">{o.title}</span>
                  <span className="text-text-sub text-xs"> · {o.content.length}字</span>
                </button>
              ))}
            </div>

            {opening && (
              <div className="mt-4">
                <button
                  onClick={() => onStart(name.trim(), opening)}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-accent-pink to-accent-purple text-white font-bold
                             transition-all hover:scale-[1.02] active:scale-95 shadow-glow-pink
                             flex items-center justify-center gap-2"
                >
                  <Play size={18} />
                  {name ? `${name}：开始` : '开始'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}