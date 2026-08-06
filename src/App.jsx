import React, { useEffect, useState } from 'react'
import { readState, readPhone, subscribe } from './data/mvu.js'
import StageBar from './components/StageBar.jsx'
import CharacterStage from './components/CharacterStage.jsx'
import AffectionPanel from './components/AffectionPanel.jsx'
import SceneInfo from './components/SceneInfo.jsx'
import StoryText from './components/StoryText.jsx'
import PhonePanel from './components/PhonePanel.jsx'

export default function App() {
  const [state, setState] = useState(() => readState())
  const [phone, setPhone] = useState(() => readPhone())
  const [phoneOpen, setPhoneOpen] = useState(false)

  useEffect(() => {
    const off = subscribe((next) => {
      setState(next)
      setPhone(readPhone())
    })
    return off
  }, [])

  const characters = state.characters || {}
  const present = Object.entries(characters).filter(([, c]) => c.present)
  const focus = present[0]?.[1] || Object.values(characters)[0] || null

  return (
    <div className="qs-app">
      <StageBar meta={state.meta} onOpenPhone={() => setPhoneOpen(true)} />

      <main className="qs-main">
        <div className="qs-left">
          <CharacterStage characters={characters} />
          <StoryText />
        </div>
        <aside className="qs-side">
          <AffectionPanel characters={characters} focus={focus} />
          <SceneInfo scene={state.scene} />
        </aside>
      </main>

      {phoneOpen && (
        <PhonePanel phone={phone} onClose={() => setPhoneOpen(false)} />
      )}
    </div>
  )
}
