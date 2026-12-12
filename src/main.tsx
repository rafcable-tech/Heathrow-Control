import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import { useGame, modal, navigate, state } from './store'
import { Settings } from './ui'
import { Home, Saves } from './Home'
import { Briefing, Debrief } from './Manage'
import { Live } from './Live'
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return
  const { screen, modal: m } = state()
  if (screen !== 'Session') navigate('Home')
  else if (m) {
    e.stopImmediatePropagation()
    modal(['Settings', 'Load Game'].includes(m) ? 'Pause' : '')
  }
})
function App() {
  const { g, p, screen, notice, modal: m } = useGame()
  return (
    <div className={(p.contrast ? 'contrast ' : '') + (p.reduced ? 'reduced' : '')} style={{ zoom: p.scale }}>
      {screen !== 'Session' ? (
        <Home />
      ) : g.phase === 'Briefing' ? (
        <Briefing g={g} key={g.id} />
      ) : g.phase === 'Live' ? (
        <Live key={g.id} g={g} p={p} />
      ) : (
        <Debrief g={g} />
      )}
      {(screen === 'Settings' || m === 'Settings') && <Settings />}
      {m === 'Load Game' && <Saves />}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
