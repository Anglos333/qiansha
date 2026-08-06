/**
 * 底部输入栏 — 用户向 SillyTavern 发送消息。
 */
import React, { useState, useCallback } from 'react'
import { Send, X } from 'lucide-react'
import { cn } from '../utils'

interface ChatBarProps {
  onClose?: () => void
}

export function ChatBar({ onClose }: ChatBarProps) {
  const [text, setText] = useState('')

  const handleSend = useCallback(() => {
    if (!text.trim()) return
    // 发送到 SillyTavern 宿主
    try {
      const parent = window.parent as any
      if (parent?.sendMessage) {
        parent.sendMessage(text.trim())
      } else if (parent?.jQuery) {
        // 写入输入框并触发发送
        const textarea = parent.document.querySelector('#send_textarea')
        if (textarea) {
          textarea.value = text.trim()
          textarea.dispatchEvent(new Event('input', { bubbles: true }))
          const sendBtn = parent.document.querySelector('#send_but')
          sendBtn?.click()
        }
      }
    } catch (e) {
      console.warn('[ChatBar] 发送失败:', e)
    }
    setText('')
  }, [text])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className={cn(
      "flex items-center gap-2 px-4 py-3",
      "bg-pop-black/95 backdrop-blur-md border-t border-white/10"
    )}>
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="输入消息..."
        className="flex-1 bg-white/10 text-white rounded-xl px-4 py-2.5
                   placeholder-white/40 outline-none focus:ring-2 focus:ring-qiansha-pink/50
                   text-sm"
        onClick={(e) => e.stopPropagation()}
      />
      <button
        onClick={handleSend}
        disabled={!text.trim()}
        className="p-2.5 rounded-xl bg-qiansha-pink text-white
                   disabled:opacity-40 hover:brightness-110 transition-all active:scale-90"
      >
        <Send size={18} />
      </button>
      {onClose && (
        <button
          onClick={onClose}
          className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X size={18} />
        </button>
      )}
    </div>
  )
}
