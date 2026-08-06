import React from 'react'

// 顶部信息栏:学段/年级/日期/时间/地点。替代原 <status> 折叠面板的前半部分。
export default function StageBar({ meta, onOpenPhone }) {
  const m = meta || {}
  return (
    <header className="qs-stagebar">
      <div className="qs-stagebar__left">
        <span className="qs-badge">{m.stage || '—'}</span>
        <span className="qs-grade">{m.grade || ''}</span>
      </div>
      <div className="qs-stagebar__center">
        <div className="qs-datetime">
          <span className="qs-date">{m.date}</span>
          <span className="qs-weekday">{m.weekday}</span>
          <span className="qs-time">{m.time}</span>
          {m.note ? <span className="qs-note">（{m.note}）</span> : null}
        </div>
        <div className="qs-location">📍 {m.location || '未知地点'}</div>
      </div>
      <div className="qs-stagebar__right">
        <button className="qs-phone-btn" onClick={onOpenPhone} title="打开手机">
          📱
        </button>
      </div>
    </header>
  )
}
