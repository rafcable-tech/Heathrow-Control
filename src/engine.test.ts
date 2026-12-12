import { describe, it, expect } from 'vitest'
import { type Game, standard, police, free } from './model'
import { create, invalid, setup, buy, levels, autoRoster } from './career'
import {
  begin,
  sandboxAdd,
  sandboxRemove,
  eta,
  dispatch,
  patrol,
  request,
  finish,
  tick,
  extend,
  move,
  nextShift,
  debrief,
} from './engine'
import { report, missing, status, templates } from './incidents'
import { places, projects, route, zones, point } from './geography'
import { restore } from './save'
function game() {
  const g = create(
    'Career',
    { ...standard, autoMajor: false, autoHelp: false, frequency: 0, escalation: 0 },
    123,
  )
  expect(begin(g)).toBe('')
  return g
}
function pass(g: Game, s: number) {
  tick(g, (s * 50) / g.speed)
}
describe('clock', () => {
  it('respects pause, speeds and fractional seconds', () => {
    const g = game()
    g.speed = 0
    tick(g, 5000)
    expect(g.elapsed).toBe(0)
    for (const x of [1, 2, 5, 10]) {
      g.speed = x
      tick(g, 25)
      tick(g, 25)
    }
    expect(g.elapsed).toBe(18)
  })
  it('reproduces events regardless of frame length or rapid speed changes', () => {
    const a = game(),
      b = game()
    a.config.frequency = b.config.frequency = 1
    pass(a, 5400)
    for (let n = 0; n < 300; n++)
      for (const x of [1, 2, 5, 10]) {
        b.speed = x
        tick(b, 50)
      }
    expect(a.incidents).toEqual(b.incidents)
    expect(a.ops).toEqual(b.ops)
  })
})
describe('orders and response', () => {
  it('all points connect to base including interior floors', () => {
    for (const p of Object.values(places)) expect(route(projects['Control base'], p)?.at(-1)).toEqual(p)
  })
  it('moves visibly, reaches the assigned floor and resolves only after arrival', () => {
    const g = game(),
      u = g.units[0],
      i = report(g, 'Lost property', 'T4 · Retail arcade', 4, false)
    expect(dispatch(g, u, i)).toBe('')
    const seconds = eta(g, u)
    const x = u.pos.x
    pass(g, 40)
    expect(u.pos.x).not.toBe(x)
    expect(i.progress).toBe(0)
    pass(g, seconds - 41)
    expect(u.status).toBe('Responding')
    pass(g, 1)
    expect(u.status).toBe('On scene')
    expect(u.pos).toEqual(i.pos)
    pass(g, 600)
    expect(i.done).toBeTruthy()
    expect(u.status).toBe('Available')
    expect(g.officers[u.crew[0] - 1].success).toBe(1)
  })
  it('reroutes and cancels without teleportation or double assignment', () => {
    const g = game(),
      u = g.units[0],
      a = report(g, 'Lost property', 'North hotels'),
      b = report(g, 'Lost property', 'South car park')
    dispatch(g, u, a)
    pass(g, 50)
    const pos = { ...u.pos }
    dispatch(g, u, b)
    expect(status(g, a)).toBe('Unassigned')
    expect(u.pos).toEqual(pos)
    expect(u.task).toBe(b.id)
    move(g, u)
    pass(g, 60)
    expect(u.pos).toEqual(pos)
    expect(u.task).toBe(0)
  })
  it('rejects unreachable destinations while retaining the previous order', () => {
    const g = game(),
      u = g.units[0]
    move(g, u, places['South car park'])
    const path = u.path
    expect(move(g, u, point(-1, 101))).toMatch(/unreachable/)
    expect(u.path).toBe(path)
  })
  it('cycles patrol points and returns to the patrol after assistance', () => {
    const g = game(),
      u = g.units[0]
    patrol(g, u, zones['Western district'], 'Western district')
    pass(g, eta(g, u) + 3)
    expect(u.index).toBe(1)
    dispatch(g, u, report(g, 'Lost property', 'T2 forecourt', 4, false))
    pass(g, 1500)
    expect(u.status).toBe('Patrolling')
    expect(u.zone).toBe('Western district')
  })
  it('escalates late calls and auto-pauses on urgent requests', () => {
    const g = game()
    g.config.escalation = 1
    g.config.autoHelp = true
    const i = report(g, 'Lost property', 'Bus station', 3, false)
    pass(g, 1500)
    expect(i.grade).toBe(2)
    expect(g.speed).toBe(0)
    expect(g.elapsed).toBe(1200)
  })
  it('holds a developing incident until support arrives', () => {
    const g = game(),
      i = report(g, 'Passenger dispute', 'T2 forecourt', 3, true)
    i.develop = 'Security'
    dispatch(g, g.units[1], i)
    pass(g, 1000)
    expect(missing(g, i)).toEqual(['Security'])
    expect(i.done).toBe(0)
    expect(request(g, i, 'Security')).toBe('')
    pass(g, 1)
    expect(i.done).toBe(0)
    pass(g, 800)
    expect(i.done).toBeTruthy()
  })
  it('requires all major objectives, even with multiple calls', () => {
    const g = game(),
      i = report(g, 'Terminal evacuation', 'T2 forecourt')
    dispatch(g, g.units[0], i)
    dispatch(g, g.units[1], i)
    request(g, i, 'Ambulance')
    pass(g, 2000)
    expect(i.done).toBe(0)
    expect(missing(g, i)).toEqual(['Fire'])
    request(g, i, 'Fire')
    pass(g, 2500)
    expect(i.done).toBeTruthy()
  })
  it('limits external requests when teams are committed', () => {
    const g = game(),
      i = report(g, 'Missing child')
    g.config.external = 1
    for (const u of g.units) dispatch(g, u, i)
    expect(g.units.some(free)).toBe(false)
    expect(request(g, i, 'Fire')).toBe('')
    expect(request(g, i, 'Ambulance')).toMatch(/No external/)
    expect(g.units.at(-1)?.wait).toBe(240)
  })
  it('arrest leads to transport, processing and release', () => {
    const g = game(),
      u = g.units[0],
      i = report(g, 'Shoplifting', 'T2 forecourt', 3, false)
    dispatch(g, u, i)
    pass(g, eta(g, u) + i.duration)
    expect(u.status).toBe('Transporting')
    expect(move(g, u)).toMatch(/unavailable/)
    pass(g, eta(g, u))
    expect(u.status).toBe('Processing')
    pass(g, 480)
    expect(free(u)).toBe(true)
    expect(g.officers[u.crew[0] - 1].arrests).toBe(1)
  })
  it('dedicated transport frees the attending unit', () => {
    const g = game()
    g.transportAuto = false
    const i = report(g, 'Shoplifting', 'T2 forecourt', 3, false)
    dispatch(g, g.units[1], i)
    pass(g, 700)
    expect(missing(g, i)).toEqual(['Transport'])
    request(g, i, 'Transport')
    const van = g.units.find((u) => u.type === 'Transport')!
    pass(g, eta(g, van) + 1)
    expect(free(g.units[1])).toBe(true)
    expect(van.status).toBe('Transporting')
  })
  it('has distinct incident templates with descriptions and locations', () => {
    expect(new Set(templates.map((x) => x.title)).size).toBeGreaterThanOrEqual(50)
    for (const t of templates) {
      expect(t.details).toBeTruthy()
      expect(t.locations.length).toBeGreaterThan(0)
    }
  })
})
describe('deployment and career', () => {
  it('prevents double assignment and unqualified or duplicate rosters', () => {
    const g = create('Career')
    g.roster[0].crew = g.roster[1].crew
    expect(invalid(g)).toMatch(/different/)
    autoRoster(g)
    g.roster[1].name = g.roster[0].name
    expect(begin(g)).toMatch(/unique/)
    autoRoster(g)
    g.roster[0].crew = []
    expect(invalid(g)).toMatch(/needs/)
    autoRoster(g)
    g.roster[0].crew[0] = g.officers.at(-4)!.id
    expect(invalid(g)).toMatch(/requires/)
  })
  it('builds at least 50 simultaneous units and supports 30 calls', () => {
    const g = create('Sandbox', { ...standard, frequency: 0, autoHelp: false, autoMajor: false })
    g.capacity = police.map(() => 8)
    setup(g)
    begin(g)
    expect(g.units.length).toBeGreaterThanOrEqual(50)
    for (let n = 0; n < 30; n++) dispatch(g, g.units[n], report(g, 'Lost property', undefined, 3, false))
    pass(g, 3000)
    expect(g.incidents.every((i) => i.done)).toBe(true)
  })
  it('awards XP and funding once and permits department growth', () => {
    const g = game()
    g.xp = levels[1] - 1
    const i = report(g, 'Lost property', 'Bus station', 4, false)
    dispatch(g, g.units[0], i)
    pass(g, 28800)
    expect(g.phase).toBe('Handover')
    expect(debrief(g).resolved).toBe(1)
    const cash = g.funds
    finish(g)
    finish(g)
    expect(g.history.length).toBe(1)
    expect(g.level).toBe(2)
    expect(g.funds).toBeGreaterThan(cash)
    nextShift(g)
    expect(g.shift).toBe('Afternoon')
    expect(buy(g, 2)).toBe(false)
    expect(buy(g, 1)).toBe(true)
    expect(g.capacity[1]).toBe(3)
  })
  it('handles overnight shifts, extension and unresolved handover', () => {
    const g = game()
    g.start = 22 * 3600
    report(g, 'Lost property')
    pass(g, 28800)
    extend(g)
    pass(g, 3600)
    finish(g)
    expect(g.history[0].handover).toBe(1)
    nextShift(g)
    expect(g.date).toBe(1)
    expect(g.shift).toBe('Afternoon')
  })
})
describe('persistence', () => {
  it('restores active calls, movement, PRNG and officer histories', () => {
    const g = game()
    dispatch(g, g.units[0], report(g, 'Shoplifting', 'T3 · Retail arcade'))
    pass(g, 24)
    const b = restore(JSON.parse(JSON.stringify(g)))
    expect(b).toEqual(g)
    pass(b, 3000)
    pass(g, 3000)
    expect(b).toEqual(g)
  })
  it('rejects invalid, incompatible or inconsistent data and migrates v0', () => {
    const g = game()
    expect(() => restore({})).toThrow()
    expect(() => restore({ ...g, version: 4 })).toThrow()
    expect(restore({ ...g, version: 0 }).version).toBe(1)
    g.units[1].task = 500
    expect(() => restore(g)).toThrow()
  })
})
describe('special cases', () => {
  it('saves in the middle of a floor transfer with a consistent ETA', () => {
    const g = game(),
      u = g.units[0]
    move(g, u, places['T2 · Retail arcade'])
    const remaining = eta(g, u)
    while (!u.crossing && g.elapsed < remaining) pass(g, 1)
    expect(u.crossing).toBe(true)
    expect(eta(g, u)).toBe(remaining - g.elapsed)
    const b = restore(g)
    pass(b, remaining - g.elapsed)
    expect(b.units[0].pos).toEqual(places['T2 · Retail arcade'])
  })
  it('preserves new qualified leads when scheduling crews', () => {
    const g = create('Career')
    g.level = 4
    g.funds = 50000
    buy(g, 4)
    buy(g, 4, true)
    autoRoster(g)
    expect(g.roster.some((t) => t.type === 'Roads')).toBe(true)
  })
  it('supports a manual-only sandbox with no scheduled end', () => {
    const g = create('Sandbox', { ...standard, frequency: 0 })
    g.length = 0
    begin(g)
    pass(g, 90000)
    expect(g.incidents.length).toBe(0)
    expect(g.phase).toBe('Live')
  })
})
it('can add and remove available units mid-shift in sandbox only', () => {
  const g = create('Sandbox')
  begin(g)
  const count = g.units.length
  sandboxAdd(g, 'Dog')
  expect(g.units.length).toBe(count + 1)
  const u = g.units.at(-1)!
  dispatch(g, u, report(g, 'Lost property'))
  sandboxRemove(g, u)
  expect(g.units.length).toBe(count + 1)
  move(g, u)
  sandboxRemove(g, u)
  expect(g.units.length).toBe(count)
  expect(restore(g)).toEqual(g)
})
it('rejects broken unit paths on import', () => {
  const g = game()
  dispatch(g, g.units[0], report(g, 'Lost property'))
  g.units[0].path = []
  expect(() => restore(g)).toThrow()
})
it('keeps the first three standard reports in order with active patrols', () => {
  const g = game()
  g.config.frequency = 1
  for (const u of g.units.slice(0, 5)) patrol(g, u, [u.pos, u.pos])
  pass(g, 2200)
  expect(g.incidents.slice(0, 3).map((i) => i.title)).toEqual([
    'Lost property',
    'Passenger dispute',
    'Shoplifting',
  ])
})
