import {
  type Game,
  type Unit,
  type Kind,
  type Incident,
  type Report,
  types,
  isPolice,
  services,
  now,
  free,
  locked,
  pointCopy,
  ref,
  rand,
  dateText,
} from './model'
import { type Point, projects, where, distance, route, zones, point } from './geography'
import { invalid, levels, award, shifts, addOfficer, team, minimum } from './career'
import { airport, assigned, demand, interval, log, missing, report } from './incidents'

function make(g: Game, type: Kind, name: string, pos: Point, external = false): Unit {
  return {
    id: ++g.serial,
    type,
    name,
    crew: [],
    zone: '',
    pos: pointCopy(pos),
    task: 0,
    patrol: [],
    index: 0,
    crossing: false,
    path: [],
    wait: 0,
    total: 0,
    history: [],
    status: 'Available',
    busy: 0,
    external,
  }
}
export function sandboxAdd(g: Game, k: Kind) {
  if (g.mode !== 'Sandbox' || g.phase !== 'Live' || !isPolice(k)) return
  const index = types.indexOf(k),
    t = team(g, index)
  for (let n = 0; n < minimum(k); n++) {
    addOfficer(g, n ? 1 : index)
    t.crew.push(g.officers.length)
  }
  g.capacity[index]++
  g.roster.push(t)
  const u = Object.assign(make(g, k, t.name, projects['Control base']), structuredClone(t))
  g.units.push(u)
  log(g, 'Control', t.name + ' added to roster.', 'Order', undefined, u.id)
}
export function sandboxRemove(g: Game, u: Unit) {
  if (
    g.mode !== 'Sandbox' ||
    g.phase !== 'Live' ||
    !free(u) ||
    u.external ||
    !isPolice(u.type) ||
    g.roster.length <= 1 ||
    !g.units.includes(u)
  )
    return
  g.capacity[types.indexOf(u.type)]--
  g.roster = g.roster.filter((t) => t.name !== u.name)
  g.units = g.units.filter((t) => t !== u)
  log(g, 'Control', u.name + ' off duty.', 'Order')
}
export function begin(g: Game) {
  const error = invalid(g)
  if (error || g.phase !== 'Briefing') return error || 'Shift already active.'
  Object.assign(g, {
    phase: 'Live',
    speed: g.config.speed,
    fraction: 0,
    elapsed: 0,
    incidents: [],
    units: [],
    requests: 0,
    patrolTime: 0,
    disruption: '',
    activity: g.start + 1800,
    next: 90,
    serial: 0,
  })
  const starts = [
    'Control base',
    'T2 forecourt',
    'North hotels',
    'T3 forecourt',
    'T5 forecourt',
    'South car park',
    'Bus station',
    'Eastern hotels',
  ]
  for (const [j, t] of g.roster.entries()) {
    const u = Object.assign(make(g, t.type, t.name, projects[starts[j % starts.length]]), structuredClone(t))
    g.units.push(u)
    if (t.zone) patrol(g, u, zones[t.zone] || g.routes[t.zone], t.zone)
  }
  for (const [j, k] of services.entries())
    if (g.config.services.includes(k))
      g.units.push(make(g, k, k + ' 1', Object.values(projects)[[7, 8, 2, 10, 6, 16][j]]))
  log(g, 'Control', dateText(g.date) + ' · ' + g.shift + ' shift open. Radio check complete.')
  log(g, 'Airport', demand(g) + ' demand · ' + g.config.weather, 'Airport')
  if (g.mode === 'Tutorial') {
    g.speed = 0
    g.next = 1e9
    report(g, 'Lost property', 'Rail interchange', 4, false)
  }
  return ''
}
export function travelTime(g: Game, u: Unit, a: Point, b: Point) {
  if (a.s !== b.s) return 35
  const speed = u.type === 'Foot' || a.s ? 1.8 : 4.1
  return Math.max(
    1,
    Math.ceil(
      -1e-7 +
        (distance(a, b) / speed) *
          (a.s
            ? 1
            : (g.disruption.includes('Road') ? 1.45 : 1) *
              (['Fog', 'Storm', 'Rain'].includes(g.config.weather) ? 1.25 : 1)),
    ),
  )
}
export function eta(g: Game, u: Unit) {
  return (
    u.wait -
    (u.crossing && u.path.length ? 35 : 0) +
    u.path.reduce((v, b, j) => v + travelTime(g, u, u.path[j - 1] || u.pos, b), 0)
  )
}
function release(g: Game, u: Unit) {
  if (u.task)
    log(g, u.name, 'Standing down from ' + ref(u.task) + '.', 'Order', g.incidents[u.task - 1], u.id)
  u.task = 0
  u.wait = 0
  u.path = []
  u.status = 'Available'
}
function go(g: Game, u: Unit, path: Point[], state: Unit['status']) {
  u.crossing = false
  u.path = path
  u.status = state
  u.total = eta(g, u)
}
export function move(g: Game, u: Unit, p?: Point, home = false) {
  if (locked(u)) return 'Unit unavailable.'
  const path = p ? route(u.pos, p) : []
  if (!path) return 'Destination unreachable. Previous order retained.'
  release(g, u)
  u.patrol = []
  u.zone = ''
  if (p) go(g, u, path, home ? 'Returning' : 'Moving')
  log(g, 'Control', u.name + (p ? ' · Proceed to ' + where(p) : ' · Stand by.'), 'Order', undefined, u.id)
  return ''
}
export function patrol(g: Game, u: Unit, pts: Point[], zone = 'Custom route') {
  if (locked(u) || !isPolice(u.type)) return 'Choose an available police unit.'
  if (pts.length < 2 || pts.some((p) => !route(u.pos, p))) return 'Choose at least two reachable points.'
  release(g, u)
  u.patrol = structuredClone(pts)
  u.index = 0
  u.zone = zone
  go(g, u, route(u.pos, pts[0])!, 'Patrolling')
  log(g, u.name, 'Patrolling ' + zone + '.', 'Order', undefined, u.id)
  return ''
}
export function dispatch(g: Game, u: Unit, i: Incident) {
  if (i.done || locked(u) || u.task === i.id) return 'Assignment unavailable or already in place.'
  const path = route(u.pos, i.pos)
  if (!path) return 'Destination unreachable. Previous order retained.'
  release(g, u)
  u.task = i.id
  go(g, u, path, 'Responding')
  log(g, 'Control', u.name + ' to ' + ref(i.id) + ' · ' + i.location, 'Order', i, u.id)
  log(g, u.name, 'Received, en route.', 'Routine', i, u.id)
  return ''
}
export function request(g: Game, i: Incident, k: Kind) {
  if (i.done) return 'Incident closed.'
  const local = g.units
    .filter((u) => u.type === k && free(u) && !u.external)
    .sort((a, b) => distance(a.pos, i.pos) - distance(b.pos, i.pos))[0]
  if (local) {
    const e = dispatch(g, local, i)
    if (!e) g.requests++
    return e
  }
  if (g.units.filter((u) => u.external && u.status !== 'Unavailable').length >= g.config.external)
    return 'No external assistance available. Try a local resource or wait for release.'
  const u = make(g, k, k + ' A' + (g.serial + 1), point(1450, 320))
  const error = dispatch(g, u, i)
  if (error) return error
  u.external = true
  u.wait = g.config.delay * 60
  u.total += u.wait
  g.units.push(u)
  g.requests++
  log(
    g,
    u.name,
    'External assistance requested. Mobilising in ' + g.config.delay + ' min.',
    'Support',
    i,
    u.id,
  )
  return ''
}
function available(g: Game, u: Unit, i?: Incident) {
  u.task = 0
  u.wait = 0
  u.path = []
  u.status = u.external ? 'Unavailable' : 'Available'
  if (u.patrol.length) go(g, u, route(u.pos, u.patrol[u.index])!, 'Patrolling')
  log(
    g,
    u.name,
    u.external
      ? 'Assistance complete. Standing down.'
      : u.patrol.length
        ? 'Resuming patrol.'
        : 'Available for calls.',
    isPolice(u.type) ? 'Routine' : 'Support',
    i,
    u.id,
  )
}
// Keep the standard first shift's introduction in sequence. A patrol find
// would otherwise consume the second report number and skip the support lesson.
function openingCalls(g: Game) {
  return (
    g.mode === 'Career' &&
    !g.history.length &&
    g.config.frequency === 1 &&
    g.config.complexity === 0.25 &&
    g.config.major === 0.05 &&
    g.incidents.length < 3
  )
}
function arrived(g: Game, u: Unit) {
  if (u.status === 'Patrolling') {
    u.index = (u.index + 1) % u.patrol.length
    u.wait = 45
    go(g, u, route(u.pos, u.patrol[u.index])!, 'Patrolling')
    if (
      g.mode !== 'Tutorial' &&
      !openingCalls(g) &&
      rand(g) < 0.015 * g.config.frequency &&
      g.incidents.filter((i) => !i.done).length < 8
    ) {
      const i = report(g, 'Passenger welfare concern', where(u.pos), 3, false, pointCopy(u.pos))
      log(g, u.name, 'Found a passenger needing help.', 'Incident', i, u.id)
      dispatch(g, u, i)
    }
  } else if (u.status === 'Responding') {
    const i = g.incidents[u.task - 1]
    u.status = 'On scene'
    if (isPolice(u.type) || u.type === 'Mutual aid') i.arrived ??= now(g)
    if (!i.attended.includes(u.id)) {
      i.attended.push(u.id)
      u.history.push(i.id)
      for (const id of u.crew) {
        const o = g.officers[id - 1]
        o.attended++
        o.record.push(dateText(g.date) + ' · ' + ref(i.id) + ' · ' + i.title)
      }
    }
    log(g, u.name, 'On scene at ' + i.location + '.', isPolice(u.type) ? 'Incident' : 'Support', i, u.id)
  } else if (u.status === 'Transporting') {
    u.status = 'Processing'
    u.wait = u.type === 'Transport' ? 300 : 480
    u.total = u.wait
    log(g, u.name, 'At processing centre.', 'Routine', g.incidents[u.history.at(-1)! - 1], u.id)
  } else available(g, u)
}
function advanceUnit(g: Game, u: Unit) {
  if (!free(u) && u.status !== 'Unavailable') u.busy++
  if (u.status === 'Patrolling') g.patrolTime++
  if (u.wait > 0 && (!u.crossing || u.wait > 1)) {
    u.wait--
    if (u.status === 'Processing' && !u.wait) {
      const i = g.incidents[u.history.at(-1)! - 1]
      log(g, u.name, 'Processing complete.', 'Routine', i, u.id)
      available(g, u, i)
    }
    return
  }
  const b = u.path[0]
  if (!b) return
  const a = u.pos
  if (a.s !== b.s) {
    if (!u.crossing) {
      u.wait = 34
      u.crossing = true
      return
    }
    u.crossing = false
    u.wait = 0
  }
  const d = travelTime(g, u, a, b)
  if (d <= 1 || a.s !== b.s) {
    u.pos = pointCopy(u.path.shift()!)
    if (!u.path.length) arrived(g, u)
  } else {
    a.x += (b.x - a.x) / d
    a.y += (b.y - a.y) / d
  }
}
function resolve(g: Game, i: Incident, scene: Unit[]) {
  const van = scene.find((u) => u.type === 'Transport')
  if (
    i.arrest &&
    !g.transportAuto &&
    !van &&
    (g.units.some((u) => u.type === 'Transport') || g.config.external)
  ) {
    if (!i.needs.includes('Transport')) {
      i.needs.push('Transport')
      log(g, 'Control', 'Transport required at ' + i.location + '.', 'Urgent', i)
    }
    return
  }
  i.done = now(g)
  i.progress = i.duration
  i.excess = Math.max(0, scene.length - i.needs.length - (van && i.arrest ? 1 : 0))
  if (i.arrest) i.outcome += ' · Arrest recorded'
  if (scene.some((u) => !isPolice(u.type))) award(g, 'Coordination')
  log(g, 'Control', ref(i.id) + ' resolved · ' + i.outcome, 'Incident', i)
  const carrier = van || scene.find((u) => isPolice(u.type) || u.type === 'Mutual aid')
  for (const u of assigned(g, i)) {
    if (scene.includes(u)) {
      for (const id of u.crew) {
        const o = g.officers[id - 1]
        o.success++
        if (i.arrest && u === carrier) o.arrests++
        if (i.category === 'Major') o.commendations++
        o.record.push(ref(i.id) + ' · ' + i.outcome)
      }
    }
    if (i.arrest && u === carrier) {
      u.task = 0
      go(g, u, route(u.pos, projects['Processing centre'])!, 'Transporting')
      log(g, u.name, 'Transport to processing centre.', 'Routine', i, u.id)
    } else available(g, u, i)
  }
}
function updateIncident(g: Game, i: Incident) {
  if (i.escalate && now(g) >= i.escalate && i.arrived === null && i.grade > 1) {
    i.grade--
    i.escalate = 0
    log(g, 'Control', ref(i.id) + ' escalated to Grade ' + i.grade + '.', 'Urgent', i)
  }
  if (i.arrived === null) return
  const scene = assigned(g, i).filter((u) => u.status === 'On scene' || u.status === 'Awaiting assistance')
  if (i.develop && now(g) - i.arrived >= 45) {
    i.needs.push(i.develop)
    log(g, scene[0]?.name || 'Control', i.develop + ' required at ' + i.location + '.', 'Urgent', i)
    i.develop = ''
  }
  if (missing(g, i).length) {
    if (scene.length && scene.every((u) => u.status === 'On scene'))
      log(g, 'Control', 'Awaiting ' + missing(g, i).join(', ') + '.', 'Incident', i)
    for (const u of scene) u.status = 'Awaiting assistance'
    return
  }
  if (!i.progress || scene.some((u) => u.status === 'Awaiting assistance'))
    log(g, 'Control', 'Resources in place. Resolution in progress.', 'Incident', i)
  for (const u of scene) u.status = 'On scene'
  i.progress +=
    1 + (scene.some((u) => u.type === i.preferred) ? 0.32 : 0) + (scene.length > i.needs.length ? 0.08 : 0)
  if (i.progress >= i.duration && !i.develop) resolve(g, i, scene)
}
export function tick(g: Game, ms: number) {
  if (g.phase !== 'Live' || !g.speed) return
  g.fraction += (ms * g.speed * 20) / 1000
  while (g.fraction >= 1 && g.speed && g.phase === 'Live') {
    g.fraction -= 1
    g.elapsed++
    if (now(g) >= g.activity) airport(g)
    if (g.config.frequency && g.elapsed >= g.next && g.mode !== 'Tutorial') {
      if (g.incidents.filter((i) => !i.done).length < 30) {
        const intro = openingCalls(g)
        if (intro && !g.incidents.length) report(g, 'Lost property', 'Rail interchange', 4, false)
        else if (intro && g.incidents.length === 1) {
          const i = report(g, 'Passenger dispute', 'T2 forecourt', 3, true)
          i.develop = g.config.external || g.config.services.includes('Security') ? 'Security' : 'Police'
        } else if (intro && g.incidents.length === 2) report(g, 'Shoplifting', 'T5 · Retail arcade', 3, false)
        else report(g)
      }
      g.next = g.elapsed + Math.round(interval(g) / g.config.frequency)
    }
    for (const u of g.units) advanceUnit(g, u)
    for (const i of g.incidents) if (!i.done) updateIncident(g, i)
    if (g.length && g.elapsed >= g.length) {
      if (g.config.autoEnd) {
        g.phase = 'Handover'
        g.speed = 0
      } else {
        log(g, 'Control', 'Shift complete. Handover available.')
        g.length = 0
      }
    }
  }
  if (!g.speed) g.fraction = 0
}
export function extend(g: Game) {
  g.length = Math.max(g.elapsed, g.length) + 3600
  g.phase = 'Live'
  g.speed = g.config.speed
}
export function debrief(g: Game): Report {
  const all = g.incidents,
    done = all.filter((i) => i.done),
    count = all.length,
    resolved = done.length
  const responses = all.filter((i) => i.arrived !== null)
  const average = (rows: Incident[]) =>
    Math.round(rows.reduce((sum, i) => sum + i.arrived! - i.opened, 0) / (rows.length || 1))
  const grades = [1, 2, 3, 4].map((n) => average(responses.filter((i) => i.grade === n)))
  const timely = done.filter((i) => i.arrived! - i.opened <= g.config.targets[i.grade - 1] * 60).length
  const major = done.filter((i) => i.category === 'Major').length,
    help = done.filter((i) => i.category === 'Safeguarding' || /assistance|Lost/.test(i.title)).length
  const busy = Math.round(
    (100 * g.units.filter((u) => isPolice(u.type) && !u.external).reduce((n, u) => n + u.busy, 0)) /
      (g.elapsed * g.roster.length || 1),
  )
  const score = count
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            (resolved * 68 + timely * 27 - done.reduce((s, i) => s + i.excess * 6, 0)) / count +
              Math.min(5, g.patrolTime / 1800),
          ),
        ),
      )
    : 0
  const xp =
    g.mode === 'Career'
      ? Math.floor(
          (g.elapsed >= 28800 ? 60 : 0) +
            resolved * 12 +
            major * 30 +
            help * 4 +
            timely * 4 +
            done.filter((i) => !i.excess).length * 3 +
            done.filter((i) => i.needs.length > 1).length * 5,
        )
      : 0
  const funding =
    g.mode === 'Career'
      ? Math.round(
          ((g.elapsed >= 28800 ? 1000 : 0) +
            xp * 6 +
            score * Math.min(resolved, 10) * 2 +
            (g.xp + xp >= levels[g.level] ? 1500 : 0)) *
            g.config.funding,
        )
      : 0
  return {
    date: g.date,
    shift: g.shift,
    count,
    resolved,
    handover: count - resolved,
    average: average(responses),
    grades,
    timely,
    busy,
    requests: g.requests,
    help,
    major,
    xp,
    funding,
    score,
    breakdown: ['Routine', 'Public order', 'Safeguarding', 'Medical', 'Traffic', 'Airport', 'Major'].map(
      (c) => done.filter((i) => i.category === c).length,
    ),
    staff: g.officers.length,
    capacity: g.capacity.reduce((a, b) => a + b, 0),
  }
}
export function finish(g: Game) {
  if (g.phase !== 'Handover') return
  const r = debrief(g)
  g.history.push(r)
  g.funds += r.funding
  g.xp += r.xp
  g.level = levels.filter((x) => g.xp >= x).length
  award(g, 'First Shift')
  if (g.history.length >= 10) award(g, 'Experienced Controller')
  if (g.history.reduce((a, h) => a + h.help, 0) >= 10) award(g, 'Helping Hand')
  if (r.timely >= 5 && r.score >= 90) award(g, 'Reliable Response')
  for (const i of g.incidents)
    if (!i.done) log(g, 'Control', ref(i.id) + ' handed to next team.', 'Incident', i)
  g.phase = 'Review'
  g.speed = 0
}
export function nextShift(g: Game) {
  if (g.phase !== 'Review') return
  if (g.mode === 'Sandbox') {
    g.date += Math.max(1, Math.ceil(g.elapsed / 86400))
    g.elapsed = 0
    g.phase = 'Briefing'
    g.disruption = ''
    return
  }
  const end = Math.max(g.start + g.elapsed, g.start + 28800)
  const slot = Math.ceil((end - 21600) / 28800)
  g.date += Math.floor(slot / 3)
  g.shift = shifts[slot % 3]
  g.start = 21600 + (slot % 3) * 28800
  g.elapsed = 0
  g.earliest = g.date * 86400 + g.start
  g.length = 28800
  g.phase = 'Briefing'
  g.disruption = ''
}
