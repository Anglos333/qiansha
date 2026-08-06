import React, { useEffect, useState } from 'react'

// 剧情文本显示:读取 AI 消息原始内容并展示。
// 在 SillyTavern iframe 内,原始消息文本通过宿主 API 获取;
// 本地 dev 使用 mock。
const MOCK_TEXT = `千纱翻了个白眼，把半融化的冰棍咬了一口，侧过身用手肘顶了顶身旁少年的手臂。

「ねぇ、悠一——今天放学跟我去那个新开的粗点心店吧。」

她的声音带着一点撒娇的味道，但眼神里闪过的是笃定——对方不可能拒绝。

阳光从教室窗户斜射进来，照得千纱额角碎发一圈金色的边，空气里混着粉笔灰和她身上淡淡的柑橘味。`

function getRawMessage() {
  try {
    // 尝试从 SillyTavern 宿主获取当前消息原始文本
    const parent = window.parent
    if (!parent) return null
    const mesEl = window.frameElement?.closest?.('[mesid]')
    if (!mesEl) return null
    const mesId = mesEl.getAttribute('mesid')
    if (parent.chat && parent.chat[mesId]) {
      return parent.chat[mesId].mes || null
    }
  } catch (e) {
    // cross-origin 或其他错误,静默降级
  }
  return null
}

export default function StoryText() {
  const [text, setText] = useState('')

  useEffect(() => {
    const raw = getRawMessage()
    setText(raw || MOCK_TEXT)
  }, [])

  if (!text) return null

  // 简单解析:按段落渲染,「对话」加粗
  const paragraphs = text.split(/\n{2,}|\n/).filter(Boolean)

  return (
    <article className="qs-story">
      {paragraphs.map((p, i) => {
        // 简单判断是否是对话行(以「/『 开头)
        const isDialog = /^[「『【]/.test(p.trim())
        return (
          <p key={i} className={isDialog ? 'qs-story__dialog' : 'qs-story__narr'}>
            {p}
          </p>
        )
      })}
    </article>
  )
}
