import React from 'react'

function Bar({ label, value, kind }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div className={`qs-bar qs-bar--${kind}`}>
      <div className="qs-bar__head">
        <span className="qs-bar__label">{label}</span>
        <span className="qs-bar__value">{v}</span>
      </div>
      <div className="qs-bar__track">
        <div className="qs-bar__fill" style={{ width: `${v}%` }} />
      </div>
    </div>
  )
}

// 好感度 / 情欲度面板(本卡特色)。默认聚焦当前在场角色。
export default function AffectionPanel({ characters, focus }) {
  const list = Object.entries(characters || {})
  return (
    <div className="qs-affection">
      <h3 className="qs-affection__title">角色关系</h3>
      {focus ? (
        <div className="qs-affection__focus">
          <div className="qs-affection__name">
            {focus.displayName}
            <span className="qs-rel">{focus.relationship}</span>
          </div>
          <Bar label="好感度" value={focus.affection} kind="affection" />
          <Bar label="情欲度" value={focus.lust} kind="lust" />
          {focus.note ? <p className="qs-affection__note">{focus.note}</p> : null}
        </div>
      ) : (
        <p className="qs-affection__empty">暂无角色数据</p>
      )}

      {list.length > 1 ? (
        <ul className="qs-affection__others">
          {list
            .filter(([, c]) => c !== focus)
            .map(([key, c]) => (
              <li key={key} className="qs-affection__other">
                <span className="qs-affection__oname">{c.displayName || key}</span>
                <span className="qs-affection__oval">♡ {c.affection ?? 0}</span>
              </li>
            ))}
        </ul>
      ) : null}
    </div>
  )
}
