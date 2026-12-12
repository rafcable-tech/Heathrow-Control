import { useState } from 'react'
import { ArrowLeft, ChevronRight, Play, Plus, Trash2, Trophy, Save, Shuffle } from 'lucide-react'
import {
  type Game,
  type Report,
  type Team,
  clock,
  dateText,
  money,
  police,
  roles,
  types,
  categories,
  span,
} from './model'
import { change, leave, persist, notify, refresh } from './store'
import {
  buy,
  costs,
  levels,
  recruitCost,
  autoRoster,
  invalid,
  setup,
  team,
  shifts,
  unlock,
  minimum,
} from './career'
import { zones } from './geography'
import { Tabs, Panel, Select, Toggle, Difficulty } from './ui'
import { begin, debrief, extend, finish, nextShift } from './engine'
import { demand } from './incidents'
function Summary({ items }: { items: (string | number)[][] }) {
  return (
    <div className="summary">
      {items.map(([k, v]) => (
        <div key={k}>
          <small>{k}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  )
}
export function Briefing({ g }: { g: Game }) {
  const sandbox = g.mode === 'Sandbox',
    first = sandbox ? 'Configuration' : 'Briefing'
  const [tab, setTab] = useState(first)
  const earliest = g.earliest ?? 21600,
    extra = g.extra ?? 2
  function launch(quick: boolean) {
    if (sandbox && !g.officers.length) setup(g, extra)
    if (quick) autoRoster(g)
    const err = begin(g)
    if (err) {
      notify(err)
      setTab('Deployment')
    } else persist()
    refresh()
  }
  function select(t: string) {
    setTab(t)
    change()
  }
  const crew = g.capacity.reduce((n, x, j) => n + minimum(police[j]) * x, 0)
  return (
    <div className="management">
      <div className="desk">
        <header>
          <button className="icon" onClick={leave} title="Save and return to main menu">
            <ArrowLeft />
          </button>
          <img src="/crest.svg" />
          <h2>
            {sandbox ? 'New Sandbox' : 'Career'} <span>/ {g.shift} shift</span>
          </h2>
          <button onClick={() => persist('Game saved.')}>
            <Save /> Save
          </button>
        </header>
        <div className="content">
          <Tabs
            items={
              sandbox
                ? [first, 'Deployment', 'Difficulty', 'History']
                : [first, 'Deployment', 'Department', 'Personnel', 'History', 'Difficulty']
            }
            value={tab}
            set={select}
          />
          {tab === first && !sandbox && (
            <>
              <div className="intro">
                <small>
                  SHIFT {String(g.history.length + 1).padStart(2, '0')} &nbsp; / &nbsp; LONDON HEATHROW
                </small>
                <h2>Shift briefing</h2>
                <p>
                  {g.shift === 'Morning'
                    ? 'Expect busy departures and early arrivals. Keep a team free for passenger assistance.'
                    : g.shift === 'Night'
                      ? 'Overnight demand typically falls. Use the quieter hours for patrols.'
                      : 'Expect a rise in passenger numbers around the evening peak.'}
                </p>
              </div>
              <Summary
                items={[
                  ['Forecast', demand(g)],
                  ['Weather', g.config.weather],
                  ['Police units', g.roster.length],
                  ['Officers', g.officers.length],
                  ['Funding', money(g.funds)],
                ]}
              />
              <h3>Operational calendar</h3>
              <div className="row">
                <Select
                  label="Shift date"
                  items={Array.from({ length: 14 }, (_, j) => dateText(Math.floor(earliest / 86400) + j))}
                  value={dateText(g.date)}
                  set={(v) => {
                    g.date =
                      Math.floor(earliest / 86400) +
                      Array.from({ length: 14 }, (_, j) =>
                        dateText(Math.floor(earliest / 86400) + j),
                      ).indexOf(v)
                    if (g.date * 86400 + g.start < earliest) {
                      g.start = earliest % 86400
                      g.shift = shifts[(g.start - 21600) / 28800]
                    }
                    change()
                  }}
                />
                {shifts.map((s, j) => (
                  <button
                    key={s}
                    disabled={g.date * 86400 + 21600 + j * 28800 < earliest}
                    className={g.shift === s ? 'active' : ''}
                    onClick={() => {
                      g.shift = s
                      g.start = 21600 + j * 28800
                      change()
                    }}
                  >
                    {s} · {clock(21600 + j * 28800)}–{clock(50400 + j * 28800)}
                  </button>
                ))}
              </div>
              <h3>Deployment</h3>
              <div className="row">
                {g.roster.map((t, j) => (
                  <button key={j} onClick={() => select('Deployment')}>
                    {t.name} · {t.type}
                  </button>
                ))}
              </div>
              <p>
                Begin with the current roster or use Quick Deploy to rebuild it automatically. Unplayed dates
                are skipped.
              </p>
            </>
          )}
          {tab === first && sandbox && (
            <>
              <h3>Police resources</h3>
              <div className="grid">
                {[...police, 'Spare officers'].map((k, j) => (
                  <label className="field" key={k}>
                    {k}
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={j === 7 ? extra : g.capacity[j]}
                      onChange={(e) => {
                        const v = Math.min(50, Math.max(0, Math.floor(+e.target.value)))
                        if (j === 7) g.extra = v
                        else g.capacity[j] = v
                        setup(g, j === 7 ? v : extra)
                        change()
                      }}
                    />
                  </label>
                ))}
              </div>
              <p>{crew + extra} officers · Changing numbers regenerates the sandbox roster.</p>
              <h3>Conditions</h3>
              <div className="grid">
                <label className="field">
                  Start time
                  <input
                    type="time"
                    value={clock(g.start)}
                    onChange={(e) => {
                      if (e.target.value) {
                        g.start = e.target.valueAsNumber / 1000
                        change()
                      }
                    }}
                  />
                </label>
                <label className="field">
                  Hours (0 for endless)
                  <input
                    type="number"
                    step=".25"
                    min="0"
                    max="48"
                    value={g.length / 3600}
                    onChange={(e) => {
                      g.length = Math.round(Math.min(48, Math.max(0, +e.target.value)) * 3600)
                      change()
                    }}
                  />
                </label>
                <Select
                  label="Weather"
                  items={['Clear', 'Overcast', 'Rain', 'Storm', 'Fog']}
                  value={g.config.weather}
                  set={(s) => {
                    g.config.weather = s
                    change()
                  }}
                />
                <Select
                  label="Demand"
                  items={['Automatic', 'Quiet', 'Normal', 'Busy', 'Very busy', 'Disrupted']}
                  value={g.config.demand}
                  set={(s) => {
                    g.config.demand = s
                    change()
                  }}
                />
              </div>
              <Toggle
                label="Automatic escalation"
                on={!!g.config.escalation}
                set={(v) => {
                  g.config.escalation = v ? 0.4 : 0
                  change()
                }}
              />
              <button onClick={() => select('Difficulty')}>
                Incident mix and supporting services <ChevronRight />
              </button>
            </>
          )}
          {tab === 'Difficulty' && (
            <Difficulty
              c={g.config}
              set={(c) => {
                g.config = c
                change()
              }}
            />
          )}
          {tab === 'Deployment' && <Deployment g={g} />}
          {tab === 'Department' && <Department g={g} />}
          {tab === 'Personnel' && <Personnel g={g} />}
          {tab === 'History' && <History g={g} />}
        </div>
        <footer>
          {!sandbox && (
            <span>
              Level {g.level} · {g.xp} XP
            </span>
          )}
          <button onClick={() => launch(true)}>
            <Shuffle /> Quick Deploy
          </button>
          <button className="primary" onClick={() => launch(false)}>
            <Play /> Begin Shift
          </button>
        </footer>
      </div>
    </div>
  )
}
function Deployment({ g }: { g: Game }) {
  const [type, choose] = useState('Response')
  const names = Object.keys(g.presets),
    i = types.findIndex((x) => x === type)
  return (
    <>
      <div className="between">
        <h3>Police roster</h3>
        <div className="row">
          <button
            onClick={() => {
              autoRoster(g)
              change()
            }}
          >
            Auto roster
          </button>
          <button
            onClick={() => {
              const name = prompt('Name this roster')?.trim()
              if (name && (!Object.hasOwn(g.presets, name) || confirm('Replace preset?'))) {
                g.presets = { ...g.presets, [name]: structuredClone(g.roster) }
                change('Preset saved.')
              }
            }}
          >
            Save preset
          </button>
          {names.map((n) => (
            <button
              key={n}
              onClick={() => {
                const roster = structuredClone(g.presets[n])
                const e = invalid({ ...g, roster })
                if (e) return notify(e)
                g.roster = roster
                change()
              }}
            >
              Load {n}
            </button>
          ))}
        </div>
      </div>
      {g.roster.map((t, j) => (
        <article key={j}>
          <div className="row">
            <label className="field">
              Callsign
              <input
                maxLength={18}
                value={t.name}
                onChange={(e) => {
                  t.name = e.target.value
                  change()
                }}
              />
            </label>
            <Select
              label="Type"
              value={t.type}
              items={police}
              set={(s) => {
                t.type = s as Team['type']
                change()
              }}
            />
            <Select
              label="Initial patrol"
              value={t.zone || 'Stand by'}
              items={['Stand by', ...Object.keys(zones), ...Object.keys(g.routes)]}
              set={(s) => {
                t.zone = s === 'Stand by' ? '' : s
                change()
              }}
            />
            <button
              title="Remove unit"
              onClick={() => {
                g.roster.splice(j, 1)
                change()
              }}
            >
              <Trash2 />
            </button>
          </div>
          <p>
            {roles[types.indexOf(t.type)]} · Minimum crew {minimum(t.type)}
          </p>
          <div className="row">
            {Array.from({ length: Math.min(4, t.crew.length + 1) }, (_, n) => (
              <select
                key={n}
                aria-label={t.name + ' seat ' + (n + 1)}
                value={t.crew[n] || 0}
                onChange={(e) => {
                  if (+e.target.value) t.crew[n] = +e.target.value
                  else t.crew.splice(n, 1)
                  change()
                }}
              >
                <option value={0}>{t.crew[n] ? 'Remove' : 'Add officer'}</option>
                {g.officers.map((o) => (
                  <option
                    key={o.id}
                    value={o.id}
                    disabled={t.crew[n] !== o.id && g.roster.some((x) => x.crew.includes(o.id))}
                  >
                    {o.name} · {o.quals.filter((q) => q !== 'First aid').at(-1)}
                  </option>
                ))}
              </select>
            ))}
          </div>
        </article>
      ))}
      <div className="row">
        <Select label="New resource" items={police} value={type} set={choose} />
        <button
          onClick={() => {
            if (g.capacity[i] <= g.roster.filter((t) => t.type === type).length)
              return notify('No spare capacity for this type.')
            g.roster.push(team(g, i))
            change()
          }}
        >
          <Plus /> Add unit
        </button>
      </div>
      {invalid(g) && <p className="warning">{invalid(g)}</p>}
    </>
  )
}
function Department({ g }: { g: Game }) {
  return (
    <>
      <Summary
        items={[
          ['Level', g.level],
          ['Experience', g.xp + ' / ' + (levels[g.level] || 'Max')],
          ['Funding', money(g.funds)],
          ['Officers', g.officers.length],
        ]}
      />
      <progress
        value={g.xp - levels[g.level - 1]}
        max={(levels[g.level] || g.xp + 1) - levels[g.level - 1]}
      />
      <p>Capacity adds a slot. Recruit a qualified lead and enough partners to crew each new unit.</p>
      {police.map((k, i) => (
        <article key={k} className="between">
          <strong>
            {k} · {g.capacity[i]} slots
          </strong>
          {g.level < unlock[i] ? (
            <small>Unlocks at level {unlock[i]}</small>
          ) : (
            <div className="row">
              <button
                disabled={g.funds < costs[i]}
                onClick={() => {
                  if (buy(g, i)) change(k + ' capacity added.')
                }}
              >
                Add capacity · {money(costs[i])}
              </button>
              <button
                disabled={g.funds < recruitCost}
                onClick={() => {
                  if (buy(g, i, true)) change(g.officers.at(-1)!.name + ' recruited.')
                }}
              >
                Recruit · {money(recruitCost)}
              </button>
            </div>
          )}
        </article>
      ))}
      <Awards g={g} />
    </>
  )
}
function Personnel({ g }: { g: Game }) {
  const [query, set] = useState('')
  return (
    <>
      <input
        type="search"
        placeholder="Search name, rank, qualification, callsign or service record"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      {g.officers.map((o) => {
        const name = g.roster.find((t) => t.crew.includes(o.id))?.name || 'Unassigned'
        if (!JSON.stringify([o, name]).toLowerCase().includes(query.toLowerCase())) return null
        return (
          <details key={o.id}>
            <summary>
              {o.name} · {o.rank} · {name}
            </summary>
            <p>
              #{o.id} · {o.quals.join(' · ')} · {o.kit}
            </p>
            <p>
              Crew ·{' '}
              {g.roster
                .find((t) => t.crew.includes(o.id))
                ?.crew.map((id) => g.officers[id - 1]?.name || 'Unassigned')
                .join(', ') || 'Unassigned'}
            </p>
            <Summary
              items={[
                ['Attended', o.attended],
                ['Resolved', o.success],
                ['Arrests', o.arrests],
                ['Commendations', o.commendations],
              ]}
            />
            {o.record
              .slice()
              .reverse()
              .map((r, j) => (
                <p key={j}>{r}</p>
              ))}
          </details>
        )
      })}
    </>
  )
}
function Awards({ g }: { g: Game }) {
  return (
    <>
      <h3>Achievements</h3>
      <div className="row">
        {g.awards.length
          ? g.awards.map((a) => (
              <b key={a}>
                <Trophy /> {a}
              </b>
            ))
          : 'Complete a shift to earn your first award.'}
      </div>
    </>
  )
}
export function History({ g }: { g: Game }) {
  return (
    <>
      <Summary
        items={[
          ['Shifts', g.history.length],
          ['Resolved', g.history.reduce((a, r) => a + r.resolved, 0)],
          ['Experience', g.xp],
          ['Officers', g.officers.length],
        ]}
      />
      <Awards g={g} />
      <h3>Previous shifts</h3>
      {g.history.length === 0 && <p>Results will appear after handover.</p>}
      {g.history
        .slice()
        .reverse()
        .map((r, j) => (
          <details key={j}>
            <summary>
              {dateText(r.date)} · {r.shift} · {r.score}%
            </summary>
            <Results r={r} />
          </details>
        ))}
    </>
  )
}
function Results({ r }: { r: Report }) {
  return (
    <>
      <Summary
        items={[
          ['Performance', r.score + '%'],
          ['Reported', r.count],
          ['Resolved', r.resolved],
          ['Handed over', r.handover],
          ['On time', r.timely],
          ['Mean response', span(r.average)],
          ['Utilisation', r.busy + '%'],
          ['Requests', r.requests],
          ['Public help', r.help],
          ['Major', r.major],
          ['Officers', r.staff],
          ['Capacity', r.capacity],
          ['XP', '+' + r.xp],
          ['Funding', money(r.funding)],
        ]}
      />
      <h3>Average response by priority</h3>
      <div className="row">
        {r.grades.map((n, j) => (
          <span key={j}>
            G{j + 1} · {n ? span(n) : '—'}
          </span>
        ))}
      </div>
      <h3>Resolved by category</h3>
      {categories.map((s, i) => (
        <div className="bar" key={s}>
          {s}
          <progress value={r.breakdown[i]} max={Math.max(...r.breakdown, 1)} />
          {r.breakdown[i]}
        </div>
      ))}
      <p>Fictional game measures only. Timely, proportionate assistance and patrols improve performance.</p>
    </>
  )
}
export function Debrief({ g }: { g: Game }) {
  const review = g.phase === 'Review'
  return (
    <Panel
      title={review ? 'Shift debrief' : 'Shift handover'}
      wide
      foot={
        review ? (
          <>
            <button onClick={leave}>Main menu</button>
            {g.mode !== 'Tutorial' && (
              <button
                className="primary"
                onClick={() => {
                  nextShift(g)
                  change()
                  persist()
                }}
              >
                Next shift <ChevronRight />
              </button>
            )}
          </>
        ) : (
          <>
            <button
              onClick={() => {
                extend(g)
                change()
              }}
            >
              Extend 1 hour
            </button>
            <button
              className="primary"
              onClick={() => {
                finish(g)
                change()
                persist()
              }}
            >
              Complete shift
            </button>
          </>
        )
      }
    >
      {!review && (
        <p>
          Outstanding calls and follow-up work will pass to the next team. Extend to continue handling them
          yourself.
        </p>
      )}
      <Results r={review ? g.history.at(-1)! : debrief(g)} />
      {review && <Awards g={g} />}
    </Panel>
  )
}
