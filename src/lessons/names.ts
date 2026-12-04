import type { FleetServer, Lesson, Params, Status, Step } from '../story/types'
import { actor, chip, m, route, sequence } from './helpers'
import type { SeqMessage } from '../story/types'

/* ---------- 4: getting an address (DHCP) ---------- */

function dhcpStory(p: Params): Step[] {
  const renew = p.renew === true
  const all: { label: string; from: number; to: number }[] = renew
    ? [{ label: 'REQUEST', from: 0, to: 1 }, { label: 'ACK', from: 1, to: 0 }]
    : [{ label: 'DISCOVER', from: 0, to: 1 }, { label: 'OFFER', from: 1, to: 0 }, { label: 'REQUEST', from: 0, to: 1 }, { label: 'ACK', from: 1, to: 0 }]
  const rows = all.length
  const steps: Step[] = []
  const sent: SeqMessage[] = []

  const push = (key: string, tag: Step['tag'], me: { status: Status; chipKey: string }, router: { status: Status; chipKey?: string }, time: number, leased: boolean) =>
    steps.push({
      key, tag, text: renew && (key === 'request' || key === 'ack') ? `${key}Renew` : undefined,
      scene: sequence([actor('you', me.status, chip(me.chipKey)), actor('router', router.status, router.chipKey ? chip(router.chipKey) : undefined)], sent, rows),
      metrics: [m('messages', sent.length, 'count', sent.length > 0 ? 'ok' : 'idle'), m('time', time > 0 ? time : null, 'ms', time > 0 ? 'ok' : 'idle'), m('lease', leased ? 24 : null, 'h', leased ? 'ok' : 'idle')],
      params: { renew: renew ? 1 : 0 },
    })

  push('join', 'trigger', { status: 'running', chipKey: renew ? 'chips.oldIp' : 'chips.noIp' }, { status: 'idle', chipKey: 'chips.pool' }, 0, false)
  let time = 0
  for (const [i, msg] of all.entries()) {
    sent.push({ from: msg.from, to: msg.to, label: msg.label, kind: 'ok' })
    time += 5
    const last = i === all.length - 1
    push(msg.label.toLowerCase(), last ? 'result' : 'build',
      { status: last ? 'ok' : 'running', chipKey: last ? 'chips.newIp' : renew ? 'chips.oldIp' : 'chips.noIp' },
      { status: 'running', chipKey: 'chips.pool' }, time, last)
  }
  push('use', 'idea', { status: 'ok', chipKey: 'chips.newIp' }, { status: 'ok', chipKey: 'chips.leased' }, time, true)
  return steps
}

export const dhcp: Lesson = {
  id: 'dhcp',
  minutes: 3,
  controls: [{ id: 'renew', kind: 'toggle' }],
  defaults: { renew: false },
  story: dhcpStory,
}

/* ---------- 5: DNS ---------- */

const DNS_PATH = ['you', 'resolver', 'root', 'tld', 'auth']

function dnsStory(p: Params): Step[] {
  const cached = p.cached === true
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  let queries = 0
  let ms = 0

  const push = (key: string, at: string, packet: string, tag: Step['tag'], chips = {}) =>
    steps.push({
      key, tag,
      scene: route(DNS_PATH, st, at, packet, chips),
      metrics: [m('queries', queries, 'count', queries > 0 ? 'ok' : 'idle'), m('time', ms > 0 ? ms : null, 'ms', ms > 0 ? 'ok' : 'idle')],
      params: { time: cached ? 10 : 85 },
    })

  st.you = 'running'
  push('ask', 'you', 'A?', 'trigger')
  st.you = 'ok'; st.resolver = 'running'; ms = 10
  if (cached) {
    push('hit', 'resolver', '203.0.113.7', 'result', { resolver: chip('chips.cacheHit') })
    st.resolver = 'ok'; st.you = 'ok'
    push('answerCached', 'you', '203.0.113.7', 'deploy')
    push('connect', 'you', 'GET /', 'idea')
    return steps
  }
  push('miss', 'resolver', 'A?', 'problem', { resolver: chip('chips.cacheMiss') })
  st.resolver = 'ok'; st.root = 'running'; queries = 1; ms += 20
  push('root', 'root', 'NS?', 'build', { root: chip('chips.refers', { to: '.org' }) })
  st.root = 'ok'; st.tld = 'running'; queries = 2; ms += 25
  push('tld', 'tld', 'NS?', 'build', { tld: chip('chips.refers', { to: 'ns1' }) })
  st.tld = 'ok'; st.auth = 'running'; queries = 3; ms += 30
  push('auth', 'auth', '203.0.113.7', 'deploy', { auth: chip('chips.answers') })
  st.auth = 'ok'; st.resolver = 'ok'
  push('answer', 'resolver', '203.0.113.7', 'result', { resolver: chip('chips.saved') })
  st.you = 'ok'
  push('connect', 'you', 'GET /', 'idea')
  return steps
}

