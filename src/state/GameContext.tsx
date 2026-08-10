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
    chat?: { id: number; mes: string }[]
    __TAVERN_SCRIPT_MODE__?: boolean
  }
}

interface GameState {
  viewingFloorId: number | null
  lastAssistantFloorId: number | null
  isGenerating: boolean
  playerName: string
  setViewingFloor: (id: number | null) => void
  setPlayerName: (name: string) => void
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
    // Fallback: 从 chat 数组找最后一条 is_user=false 的消息
    const parent = window.parent
    if (parent?.chat && Array.isArray(parent.chat)) {
      for (let i = parent.chat.length - 1; i >= 0; i--) {
        const mes = parent.chat[i]
        // 消息结构可能为 {id, mes, is_user} 或 {id, mes, role}
        const isUser = (mes as any).is_user === true || (mes as any).role === 'user'
        if (!isUser && mes?.id != null && typeof mes.mes === 'string') return mes.id
      }
    }
    // Fallback: 从 DOM 查找
    const parentDoc = parent?.document
    if (parentDoc) {
      const msgs = parentDoc.querySelectorAll('.mes[is_user="false"]')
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
    // Fallback: 直接读 chat 数组,按 id(=mesid)查找而非数组下标
    const parent = window.parent
    if (parent?.chat && Array.isArray(parent.chat)) {
      const item = parent.chat.find(m => m?.id === floorId)
      if (item && typeof item.mes === 'string') {
        return [{ message: item.mes }]
      }
    }
  } catch { /* cross-origin */ }
  return []
}

const PLAYER_NAME_KEY = 'qiansha_player_name'

/** 初始化玩家名:localStorage > ST 用户名 > 默认 */
function initPlayerName(): string {
  try {
    const saved = localStorage.getItem(PLAYER_NAME_KEY)
    if (saved) return saved
    const parent = window.parent
    const nameEl = parent?.document?.querySelector('#user_name, .user_name')
    if (nameEl?.textContent?.trim()) return nameEl.textContent.trim()
  } catch { /* cross-origin */ }
  return '悠一'
}

/** 写入玩家名:localStorage + 尽力同步 ST 左上角用户名 */
function persistPlayerName(name: string) {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name)
    const parent = window.parent
    const input = parent?.document?.querySelector('#user_name') as HTMLInputElement | null
    if (input) {
      input.value = name
      input.dispatchEvent(new Event('change', { bubbles: true }))
    } else {
      // 兜底:写入导出面板 ? 至少保证变量层
      const power = parent as any
      if (power?.PowerUser?.user_name) power.PowerUser.user_name = name
    }
  } catch { /* cross-origin */ }
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [viewingFloorId, setViewingFloor] = useState<number | null>(null)
  const [lastAssistantFloorId, setLastAssistant] = useState<number | null>(() => getLastAssistantFloor())
  const [isGenerating, setIsGenerating] = useState(false)
  const [playerName, setPlayerNameState] = useState<string>(() => initPlayerName())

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

  // 读取玩家名(从 ST 一次)
  useEffect(() => {
    if (playerName === '悠一') {
      try {
        const parent = window.parent
        const nameEl = parent?.document?.querySelector('#user_name, .user_name')
        if (nameEl?.textContent?.trim()) {
          setPlayerNameState(nameEl.textContent.trim())
        }
      } catch { /* cross-origin */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const applyPlayerName = useCallback((name: string) => {
    setPlayerNameState(name)
    persistPlayerName(name)
  }, [])

  return (
    <GameContext.Provider value={{
      viewingFloorId,
      lastAssistantFloorId,
      isGenerating,
      playerName,
      setViewingFloor,
      setPlayerName: applyPlayerName,
      startGenerating: () => setIsGenerating(true),
      finishGenerating: () => setIsGenerating(false),
    }}>
      {children}
    </GameContext.Provider>
  )
}
