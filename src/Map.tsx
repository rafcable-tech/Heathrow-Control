import { memo, useRef, useState, useLayoutEffect, type PointerEvent, type MouseEvent } from 'react'
import {
  type LucideIcon,
  CarFront,
  Footprints,
  ShieldCheck,
  Dog,
  Truck,
  BusFront,
  ChevronsUp,
  Ambulance,
  Flame,
  Shield,
  BookOpenCheck,
  HardHat,
  Car,
  Check,
  Plane,
  Plus,
  Minus,
  Maximize,
  Layers,
  Search,
  House,
} from 'lucide-react'
import {
  type Point,
  point,
  places,
  terminals,
  hall,
  roads,
  gates,
  floorName,
  outside,
  zones,
} from './geography'
import { type Unit, type Game, type Incident, types, ref, isPolice } from './model'
import { type Pref } from './save'
import { prefs } from './store'
import { Toggle } from './ui'
export const icons: LucideIcon[] = [
  CarFront,
  Footprints,
  ShieldCheck,
  Dog,
  Car,
  Truck,
  ChevronsUp,
  Ambulance,
  Flame,
  Shield,
  BookOpenCheck,
  HardHat,
  BusFront,
]
export const colours = [
  '#38beff',
  '#73d7ff',
  '#968aff',
  '#69d8f7',
  '#40abff',
  '#78b3ff',
  '#b0a0ff',
  '#45e0b0',
  '#ff795c',
  '#f2bb5e',
  '#d8aaff',
  '#ffc585',
  '#8cb2fc',
]
export const shade = (u: Unit) => colours[types.indexOf(u.type)]
export function Badge({ u }: { u: Unit }) {
  const Icon = icons[types.indexOf(u.type)]
  return <Icon style={{ color: shade(u) }} />
}
const str = (path: Point[]) => path.map((p) => p.x + ',' + p.y).join(' ')
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const Runway = ({ y, start, end }: { y: number; start: string; end: string }) => (
  <g transform={'translate(0 ' + y + ')'}>
    <rect x="226" y="-61" width="1148" height="122" rx="35" fill="#163540" />
    {[-1, 1].map((k) => (
      <g key={k} transform={'scale(1 ' + k + ')'} fill="none" stroke="#385269" strokeWidth={10}>
        <path d="M250 0 Q250 46 290 46H1310Q1350 46 1350 0" />
        {range(9).map((n) => (
          <path key={n} d={'M' + (350 + n * 115) + ' 0l28 46v36'} />
        ))}
      </g>
    ))}
    <rect x="238" width="1124" y="-19" height="38" fill="#2b4057" stroke="#6e8ba1" />
    <path d="M320 0H1280" stroke="#a7becf" strokeDasharray="19 14" strokeWidth="2" />
    {[0, 1].map((j) => (
      <g key={j} transform={j ? 'translate(1600) scale(-1 1)' : ''}>
        {range(8).map((n) => (
          <rect key={n} x="249" y={n * 4 - 15} width="16" height="2" fill="#aac4d7" />
        ))}
        {[320, 394, 470].map((x) => (
          <path key={x} stroke="#7792a8" strokeWidth="4" d={'M' + x + ' -10h28m-28 20h28'} />
        ))}
      </g>
    ))}
    <text x="292" y="5">
      {start}
    </text>
    <text x="1310" y="5">
      {end}
    </text>
    {[-21, 21].map((y) => (
      <path key={y} d={'M239 ' + y + 'h1120'} stroke="#78eeef" strokeWidth="2" strokeDasharray="2 15" />
    ))}
  </g>
)
const Exterior = memo(function Exterior() {
  return (
    <>
      <defs>
        <pattern
          id="town"
          width="162"
          height="100"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-15)"
        >
          <rect width="162" height="100" fill="#112638" />
          <path
            d="M0 0h162v100H0zM0 50h162M54 0v100M108 0v100"
            stroke="#233e55"
            strokeWidth="4"
            fill="none"
          />
          {range(20).map((i) => (
            <rect
              key={i}
              x={6 + (i % 10) * 15 + (i % 3)}
              y={i > 9 ? 58 : 8}
              width={7 + (i % 5)}
              height={16 + ((i * 7) % 23)}
              fill={i % 3 ? '#192f44' : '#1e374c'}
            />
          ))}
        </pattern>
        <pattern id="parking" width="46" height="8" patternUnits="userSpaceOnUse">
          <path stroke="#33516b" d="M4 1h30M19 0v8" />
        </pattern>
        <pattern id="fine" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 40V0H40" fill="none" stroke="#3e6c8c" strokeWidth=".6" opacity=".42" />
        </pattern>
      </defs>
      <rect x="-1200" y="-800" width="4000" height="2600" fill="url(#town)" />
      <path
        d="M-300 220Q300 180 110 480T120 940Q320 850 370 910T960 1100L-300 1300Z"
        fill="#0c354e"
        stroke="#22526a"
        strokeWidth="7"
      />
      <path
        d="M-100 85L370 45L530 85L1270 57L1600 220M80 -100L72 320L25 415L38 720L175 905L480 930L860 880L1310 900Q1540 860 1560 425V-20M805 -200V200"
        stroke="#36516b"
        strokeWidth="13"
        fill="none"
      />
      <path
        d="M135 606L170 365L127 208L202 106H1390L1470 310V595L1370 744L1215 807L850 839L484 807L225 806L100 703Z"
        fill="#122f37"
        stroke="#347677"
        strokeWidth="3"
      />
      <path d="M209 312H1390V622H238Z" fill="#192f43" />
      {[250, 400, 540, 640, 960, 1120, 1240, 1320].map((x, i) => (
        <g key={x}>
          <rect
            x={x - 33}
            y={356 + (i % 3) * 15}
            width={66}
            height={221 - (i % 2) * 40}
            rx="7"
            fill="#233c53"
          />
          <rect
            x={x - 31}
            y={361 + (i % 3) * 15}
            width="62"
            height={212 - (i % 2) * 40}
            fill="url(#parking)"
          />
        </g>
      ))}
      {[0, 1].map((i) => (
        <Runway key={i} y={i ? 700 : 233} start={i ? '09R' : '09L'} end={i ? '27L' : '27R'} />
      ))}
      {roads
        .filter((r) => !r[0].s)
        .map((r, i) => (
          <polyline
            key={i}
            points={str(r)}
            fill="none"
            stroke="#385776"
            strokeWidth="11"
            strokeLinejoin="round"
          />
        ))}
      {roads
        .filter((r) => !r[0].s)
        .map((r, i) => (
          <polyline
            key={i}
            points={str(r)}
            fill="none"
            stroke="#7190aa"
            opacity=".66"
            strokeDasharray="7 6"
            strokeWidth="1"
          />
        ))}
      {range(36).map((i) => (
        <rect
          key={i}
          x={285 + (i % 18) * 59}
          y={i < 18 ? 152 : 762}
          width={23 + (i % 5) * 6}
          height={12 + (i % 4) * 5}
          fill="#254159"
          stroke="#365571"
        />
      ))}
      {[320, 490, 600, 704, 915, 1030, 1200, 1060].map((x, j) => {
        const y = j === 7 ? 815 : 477,
          large = [0, 3, 4, 7].includes(j)
        return (
          <g key={j} transform={'translate(' + x + ' ' + y + ') ' + (j === 7 ? 'rotate(90) scale(.77)' : '')}>
            <rect x="-43" y="-108" width="86" height="216" rx="12" fill="#30475c" stroke="#56748b" />
            <path
              d="M-17 -100H17V-74H10V78H17V100H-17V78H-10V-74H-17Z"
              stroke="#85a9c5"
              strokeWidth="2"
              fill={large ? '#527995' : '#425e77'}
            />
            {range(6).map((n) => (
              <g key={n} transform={'translate(0 ' + (n * 31 - 78) + ')'}>
                {[-1, 1].map((k) => (
                  <g key={k} transform={'scale(' + k + ' 1)'}>
                    <path stroke="#99b8ce" strokeWidth="5" d="M10 0h10" />
                    {(n + j + k) % 4 !== 0 && (
                      <Plane
                        x="20"
                        y="-10"
                        width="22"
                        height="22"
                        fill="#a5b9c9"
                        stroke="#a5b9c9"
                        strokeWidth="1"
                        transform="rotate(-135 31 1)"
                      />
                    )}
                  </g>
                ))}
              </g>
            ))}
            {large && (
              <rect
                x="-27"
                y="-43"
                width="54"
                height="86"
                rx="5"
                fill="#416680"
                stroke="#96bdda"
                strokeWidth="2"
              />
            )}
          </g>
        )
      })}
      <rect width="2400" x="-400" y="-300" height="1550" fill="url(#fine)" />
    </>
  )
})
function Interior({ s }: { s: string }) {
  const xs = hall(s),
    left = xs[0] - 152
  return (
    <>
      <rect x="-800" y="-500" width="3200" height="1950" fill="#0b1d31" />
      <rect
        x={left}
        y="145"
        width={1600 - left * 2}
        height="660"
        rx="42"
        fill="#1b3952"
        stroke="#7398b4"
        strokeWidth="6"
      />
      {xs.map((x, j) => (
        <g key={j}>
          {[295, 660].map((y, n) => (
            <g key={y} transform={'translate(' + x + ' ' + y + ')'}>
              <rect
                x="-132"
                y="-127"
                width="264"
                height="254"
                rx={n ? 24 : 8}
                fill="#264a66"
                stroke="#5f8ca8"
                strokeWidth="4"
              />
              {range(6).map((k) => (
                <rect
                  key={k}
                  x={(k % 3) * 78 - 108}
                  y={k < 3 ? -102 : 65}
                  rx={j === 0 ? 15 : 3}
                  width="58"
                  height="38"
                  fill="#375c74"
                  stroke="#7c9bad"
                />
              ))}
            </g>
          ))}
        </g>
      ))}
      {roads
        .filter((r) => r[0].s === s)
        .map((r, j) => (
          <polyline
            key={j}
            points={str(r)}
            fill="none"
            stroke="#517b98"
            strokeDasharray="8 10"
            strokeWidth="3"
          />
        ))}
      <text x="800" y="104" fontSize="34">
        {floorName(s)} · FICTIONAL FLOOR PLAN
      </text>
      <text x="800" y="467">
        ↕ Lifts
      </text>
      <text x="800" y="851">
        {s.endsWith('G') ? '↓ Forecourt' : '↓ Lifts to ground floor'}
      </text>
    </>
  )
}
const Base = memo(function Base({ s, labels }: { s: string; labels: boolean }) {
  return (
    <svg
      className="base"
      viewBox="0 0 1600 950"
      textAnchor="middle"
      fill="#c0d6e9"
      fontFamily="IBM Plex Mono"
      fontSize="15"
    >
      {s ? <Interior s={s} /> : <Exterior />}
      {labels &&
        Object.entries(places)
          .filter(([, p]) => p.s === s)
          .map(([k, p]) => (
            <text
              key={k}
              x={p.x}
              y={p.y + (s ? -24 : k.includes('forecourt') ? 52 : -18)}
              stroke="#102134"
              strokeWidth={5}
              paintOrder="stroke"
              fontSize={s ? 23 : 16}
            >
              {k.split(' · ').at(-1)}
            </text>
          ))}
    </svg>
  )
})
export type Camera = { pos: Point; z: number }
export const overview = { pos: point(800, 475), z: 1 }
type Props = {
  g: Game
  p: Pref
  cam: Camera
  set: (cam: Camera) => void
  selected: number[]
  task: number
  draft: Point[]
  pickUnit: (u: Unit, multi: boolean) => void
  pickCall: (i: Incident, right: boolean) => void
  tap: (p: Point, right: boolean) => void
  ordering: boolean
}
export function AirportMap({
  g,
  p,
  cam,
  set,
  selected,
  task,
  draft,
  pickUnit,
  pickCall,
  tap,
  ordering,
}: Props) {
  const el = useRef<HTMLDivElement>(null),
    drag = useRef<{ x: number; y: number; pos: Point; moved: boolean } | null>(null)
  const [size, resize] = useState([1, 1]),
    [layers, show] = useState(''),
    [query, search] = useState(''),
    [done, closed] = useState(false),
    [agency, support] = useState(true),
    [patrol, areas] = useState(false),
    [mini, minimap] = useState(false),
    [moving, pan] = useState(false)
  useLayoutEffect(() => {
    const r = new ResizeObserver(([e]) => resize([e.contentRect.width, e.contentRect.height]))
    r.observe(el.current!)
    return () => r.disconnect()
  }, [])
  const [w, h] = size,
    s = cam.pos.s,
    k = Math.min(w / 1550, h / 900) * cam.z
  function at(a: Point) {
    return { left: w / 2 + (a.x - cam.pos.x) * k, top: h / 2 + (a.y - cam.pos.y) * k }
  }
  function coords(e: MouseEvent) {
    const box = el.current!.getBoundingClientRect()
    return point(
      cam.pos.x + (((e.clientX - box.left) * w) / box.width - w / 2) / k,
      cam.pos.y + (((e.clientY - box.top) * h) / box.height - h / 2) / k,
      s,
    )
  }
  function zoom(f: number, a = cam.pos) {
    const z = Math.min(5, Math.max(0.75, cam.z * f))
    set({ z, pos: point(a.x + ((cam.pos.x - a.x) * cam.z) / z, a.y + ((cam.pos.y - a.y) * cam.z) / z, s) })
  }
  function begin(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    drag.current = { x: e.clientX, y: e.clientY, pos: cam.pos, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y
    if (Math.abs(dx) + Math.abs(dy) > 4) {
      d.moved = true
      pan(true)
      set({
        z: cam.z,
        pos: point(
          Math.min(1600, Math.max(0, d.pos.x - dx / k / p.scale)),
          Math.min(950, Math.max(0, d.pos.y - dy / k / p.scale)),
          s,
        ),
      })
    }
  }
  function enter(t: string) {
    set({ pos: point(800, 475, t), z: 1 })
    show('')
  }
  const units = g.units.filter(
    (u) => u.status !== 'Unavailable' && (agency || isPolice(u.type)) && (s ? u.pos.s === s : true),
  )
  const incidents = g.incidents.filter(
    (i) => (!i.done || done || task === i.id) && (s ? i.pos.s === s : true),
  )
  const occupied: { left: number; top: number }[] = []
  function stagger(a: Point) {
    const raw = at(s ? a : outside(a)),
      v = { ...raw }
    let n = 0
    while (
      occupied.some(
        (t) => Math.abs(t.left - v.left) < 35 * p.markers && Math.abs(t.top - v.top) < 34 * p.markers,
      ) &&
      n < 100
    ) {
      n++
      v.left = raw.left + Math.sin(n * 2.4) * Math.sqrt(n) * 33 * p.markers
      v.top = raw.top + Math.cos(n * 2.4) * Math.sqrt(n) * 33 * p.markers
    }
    occupied.push(v)
    return v
  }
  const ip = incidents.map((i) => stagger(i.pos))
  const paths = units.filter((u) => selected.includes(u.id) || p.routes).map((u) => [u.pos, ...u.path])
  if (draft.length) paths.push(draft)
  const other = g.incidents.filter(
    (i) => !i.done && i.pos.s.slice(0, 2) === s.slice(0, 2) && s !== i.pos.s,
  ).length
  return (
    <div className={'airport ' + (moving || p.reduced ? 'direct' : '')} ref={el}>
      <div className="world" style={{ ...at(point(0, 0)), width: k * 1600, height: k * 950 }}>
        <Base s={s} labels={p.labels} />
        <svg viewBox="0 0 1600 950" className="base" fill="none">
          {patrol &&
            Object.values({ ...zones, ...g.routes })
              .filter((path) => path[0]?.s === s)
              .map((path, j) => (
                <polygon
                  key={j}
                  points={str(path)}
                  stroke="#52f9b9"
                  strokeWidth="2"
                  strokeDasharray="8 6"
                  fill="#52f9b910"
                />
              ))}
          {paths.map((path, j) => (
            <g key={j}>
              {path.map(
                (q, n) =>
                  q.s === s && (
                    <g key={n}>
                      {path[n - 1]?.s === s && (
                        <line
                          x1={path[n - 1].x}
                          y1={path[n - 1].y}
                          x2={q.x}
                          y2={q.y}
                          stroke="#aefcff"
                          strokeWidth={3 / k}
                          strokeDasharray={draft === path ? '8 4' : undefined}
                        />
                      )}
                      {(draft === path || (n === path.length - 1 && n > 0)) && (
                        <circle
                          cx={q.x}
                          cy={q.y}
                          r={7 / k}
                          stroke="#fff"
                          strokeWidth={2 / k}
                          fill="#109deb"
                        />
                      )}
                    </g>
                  ),
              )}
            </g>
          ))}
        </svg>
      </div>
      <div
        data-testid="surface"
        className={'surface ' + (ordering ? 'ordering' : '')}
        onWheel={(e) => zoom(e.deltaY > 0 ? 0.84 : 1.19, coords(e))}
        onPointerDown={begin}
        onPointerMove={move}
        onPointerCancel={() => {
          drag.current = null
          pan(false)
        }}
        onPointerUp={(e) => {
          if (drag.current && !drag.current.moved) tap(coords(e), false)
          drag.current = null
          pan(false)
        }}
        onContextMenu={(e) => {
          e.preventDefault()
          tap(coords(e), true)
        }}
      />
      {!s &&
        gates.map((a, j) => (
          <button
            key={j}
            className="terminal"
            title={'Enter Terminal ' + terminals[j][1]}
            style={at(point(a.x, a.y - (j === 3 ? 47 : 78)))}
            onClick={() => enter(terminals[j] + 'G')}
          >
            {terminals[j]} <Chevron />
          </button>
        ))}
      {units.map((u) => {
        const Icon = icons[types.indexOf(u.type)]
        return (
          <button
            title={u.name + ' · ' + u.status}
            key={u.id}
            className={'pin car ' + (selected.includes(u.id) ? 'selected' : '')}
            style={{ ...stagger(u.pos), color: shade(u), fontSize: 16 * p.markers }}
            onClick={(e) => pickUnit(u, e.shiftKey)}
          >
            <Icon />
            <i className={u.status.split(' ')[0]} />
            {p.calls && (cam.z > 1.2 || selected.includes(u.id) || units.length < 17) && (
              <small>
                {u.name}
                {u.pos.s ? ' · ' + u.pos.s : ''}
              </small>
            )}
          </button>
        )
      })}
      {incidents.map((i, j) => (
        <button
          key={i.id}
          style={{ ...ip[j], fontSize: 16 * p.markers }}
          className={'pin call grade' + (i.done ? 4 : i.grade) + (task === i.id ? ' selected' : '')}
          title={ref(i.id) + ' · ' + i.title}
          onContextMenu={(e) => {
            e.preventDefault()
            pickCall(i, true)
          }}
          onClick={() => pickCall(i, false)}
        >
          {i.done ? (
            <Check />
          ) : (
            <>
              !<sup>{i.grade}</sup>
            </>
          )}
        </button>
      ))}
      <div className="mapnav row float">
        <button onClick={() => set(overview)} title="Overview (H)">
          <House />
        </button>
        {s ? (
          <>
            <strong>{s.slice(0, 2)}</strong>
            {['G', '1'].map((l) => (
              <button
                key={l}
                className={s.endsWith(l) ? 'active' : ''}
                onClick={() => enter(s.slice(0, 2) + l)}
              >
                {l}
                {!s.endsWith(l) && other ? ' · ' + other + ' calls' : ''}
              </button>
            ))}
          </>
        ) : (
          ['T2', 'T3', 'T4', 'T5'].map((t) => (
            <button key={t} onClick={() => enter(t + 'G')}>
              {t}
            </button>
          ))
        )}
        <button title="Search locations" onClick={() => show(layers === 'Search' ? '' : 'Search')}>
          <Search />
        </button>
        <button title="Layers" onClick={() => show(layers === 'Layers' ? '' : 'Layers')}>
          <Layers />
        </button>
      </div>
      {layers && (
        <div className="mapmenu float">
          {layers === 'Search' ? (
            <>
              <input
                type="search"
                autoFocus
                value={query}
                placeholder="Find a location"
                onChange={(e) => search(e.target.value)}
              />
              {Object.entries(places)
                .filter(([k]) => k.toLowerCase().includes(query.toLowerCase()))
                .map(([k, pos]) => (
                  <button
                    key={k}
                    onClick={() => {
                      set({ pos, z: 2 })
                      show('')
                    }}
                  >
                    {k}
                  </button>
                ))}
            </>
          ) : (
            <>
              <Toggle label="Map labels" on={p.labels} set={(labels) => prefs({ labels })} />
              <Toggle label="Callsigns" on={p.calls} set={(calls) => prefs({ calls })} />
              <Toggle label="All routes" on={p.routes} set={(routes) => prefs({ routes })} />
              <Toggle label="Support units" on={agency} set={support} />
              <Toggle label="Resolved calls" on={done} set={closed} />
              <Toggle label="Patrol areas" on={patrol} set={areas} />
              <Toggle label="Minimap" on={mini} set={minimap} />
            </>
          )}
        </div>
      )}
      <div className="zoom float">
        <button title="Zoom in" onClick={() => zoom(1.3)}>
          <Plus />
        </button>
        <button title="Zoom out" onClick={() => zoom(1 / 1.3)}>
          <Minus />
        </button>
        <button title="Reset view" onClick={() => enter(s)}>
          <Maximize />
        </button>
      </div>
      {mini && (
        <div
          className="mini float"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            set({
              z: 2,
              pos: point((1600 * (e.clientX - r.left)) / r.width, (950 * (e.clientY - r.top)) / r.height),
            })
          }}
        >
          <Base s="" labels={false} />
          <i style={{ left: outside(cam.pos).x / 16 + '%', top: outside(cam.pos).y / 9.5 + '%' }} />
        </div>
      )}
    </div>
  )
}
function Chevron() {
  return <span>›</span>
}
