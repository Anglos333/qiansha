import React from 'react'

// 场景信息:H对象 / 未来事件 / 目标 / 目标进度。替代原 <status> 后半部分。
export default function SceneInfo({ scene }) {
  const s = scene || {}
  const hTargets = Array.isArray(s.hTarget) ? s.hTarget : []
  const progress = Array.isArray(s.goalProgress) ? s.goalProgress : []

  return (
    <div className="qs-scene">
      <h3 className="qs-scene__title">当前进程</h3>

      <div className="qs-scene__row">
        <span className="qs-scene__k">H对象</span>
        <span className="qs-scene__v">
          {hTargets.length ? (
            hTargets.map((t) => (
              <span key={t} className="qs-htag">
                {t}
              </span>
            ))
          ) : (
            <span className="qs-muted">暂无</span>
          )}
        </span>
      </div>

      <div className="qs-scene__row">
        <span className="qs-scene__k">未来事件</span>
        <span className="qs-scene__v">{s.futureEvent || <span className="qs-muted">暂无</span>}</span>
      </div>

      <div className="qs-scene__row">
        <span className="qs-scene__k">目标</span>
        <span className="qs-scene__v">{s.goal || <span className="qs-muted">暂无</span>}</span>
      </div>

      {progress.length ? (
        <ul className="qs-scene__progress">
          {progress.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
