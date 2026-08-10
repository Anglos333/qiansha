/**
 * 顶部 HUD — 玻璃拟态状态栏(ui.html 新设计)。
 * 左侧:学段标签 + 日期时间 + 地点;右侧:当前目标 + 操作按钮(+ 全屏)。
 */
import React from 'react'
import { Maximize2, Minimize2, Settings } from 'lucide-react'

export interface HudData {
  stage: string        // "HX高中阶段"
  date: string         // "2024-10-24 (THU) 17:35"
  location: string     // "江之电 · 归家车厢"
  target: string       // 当前目标
}

interface HUDProps extends HudData {
  isFullscreen: boolean
  onToggleFullscreen: () => void
  onOpenSettings?: () => void
}

export function HUD({ stage, date, location, target, isFullscreen, onToggleFullscreen, onOpenSettings }: HUDProps) {
  return (
    <header className="glass-panel absolute top-5 left-5 right-5 h-[50px] z-10 flex items-center justify-between
                       px-6 rounded-xl shadow-glass border-b-2 border-accent-purple">
      <div className="flex items-center gap-5 text-sm">
        <span className="bg-gradient-to-r from-accent-pink to-accent-purple text-white px-2.5 py-0.5 rounded
                         font-bold text-[13px]">
          {stage}
        </span>
        <span className="text-text-main/90">📅 {date}</span>
        <span className="text-text-main/90">📍 {location}</span>
      </div>

      <div className="flex items-center gap-4 text-sm">
        {target && (
          <span className="text-accent-pink text-[13px]">🎯 当前目标:{target}</span>
        )}
        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            className="text-text-sub hover:text-white transition-colors"
            title="设置"
          >
            <Settings size={17} />
          </button>
        )}
        <button
          onClick={onToggleFullscreen}
          className="text-text-sub hover:text-white transition-colors"
          title={isFullscreen ? '退出全屏' : '全屏'}
        >
          {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
        </button>
      </div>
    </header>
  )
}