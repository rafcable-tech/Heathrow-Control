import { useState, type ReactNode } from 'react'
import { AlertTriangle, ChevronDown, ChevronUp, Filter, Users } from 'lucide-react'
import { type Game, type Incident, type Unit, now, clock, ref, types, categories, free } from './model'
import { where, places, floorName } from './geography'
import { assigned, status, report, templates } from './incidents'
import { Badge } from './Map'
import { Select, Panel, Toggle } from './ui'
import { change, modal } from './store'
export function Fold({
  name,
  open,
  set,
  icon,
  children,
  extra,
}: {
  name: string
  open: boolean
  set: (v: boolean) => void
  icon: ReactNode
  children: ReactNode
  extra?: ReactNode
}) {
  return (
    <section className="float fold">
      <div className="foldtop">
        <button onClick={() => set(!open)}>
          {icon}
          {name}
          {open ? <ChevronUp /> : <ChevronDown />}
        </button>
        {extra}
      </div>
      {open && children}
    </section>
  )
}
export function List({
  g,
  open,
  set,
  select,
  task,
  active,
}: {
  g: Game
  open: boolean
  set: (v: boolean) => void
  select: (i: Incident) => void
  task: number
  active: Incident[]
}) {
  const [filter, toggle] = useState(false),
    [grade, G] = useState('All grades'),
    [cat, C] = useState('All categories'),
    [place, P] = useState(''),
    [phase, S] = useState('Any status'),
    [assignedTo, A] = useState('All calls')
  const items = active.filter(
    (i) =>
      (grade === 'All grades' || grade === 'Grade ' + i.grade) &&
      (cat === 'All categories' || cat === i.category) &&
      i.location.toLowerCase().includes(place.toLowerCase()) &&
      (phase === 'Any status' || phase === status(g, i)) &&
      (assignedTo === 'All calls' || (assignedTo === 'Assigned') === !!assigned(g, i).length),
  )
  return (
    <Fold
      name={'Incidents · ' + active.length}
      open={open}
      set={set}
      icon={<AlertTriangle />}
      extra={
        <button
          className={filter ? 'active' : ''}
          title="Filter incidents"
          onClick={() => {
            toggle(!filter)
            set(true)
          }}
        >
          <Filter />
        </button>
      }
    >
      {filter && (
        <div className="filters">
          <Select
            label="Priority"
            value={grade}
            items={['All grades', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4']}
            set={G}
          />
          <Select label="Category" value={cat} items={['All categories', ...categories]} set={C} />
          <Select
            label="Status"
            value={phase}
            items={['Any status', 'Unassigned', 'Responding', 'Resolving', 'Awaiting assistance']}
            set={S}
          />
          <Select
            label="Allocation"
            value={assignedTo}
            items={['All calls', 'Assigned', 'Unassigned']}
            set={A}
          />
          <input placeholder="Location" value={place} onChange={(e) => P(e.target.value)} />
          <button
            onClick={() => {
              P('')
              G('All grades')
              C('All categories')
              S('Any status')
              A('All calls')
            }}
          >
            Reset
          </button>
        </div>
      )}
      <div className="scroll">
        {items.map((i) => (
          <button className={'entry ' + (task === i.id ? 'active' : '')} key={i.id} onClick={() => select(i)}>
            <span className={'grade grade' + i.grade}>G{i.grade}</span>
            <div>
              <strong>{i.title}</strong>
              <p>{i.location}</p>
              <small>
                {status(g, i)} ·{' '}
                {assigned(g, i)
                  .map((u) => u.name)
                  .join(', ') || '0 units'}
              </small>
            </div>
            <time>{Math.floor((now(g) - i.opened) / 60)}m</time>
          </button>
        ))}
        {!items.length && (
          <p className="empty">{active.length ? 'No matching reports.' : 'No active incidents'}</p>
        )}
      </div>
    </Fold>
  )
}
export function Roster({
  g,
  open,
  set,
  selected,
  pick,
}: {
  g: Game
  open: boolean
  set: (v: boolean) => void
  selected: number[]
  pick: (u: Unit, m: boolean) => void
}) {
  const [kind, K] = useState('All types'),
    [avail, A] = useState('All units'),
    [sort, S] = useState('Callsign'),
    [filter, toggle] = useState(false)
  const units = g.units
    .filter(
      (u) =>
        u.status !== 'Unavailable' &&
        (kind === 'All types' || kind === u.type) &&
        (avail === 'All units' || free(u) === (avail === 'Available')),
    )
    .sort((a, b) =>
      sort === 'Type'
        ? a.type.localeCompare(b.type)
        : sort === 'Status'
          ? a.status.localeCompare(b.status)
          : a.name.localeCompare(b.name),
    )
  return (
    <Fold
      name="Resources"
      icon={<Users />}
      open={open}
      set={set}
      extra={
        <button
          title="Filter resources"
          onClick={() => {
            toggle(!filter)
            set(true)
          }}
        >
          <Filter />
        </button>
      }
    >
      {filter && (
        <div className="filters">
          <Select label="Resource" items={['All types', ...types]} value={kind} set={K} />
          <Select label="Availability" items={['All units', 'Available', 'Busy']} value={avail} set={A} />
          <Select label="Sort by" items={['Callsign', 'Status', 'Type']} value={sort} set={S} />
        </div>
      )}
      <div className="scroll">
        {units.map((u) => (
          <button
            key={u.id}
            className={'entry ' + (selected.includes(u.id) ? 'active' : '')}
            onClick={(e) => pick(u, e.shiftKey)}
          >
            <Badge u={u} />
            <div>
              <strong>{u.name}</strong> · {u.type} {u.crew.length ? '(' + u.crew.length + ')' : ''}
              <p>
                {where(u.pos)} {u.pos.s && floorName(u.pos.s)}
              </p>
              <small className={u.status.split(' ')[0]}>
                {u.status} {u.task ? ref(u.task) : ''}
              </small>
            </div>
          </button>
        ))}
        {!units.length && <p className="empty">No matching resources.</p>}
      </div>
    </Fold>
  )
}
type Event = Game['radio'][number]
export function Messages({ events, locate }: { events: Event[]; locate: (e: Event) => void }) {
  return (
    <div className="messages">
      {events.map((e, j) => (
        <button key={j} className={e.group} disabled={!e.task && !e.uid} onClick={() => locate(e)}>
          <time>{clock(e.time)}</time>
          <b>{e.from}</b>
          <span>{e.text}</span>
        </button>
      ))}
    </div>
  )
}
export function RadioLog({ g, locate }: { g: Game; locate: (e: Event) => void }) {
  const [query, Q] = useState(''),
    [group, G] = useState('All messages'),
    [page, P] = useState(0)
  const events = g.radio
    .filter(
      (e) =>
        (group === 'All messages' || e.group === group) &&
        (e.from + ' ' + e.text).toLowerCase().includes(query.toLowerCase()),
    )
    .reverse()
  return (
    <Panel
      title="Radio log"
      close={() => modal()}
      foot={
        <>
          <button disabled={!page} onClick={() => P(page - 1)}>
            Newer
          </button>
          <span>
            {page + 1} / {Math.ceil(events.length / 50) || 1}
          </span>
          <button disabled={(page + 1) * 50 >= events.length} onClick={() => P(page + 1)}>
            Older
          </button>
        </>
      }
    >
      <div className="row">
        <Select
          label="Channel"
          items={['All messages', 'Routine', 'Order', 'Incident', 'Urgent', 'Support']}
          value={group}
          set={(v) => {
            G(v)
            P(0)
          }}
        />
        <input
          placeholder="Search radio"
          value={query}
          onChange={(e) => {
            Q(e.target.value)
            P(0)
          }}
        />
      </div>
      <Messages events={events.slice(page * 50, page * 50 + 50)} locate={locate} />
      {!events.length && <p>No messages match this search.</p>}
    </Panel>
  )
}
export function Generate({ g, select }: { g: Game; select: (i: Incident) => void }) {
  const [title, T] = useState(templates[0].title),
    [grade, G] = useState('Template grade'),
    [place, P] = useState('T2 forecourt'),
    [more, A] = useState(false)
  return (
    <Panel
      title="Generate incident"
      close={() => modal()}
      foot={
        <button
          className="primary"
          onClick={() => {
            const i = report(g, title, place, +grade || undefined, more)
            modal()
            select(i)
            change('Report created.')
          }}
        >
          Generate
        </button>
      }
    >
      <div className="grid">
        <Select label="Incident template" value={title} items={templates.map((t) => t.title)} set={T} />
        <Select label="Grade" value={grade} items={['Template grade', '1', '2', '3', '4']} set={G} />
        <Select label="Location" value={place} items={Object.keys(places)} set={P} />
        <Toggle label="Develop after arrival" on={more} set={A} />
      </div>
      <p>Base requirements always apply. Developing incidents add another request after arrival.</p>
    </Panel>
  )
}
