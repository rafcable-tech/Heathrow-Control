import { useState, useEffect, useRef } from 'react'
import {
  Menu,
  Radio,
  Plane,
  Settings,
  Play,
  Pause,
  LocateFixed,
  X,
  MapPin,
  Route,
  Shield,
  ArrowRight,
  Send,
  Plus,
  ChevronUp,
  ChevronDown,
  Save,
  LogOut,
  Undo2,
  AlertTriangle,
  Activity,
  House,
} from 'lucide-react'
import {
  type Game,
  type Unit,
  type Incident,
  type Kind,
  clock,
  now,
  ref,
  free,
  locked,
  isPolice,
  services,
  police,
  span,
  dateText,
} from './model'
import { type Point, projects, zones, where, floorName, valid, distance } from './geography'
import { move, patrol, dispatch, request, eta, sandboxAdd, sandboxRemove } from './engine'
import { report, assigned, missing, status, demand } from './incidents'
import { AirportMap, overview, Badge } from './Map'
import { Roster, List, Fold, Messages, RadioLog, Generate } from './Feeds'
import { Panel, Select, Toggle } from './ui'
import { change, notify, persist, state, leave, modal } from './store'
import { type Pref, save, copy } from './save'
import './live.css'
export function Live({ g, p }: { g: Game; p: Pref }) {
  const [cam, set] = useState(overview),
    [ids, sel] = useState<number[]>([]),
    [task, inspect] = useState(0),
    [roster, R] = useState(false),
    [list, I] = useState(true),
    [ops, O] = useState(false),
    [radio, L] = useState(true)
  const [order, mode] = useState(''),
    [draft, draw] = useState<Point[]>([]),
    [multi, M] = useState(false),
    [zone, Z] = useState(Object.keys(zones)[0])
  const [resource, resourceType] = useState<Kind>('Response')
  const speed = useRef(g.speed || g.config.speed)
  const selected = ids.map((id) => g.units.find((u) => u.id === id)!).filter(Boolean),
    unit = selected[0],
    incident = g.incidents[task - 1],
    m = state().modal
  const active = g.incidents.filter((i) => !i.done).sort((a, b) => a.grade - b.grade || a.opened - b.opened)
  const local = g.units.filter((u) => isPolice(u.type) && !u.external)
  function pace(v: number) {
    if (v) speed.current = v
    g.speed = v
    change()
  }
  function clear() {
    sel([])
    inspect(0)
    mode('')
    draw([])
    M(false)
  }
  function focus(pos: Point) {
    set({ pos: { ...pos }, z: Math.max(1.55, cam.z) })
  }
  function pickUnit(u: Unit, shift: boolean) {
    sel(shift || multi ? (ids.includes(u.id) ? ids.filter((id) => id !== u.id) : [...ids, u.id]) : [u.id])
    if (!incident || incident.done || (!shift && !multi && selected.length === 0 && u.task === incident.id))
      inspect(0)
    mode('')
    draw([])
  }
  function select(i: Incident) {
    inspect(i.id)
    focus(i.pos)
    mode('')
    draw([])
    if (window.innerWidth < 950) {
      I(false)
      R(false)
    }
  }
  function locate(e: Game['radio'][number]) {
    if (e.shift !== undefined && e.shift !== g.history.length) {
      notify('Archived message from a previous shift.')
      return
    }
    modal()
    const u = g.units.find((a) => a.id === e.uid)
    if (e.task && g.incidents[e.task - 1]?.timeline.includes(e)) select(g.incidents[e.task - 1])
    else if (e.task && g.incidents[e.task - 1]?.timeline.some((x) => x.time === e.time && x.text === e.text))
      select(g.incidents[e.task - 1])
    else if (u) {
      clear()
      sel([u.id])
      focus(u.pos)
    } else notify('Archived message from a previous shift.')
  }
  function act(fn: (u: Unit) => string, units = selected, to = 0) {
    if (!units.length) return notify('Select a unit first.')
    if (
      units.some((u) => u.task && u.task !== to && !locked(u)) &&
      !confirm('Release assigned units? Their current incidents may need replacement resources.')
    )
      return
    const errors = units.map(fn).filter(Boolean)
    mode('')
    draw([])
    M(false)
    change(errors.length ? errors.join(' ') : units.map((u) => u.name).join(', ') + ' · Order received')
  }
  function send(i: Incident, units = selected) {
    act((u) => dispatch(g, u, i), units, i.id)
    inspect(i.id)
  }
  function tap(pos: Point, right: boolean) {
    if (!valid(pos) && (right || order)) return notify('Destination outside the map. Order retained.')
    if (order === 'Draw' && !right) {
      draw([...draft, pos])
      return
    }
    if (right || order === 'Move') {
      act((u) => move(g, u, pos))
      inspect(0)
    } else clear()
  }
  function togglePatrol() {
    if (!unit) return notify('Select a police unit first.')
    mode(order === 'Patrol' ? '' : 'Patrol')
    inspect(0)
    draw([])
  }
  function complete() {
    g.phase = 'Handover'
    g.speed = 0
    modal()
    change()
    persist()
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        state().modal ||
        m ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        (e.target as HTMLElement).matches('input,select,textarea,[contenteditable=true]')
      )
        return
      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault()
          pace(g.speed ? 0 : speed.current)
          break
        case '1':
        case '2':
        case '3':
        case '4':
          pace([1, 2, 5, 10][+e.key - 1])
          break
        case 'r':
          R(!roster)
          break
        case 'i':
          I(!list)
          break
        case 'l':
          modal('Radio')
          break
        case 'p':
          togglePatrol()
          break
        case 'h':
          set(overview)
          break
        case 'f':
          if (incident || unit) focus(incident?.pos || unit.pos)
          break
        case 'escape':
          if (unit || incident || order) clear()
          else if (roster || ops) {
            R(false)
            O(false)
          } else modal('Pause')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const pick = (u: Unit, shift: boolean) => {
    pickUnit(u, shift)
    focus(u.pos)
    if (window.innerWidth < 950) R(false)
  }
  const quick =
    incident &&
    local
      .filter(free)
      .sort(
        (a, b) =>
          Number(b.type === incident.preferred) - Number(a.type === incident.preferred) ||
          distance(a.pos, incident.pos) - distance(b.pos, incident.pos),
      )[0]
  const showTutorial = g.mode === 'Tutorial' && p.tutorial && g.step < 8
  const config = g.config
  return (
    <div className="live">
      <div className="hud">
        <div className="identity">
          <img src="/crest.svg" />
          <h2>
            HEATHROW <b>CONTROL</b>
          </h2>
        </div>
        <div className="date">
          <strong>{clock(now(g))}</strong>
          <div>
            {dateText(g.date + Math.floor(now(g) / 86400))}
            <small>
              {g.shift} shift · {g.length ? clock(g.start + g.length) : 'Endless'}
            </small>
          </div>
        </div>
        <div className="counters">
          <button title="Resources (R)" onClick={() => R(!roster)}>
            <Shield />
            {local.filter(free).length}/{local.length}
            <small>Available</small>
          </button>
          <button title="Incidents (I)" onClick={() => I(!list)}>
            <AlertTriangle />
            {active.length}
            <small>Active</small>
          </button>
          <button title="Airport operations" onClick={() => O(!ops)}>
            <Activity />
            {demand(g)}
            <small>{config.weather}</small>
          </button>
        </div>
        <div className="pace">
          <button
            aria-label={g.speed ? 'Pause' : 'Resume'}
            title="Pause or resume (Space)"
            onClick={() => pace(g.speed ? 0 : speed.current)}
          >
            {g.speed ? <Pause /> : <Play />}
          </button>
          {[1, 2, 5, 10].map((x, j) => (
            <button
              key={x}
              title={x + '× (' + (j + 1) + ')'}
              className={g.speed === x ? 'active' : ''}
              onClick={() => pace(x)}
            >
              {x}×
            </button>
          ))}
        </div>
        {g.mode === 'Sandbox' && (
          <button title="Generate incident" onClick={() => modal('Generate')}>
            <Plus /> Incident
          </button>
        )}
        <button className="icon gear" title="Settings" onClick={() => modal('Settings')}>
          <Settings />
        </button>
        <button className="icon" title="Pause menu (Esc)" onClick={() => modal('Pause')}>
          <Menu />
        </button>
      </div>
      <AirportMap
        {...{
          cam,
          set,
          g,
          p,
          draft,
          ids,
          selected: ids,
          task,
          tap,
          pickUnit,
          ordering: !!order,
          pickCall: (i, right) => (right ? send(i) : select(i)),
        }}
      />
      <div className="leftstack">
        <Roster g={g} open={roster} set={R} selected={ids} pick={pick} />
      </div>
      <div className="rightstack">
        <List {...{ g, active, open: list, set: I, select, task }} />
        <Fold name="Airport operations" icon={<Plane />} open={ops} set={O}>
          <Messages events={g.ops.slice(-5).reverse()} locate={locate} />
        </Fold>
      </div>
      {!g.speed && (
        <span className="paused">
          <Pause size={12} /> PAUSED
        </span>
      )}
      {showTutorial && <Tutor {...{ g, cam, selected, complete }} />}
      {(incident || unit) && (
        <section className="context float" key={incident?.id ? 'i' + incident.id : 'u' + unit.id}>
          <div className="between contexttop">
            <strong>
              {incident ? (
                <>
                  <span className={'grade grade' + incident.grade}>G{incident.grade}</span> {ref(incident.id)}{' '}
                  · {incident.title}
                </>
              ) : (
                <>
                  <Badge u={unit} /> {selected.map((u) => u.name).join(', ')}
                </>
              )}
            </strong>
            <div>
              <button className="icon" title="Focus (F)" onClick={() => focus(incident?.pos || unit.pos)}>
                <LocateFixed />
              </button>
              <button className="icon" title="Clear selection" onClick={clear}>
                <X />
              </button>
            </div>
          </div>
          {incident ? (
            <Call
              {...{
                g,
                i: incident,
                send,
                selected,
                quick,
                assign: (u) => {
                  sel([u.id])
                  inspect(0)
                },
                locate,
              }}
            />
          ) : (
            <>
              <p>
                {unit.type} · <span className={unit.status.split(' ')[0]}>{unit.status}</span> ·{' '}
                {where(unit.pos)} {unit.pos.s && ' · On foot · ' + floorName(unit.pos.s)}
              </p>
              {unit.crew.length > 0 && <p>{unit.crew.map((id) => g.officers[id - 1].name).join(' · ')}</p>}
              {(unit.path.length > 0 || unit.wait > 0) && (
                <>
                  <p>
                    {unit.path.length ? 'To ' + where(unit.path.at(-1)!) : 'Processing'} · ETA{' '}
                    {span(eta(g, unit))} {unit.zone && ' · ' + unit.zone}
                  </p>
                  <progress value={Math.max(0, unit.total - eta(g, unit))} max={unit.total || 1} />
                </>
              )}
              <div className="row">
                {unit.task > 0 && (
                  <button onClick={() => select(g.incidents[unit.task - 1])}>{ref(unit.task)}</button>
                )}
                {!locked(unit) ? (
                  <>
                    <button
                      className={order === 'Move' ? 'active' : ''}
                      onClick={() => mode(order === 'Move' ? '' : 'Move')}
                    >
                      <MapPin />
                      Move
                    </button>
                    {isPolice(unit.type) && (
                      <button title="Patrol (P)" onClick={togglePatrol}>
                        <Route />
                        Patrol
                      </button>
                    )}
                    <button onClick={() => act((u) => move(g, u))}>
                      {unit.status === 'Available' ? 'Stand by' : 'Cancel order'}
                    </button>
                    <button onClick={() => act((u) => move(g, u, projects['Control base'], true))}>
                      <House />
                      Base
                    </button>
                    <button className={multi ? 'active' : ''} onClick={() => M(!multi)}>
                      Multi-select
                    </button>
                  </>
                ) : (
                  <small>Committed until completion</small>
                )}
              </div>
              {order === 'Move' && <p>Click a destination on the map.</p>}
              {order === 'Patrol' && (
                <div className="row patrol">
                  <Select
                    label="Patrol area"
                    value={zone}
                    set={Z}
                    items={[...Object.keys(zones), ...Object.keys(g.routes)]}
                  />
                  <button
                    className="primary"
                    onClick={() => act((u) => patrol(g, u, zones[zone] || g.routes[zone], zone))}
                  >
                    Assign patrol
                  </button>
                  <button onClick={() => mode('Draw')}>Draw route</button>
                </div>
              )}
              {order === 'Draw' && (
                <>
                  <p>Click at least two waypoints · {draft.length} marked</p>
                  <div className="row">
                    <button disabled={!draft.length} onClick={() => draw(draft.slice(0, -1))}>
                      <Undo2 /> Undo
                    </button>
                    <button
                      disabled={draft.length < 2}
                      onClick={() => {
                        const name = prompt('Route name')?.trim()
                        if (name) {
                          if (Object.hasOwn(zones, name) || Object.hasOwn(g.routes, name))
                            return notify('Name already in use.')
                          g.routes = { ...g.routes, [name]: draft }
                          change('Route saved.')
                        }
                      }}
                    >
                      Save route
                    </button>
                    <button
                      className="primary"
                      disabled={draft.length < 2}
                      onClick={() => act((u) => patrol(g, u, draft))}
                    >
                      Assign route
                    </button>
                  </div>
                </>
              )}
              {unit.history.length > 0 && (
                <details>
                  <summary>Attendance history · {unit.history.length}</summary>
                  {unit.history.slice(-50).map((id) => (
                    <button key={id} onClick={() => select(g.incidents[id - 1])}>
                      {ref(id)}
                    </button>
                  ))}
                </details>
              )}
            </>
          )}
        </section>
      )}
      <div className="bottomradio float">
        <div className="between">
          <button onClick={() => L(!radio)}>
            <Radio /> Radio feed {radio ? <ChevronDown /> : <ChevronUp />}
          </button>
          <button title="Full radio log (L)" onClick={() => modal('Radio')}>
            Full log <ArrowRight />
          </button>
        </div>
        {radio && <Messages events={g.radio.slice(-3).reverse()} locate={locate} />}
      </div>
      <span className="fiction">EGLL &nbsp; / &nbsp; FICTIONAL SIMULATION</span>
      {m === 'Radio' && <RadioLog g={g} locate={locate} />}
      {m === 'Generate' && <Generate g={g} select={select} />}
      {m === 'Pause' && (
        <Panel title="Shift paused" close={() => modal()}>
          <p>
            {g.name} · {clock(now(g))} · {span(g.elapsed)} elapsed
          </p>
          <div className="grid">
            <button className="primary" onClick={() => modal()}>
              <Play /> Return to map
            </button>
            <button onClick={() => modal('Settings')}>
              <Settings /> Settings
            </button>
            <button onClick={() => persist('Game saved.')}>
              <Save /> Save game
            </button>
            <button
              onClick={async () => {
                const name = prompt('New slot name', g.name + ' copy')?.trim()
                if (name) {
                  await save(copy(g, name))
                  notify('Copy saved.')
                }
              }}
            >
              Save a copy
            </button>
            <button onClick={() => modal('Load Game')}>Manage saves</button>
            <button onClick={complete}>End shift</button>
            <button onClick={leave}>
              <LogOut /> Save and exit
            </button>
          </div>
          {g.mode === 'Sandbox' && (
            <details>
              <summary>Sandbox resources</summary>
              <div className="row">
                <Select
                  label="Police resource"
                  value={resource}
                  items={police}
                  set={(s) => resourceType(s as Kind)}
                />
                <button
                  onClick={() => {
                    sandboxAdd(g, resource)
                    change(resource + ' added.')
                  }}
                >
                  Add unit
                </button>
              </div>
              <p>Only uncommitted teams can be removed. Keep at least one team on duty.</p>
              {local.map((u) => (
                <div className="between" key={u.id}>
                  <span>
                    {u.name} · {u.type}
                  </span>
                  <button
                    disabled={local.length <= 1 || !free(u)}
                    onClick={() => {
                      if (confirm('Take ' + u.name + ' off duty?')) {
                        sandboxRemove(g, u)
                        clear()
                        change('Unit removed.')
                      }
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </details>
          )}
          <Toggle
            label="Allow attending units to transport automatically"
            on={g.transportAuto}
            set={(v) => {
              g.transportAuto = v
              if (v) for (const i of active) i.needs = i.needs.filter((n) => n !== 'Transport')
              change()
            }}
          />
          <p>
            Right-click to move or dispatch. Use Settings → Controls for keyboard commands. All locations and
            procedures are fictional.
          </p>
        </Panel>
      )}
    </div>
  )
}
type CallProps = {
  g: Game
  i: Incident
  send: (i: Incident, u: Unit[]) => void
  selected: Unit[]
  quick?: Unit
  assign: (u: Unit) => void
  locate: (e: Game['radio'][number]) => void
}
function Call({ g, i, send, selected, quick, assign, locate }: CallProps) {
  const [kind, K] = useState('Ambulance'),
    [unit, U] = useState('Choose resource')
  const needs = missing(g, i),
    need = missing(g, i, false),
    units = assigned(g, i)
  const options = g.units.filter((u) => !locked(u) && u.task !== i.id)
  function ask(k: Kind) {
    const error = request(g, i, k)
    change(error || k + ' requested.')
  }
  return (
    <>
      <p>
        {i.location} {i.pos.s && ' · ' + floorName(i.pos.s)} · {clock(i.opened)} ·{' '}
        {span((i.done || now(g)) - i.opened)} · <b>{status(g, i)}</b>
      </p>
      <p>
        {i.description} {i.done ? i.outcome : 'Preferred unit · ' + i.preferred}
      </p>
      {!i.done && (
        <>
          <progress max={i.duration} value={i.progress} />
          {i.category === 'Major' && (
            <>
              <h3>Major incident objectives</h3>
              <p>
                {needs.includes('Police') ? '○' : '✓'} Coordinate police teams ·{' '}
                {needs.includes('Ambulance') ? '○' : '✓'} Patient support ·{' '}
                {needs.some((k) => k === 'Fire' || k === 'Operations') ? '○' : '✓'} Agency assistance ·{' '}
                {i.progress >= i.duration ? '✓' : '○'} Recovery
              </p>
            </>
          )}
          <div className="row">
            <small>{needs.length ? 'Required on scene' : 'All requirements met'}</small>
            {needs.map((k, n) => (
              <span className="warning" key={n}>
                {k}
              </span>
            ))}
          </div>
          <div className="row assigned">
            {units.map((u) => (
              <button key={u.id} onClick={() => assign(u)}>
                <Badge u={u} />
                {u.name} ·{' '}
                {u.path.length
                  ? (u.external && u.wait && !u.crossing ? 'Mobilising · ' : 'ETA ') + span(eta(g, u))
                  : u.status}
              </button>
            ))}
          </div>
          <div className="row">
            {selected.length && selected.some((u) => !locked(u) && u.task !== i.id) ? (
              <button
                className="primary"
                onClick={() =>
                  send(
                    i,
                    selected.filter((u) => !locked(u) && u.task !== i.id),
                  )
                }
              >
                <Send />
                Dispatch {selected.length > 1 ? 'selected' : selected[0].name}
              </button>
            ) : need.includes('Police') && quick ? (
              <button className="primary" onClick={() => send(i, [quick])}>
                <Send />
                Dispatch {quick.name}
              </button>
            ) : null}
            {[...new Set(need)]
              .filter((k) => k !== 'Police' || !quick)
              .map((k) => (
                <button key={k} onClick={() => ask(k === 'Police' ? 'Mutual aid' : (k as Kind))}>
                  Request {k === 'Police' ? 'Mutual aid' : k}
                </button>
              ))}
          </div>
          <details>
            <summary>Assign resources and request support</summary>
            <div className="row">
              <Select
                label="Available or reassign"
                value={unit}
                items={['Choose resource', ...options.map((u) => u.name)]}
                set={U}
              />
              <button
                disabled={!options.find((u) => u.name === unit)}
                onClick={() => {
                  send(i, [options.find((u) => u.name === unit)!])
                  U('Choose resource')
                }}
              >
                Dispatch
              </button>
            </div>
            <div className="row">
              <Select
                label="Assistance"
                items={[...services, 'Supervisor', 'Transport', 'Specialist', 'Dog', 'Roads']}
                value={kind}
                set={K}
              />
              <button onClick={() => ask(kind as Kind)}>Request</button>
            </div>
          </details>
        </>
      )}
      <details>
        <summary>Incident timeline · {i.timeline.length}</summary>
        <Messages events={i.timeline} locate={locate} />
      </details>
    </>
  )
}
function Tutor({
  g,
  cam,
  selected,
  complete,
}: {
  g: Game
  cam: typeof overview
  selected: Unit[]
  complete: () => void
}) {
  const i = g.incidents[0],
    j = g.incidents[1]
  const steps = [
    'Drag or zoom the map, then press H for overview.',
    'Select a blue police marker or open Resources (R).',
    'Click Lost property, then Dispatch. Press 3 to run at 5× until resolved.',
    'Select a free unit, choose Move and click a destination.',
    'Open Patrol (P), select an area and assign patrol.',
    'Send police to Passenger dispute. Resume the clock and wait for the update.',
    'Select the call, request Security and resume until resolved.',
    'Complete the shift and review your results.',
  ]
  const explored = useRef(false)
  if (cam !== overview) explored.current = true
  const ready = [
    explored.current,
    selected.length > 0,
    i.done > 0,
    g.radio.some((e) => e.group === 'Order' && e.text.includes('Proceed to')),
    g.radio.some((e) => e.text.startsWith('Patrolling ')),
    j && !j.develop,
    j?.done,
    true,
  ]
  const step = g.step
  function next() {
    if (step === 4 && !j) {
      const x = report(g, 'Passenger dispute', 'T2 forecourt', 2, true)
      x.develop = 'Security'
    }
    if (step === 7) return complete()
    g.step++
    change()
  }
  return (
    <section className="float tutorial">
      <div className="between">
        <b>Tutorial · {step + 1}/8</b>
        <button
          className="icon"
          title="Dismiss tutorial"
          onClick={() => {
            g.step = 8
            change()
          }}
        >
          <X />
        </button>
      </div>
      <p>{steps[step]}</p>
      <div className="row">
        <button disabled={!ready[step]} className="primary" onClick={next}>
          {step === 7 ? 'Finish' : 'Next'}
        </button>
        {step < 7 && <button onClick={next}>Skip step</button>}
        <button onClick={leave}>Exit tutorial</button>
      </div>
    </section>
  )
}
