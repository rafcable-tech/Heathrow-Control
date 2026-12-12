import { useEffect, useState } from 'react'
import {
  Play,
  BriefcaseBusiness,
  Boxes,
  FolderOpen,
  GraduationCap,
  ChartNoAxesCombined,
  Settings2,
  Info,
  ChevronRight,
  MapPin,
  Volume2,
  VolumeX,
  Upload,
  Trash2,
  Copy,
  Download,
  Pencil,
  Signal,
} from 'lucide-react'
import { type Game, clock, dateText, now } from './model'
import { useGame, enter, start, navigate, notify, prefs, modal, persist } from './store'
import { copy, save, slots, download, remove, restore } from './save'
import { Panel } from './ui'
import { begin } from './engine'
import { create } from './career'
import { History } from './Manage'
export function useSlots() {
  const [data, set] = useState<{ games: Game[]; bad: string[] }>({ games: [], bad: [] })
  const reload = () =>
    slots()
      .then(set)
      .catch(() => notify('Browser storage is unavailable. Export manually to keep progress.'))
  useEffect(() => {
    reload()
  }, [])
  return { ...data, reload }
}
function London() {
  const [time, set] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => set(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <span>
      {time.toLocaleTimeString('en-GB', { timeZone: 'Europe/London' })} <small>LOCAL</small>
    </span>
  )
}
export function Home() {
  const { screen, p } = useGame(),
    { games } = useSlots()
  const main = games[0]
  const actions = [
    ...(main ? [{ name: 'Continue Game', icon: Play, action: () => enter(main) }] : []),
    { name: 'New Career', icon: BriefcaseBusiness, action: () => start('Career') },
    { name: 'New Sandbox', icon: Boxes, action: () => start('Sandbox') },
    { name: 'Load Game', icon: FolderOpen, action: () => navigate('Load Game') },
    {
      name: 'Tutorial',
      icon: GraduationCap,
      action: () => {
        const g = create('Tutorial')
        begin(g)
        enter(g)
      },
    },
    { name: 'Statistics', icon: ChartNoAxesCombined, action: () => navigate('Statistics') },
    { name: 'Settings', icon: Settings2, action: () => navigate('Settings') },
    { name: 'About', icon: Info, action: () => navigate('About') },
  ]
  return (
    <div className="home">
      <div className="topright">
        <Signal /> <span className="sys">SYSTEM ONLINE</span>
        <i />
        <London />
        <i />
        <button
          className="mute"
          title={p.master ? 'Mute audio' : 'Enable audio'}
          onClick={() => prefs({ master: p.master ? 0 : 0.6 })}
        >
          {p.master ? <Volume2 /> : <VolumeX />}
        </button>
      </div>
      <main className="menu">
        <div className="brand">
          <div className="eyebrow">
            <img src="/crest.svg" alt="" />
            AIRPORT POLICE
            <div className="checks" />
          </div>
          <h1>
            HEATHROW
            <br />
            <span>CONTROL</span>
          </h1>
          <div className="subtitle">DISPATCH &amp; MANAGEMENT SIMULATOR</div>
        </div>
        <nav>
          {actions.map(({ name, icon: Icon, action }, j) => (
            <button
              key={name}
              onClick={action}
              className={
                (j === 0 ? 'primary ' : '') +
                (j >= actions.length - 3 ? 'sub' : '') +
                (name === 'Statistics' ? ' divide' : '')
              }
            >
              <Icon />
              {name}
              <ChevronRight />
            </button>
          ))}
        </nav>
      </main>
      <div className="homefoot">
        <span>
          HEATHROW CONTROL <em>/</em> V1.0.0
        </span>
        <span>
          <MapPin /> LONDON HEATHROW <em>/</em> EGLL <b>LHR</b>
        </span>
      </div>
      {screen === 'Load Game' && <Saves />}
      {screen === 'Statistics' && (
        <Panel title="Statistics" close={() => navigate('Home')}>
          {games.length ? (
            games.map((g) => (
              <details key={g.id} open={g === main}>
                <summary>{g.name}</summary>
                <History g={g} />
              </details>
            ))
          ) : (
            <p>Complete a shift to see your results here.</p>
          )}
        </Panel>
      )}
      {screen === 'About' && (
        <Panel title="About" close={() => navigate('Home')}>
          <h2>Heathrow Control</h2>
          <p>Airport Police Dispatch &amp; Management Simulator · Version 1.0.0</p>
          <p>
            Direct a fictional airport police department across four terminals. Coordinate public assistance,
            balance calls and grow your team.
          </p>
          <p>
            This game uses an original schematic map. Staff, routes, facilities, response times and
            performance measures are invented for play. Unaffiliated with Heathrow Airport or any police
            service.
          </p>
          <h3>Credits</h3>
          <p>
            Icons by Lucide. Inter, Barlow Condensed and IBM Plex Mono via Fontsource. Original AI-generated
            menu artwork.
          </p>
        </Panel>
      )}
    </div>
  )
}
export function Saves() {
  const { games, bad, reload } = useSlots(),
    { g, screen } = useGame()
  const live = screen === 'Session'
  async function erase(id: string) {
    if (confirm('Permanently delete this save?')) {
      await remove(id)
      reload()
    }
  }
  return (
    <Panel
      title="Load Game"
      close={() => (live ? modal('Pause') : navigate('Home'))}
      foot={
        <>
          <label className="btn">
            <Upload />
            Import JSON
            <input
              hidden
              type="file"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                try {
                  const game = restore(JSON.parse(await f.text()))
                  await save(copy(game, game.name))
                  reload()
                  notify('Imported as a new slot.')
                } catch {
                  notify('Import failed. Check file format and version.')
                }
              }}
            />
          </label>
          {live && <button onClick={() => download(g)}>Export current</button>}
        </>
      }
    >
      {!games.length && <p>No saved games yet. Start a career or import a save below.</p>}
      {games.map((a) => (
        <article key={a.id}>
          <div className="between">
            <strong>{a.name}</strong>
            <small>{new Date(a.saved).toLocaleString('en-GB')}</small>
          </div>
          <p>
            {a.mode} · {dateText(a.date)} · {a.shift} {clock(now(a))} · {a.phase}
          </p>
          <p>
            {a.mode === 'Career' ? 'Level ' + a.level + ' · ' + a.xp + ' XP · ' : ''}
            {a.history.length} shifts · {a.history.reduce((n, x) => x.resolved + n, 0)} resolved
          </p>
          <div className="row">
            {live && a.id === g.id ? (
              <b>Current game</b>
            ) : (
              <button
                className="primary"
                onClick={async () => {
                  if (live) await persist()
                  enter(a)
                }}
              >
                Load
              </button>
            )}
            <button
              title="Rename"
              onClick={async () => {
                const name = prompt('Save name', a.name)?.trim()
                if (name) {
                  const target = live && a.id === g.id ? g : a
                  target.name = name
                  await save(target)
                  reload()
                }
              }}
            >
              <Pencil />
            </button>
            <button
              title="Duplicate"
              onClick={async () => {
                await save(copy(a, a.name + ' copy'))
                reload()
              }}
            >
              <Copy />
            </button>
            <button title="Export" onClick={() => download(a)}>
              <Download />
            </button>
            {(!live || a.id !== g.id) && (
              <button title="Delete" onClick={() => erase(a.id)}>
                <Trash2 />
              </button>
            )}
          </div>
        </article>
      ))}
      {bad.map((id) => (
        <article key={id}>
          Unreadable slot · {id} <button onClick={() => erase(id)}>Delete</button>
        </article>
      ))}
    </Panel>
  )
}
