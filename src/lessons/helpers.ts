import type { Chip, Hue, Metric, RouteState, SeqActor, SeqMessage, SequenceState, StackLayer, StackState, Status, Unit } from '../story/types'

export const m = (id: string, n: number | null, unit: Unit, state: Status = 'idle'): Metric => ({ id, n, unit, state })
export const chip = (key: string, params?: Chip['params']): Chip => ({ key, params })

const STYLE: Record<string, { icon: string; hue: Hue }> = {
  you: { icon: 'laptop', hue: 'violet' },
  router: { icon: 'router', hue: 'butter' },
  isp: { icon: 'cloud', hue: 'sky' },
  core: { icon: 'router', hue: 'sky' },
  core1: { icon: 'router', hue: 'sky' },
  core2: { icon: 'router', hue: 'peach' },
  server: { icon: 'server', hue: 'mint' },
  resolver: { icon: 'book', hue: 'peach' },
  root: { icon: 'globe', hue: 'violet' },
  tld: { icon: 'globe', hue: 'butter' },
  auth: { icon: 'server', hue: 'sky' },
  cdn: { icon: 'cloud', hue: 'mint' },
  origin: { icon: 'server', hue: 'peach' },
  interca: { icon: 'server', hue: 'butter' },
  rootca: { icon: 'globe', hue: 'violet' },
}

/** A route scene: node ids in order, a status per node, where the packet is, and what it carries. */
export function route(ids: string[], st: Record<string, Status>, at: string, packet: string, chips: Record<string, Chip | undefined> = {}): RouteState {
  return {
    kind: 'route',
    commit: packet,
    at: Math.max(0, ids.indexOf(at)),
    nodes: ids.map((id) => ({ id, ...STYLE[id], status: st[id] ?? 'idle', chip: chips[id] })),
  }
}

export function actor(id: string, status: Status, chipSpec?: Chip, style?: { icon: string; hue: Hue }): SeqActor {
  return { id, ...(style ?? STYLE[id]), status, chip: chipSpec }
}

export function sequence(actors: SeqActor[], messages: SeqMessage[], rows: number): SequenceState {
  return { kind: 'sequence', actors, messages: [...messages], rows }
}

export function stack(layers: StackLayer[]): StackState {
  return { kind: 'stack', layers }
}
