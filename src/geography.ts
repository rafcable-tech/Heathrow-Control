export type Point = { x: number; y: number; s: string }
export const point = (x: number, y: number, s = '') => ({ x, y, s })
export const terminals = ['T5', 'T3', 'T2', 'T4']
export const gates = [point(320, 460), point(704, 470), point(915, 470), point(1060, 790)]
export const scenes = ['', ...terminals.flatMap((t) => [t + 'G', t + '1'])]
export const floorName = (s: string) =>
  s ? s.slice(0, 2) + ' · ' + (s.endsWith('G') ? 'Ground' : 'Level 1') : 'Airport overview'
export const projects: Record<string, Point> = {
  'Control base': point(530, 335),
  'Processing centre': point(1270, 620),
  'Bus station': point(805, 390),
  'Rail interchange': point(805, 555),
  'North hotels': point(950, 125),
  'Bath Road': point(650, 125),
  'West car park': point(195, 500),
  'East car park': point(1340, 430),
  'Cargo district': point(505, 790),
  'South car park': point(850, 820),
  'West retail park': point(120, 700),
  'T4 forecourt': gates[3],
  'T2 forecourt': gates[2],
  'T3 forecourt': gates[1],
  'T5 forecourt': gates[0],
  'Eastern hotels': point(1450, 590),
  'Airport Way': point(1450, 320),
  'North commerce': point(1180, 125),
}
export const places = { ...projects }
export const roads: Point[][] = []
const graph = new Map<string, { p: Point; links: Point[] }>()
const key = (p: Point) => [p.s, p.x, p.y].join('/')
function node(p: Point) {
  if (!graph.has(key(p))) graph.set(key(p), { p, links: [] })
  return graph.get(key(p))!
}
function link(p: Point, q: Point) {
  node(p).links.push(q)
  node(q).links.push(p)
}
function line(...pts: Point[]) {
  roads.push(pts)
  pts.slice(1).forEach((q, i) => link(pts[i], q))
}
const way = (...pairs: number[][]) => line(...pairs.map(([x, y]) => point(x, y)))
way(
  [120, 700],
  [135, 590],
  [195, 500],
  [195, 335],
  [145, 220],
  [205, 125],
  [445, 125],
  [650, 125],
  [805, 125],
  [950, 125],
  [1180, 125],
  [1380, 125],
  [1450, 320],
  [1450, 430],
  [1450, 590],
  [1360, 735],
  [1210, 790],
  [1060, 790],
  [850, 820],
  [655, 810],
  [505, 790],
  [240, 790],
  [120, 700],
)
way(
  [195, 335],
  [395, 335],
  [530, 335],
  [704, 335],
  [805, 335],
  [915, 335],
  [1140, 335],
  [1340, 335],
  [1450, 320],
)
way([805, 125], [805, 335], [805, 390], [805, 470], [805, 555], [805, 620])
way([195, 500], [260, 460], [320, 460], [395, 460], [395, 335])
way(
  [395, 460],
  [395, 585],
  [530, 620],
  [704, 620],
  [805, 620],
  [915, 620],
  [1140, 620],
  [1270, 620],
  [1340, 565],
  [1340, 430],
  [1340, 335],
)
way([704, 335], [704, 390], [704, 470], [704, 555], [704, 620])
way([915, 335], [915, 390], [915, 470], [915, 555], [915, 620])
for (const y of [390, 470, 555]) way([704, y], [805, y], [915, y])
way([1340, 430], [1450, 430])
way([1140, 335], [1140, 620])
export const zones: Record<string, Point[]> = {}
for (const [name, ids] of Object.entries({
  'North district': [4, 5, 17, 2],
  'Terminal link': [2, 12, 3, 13],
  'South district': [8, 9, 11],
  'Western district': [10, 6, 14],
  'Eastern district': [7, 15, 16],
}))
  zones[name] = ids.map((i) => Object.values(projects)[i])
export function hall(s: string) {
  const n = terminals.indexOf(s.slice(0, 2))
  const w = 480 + n * 35
  return [800 - w, 800, 800 + w]
}
for (const [i, t] of terminals.entries()) {
  for (const level of ['G', '1']) {
    const s = t + level,
      xs = hall(s),
      names =
        level === 'G'
          ? ['Baggage reclaim', 'Arrivals hall', 'Assistance desk', 'Café', 'Public concourse', 'Rail lobby']
          : ['Gate lounge', 'Departures hall', 'Seating area', 'Retail arcade', 'Check-in', 'Food court']
    const pts = names.map((name, j) => (places[t + ' · ' + name] = point(xs[j % 3], j < 3 ? 295 : 660, s)))
    for (const y of [295, 475, 660]) line(...xs.map((x) => point(x, y, s)))
    for (const x of xs) line(...[295, 475, 660].map((y) => point(x, y, s)))
    zones[floorName(s)] = pts
  }
  link(gates[i], point(800, 660, t + 'G'))
  link(point(800, 475, t + 'G'), point(800, 475, t + '1'))
}
export const distance = (a: Point, b: Point) => (a.s !== b.s ? 55 : Math.hypot(a.x - b.x, a.y - b.y))
const candidates = scenes.map((s) =>
  Array.from(graph.values())
    .map((v) => v.p)
    .filter((p) => p.s === s),
)
export function nearest(p: Point) {
  return candidates[scenes.indexOf(p.s)]?.reduce((a, b) => (distance(p, a) < distance(p, b) ? a : b))
}
export function where(p: Point) {
  return (
    Object.keys(places)
      .filter((n) => places[n].s === p.s)
      .sort((a, b) => distance(places[a], p) - distance(places[b], p))[0] || floorName(p.s)
  )
}
export function valid(p: Point) {
  return scenes.includes(p.s) && p.x >= 0 && p.x <= 1600 && p.y >= 0 && p.y <= 950
}
export function route(a: Point, b: Point): Point[] | null {
  if (!valid(a) || !valid(b)) return null
  const start = nearest(a),
    goal = nearest(b)
  if (a.s === b.s && distance(a, b) < 60) return [b]
  const queue = new Set([start]),
    cost = new Map([[start, 0]]),
    previous = new Map<Point, Point>()
  while (queue.size) {
    const p = Array.from(queue).reduce((x, y) => (cost.get(x)! < cost.get(y)! ? x : y))
    if (p === goal) {
      const path = [b]
      let k: Point | undefined = p
      while (k) {
        path.unshift(k)
        k = previous.get(k)
      }
      return path
    }
    queue.delete(p)
    for (const q of node(p).links) {
      const next = node(q).p,
        v = cost.get(p)! + distance(p, q)
      if (v < (cost.get(next) ?? Infinity)) {
        cost.set(next, v)
        previous.set(next, p)
        queue.add(next)
      }
    }
  }
  return null
}
export const outside = (p: Point) => (p.s ? gates[terminals.indexOf(p.s.slice(0, 2))] : p)
