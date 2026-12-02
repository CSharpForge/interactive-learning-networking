import type { Lesson, Params, Status, Step } from '../story/types'
import { chip, m, route, stack } from './helpers'

/* ---------- 1: the journey of a web request ---------- */

const PATH = ['you', 'router', 'isp', 'core', 'server']
// One-way delay (ms) of each link: you-router, router-ISP, ISP-backbone, backbone-server.
const LATENCY: Record<string, number[]> = { near: [2, 8, 12, 18], far: [2, 8, 12, 95] }

function journeyStory(p: Params): Step[] {
  const lat = LATENCY[String(p.server)] ?? LATENCY.near
  const oneWay = lat.reduce((a, b) => a + b, 0)
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  let hops = 0
  let ms = 0
  let rtt: number | null = null

  const push = (key: string, at: string, packet: string, tag: Step['tag']) =>
    steps.push({
      key, tag,
      scene: route(PATH, st, at, packet),
      metrics: [m('hops', hops, 'count', hops > 0 ? 'ok' : 'idle'), m('oneWay', ms > 0 ? ms : null, 'ms', ms > 0 ? 'ok' : 'idle'), m('rtt', rtt, 'ms', rtt !== null ? 'ok' : 'idle')],
      params: { oneWay, rtt: oneWay * 2, hops: 4, last: lat[3] },
    })

  st.you = 'running'
  push('click', 'you', 'URL', 'trigger')
  st.you = 'ok'; st.router = 'running'; hops = 1; ms += lat[0]
  push('router', 'router', 'GET /', 'build')
  st.router = 'ok'; st.isp = 'running'; hops = 2; ms += lat[1]
  push('isp', 'isp', 'GET /', 'build')
  st.isp = 'ok'; st.core = 'running'; hops = 3; ms += lat[2]
  push('core', 'core', 'GET /', 'build')
  st.core = 'ok'; st.server = 'running'; hops = 4; ms += lat[3]
  push('server', 'server', 'GET /', 'deploy')
  st.server = 'ok'
  push('reply', 'core', 'HTML', 'deploy')
  rtt = oneWay * 2
  st.you = 'ok'
  push('home', 'you', 'HTML', 'result')
  return steps
}

export const webJourney: Lesson = {
  id: 'web-journey',
  minutes: 3,
  controls: [{ id: 'server', kind: 'select', options: ['near', 'far'] }],
  defaults: { server: 'near' },
  story: journeyStory,
}

/* ---------- 2: hops and TTL ---------- */

const TTL_PATH = ['you', 'router', 'isp', 'core1', 'core2', 'server']
const ROUTERS = ['router', 'isp', 'core1', 'core2']

function ttlStory(p: Params): Step[] {
  const ttl = Number(p.ttl)
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  let hops = 0
  let delivered: number | null = null
  let left = ttl

  const push = (key: string, text: string, at: string, packet: string, tag: Step['tag'], chips = {}, extra = {}) =>
    steps.push({
      key, text, tag,
      scene: route(TTL_PATH, st, at, packet, chips),
      metrics: [m('ttl', left, 'count', left <= 0 ? 'fail' : 'ok'), m('hops', hops, 'count', hops > 0 ? 'ok' : 'idle'), m('delivered', delivered, 'count', delivered === null ? 'idle' : delivered ? 'ok' : 'fail')],
      params: { ttl, left, ...extra },
    })

  st.you = 'running'
  push('send', 'send', 'you', `TTL ${ttl}`, 'trigger', { you: chip('chips.ttl', { n: ttl }) })
  st.you = 'ok'
  for (const [i, id] of ROUTERS.entries()) {
    hops = i + 1
    left = ttl - hops
    if (left <= 0) {
      st[id] = 'fail'
      push(`expired`, 'expired', id, 'TTL 0', 'problem', { [id]: chip('chips.ttl', { n: 0 }) }, { node: `t:nodes.${id}`, hops })
      st.you = 'running'
      push('icmp', 'icmp', 'you', 'ICMP', 'result', {}, { node: `t:nodes.${id}`, hops })
      return steps
    }
    st[id] = 'running'
    push(`hop-${hops}`, 'hop', id, `TTL ${left}`, 'build', { [id]: chip('chips.ttl', { n: left }) }, { n: hops, node: `t:nodes.${id}` })
    st[id] = 'ok'
  }
  hops = 5
  st.server = 'running'
  delivered = 1
  push('arrive', 'arrive', 'server', `TTL ${left}`, 'deploy', { server: chip('chips.ttl', { n: left }) })
  st.server = 'ok'
  st.you = 'ok'
  push('reply', 'reply', 'you', 'HTML', 'result')
  return steps
}

export const hopsAndTtl: Lesson = {
  id: 'hops-and-ttl',
  minutes: 3,
  controls: [{ id: 'ttl', kind: 'slider', min: 1, max: 8, step: 1, unit: 'count' }],
  defaults: { ttl: 3 },
  story: ttlStory,
}

/* ---------- 3: what is inside a packet ---------- */

const HEADERS: Record<string, number> = { tcp: 20, ip: 20, eth: 18 }
const ORDER = ['data', 'tcp', 'ip', 'eth'] as const

function anatomyStory(p: Params): Step[] {
  const payload = Number(p.payload)
  const steps: Step[] = []
  const hue = { data: 'mint', tcp: 'sky', ip: 'butter', eth: 'peach' } as const

  const push = (key: string, present: number, fresh: string | null, tag: Step['tag'], text?: string) => {
    const layers = ORDER.map((id, i) => {
      const here = i === 0 || i <= present
      const status: Status = id === fresh ? 'running' : here ? 'ok' : 'skipped'
      return { id, hue: hue[id], status, chip: here ? chip('chips.bytes', { n: id === 'data' ? payload : HEADERS[id] }) : undefined }
    })
    const headers = ORDER.slice(1, present + 1).reduce((a, id) => a + HEADERS[id], 0)
    const total = payload + headers
    steps.push({
      key, text, tag,
      scene: stack(layers),
      metrics: [
        m('payload', payload, 'B', 'ok'),
        m('headers', headers, 'B', headers > 0 ? 'ok' : 'idle'),
        m('total', total, 'B', 'ok'),
        m('overhead', Math.round((headers / total) * 100), 'pct', headers > 0 ? (headers / total > 0.2 ? 'fail' : 'ok') : 'idle'),
      ],
      params: { payload, total: payload + 58, overhead: Math.round((58 / (payload + 58)) * 100), headers: 58 },
    })
  }

  push('data', 0, 'data', 'trigger')
  push('tcp', 1, 'tcp', 'build')
  push('ip', 2, 'ip', 'build')
  push('eth', 3, 'eth', 'build')
  push('send', 3, null, 'deploy')
  push('overhead', 3, null, 'idea')
  return steps
}

export const packetAnatomy: Lesson = {
  id: 'packet-anatomy',
  minutes: 3,
  controls: [{ id: 'payload', kind: 'slider', min: 100, max: 1400, step: 100, unit: 'B' }],
  defaults: { payload: 500 },
  story: anatomyStory,
}
