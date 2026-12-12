import { create as store } from 'zustand'
import { type Game, type Config, standard } from './model'
import { save, preferences, type Pref } from './save'
import { create, setup } from './career'
import { tick } from './engine'
export type Screen = 'Home' | 'Settings' | 'Load Game' | 'Statistics' | 'About' | 'Session'
type State = { screen: Screen; g: Game; p: Pref; notice: string; modal: string; revision: number }
export const useGame = store<State>(() => ({
  screen: 'Home',
  g: create('Career'),
  p: preferences(),
  notice: '',
  modal: '',
  revision: 0,
}))
export const state = useGame.getState,
  patch = useGame.setState
export const navigate = (screen: Screen) => patch({ screen, modal: '' })
export const modal = (modal = '') => patch({ modal })
let timer = 0
export function notify(notice: string) {
  clearTimeout(timer)
  patch({ notice })
  timer = window.setTimeout(() => patch({ notice: '' }), 3300)
}
export function refresh() {
  patch({ revision: state().revision + 1 })
}
export function prefs(p: Partial<Pref>) {
  const next = { ...state().p, ...p }
  patch({ p: next })
  try {
    localStorage.setItem('hc-settings', JSON.stringify(next))
  } catch {
    notify('Preferences could not be stored.')
  }
}
export function settings(config: Config) {
  prefs({ config })
}
let lastSave = 0,
  important = false
export async function persist(message = '') {
  const { g } = state()
  try {
    lastSave = Date.now()
    important = false
    await save(g)
    if (message) notify(message)
  } catch {
    notify('Save failed. Check storage or export your game.')
  }
}
export function change(message?: string) {
  refresh()
  important = true
  if (message) notify(message)
}
export function enter(g: Game) {
  patch({ screen: 'Session', g, modal: '', notice: '' })
  refresh()
  persist()
}
export function start(mode: Game['mode']) {
  const g = create(mode, mode === 'Tutorial' ? standard : state().p.config)
  if (mode === 'Sandbox') {
    g.shift = 'Custom'
    g.capacity = [3, 2, 1, 1, 1, 1, 1]
    setup(g, 2)
  }
  enter(g)
}
export async function leave() {
  await persist()
  navigate('Home')
  window.speechSynthesis?.cancel()
}
let audio: AudioContext | undefined
window.addEventListener('pointerdown', () => {
  if (!audio && window.AudioContext) audio = new AudioContext()
  if (audio?.state === 'suspended') audio.resume()
})
function announce(g: Game, index: number) {
  const { p } = state(),
    s = window.speechSynthesis
  const msgs = g.radio.slice(index)
  const event =
    msgs.find((e) => e.group === 'Urgent') || msgs.find((e) => e.group === 'Incident') || msgs.at(-1)
  if (!event) return
  const urgent = event.group === 'Urgent'
  if (p.notifications && urgent) notify(event.text)
  if (
    p.sounds &&
    audio &&
    p.master &&
    (urgent || (event.text.includes(' at ') && event.from === 'Control'))
  ) {
    const o = audio.createOscillator(),
      gain = audio.createGain()
    o.frequency.value = urgent ? 1046 : 740
    gain.gain.value = 0.09 * p.master
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.32)
    o.connect(gain).connect(audio.destination)
    o.start()
    o.stop(audio.currentTime + 0.35)
  }
  if (!p.speech || !s || !p.master || (!urgent && (p.urgent || s.speaking))) return
  if (urgent) s.cancel()
  const msg = new SpeechSynthesisUtterance(event.from + '. ' + event.text)
  msg.lang = 'en-GB'
  msg.voice = s.getVoices().find((v) => v.name === p.voice) || null
  msg.volume = p.master * p.volume
  msg.rate = p.rate
  s.speak(msg)
}
let prev = performance.now(),
  lastGame: Game | undefined,
  index = 0
setInterval(() => {
  const { g, screen, modal } = state(),
    time = performance.now(),
    delta = Math.min(500, time - prev)
  prev = time
  if (screen !== 'Session') return
  if (lastGame !== g) {
    lastGame = g
    index = g.radio.length
  }
  if (!modal && g.phase === 'Live' && g.speed && !document.hidden) {
    tick(g, delta)
    refresh()
  }
  if (index !== g.radio.length) {
    announce(g, index)
    index = g.radio.length
    important = true
  }
  if (Date.now() - lastSave > (important ? 900 : 15000) && (!modal || important)) persist()
}, 75)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state().screen === 'Session') persist()
})
window.addEventListener('pagehide', () => {
  if (state().screen === 'Session') persist()
})
