import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// 与参照卡一致:等 jQuery ready 后再挂载(SillyTavern 环境)
// 本地 dev 环境无 jQuery 时直接挂载
const mount = () => {
  const root = createRoot(document.getElementById('root')!)
  root.render(<App />)
}

if (typeof (window as any).$ === 'function') {
  ;(window as any).$(mount)
} else {
  mount()
}