export const dns: Lesson = {
  id: 'dns',
  minutes: 3,
  controls: [{ id: 'cached', kind: 'toggle' }],
  defaults: { cached: false },
  story: dnsStory,
}

/* ---------- 6: NAT ---------- */

const DEVICES = [
  { id: 'phone', icon: 'phone', hue: 'sky' as const, ip: 11, port: 40012 },
  { id: 'laptop', icon: 'laptop', hue: 'violet' as const, ip: 12, port: 40873 },
  { id: 'tv', icon: 'tv', hue: 'butter' as const, ip: 13, port: 41540 },
  { id: 'cam', icon: 'camera', hue: 'peach' as const, ip: 14, port: 42201 },
]

function natStory(p: Params): Step[] {
  const n = Number(p.devices)
  const devs = DEVICES.slice(0, n)
  const steps: Step[] = []

  const push = (key: string, tag: Step['tag'], o: { router: Status; chipOf: (d: (typeof DEVICES)[number], i: number) => ReturnType<typeof chip> | undefined; status: (i: number) => Status; lit: (i: number) => boolean; ports: number }) => {
    const servers: FleetServer[] = devs.map((d, i) => ({ id: d.id, icon: d.icon, hue: d.hue, status: o.status(i), traffic: o.lit(i) ? 1 : 0, chip: o.chipOf(d, i) }))
    steps.push({
      key, tag,
      scene: { kind: 'fleet', lb: { id: 'natrouter', icon: 'router', hue: 'butter', status: o.router, chip: chip('chips.publicIp') }, servers },
      metrics: [m('devices', n, 'count', 'ok'), m('publicIps', 1, 'count', 'ok'), m('ports', o.ports, 'count', o.ports > 0 ? 'ok' : 'idle')],
      params: { n, first: DEVICES[0].port },
    })
  }

  const priv = (d: (typeof DEVICES)[number]) => chip('chips.private', { n: d.ip })
  const mapped = (d: (typeof DEVICES)[number]) => chip('chips.mapped', { n: d.ip, p: d.port })
  push('private', 'trigger', { router: 'idle', chipOf: priv, status: () => 'idle', lit: () => true, ports: 0 })
  push('send', 'build', { router: 'running', chipOf: priv, status: () => 'running', lit: () => true, ports: 0 })
  push('rewrite', 'deploy', { router: 'running', chipOf: mapped, status: () => 'ok', lit: () => true, ports: n })
  push('reply', 'result', { router: 'ok', chipOf: mapped, status: (i) => (i === 0 ? 'ok' : 'idle'), lit: (i) => i === 0, ports: n })
  push('why', 'idea', { router: 'ok', chipOf: priv, status: () => 'idle', lit: () => true, ports: n })
  return steps
}

export const nat: Lesson = {
  id: 'nat',
  minutes: 3,
  controls: [{ id: 'devices', kind: 'slider', min: 1, max: 4, step: 1, unit: 'count' }],
  defaults: { devices: 3 },
  story: natStory,
}
