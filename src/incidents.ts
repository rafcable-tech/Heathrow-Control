import { type Game, type Kind, type Incident, now, rand, pick, categories, types, ref } from './model'
import { places, projects, type Point } from './geography'
const rows = [
  'Shoplifting|Lost property|Stolen luggage|Theft report|Passenger dispute|Taxi fare dispute|Staff complaint|Property damage|Fraud report|Noise complaint',
  'Intoxicated passenger|Aggressive passenger|Disruptive behaviour|Verbal altercation|Minor physical altercation|Staff assault|Disruptive passenger aboard aircraft|Disorder after travel disruption',
  'Missing child|Vulnerable adult|Lost passenger|Passenger welfare concern|Person requiring assistance|Family separation|Unresponsive person',
  'Passenger collapse|Minor injury|Breathing difficulty|Suspected serious illness|Fall|Medical assistance request|Passenger distress',
  'Vehicle breakdown|Minor collision|Serious collision|Obstructed road|Parking dispute|Abandoned vehicle|Pedestrian injury|Traffic congestion',
  'Passenger assistance request|Unattended property|General security concern|Airport staff assistance|Simulated aircraft emergency|Terminal disruption|Passenger crowding|Severe weather disruption|Document query',
  'Major transport accident|Multiple patients|Terminal evacuation|Major fire service request|Large-scale passenger disruption|Multi-agency emergency',
]
const details = [
  [
    'A retailer has reported goods missing',
    'A traveller has handed in an item',
    'A passenger cannot find a suitcase',
    'Personal effects have been reported stolen',
    'Two passengers are arguing over seating',
    'A driver and customer disagree about payment',
    'A member of staff would like to speak to police',
    'A glass panel has been damaged',
    'A traveller has queried a payment',
    'Local staff report excessive noise',
  ],
  [
    'A passenger appears intoxicated',
    'Staff report hostile behaviour',
    'A traveller is obstructing other passengers',
    'Several people are shouting',
    'A scuffle has been reported',
    'A staff member reports being pushed',
    'Crew have requested help with a passenger',
    'Passengers are arguing about cancelled flights',
  ],
  [
    'A family has become separated from their child',
    'A confused adult is travelling alone',
    'A visitor needs directions',
    'Staff are worried about a passenger',
    'A traveller needs mobility assistance',
    'Relatives have lost contact',
    'A person is not responding to staff',
  ],
  [
    'A traveller has collapsed',
    'A passenger has a minor cut',
    'A visitor is short of breath',
    'A person appears seriously unwell',
    'A traveller has slipped',
    'Staff have requested medical help',
    'A passenger appears distressed',
  ],
  [
    'A car has stopped unexpectedly',
    'Two vehicles have collided',
    'Several vehicles are involved',
    'A stalled vehicle is blocking traffic',
    'Drivers are disputing a parking space',
    'A vehicle has been left unattended',
    'A pedestrian has been hurt',
    'A queue is causing delays',
  ],
  [
    'A visitor needs onward travel advice',
    'A bag has been left behind',
    'Airport staff have requested a review',
    'A staff member needs help with a queue',
    'A flight has declared an emergency',
    'A service outage is disrupting travel',
    'A large queue is forming',
    'Weather is affecting departures',
    'A passenger needs help with documents',
  ],
  [
    'A transport incident has affected multiple passengers',
    'Several people need medical assistance',
    'Visitors need help leaving a terminal',
    'Fire crews require additional support',
    'A wave of cancellations has stranded passengers',
    'Several agencies have requested coordination',
  ],
]
const support = [
  ['Security', 'Mutual aid'],
  ['Supervisor', 'Security'],
  ['Security', 'Ambulance'],
  ['Ambulance'],
  ['Operations', 'Ambulance'],
  ['Operations', 'Border Force'],
  ['Fire', 'Ambulance'],
]
const outcomes = [
  ['Report completed', 'Enquiries complete'],
  ['Situation calmed', 'Parties dispersed'],
  ['Welfare confirmed', 'Passenger assisted'],
  ['Medical handover complete', 'Care arranged'],
  ['Traffic flowing', 'Road cleared'],
  ['Normal service restored', 'Assistance provided'],
  ['Recovery complete', 'Passengers accounted for'],
]
export const templates = rows.flatMap((row, c) =>
  row.split('|').map((title, i) => {
    const major = c === 6,
      urgent = /assault|Missing|collapse|Breathing|Serious|serious|injury|emergency|Unresponsive/.test(title)
    const needs = major
      ? ['Police', 'Police', 'Ambulance', i === 1 ? 'Operations' : 'Fire']
      : c === 3 || (c === 2 && i === 6) || (c === 4 && [2, 6].includes(i))
        ? ['Police', 'Ambulance']
        : c === 5 && i === 4
          ? ['Police', 'Fire']
          : c === 5 && i === 8
            ? ['Police', 'Border Force']
            : ['Police']
    const preferred: Kind =
      c === 4
        ? 'Roads'
        : c === 5 && [2, 4].includes(i)
          ? 'Specialist'
          : c === 2 && [0, 5].includes(i)
            ? 'Dog'
            : major
              ? 'Supervisor'
              : c === 2
                ? 'Foot'
                : 'Response'
    return {
      title,
      c,
      category: categories[c],
      grade:
        major || urgent
          ? 1
          : c === 1 || c === 3 || (c === 2 && i === 1) || (c === 5 && i === 2)
            ? 2
            : /Lost|Noise|assistance request|Staff complaint/.test(title)
              ? 4
              : 3,
      locations: Object.keys(c === 4 || title.includes('Taxi') ? projects : places).filter(
        (k) => c !== 1 || !k.includes('park'),
      ),
      needs,
      preferred,
      details: details[c][i],
      support: support[c],
      outcomes: outcomes[c],
      duration: major ? 850 : urgent ? 450 : 220,
      arrest: /Shoplifting|assault|Aggressive|Theft|Fraud/.test(title),
      weight: [1, 1, 2, 1, 1, 2, 1][c],
    }
  }),
)
export function demand(g: Game) {
  if (g.disruption) return 'Disrupted'
  if (g.config.demand !== 'Automatic') return g.config.demand
  const hour = Math.floor(now(g) / 3600) % 24
  const holiday = [6, 7, 11].includes(new Date(Date.UTC(2027, 2, g.date + 1)).getUTCMonth())
  return hour < 5 || hour >= 23
    ? 'Quiet'
    : (hour >= 6 && hour < 10) || (hour >= 16 && hour < 20)
      ? holiday
        ? 'Very busy'
        : 'Busy'
      : (hour >= 12 && hour <= 15) || holiday
        ? 'Busy'
        : 'Normal'
}
export function interval(g: Game) {
  const w =
    ({ Disrupted: 1.65, 'Very busy': 1.45, Busy: 1.2, Quiet: 0.6 } as Record<string, number>)[demand(g)] || 1
  return (570 + rand(g) * 600) / (w * (1 + g.level * 0.04) * (g.config.weather === 'Storm' ? 1.2 : 1))
}
export function randomTemplate(g: Game) {
  const c = g.config
  if (rand(g) < c.major)
    return pick(
      g,
      templates.filter((t) => t.c === 6),
    )
  const linked = g.disruption.includes('Road')
    ? 4
    : g.disruption.includes('Flight')
      ? 1
      : g.disruption
        ? 2
        : c.weather === 'Storm'
          ? 5
          : -1
  const busy = ['Busy', 'Very busy'].includes(demand(g))
  return pick(
    g,
    templates
      .filter((t) => t.c !== 6)
      .flatMap((t) => Array(t.c === linked ? 6 : busy ? t.weight : 1).fill(t) as typeof templates),
  )
}
export function log(g: Game, from: string, text: string, group = 'Routine', i?: Incident, uid = 0) {
  const e = { shift: g.history.length, time: now(g), from, text, group, task: i?.id || 0, uid }
  if (group === 'Airport') g.ops.push(e)
  else g.radio.push(e)
  i?.timeline.push(e)
  if (group === 'Urgent' && g.config.autoHelp) g.speed = 0
}
export function report(
  g: Game,
  title?: string,
  location?: string,
  grade?: number,
  develop?: boolean,
  position?: Point,
) {
  const t = templates.find((t) => t.title === title) ?? randomTemplate(g)
  const loc = location || pick(g, t.locations)
  const extra = develop ?? (t.c !== 6 && rand(g) < g.config.complexity / (1 - g.config.major))
  const i: Incident = {
    id: g.incidents.length + 1,
    title: t.title,
    category: t.category,
    description:
      t.details +
      '. ' +
      pick(g, [
        'The caller is waiting for an update.',
        'Airport staff are standing by.',
        'A witness is available to assist.',
      ]),
    location: loc,
    pos: position || places[loc],
    grade: grade || t.grade,
    preferred: t.preferred,
    needs: [...t.needs],
    opened: now(g),
    arrived: null,
    done: 0,
    duration: Math.ceil((t.duration + rand(g) * 245) * g.config.duration),
    progress: 0,
    escalate: rand(g) < g.config.escalation ? now(g) + g.config.targets[(grade || t.grade) - 1] * 60 : 0,
    develop: extra ? pick(g, t.support) : '',
    arrest: t.arrest && (t.title === 'Shoplifting' || rand(g) < 0.42),
    outcome: pick(g, t.outcomes),
    attended: [],
    timeline: [],
    excess: 0,
  }
  if (!g.config.external && g.mode !== 'Sandbox') {
    const provided = (k: string) => k === 'Police' || g.units.some((u) => u.type === k)
    i.needs = i.needs.map((k) => (provided(k) ? k : 'Police'))
    if (i.develop && !provided(i.develop)) i.develop = 'Police'
  }
  if (i.develop && i.needs.includes(i.develop)) i.develop = 'Mutual aid'
  g.incidents.push(i)
  log(g, 'Control', ref(i.id) + ' · ' + t.title + ' at ' + loc, 'Incident', i)
  if (t.c === 6 && g.config.autoMajor) g.speed = 0
  return i
}
export function airport(g: Game) {
  g.activity = now(g) + 1800
  g.disruption =
    rand(g) < g.config.disruption * 0.28
      ? pick(g, [
          'Road congestion',
          'Flight cancellations',
          'Rail disruption',
          'Flight delays',
          'Terminal disruption',
          'Passenger surge',
        ])
      : ''
  if (rand(g) < 0.16) g.config.weather = pick(g, ['Clear', 'Rain', 'Overcast', 'Fog', 'Storm'])
  log(
    g,
    'Airport',
    [g.disruption || 'Normal operations', demand(g) + ' demand', g.config.weather].join(' · '),
    'Airport',
  )
}
export function assigned(g: Game, i: Incident) {
  return g.units.filter((u) => u.task === i.id)
}
export function missing(g: Game, i: Incident, arrived = true) {
  const bag = [...i.needs]
  for (const u of assigned(g, i).sort((a, b) => types.indexOf(b.type) - types.indexOf(a.type))) {
    if (arrived && u.status !== 'On scene' && u.status !== 'Awaiting assistance') continue
    let index = bag.indexOf(u.type)
    if (index < 0 && (types.indexOf(u.type) < 7 || u.type === 'Mutual aid')) index = bag.indexOf('Police')
    if (index >= 0) bag.splice(index, 1)
  }
  return bag
}
export function status(g: Game, i: Incident) {
  if (i.done) return 'Resolved'
  const units = assigned(g, i)
  if (!units.length) return 'Unassigned'
  if (!missing(g, i).length) return 'Resolving'
  if (units.some((u) => ['On scene', 'Awaiting assistance'].includes(u.status))) return 'Awaiting assistance'
  return 'Responding'
}
