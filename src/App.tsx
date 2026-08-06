/**
 * 主应用 — GalGame 前端入口。
 * 结构:HUD 顶栏 + StoryView 主体 + ChatBar 底部输入。
 */
import React, { useState, useEffect } from 'react'
import { HUD } from './components/HUD'
import { StoryView } from './views/StoryView'
import { ChatBar } from './components/ChatBar'
import { GameProvider } from './state/GameContext'
import { MessageCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { cn } from './utils'

function AppContent() {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isChatOpen, setIsChatOpen] = useState(false)

  // 全屏控制
  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      await document.documentElement.requestFullscreen()
    }
  }

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  return (
    <div className="w-full h-screen flex items-center justify-center overflow-hidden bg-pop-black">
      <div className="flex flex-col bg-pop-black overflow-hidden font-sans relative
                      transition-all duration-300 w-full h-full max-w-[430px] mx-auto">
        {/* 顶部 HUD */}
        <HUD
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />

        {/* GalGame 主体 */}
        <main className="flex-1 relative w-full min-h-0 overflow-hidden">
          <StoryView />
        </main>

        {/* 底部输入栏(展开/收起) */}
        <AnimatePresence>
          {isChatOpen && (
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="z-50"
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
                         bg-qiansha-pink text-white rounded-full shadow-lg
                         flex items-center justify-center
                         hover:scale-110 transition-transform active:scale-90"
              title="展开输入栏"
            >
              <MessageCircle size={22} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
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
