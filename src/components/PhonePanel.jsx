import React, { useState } from 'react'

// 手机面板:复用目标卡原有 phone_data(user 资料 + 联系人 + 背景/音乐/表情包)。
// phone_data 是「手机模拟器」配置导出(source: phone_settings_edit),
// 不含聊天消息;消息由 AI 楼层生成,后续联调接入。当前先做手机 UI 外壳。
export default function PhonePanel({ phone, onClose }) {
  const [tab, setTab] = useState('contacts')
  const data = phone || {}
  const user = data.user || {}
  const contacts = Array.isArray(data.characters) ? data.characters : []
  const music = Array.isArray(data.music) ? data.music : []

  const phoneBg = user.phoneBg
    ? { backgroundImage: `url(${user.phoneBg})` }
    : undefined

  return (
    <div className="qs-phone-overlay" onClick={onClose}>
      <div className="qs-phone" style={phoneBg} onClick={(e) => e.stopPropagation()}>
        <div className="qs-phone__statusbar">
          <span>{user.name || 'me'}</span>
          <button className="qs-phone__close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="qs-phone__body">
          {tab === 'contacts' && (
            <ul className="qs-contacts">
              {contacts.length ? (
                contacts.map((c) => (
                  <li key={c.id} className="qs-contact">
                    <img className="qs-contact__ava" src={c.avatar} alt={c.name} />
                    <div className="qs-contact__meta">
                      <div className="qs-contact__name">{c.name}</div>
                      <div className="qs-contact__sub">{c.onlineStyle || ''}</div>
                    </div>
                  </li>
                ))
              ) : (
                <li className="qs-contact qs-muted">暂无联系人</li>
              )}
            </ul>
          )}

          {tab === 'me' && (
            <div className="qs-me">
              {user.avatar ? (
                <img className="qs-me__ava" src={user.avatar} alt={user.name} />
              ) : null}
              <div className="qs-me__name">{user.name}</div>
              <div className="qs-me__mail">{user.email}</div>
              <div className="qs-me__state">{user.state}</div>
              {user.bio ? <p className="qs-me__bio">{user.bio}</p> : null}
            </div>
          )}

          {tab === 'music' && (
            <ul className="qs-music">
              {music.map((m, i) => (
                <li key={i} className="qs-music__item">
                  <span className="qs-music__title">{m.title}</span>
                  <span className="qs-music__artist">{m.artist}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav className="qs-phone__tabs">
          <button className={tab === 'contacts' ? 'on' : ''} onClick={() => setTab('contacts')}>联系人</button>
          <button className={tab === 'music' ? 'on' : ''} onClick={() => setTab('music')}>音乐</button>
          <button className={tab === 'me' ? 'on' : ''} onClick={() => setTab('me')}>我</button>
        </nav>
      </div>
    </div>
  )
}
