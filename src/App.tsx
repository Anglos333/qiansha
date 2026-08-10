/**
 * 主应用 — GalGame 前端入口。
 * 结构:全屏舞台(StoryView 含 HUD/状态卡/对话框) + 底部输入栏。
 * 模式:未选开场白 → StartMenu 三级菜单;选定后 → StoryView 播放。
 */
import React, { useState } from 'react'
import { StoryView } from './views/StoryView'
import { StartMenu } from './views/StartMenu'
import { ChatBar } from './components/ChatBar'
import { GameProvider, useGameContext } from './state/GameContext'
import { MessageCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import type { OpeningItem } from './data/openings'

function AppContent() {
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [opening, setOpening] = useState<OpeningItem | null>(null)
  const { playerName, setPlayerName } = useGameContext()

  return (
    <div className="w-full h-screen overflow-hidden bg-glass-dark text-text-main relative">
      {/* 未选开场白 → 三级菜单;已选 → 播放 */}
      {opening ? (
        <main className="absolute inset-0 w-full h-full">
          <StoryView opening={opening} onOpeningExit={() => setOpening(null)} />
        </main>
      ) : (
        <StartMenu
          initialName={playerName}
          onStart={(name, selected) => {
            setPlayerName(name)
            setOpening(selected)
          }}
        />
      )}

      {/* 底部输入栏(展开/收起) */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-x-0 bottom-0 z-50"
          >
            <ChatBar onClose={() => setIsChatOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 输入按钮(收起状态时显示) */}
      <AnimatePresence>
        {!isChatOpen && (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            onClick={() => setIsChatOpen(true)}
            className="fixed bottom-4 right-4 z-50 w-12 h-12
                       bg-accent-pink text-white rounded-full shadow-glow-pink
                       flex items-center justify-center
                       hover:scale-110 transition-transform active:scale-90"
            title="展开输入栏"
          >
            <MessageCircle size={22} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  )
}