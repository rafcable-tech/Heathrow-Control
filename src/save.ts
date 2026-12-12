import { set, del, entries } from 'idb-keyval'
import { schema, type Game, types, standard, config, isPolice } from './model'
import { invalid } from './career'
export function restore(input: unknown) {
  if (input && typeof input === 'object' && 'version' in input && input.version === 0)
    input = { ...input, version: 1, transportAuto: true }
  const result = schema.safeParse(input)
  if (!result.success) throw Error('Invalid or incompatible save file.')
  const g = result.data
  const reject = () => {
    throw Error('Inconsistent game data.')
  }
  const id = (n: number) => Number.isSafeInteger(n) && n >= 1
  if (
    (g.phase !== 'Briefing' && invalid(g)) ||
    !id(g.level) ||
    g.config.duration <= 0 ||
    g.config.major > 0.95 ||
    g.config.complexity + g.config.major > 1 ||
    ![1, 2, 5, 10].includes(g.config.speed) ||
    g.config.services.some(isPolice) ||
    g.fraction >= 1 ||
    ![0, 1, 2, 5, 10].includes(g.speed) ||
    g.start >= 86400 ||
    g.date > 100000 ||
    g.step > 8 ||
    !Number.isInteger(g.step) ||
    g.capacity.some((n) => !Number.isSafeInteger(n) || n > 10000)
  )
    reject()
  if (
    (g.phase === 'Review' && !g.history.length) ||
    (g.mode === 'Tutorial' &&
      g.phase === 'Live' &&
      (!g.incidents[0] || (g.step > 4 && g.step < 8 && !g.incidents[1])))
  )
    reject()
  if (
    g.officers.some((o, n) => o.id !== n + 1) ||
    g.roster.some((t) => t.crew.some((n) => !g.officers[n - 1])) ||
    Object.values(g.routes).some((r) => r.length < 2)
  )
    reject()
  if (
    g.incidents.some(
      (i, n) =>
        i.id !== n + 1 ||
        !i.needs.length ||
        i.needs.some((k) => k !== 'Police' && !types.some((t) => t === k)) ||
        (i.develop && i.develop !== 'Police' && !types.some((t) => t === i.develop)),
    )
  )
    reject()
  if (new Set(g.units.map((u) => u.id)).size !== g.units.length) reject()
  if (g.phase !== 'Briefing')
    for (const u of g.units) {
      const assigned = ['Responding', 'On scene', 'Awaiting assistance'].includes(u.status)
      const moving = ['Responding', 'Moving', 'Returning', 'Patrolling', 'Transporting'].includes(u.status)
      if (
        !id(u.id) ||
        assigned !== !!u.task ||
        moving !== !!u.path.length ||
        (u.task && (!g.incidents[u.task - 1] || g.incidents[u.task - 1].done)) ||
        u.history.some((n) => !g.incidents[n - 1]) ||
        u.crew.some((n) => !g.officers[n - 1]) ||
        ((u.status === 'Patrolling' || u.patrol.length) && !u.patrol[u.index]) ||
        (u.status === 'Processing' && !u.wait)
      )
        reject()
    }
  return g
}
export async function save(g: Game) {
  g.saved = Date.now()
  await set(g.id, structuredClone(g))
}
export async function slots() {
  const games: Game[] = [],
    bad: string[] = []
  for (const [key, value] of await entries())
    try {
      const g = restore(value)
      if (g.id !== key) throw Error()
      games.push(g)
    } catch {
      bad.push(String(key))
    }
  return { games: games.sort((a, b) => b.saved - a.saved), bad }
}
export const remove = del
export function copy(g: Game, name: string) {
  return { ...structuredClone(g), id: crypto.randomUUID(), name }
}
export function download(g: Game) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(g)], { type: 'application/json' }))
  a.download = g.name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
export const defaults = {
  config: standard,
  labels: true,
  calls: true,
  routes: false,
  markers: 1,
  reduced: false,
  contrast: false,
  scale: 1,
  notifications: true,
  tutorial: true,
  master: 0.6,
  sounds: true,
  speech: false,
  voice: '',
  volume: 0.8,
  rate: 1,
  urgent: true,
}
export type Pref = typeof defaults
export function preferences(): Pref {
  try {
    const pref = { ...defaults, ...JSON.parse(localStorage.getItem('hc-settings') || '{}') }
    pref.config = config.parse(pref.config)
    if (!(
      pref.scale >= 0.85 &&
      pref.scale <= 1.2 &&
      pref.markers >= 0.7 &&
      pref.markers <= 1.5 &&
      pref.master >= 0 &&
      pref.master <= 1
    ))
      return structuredClone(defaults)
    return pref
  } catch {
    return structuredClone(defaults)
  }
}
