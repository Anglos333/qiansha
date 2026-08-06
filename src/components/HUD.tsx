/**
 * 顶部 HUD — 时间/地点/状态信息栏 + 操作按钮。
 */
import React from 'react'
import { Maximize2, Minimize2, Settings } from 'lucide-react'
import { cn } from '../utils'

interface HUDProps {
  isFullscreen: boolean
  onToggleFullscreen: () => void
  onOpenSettings?: () => void
}

export function HUD({ isFullscreen, onToggleFullscreen, onOpenSettings }: HUDProps) {
  return (
    <header className={cn(
      "relative z-50 flex items-center justify-between px-4 py-2",
      "bg-pop-black/90 backdrop-blur-md text-white",
      "border-b border-white/10"
    )}>
      <div className="flex items-center gap-3">
        <span className="text-sm font-bold text-qiansha-pink">千纱の日常</span>
      </div>

      <div className="flex items-center gap-2">
        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            title="设置"
          >
            <Settings size={18} />
          </button>
        )}
        <button
          onClick={onToggleFullscreen}
          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          title={isFullscreen ? '退出全屏' : '全屏'}
        >
          {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>
    </header>
  )
}
