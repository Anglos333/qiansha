// MVU / SillyTavern 数据访问抽象层。
//
// 运行环境有二:
//   1) 本地 vite dev  —— 无 SillyTavern 宿主,使用 MOCK_STATE。
//   2) SillyTavern iframe —— 通过宿主注入的 getvar / eventOn / MVU 全局读取真实变量。
//
// 为避免强耦合具体宿主 API(不同版本 Tavern Helper / MVU 暴露的接口不同),
// 这里做能力探测 + 优雅降级,真实接口在实机联调阶段按宿主实际 API 校准。
import { MOCK_STATE } from './mock.js'

const CARD_VAR_KEY = 'qiansha_state' // MVU 中存放本卡结构化状态的顶层键

function hasHost() {
  return typeof window !== 'undefined' &&
    (typeof window.getvar === 'function' ||
     typeof window.TavernHelper !== 'undefined' ||
     typeof window.getVariables === 'function')
}

// 读取一次完整状态。真实宿主环境下从变量读取,否则回退 mock。
export function readState() {
  if (!hasHost()) return structuredClone(MOCK_STATE)
  try {
    let raw
    if (typeof window.getvar === 'function') {
      raw = window.getvar(CARD_VAR_KEY)
    } else if (typeof window.getVariables === 'function') {
      const all = window.getVariables({ type: 'message' }) || {}
      raw = all[CARD_VAR_KEY]
    }
    if (!raw) return structuredClone(MOCK_STATE)
    const state = typeof raw === 'string' ? JSON.parse(raw) : raw
    return normalize(state)
  } catch (e) {
    console.warn('[qiansha-ui] readState failed, fallback to mock:', e)
    return structuredClone(MOCK_STATE)
  }
}

// 读取手机数据(phone_data),独立于 CARD_VAR_KEY,沿用目标卡原有变量。
export function readPhone() {
  if (!hasHost()) return null
  try {
    if (typeof window.getvar === 'function') return window.getvar('phone_data') || null
    if (typeof window.getVariables === 'function') {
      const all = window.getVariables({ type: 'message' }) || {}
      return all.phone_data || null
    }
  } catch (e) {
    console.warn('[qiansha-ui] readPhone failed:', e)
  }
  return null
}

// 订阅变量变化;返回取消订阅函数。宿主无事件能力时退化为轮询。
export function subscribe(cb) {
  if (typeof window === 'undefined') return () => {}
  const handler = () => cb(readState())
  if (typeof window.eventOn === 'function' && window.tavern_events) {
    const evt = window.tavern_events.MESSAGE_UPDATED || 'message_updated'
    window.eventOn(evt, handler)
    return () => window.eventOff && window.eventOff(evt, handler)
  }
  // 轮询兜底
  const id = setInterval(handler, 1500)
  return () => clearInterval(id)
}

// 补全缺失字段,保证渲染安全。
function normalize(state) {
  const base = structuredClone(MOCK_STATE)
  return {
    meta: { ...base.meta, ...(state.meta || {}) },
    scene: { ...base.scene, ...(state.scene || {}) },
    characters: state.characters && Object.keys(state.characters).length
      ? state.characters
      : base.characters,
    phone: state.phone || null,
  }
}
