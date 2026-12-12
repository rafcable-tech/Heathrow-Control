import {
  type Game,
  type Team,
  type Kind,
  type Config,
  police,
  roles,
  types,
  pick,
  rand,
  isPolice,
  standard,
  dateText,
} from './model'
import { zones } from './geography'
export const costs = [3000, 1500, 7000, 4800, 4000, 2800, 5200],
  unlock = [1, 1, 4, 3, 2, 1, 2],
  levels = [0, 240, 630, 1100, 1800, 2700],
  recruitCost = 1200
export const initial = { funds: 4000, capacity: [3, 2, 0, 0, 0, 1, 0], crew: 2 }
export const shifts = ['Morning', 'Afternoon', 'Night']
const first =
  'Asha Daniel Evelyn Maya Harry Alistair Ella Charlotte Joel Zara Noor Joseph Jamal Sofia Amelia Alex Mary Oliver Jack Isla Theo Grace Priya Leon Sienna Yusuf Max Imani Hannah Nia Sara Rahul Tom Chloe Lucy Ben Mateo Frances Noah Rachel'.split(
    ' ',
  )
const last =
  'Patel Hayes Khan Smith Evans Jones Green James Okoro Bailey Brooks Ward Kowalski Webb Ahmed Cooper Wilson Thomas Singh Rahman Murphy Woods Silva Richards Chen Bell Mason Mitchell Shaw Phillips Young Stone Davies Brown Santos Fletcher Blake Gray Morgan Reed'.split(
    ' ',
  )
export const minimum = (k: Kind) => (['Response', 'Specialist', 'Transport'].includes(k) ? 2 : 1)
export function addOfficer(g: Game, i: number) {
  const id = g.officers.length + 1
  let name = pick(g, first) + ' ' + pick(g, last)
  if (g.officers.some((o) => o.name === name)) name += ' ' + id
  g.officers.push({
    id,
    name,
    rank: i === 6 ? (rand(g) < 0.8 ? 'Police Sergeant' : 'Inspector') : 'Police Constable',
    quals: [...new Set(['General response', roles[i], ...(rand(g) < 0.55 ? ['First aid'] : [])])],
    kit: [
      'Mobile radio',
      'Patrol radio',
      'Support pack',
      'Canine pack',
      'Travel kit',
      'Transport pack',
      'Command radio',
    ][i],
    attended: 0,
    success: 0,
    arrests: 0,
    commendations: 0,
    record: [],
  })
}
export function buy(g: Game, i: number, person = false) {
  const price = person ? recruitCost : costs[i]
  if (
    g.phase !== 'Briefing' ||
    !police[i] ||
    (g.mode === 'Career' && (g.level < unlock[i] || g.funds < price))
  )
    return false
  if (g.mode === 'Career') g.funds -= price
  if (person) {
    addOfficer(g, i)
    award(g, 'Growing Department')
  } else g.capacity[i]++
  return true
}
export function award(g: Game, s: string) {
  if (!g.awards.includes(s)) g.awards.push(s)
}
export function team(g: Game, i: number): Team {
  const type = police[i]
  let n = 1
  const prefix = ['Echo', 'Foxtrot', 'Sierra', 'Delta', 'Romeo', 'Tango', 'Victor'][i]
  while (g.roster.some((t) => t.name === prefix + ' ' + n)) n++
  return { type, name: prefix + ' ' + n, crew: [], zone: '' }
}
export function autoRoster(g: Game) {
  g.roster = []
  const specialist = (o: Game['officers'][number]) =>
    Number(o.quals.some((q) => q !== 'General response' && q !== 'First aid'))
  const pool = [...g.officers].sort((a, b) => specialist(b) - specialist(a))
  for (const i of [0, 2, 3, 4, 5, 6, 1]) {
    for (let j = 0; j < g.capacity[i]; j++) {
      const lead = i === 1 ? pool.at(-1) : pool.find((o) => o.quals.includes(roles[i]))
      if (!lead || pool.length < minimum(police[i])) break
      const t = team(g, i)
      pool.splice(pool.indexOf(lead), 1)
      t.crew.push(lead.id)
      while (t.crew.length < minimum(t.type)) t.crew.push(pool.pop()!.id)
      g.roster.push(t)
    }
  }
}
export function setup(g: Game, extra = 0) {
  g.officers = []
  for (const [i, count] of g.capacity.entries()) for (let j = 0; j < count; j++) addOfficer(g, i)
  const partners = g.capacity.reduce((n, x, i) => n + x * (minimum(police[i]) - 1), 0)
  for (let j = 0; j < partners + extra; j++) addOfficer(g, 1)
  autoRoster(g)
}
export function invalid(g: Game) {
  if (!g.roster.length) return 'Add a unit before starting the shift.'
  const assigned = new Set<number>(),
    names = new Set<string>()
  for (const t of g.roster) {
    const i = types.indexOf(t.type),
      name = t.name.trim().toLowerCase()
    if (!isPolice(t.type) || g.roster.filter((u) => u.type === t.type).length > g.capacity[i])
      return 'Insufficient ' + t.type + ' capacity.'
    if (g.config.services.some((k) => name === k.toLowerCase() + ' 1'))
      return 'Callsign reserved for a supporting unit.'
    if (!name || names.has(name)) return 'Each callsign must be unique and non-empty.'
    names.add(name)
    if (t.zone && !Object.hasOwn(zones, t.zone) && !Object.hasOwn(g.routes, t.zone))
      return 'Choose a valid patrol area.'
    if (t.crew.length < minimum(t.type) || t.crew.length > 4)
      return t.name + ' needs ' + minimum(t.type) + '–4 officers.'
    for (const id of t.crew) {
      if (!g.officers[id - 1] || assigned.has(id)) return 'Choose a different officer for each position.'
      assigned.add(id)
    }
    if (!t.crew.some((id) => g.officers[id - 1].quals.includes(roles[i])))
      return t.name + ' requires ' + roles[i] + '.'
  }
  return ''
}
export function create(mode: Game['mode'], config: Config = standard, seed = Date.now() >>> 0): Game {
  const g: Game = {
    version: 1,
    id: crypto.randomUUID(),
    name: mode + ' · ' + dateText(0),
    saved: 0,
    mode,
    phase: 'Briefing',
    config: structuredClone(config),
    seed,
    date: 0,
    shift: 'Morning',
    start: 21600,
    length: 28800,
    elapsed: 0,
    speed: 0,
    fraction: 0,
    level: 1,
    xp: 0,
    funds: initial.funds,
    capacity: [...initial.capacity],
    officers: [],
    roster: [],
    presets: {},
    routes: {},
    units: [],
    incidents: [],
    radio: [],
    ops: [],
    history: [],
    awards: [],
    next: 0,
    activity: 0,
    disruption: '',
    requests: 0,
    patrolTime: 0,
    step: 0,
    serial: 0,
    transportAuto: true,
  }
  setup(g, 2)
  return g
}
