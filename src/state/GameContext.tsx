/**
 * 游戏状态管理 — 精简版 GameContext。
 * 核心功能:读取 SillyTavern 楼层消息 + 管理当前查看楼层 + 生成状态。
 */
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'

declare global {
  interface Window {
    getChatMessages?: (floorId: number) => { message: string }[]
    getLastMessageId?: () => number
    eventOn?: (event: string, handler: Function) => void
    eventOff?: (event: string, handler: Function) => void
    getvar?: (key: string) => any
    getVariables?: (opts?: any) => Record<string, any>
    chat?: { [mesId: string]: { mes: string } }
    __TAVERN_SCRIPT_MODE__?: boolean
  }
}

interface GameState {
  viewingFloorId: number | null
  lastAssistantFloorId: number | null
  isGenerating: boolean
  playerName: string
  setViewingFloor: (id: number | null) => void
  startGenerating: () => void
  finishGenerating: () => void
}

const GameContext = createContext<GameState | null>(null)

export function useGameContext() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGameContext must be inside GameProvider')
  return ctx
}

/** 获取 AI 助手最后一条消息的 floor ID */
function getLastAssistantFloor(): number | null {
  try {
    if (typeof window.getLastMessageId === 'function') {
      return window.getLastMessageId()
    }
    // Fallback: 从 DOM 查找
    const parent = window.parent?.document
    if (parent) {
      const msgs = parent.querySelectorAll('.mes[is_user="false"]')
      if (msgs.length) {
        const last = msgs[msgs.length - 1]
        const id = last.getAttribute('mesid')
        return id ? parseInt(id, 10) : null
      }
    }
  } catch { /* cross-origin */ }
  return null
}

/** 读取指定楼层的消息文本 */
export function getChatMessages(floorId: number): { message: string }[] {
  try {
    if (typeof window.getChatMessages === 'function') {
      return window.getChatMessages(floorId) || []
    }
    // Fallback: 直接读 chat 对象
    const parent = window.parent
    if (parent?.chat && parent.chat[floorId]) {
      return [{ message: parent.chat[floorId].mes || '' }]
    }
  } catch { /* cross-origin */ }
  return []
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [viewingFloorId, setViewingFloor] = useState<number | null>(null)
  const [lastAssistantFloorId, setLastAssistant] = useState<number | null>(() => getLastAssistantFloor())
  const [isGenerating, setIsGenerating] = useState(false)
  const [playerName, setPlayerName] = useState('悠一')

  // 定期检查最新楼层
  useEffect(() => {
    const check = () => {
      const latest = getLastAssistantFloor()
      if (latest !== null && latest !== lastAssistantFloorId) {
        setLastAssistant(latest)
      }
    }
    // 监听消息更新事件(如果宿主支持)
    if (typeof window.eventOn === 'function') {
      const handler = () => check()
      window.eventOn('message_received', handler)
      window.eventOn('message_updated', handler)
      return () => {
        window.eventOff?.('message_received', handler)
        window.eventOff?.('message_updated', handler)
      }
    }
    // 轮询兜底
    const id = setInterval(check, 2000)
    return () => clearInterval(id)
  }, [lastAssistantFloorId])

  // 读取玩家名
  useEffect(() => {
    try {
      const parent = window.parent
      if (parent) {
        const nameEl = parent.document?.querySelector('#user_name, .user_name')
        if (nameEl?.textContent) {
          setPlayerName(nameEl.textContent.trim())
        }
      }
    } catch { /* cross-origin */ }
  }, [])

  return (
    <GameContext.Provider value={{
      viewingFloorId,
      lastAssistantFloorId,
      isGenerating,
      playerName,
      setViewingFloor,
      startGenerating: () => setIsGenerating(true),
      finishGenerating: () => setIsGenerating(false),
    }}>
      {children}
    </GameContext.Provider>
  )
}
