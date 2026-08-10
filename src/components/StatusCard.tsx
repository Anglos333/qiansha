/**
 * 右侧角色状态卡(ui.html 新设计)。
 * 角色名 + 表情标签 + 好感度/私密羁绊进度条 + 当前印象。
 */
import React from 'react'

export interface StatusData {
  name: string
  expression: string
  affection: number   // 0-100
  lust: number        // 0-100
  notes: string
}

export function StatusCard({ name, expression, affection, lust, notes }: StatusData) {
  const clampedAffection = Math.max(0, Math.min(100, affection))
  const clampedLust = Math.max(0, Math.min(100, lust))

  return (
    <aside className="glass-panel absolute top-[90px] right-5 w-[280px] rounded-2xl p-5 z-10
                      shadow-glow-pink transition-all duration-300">
      <div className="flex justify-between items-center mb-4 pb-2 border-b border-white/10">
        <span className="font-bold text-base">{name}</span>
        <span className="text-xs text-accent-purple border border-accent-purple px-2 py-0.5 rounded-full
                         bg-accent-purple/10">
          {expression}
        </span>
      </div>

      {/* 好感度 */}
      <div className="mb-3">
        <div className="flex justify-between text-[13px] mb-1 text-text-sub">
          <span>好感度 (Affection)</span>
          <span className="text-accent-pink">
            {Math.round(clampedAffection)}%
          </span>
        </div>
        <div className="w-full h-2 bg-white/10 rounded overflow-hidden">
          <div
            className="h-full rounded"
            style={{
              width: `${clampedAffection}%`,
              background: 'linear-gradient(90deg, #FF758C, #FF7EB3)',
              boxShadow: '0 0 8px #FF758C',
            }}
          />
        </div>
      </div>

      {/* 私密羁绊(情欲度) */}
      <div className="mb-3">
        <div className="flex justify-between text-[13px] mb-1 text-text-sub">
          <span>私密羁绊 (Lust & Secret)</span>
          <span className="text-accent-purple">{Math.round(clampedLust)}%</span>
        </div>
        <div className="w-full h-2 bg-white/10 rounded overflow-hidden">
          <div
            className="h-full rounded"
            style={{
              width: `${clampedLust}%`,
              background: 'linear-gradient(90deg, #A18CD1, #FBC2EB)',
              boxShadow: '0 0 8px #A18CD1',
            }}
          />
        </div>
      </div>

      {notes && (
        <div className="mt-4 text-xs leading-relaxed text-text-sub bg-black/20 px-2.5 py-2 rounded-lg
                        border-l-[3px] border-accent-pink">
          <strong className="text-text-sub">当前印象:</strong> {notes}
        </div>
      )}
    </aside>
  )
}