import { type ReactNode, useState, useEffect } from 'react'
import { X, ChevronRight } from 'lucide-react'
import { useGame, modal, navigate, prefs, settings } from './store'
import { type Config, presets, services, standard } from './model'
import { defaults } from './save'
export function Panel({
  title,
  children,
  close,
  wide = false,
  foot,
}: {
  title: string
  children: ReactNode
  close?: () => void
  wide?: boolean
  foot?: ReactNode
}) {
  return (
    <div className="shade">
      <section className={'panel ' + (wide ? 'wide' : '')} role="dialog" aria-label={title}>
        <header>
          <h2>{title}</h2>
          {close && (
            <button className="icon" aria-label="Close" onClick={close}>
              <X />
            </button>
          )}
        </header>
        <div className="body">{children}</div>
        {foot && <footer>{foot}</footer>}
      </section>
    </div>
  )
}
export function Tabs({ items, value, set }: { items: string[]; value: string; set: (s: string) => void }) {
  return (
    <div className="tabs">
      {items.map((x) => (
        <button key={x} className={x === value ? 'active' : ''} onClick={() => set(x)}>
          {x}
        </button>
      ))}
    </div>
  )
}
export function Select({
  value,
  items,
  set,
  label,
  disabled = false,
}: {
  value: string
  items: readonly string[]
  set: (s: string) => void
  label: string
  disabled?: boolean
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select aria-label={label} disabled={disabled} value={value} onChange={(e) => set(e.target.value)}>
        {items.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  )
}
export function Toggle({ label, on, set }: { label: string; on: boolean; set: (s: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={on} onChange={() => set(!on)} />
      {label}
    </label>
  )
}
export function Range({
  label,
  value,
  set,
  min = 0,
  max = 1,
  step = 0.05,
}: {
  label: string
  value: number
  set: (n: number) => void
  min?: number
  max?: number
  step?: number
}) {
  return (
    <label className="field">
      <span>
        {label} <b>{value}</b>
      </span>
      <input
        type="range"
        value={value}
        onChange={(e) => set(+e.target.value)}
        min={min}
        max={max}
        step={step}
      />
    </label>
  )
}
export function Difficulty({ c, set }: { c: Config; set: (c: Config) => void }) {
  const assign = (v: Partial<Config>) => set({ ...c, ...v })
  const [custom, edit] = useState(false)
  const type = custom
    ? 'Custom'
    : Object.keys(presets).find((x) =>
        Object.entries(presets[x]).every(
          ([k, v]) => JSON.stringify(c[k as keyof Config]) === JSON.stringify(v),
        ),
      ) || 'Custom'
  return (
    <>
      <Tabs
        items={[...Object.keys(presets), 'Custom']}
        value={type}
        set={(s) => {
          edit(s === 'Custom')
          assign(presets[s] || {})
        }}
      />
      <p>
        Rates and durations are multipliers. Probabilities run from 0 to 1. Set frequency to zero for manual
        reports only.
      </p>
      <div className="grid">
        {(
          [
            ['frequency', 'Incident frequency', 3],
            ['complexity', 'Developing probability', 0.6],
            ['major', 'Major probability', 0.35],
            ['escalation', 'Late escalation chance', 1],
            ['duration', 'Resolution duration', 2],
            ['disruption', 'Disruption frequency', 3],
            ['external', 'External teams at once', 6],
            ['delay', 'External delay (min)', 15],
            ['funding', 'Career funding', 2],
          ] as const
        ).map(([k, l, max]) => (
          <Range
            key={k}
            label={l}
            value={c[k]}
            set={(n) => assign({ [k]: n })}
            min={k === 'duration' ? 0.3 : 0}
            max={max}
            step={max > 3 ? 1 : 0.05}
          />
        ))}
        {c.targets.map((v, i) => (
          <Range
            key={i}
            label={'Grade ' + (i + 1) + ' target (min)'}
            min={1}
            max={60}
            step={1}
            value={v}
            set={(n) => assign({ targets: c.targets.map((x, j) => (i === j ? n : x)) })}
          />
        ))}
      </div>
      <h3>Local support</h3>
      <div className="row">
        {services.map((k) => (
          <Toggle
            key={k}
            label={k}
            on={c.services.includes(k)}
            set={(on) => assign({ services: on ? [...c.services, k] : c.services.filter((t) => t !== k) })}
          />
        ))}
      </div>
    </>
  )
}
export function Settings() {
  const { screen, p, g } = useGame(),
    [tab, set] = useState('Gameplay'),
    [voices, update] = useState<SpeechSynthesisVoice[]>([])
  const live = screen === 'Session'
  useEffect(() => {
    const s = window.speechSynthesis
    if (!s) return
    const fn = () => update(s.getVoices())
    fn()
    s.addEventListener('voiceschanged', fn)
    return () => s.removeEventListener('voiceschanged', fn)
  }, [])
  const toggle = (key: keyof typeof p, label: string) => (
    <Toggle label={label} on={!!p[key]} set={(v) => prefs({ [key]: v })} />
  )
  const config = (v: Partial<Config>) => {
    settings({ ...p.config, ...v })
    if (live) Object.assign(g.config, v)
  }
  return (
    <Panel
      title="Settings"
      close={() => (live ? modal('Pause') : navigate('Home'))}
      foot={
        <button
          onClick={() => {
            if (confirm('Reset all preferences to defaults?')) {
              prefs(structuredClone(defaults))
              if (live)
                Object.assign(g.config, { autoHelp: standard.autoHelp, autoEnd: true, autoMajor: true })
            }
          }}
        >
          Reset preferences
        </button>
      }
    >
      <Tabs
        items={['Gameplay', 'Difficulty', 'Display', 'Audio', 'Controls', 'Data']}
        value={tab}
        set={set}
      />
      {tab === 'Gameplay' && (
        <>
          <h3>Simulation</h3>
          <Select
            label="Starting speed for new games"
            items={['1', '2', '5', '10']}
            value={String(p.config.speed)}
            set={(v) => settings({ ...p.config, speed: +v })}
          />
          <p>At 1×, one real second represents 20 seconds on shift. Orders are available while paused.</p>
          <h3>Automatic pause</h3>
          {(['autoMajor', 'autoHelp', 'autoEnd'] as const).map((k, i) => (
            <Toggle
              key={k}
              label={
                [
                  'Major incident',
                  'Urgent assistance or escalation',
                  'Shift end (otherwise continue until handover)',
                ][i]
              }
              on={(live ? g.config : p.config)[k]}
              set={(v) => config({ [k]: v })}
            />
          ))}
          <h3>Guidance</h3>
          {toggle('notifications', 'Urgent message banners')}
          {toggle('tutorial', 'Tutorial prompts')}
        </>
      )}
      {tab === 'Difficulty' && (
        <>
          <p>Defaults for new games. Configure individual shifts in briefing.</p>
          <Difficulty c={p.config} set={settings} />
        </>
      )}
      {tab === 'Display' && (
        <>
          {toggle('labels', 'Map labels')}
          {toggle('calls', 'Unit callsigns')}
          {toggle('routes', 'Show all routes')}
          {toggle('reduced', 'Reduce motion')}
          {toggle('contrast', 'High contrast and alternative colours')}
          <Range
            label="Marker size"
            value={p.markers}
            min={0.7}
            max={1.5}
            set={(markers) => prefs({ markers })}
          />
          <Range
            label="Interface scale"
            value={p.scale}
            min={0.85}
            max={1.2}
            set={(scale) => prefs({ scale })}
          />
        </>
      )}
      {tab === 'Audio' && (
        <>
          <Range label="Master volume" value={p.master} set={(master) => prefs({ master })} />
          {toggle('sounds', 'Notification sounds')}
          <h3>Spoken radio</h3>
          {window.speechSynthesis ? (
            <>
              {toggle('speech', 'Enable speech')}
              {toggle('urgent', 'Urgent messages only')}
              <Select
                label="Voice"
                items={['System default', ...new Set(voices.map((v) => v.name))]}
                value={p.voice || 'System default'}
                set={(voice) => prefs({ voice })}
              />
              <Range label="Speech volume" value={p.volume} set={(volume) => prefs({ volume })} />
              <Range label="Speech rate" min={0.5} max={2} value={p.rate} set={(rate) => prefs({ rate })} />
            </>
          ) : (
            <p>Speech is unavailable in this browser. The text radio remains active.</p>
          )}
        </>
      )}
      {tab === 'Controls' && (
        <>
          <h3>Keyboard shortcuts</h3>
          {Object.entries({
            Space: 'Pause or resume',
            '1 / 2 / 3 / 4': '1× / 2× / 5× / 10×',
            Esc: 'Clear selection, close or pause',
            'R / I / L': 'Resources, incidents or radio',
            'F / H': 'Focus selection or airport overview',
            P: 'Patrol orders',
          }).map(([k, s]) => (
            <p className="between" key={k}>
              <kbd>{k}</kbd>
              {s}
            </p>
          ))}
          <h3>Map controls</h3>
          <p>
            Drag to pan and scroll to zoom. Click to inspect. Shift-click to select multiple units.
            Right-click to move or right-click an incident to dispatch. On a touchscreen, select a unit then
            Move or tap a report and dispatch.
          </p>
        </>
      )}
      {tab === 'Data' && (
        <button onClick={() => (live ? modal('Load Game') : navigate('Load Game'))}>
          Save slots · import and export <ChevronRight />
        </button>
      )}
    </Panel>
  )
}
