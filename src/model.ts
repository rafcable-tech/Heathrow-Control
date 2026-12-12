import { z } from 'zod'
import { valid, type Point } from './geography'
export const police = ['Response', 'Foot', 'Specialist', 'Dog', 'Roads', 'Transport', 'Supervisor'] as const
export const services = ['Ambulance', 'Fire', 'Security', 'Border Force', 'Operations', 'Mutual aid'] as const
export const types = [...police, ...services] as const
export type Kind = (typeof types)[number]
export const roles = [
  'Vehicle response',
  'General response',
  'Specialist response',
  'Dog handling',
  'Roads policing',
  'Transport duties',
  'Supervision',
]
export const categories = [
  'Routine',
  'Public order',
  'Safeguarding',
  'Medical',
  'Traffic',
  'Airport',
  'Major',
]
const num = z.number().nonnegative(),
  str = z.string(),
  flag = z.boolean(),
  kind = z.enum(types),
  pt = z.object({ x: num, y: num, s: str }).refine(valid)
const list = z.array(str),
  numbers = z.array(num)
export const config = z.object({
  frequency: num.max(4),
  complexity: num.max(1),
  major: num.max(1),
  escalation: num.max(1),
  targets: numbers.length(4),
  duration: num,
  external: num,
  delay: num,
  disruption: num,
  funding: num,
  services: z.array(kind),
  weather: str,
  demand: str,
  speed: num,
  autoMajor: flag,
  autoHelp: flag,
  autoEnd: flag,
})
export type Config = z.infer<typeof config>
export const standard: Config = {
  frequency: 1,
  complexity: 0.25,
  major: 0.05,
  escalation: 0.4,
  targets: [8, 12, 20, 30],
  duration: 1,
  external: 2,
  delay: 4,
  disruption: 1,
  funding: 1,
  services: [...services],
  weather: 'Clear',
  demand: 'Automatic',
  speed: 1,
  autoMajor: true,
  autoHelp: true,
  autoEnd: true,
}
export const presets: Record<string, Partial<Config>> = {
  Relaxed: {
    frequency: 0.65,
    complexity: 0.15,
    major: 0.02,
    escalation: 0.15,
    targets: [12, 18, 30, 45],
    duration: 0.8,
    external: 4,
    delay: 2,
    disruption: 0.5,
    funding: 1.5,
  },
  Standard: {
    frequency: 1,
    complexity: 0.25,
    major: 0.05,
    escalation: 0.4,
    targets: [8, 12, 20, 30],
    duration: 1,
    external: 2,
    delay: 4,
    disruption: 1,
    funding: 1,
  },
  Challenging: {
    frequency: 1.5,
    complexity: 0.35,
    major: 0.1,
    escalation: 0.8,
    targets: [6, 10, 15, 25],
    duration: 1.3,
    external: 1,
    delay: 7,
    disruption: 1.5,
    funding: 0.8,
  },
}
const officer = z.object({
  id: num,
  name: str,
  rank: str,
  quals: list,
  kit: str,
  attended: num,
  success: num,
  arrests: num,
  commendations: num,
  record: list,
})
const team = z.object({ name: str, type: kind, crew: numbers, zone: str })
const unit = team.extend({
  id: num,
  pos: pt,
  path: z.array(pt),
  patrol: z.array(pt),
  index: num,
  crossing: flag,
  wait: num,
  total: num,
  task: num,
  busy: num,
  history: numbers,
  external: flag,
  status: z.enum([
    'Available',
    'Patrolling',
    'Moving',
    'Responding',
    'On scene',
    'Awaiting assistance',
    'Transporting',
    'Processing',
    'Returning',
    'Unavailable',
  ]),
})
const event = z.object({
  shift: num.optional(),
  time: num,
  from: str,
  text: str,
  group: str,
  task: num,
  uid: num,
})
const incident = z.object({
  id: num,
  title: str,
  category: str,
  description: str,
  grade: num.int().min(1).max(4),
  location: str,
  pos: pt,
  opened: num,
  arrived: num.nullable(),
  escalate: num,
  develop: str,
  needs: list,
  preferred: kind,
  progress: num,
  duration: num.positive(),
  done: num,
  arrest: flag,
  outcome: str,
  attended: numbers,
  timeline: z.array(event),
  excess: num,
})
const summary = z.object({
  date: num,
  shift: str,
  count: num,
  resolved: num,
  handover: num,
  average: num,
  grades: numbers,
  timely: num,
  busy: num,
  requests: num,
  help: num,
  major: num,
  xp: num,
  funding: num,
  score: num,
  breakdown: numbers,
  staff: num,
  capacity: num,
})
export const schema = z.object({
  version: z.literal(1),
  id: str,
  name: str,
  saved: num,
  mode: z.enum(['Career', 'Sandbox', 'Tutorial']),
  phase: z.enum(['Briefing', 'Live', 'Handover', 'Review']),
  config,
  seed: num,
  date: num,
  shift: str,
  start: num,
  length: num,
  elapsed: num,
  speed: num,
  fraction: num,
  level: num,
  xp: num,
  funds: num,
  capacity: numbers.length(7),
  officers: z.array(officer),
  roster: z.array(team),
  presets: z.record(str, z.array(team)),
  routes: z.record(str, z.array(pt)),
  units: z.array(unit),
  incidents: z.array(incident),
  radio: z.array(event),
  ops: z.array(event),
  history: z.array(summary),
  awards: list,
  next: num,
  activity: num,
  disruption: str,
  requests: num,
  patrolTime: num,
  step: num,
  serial: num,
  transportAuto: flag,
  earliest: num.optional(),
  extra: num.optional(),
})
export type Game = z.infer<typeof schema>
export type Unit = z.infer<typeof unit>
export type Team = z.infer<typeof team>
export type Incident = z.infer<typeof incident>
export type Report = z.infer<typeof summary>
export const rand = (g: Game) => (g.seed = (Math.imul(1664525, g.seed) + 1013904223) >>> 0) / 4294967296
export const pick = <T>(g: Game, arr: readonly T[]) => arr[Math.floor(rand(g) * arr.length)]
export const isPolice = (type: Kind) => types.indexOf(type) < 7
export const free = (u: Unit) => ['Available', 'Patrolling', 'Moving', 'Returning'].includes(u.status)
export const locked = (u: Unit) =>
  ['Transporting', 'Processing', 'Unavailable'].includes(u.status) || u.external
export const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
export const clock = (sec: number) => pad((sec / 3600) % 24) + ':' + pad((sec / 60) % 60)
export const span = (sec: number) => Math.floor(sec / 60) + 'm ' + pad(sec % 60) + 's'
export const now = (g: Game) => g.start + g.elapsed
export const dateText = (day: number) =>
  new Date(Date.UTC(2027, 2, 1 + day)).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
export const money = (n: number) => '£' + n.toLocaleString('en-GB')
export const ref = (n: number) => 'HC-' + String(n).padStart(3, '0')
export const pointCopy = (p: Point) => ({ ...p })
