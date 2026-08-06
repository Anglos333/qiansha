import React from 'react'

// 立绘区:展示在场角色立绘(占位图)+ 表情 + 名字。
// 立绘图源当前复用 phone_data 头像作占位;后续可替换为真正的立绘 URL。
export default function CharacterStage({ characters }) {
  const entries = Object.entries(characters || {})
  const present = entries.filter(([, c]) => c.present)
  const shown = present.length ? present : entries.slice(0, 1)

  if (!shown.length) {
    return (
      <section className="qs-stage qs-stage--empty">
        <div className="qs-stage__placeholder">暂无在场角色</div>
      </section>
    )
  }

  return (
    <section className="qs-stage">
      {shown.map(([key, c]) => (
        <figure key={key} className="qs-portrait">
          <div className="qs-portrait__imgwrap">
            {c.portrait ? (
              <img
                className="qs-portrait__img"
                src={c.portrait}
                alt={c.displayName || key}
                draggable={false}
              />
            ) : (
              <div className="qs-portrait__ph">立绘占位</div>
            )}
            {c.emotion ? (
              <span className="qs-emotion">{c.emotion}</span>
            ) : null}
          </div>
          <figcaption className="qs-portrait__name">
            {c.displayName || key}
          </figcaption>
        </figure>
      ))}
    </section>
  )
}
