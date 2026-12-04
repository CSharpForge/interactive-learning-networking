import type { Lesson, Params, SeqMessage, Status, Step } from '../story/types'
import { actor, chip, m, route, sequence } from './helpers'

/* ---------- 13: ARP, from an IP address to the next device ---------- */

function arpStory(p: Params): Step[] {
  const cached = p.cached === true
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let time: number | null = null
  const push = (key: string, tag: Step['tag'], me: [Status, string], rt: [Status, string]) =>
    steps.push({
      key,
      tag,
      scene: sequence([actor('you', me[0], chip(me[1])), actor('router', rt[0], chip(rt[1], { n: 1 }))], sent, 2),
      metrics: [m('messages', sent.length, 'count', sent.length > 0 ? 'ok' : 'idle'), m('time', time, 'ms', time === null ? 'idle' : 'ok')],
    })

  push('need', 'trigger', ['running', cached ? 'chips.macKnown' : 'chips.macUnknown'], ['idle', 'chips.private'])
  if (cached) {
    time = 0
    push('cacheHit', 'result', ['ok', 'chips.macKnown'], ['idle', 'chips.private'])
    push('send', 'deploy', ['ok', 'chips.macKnown'], ['ok', 'chips.private'])
    return steps
  }
  sent.push({ from: 0, to: 1, label: 'WHO HAS?', kind: 'ok' })
  push('ask', 'build', ['running', 'chips.asking'], ['idle', 'chips.private'])
  sent.push({ from: 1, to: 0, label: 'I DO', kind: 'ok' })
  time = 2
  push('reply', 'build', ['running', 'chips.macKnown'], ['ok', 'chips.private'])
  push('save', 'idea', ['ok', 'chips.macKnown'], ['ok', 'chips.private'])
  push('send', 'deploy', ['ok', 'chips.macKnown'], ['ok', 'chips.private'])
  return steps
}

export const arp: Lesson = {
  id: 'arp',
  minutes: 3,
  controls: [{ id: 'cached', kind: 'toggle' }],
  defaults: { cached: false },
  story: arpStory,
}

/* ---------- 14: who signed this certificate? ---------- */

function chainStory(p: Params): Step[] {
  const trusted = p.trusted === true
  const ids = ['you', 'server', 'interca', 'rootca']
  const st: Record<string, Status> = {}
  let checks = 0
  const steps: Step[] = []
  const push = (key: string, at: string, tag: Step['tag'], chips = {}) =>
    steps.push({
      key,
      tag,
      scene: route(ids, st, at, 'cert', chips),
      metrics: [m('checks', checks, 'count', checks === 3 ? 'ok' : checks > 0 ? 'running' : 'idle'), m('chain', 3, 'count', 'ok')],
    })

  st.you = 'running'; st.server = 'running'
  push('present', 'server', 'trigger', { server: chip('chips.sendsChain') })
  st.server = 'ok'; checks = 1
  push('leaf', 'server', 'test', { server: chip('chips.nameOk') })
  st.interca = 'ok'; checks = 2
  push('inter', 'interca', 'test', { interca: chip('chips.signedServer') })
  if (trusted) {
    st.rootca = 'ok'; st.you = 'ok'; checks = 3
    push('trusted', 'rootca', 'result', { rootca: chip('chips.inTrustList') })
    return steps
  }
  st.rootca = 'fail'; st.you = 'fail'
  push('untrusted', 'rootca', 'problem', { rootca: chip('chips.notInList') })
  return steps
}

export const certChain: Lesson = {
  id: 'cert-chain',
  minutes: 3,
  controls: [{ id: 'trusted', kind: 'toggle' }],
  defaults: { trusted: false },
  story: chainStory,
}

/* ---------- 15: bandwidth and latency ---------- */

export const FILES: Record<string, { bytes: number }> = { page: { bytes: 50_000 }, photo: { bytes: 3_000_000 }, movie: { bytes: 1_000_000_000 } }
export const RTT_MS = 80
const SLOW = 50_000_000 // bits per second
const FAST = 500_000_000

export function transferMs(file: string, bitsPerSecond: number): number {
  return ((FILES[file].bytes * 8) / bitsPerSecond) * 1000
}

function bandwidthStory(p: Params): Step[] {
  const file = String(p.file)
  const fast = p.faster === true
  const bw = fast ? FAST : SLOW
  const xfer = transferMs(file, bw)
  const other = transferMs(file, fast ? SLOW : FAST)
  const total = RTT_MS + xfer
  const otherTotal = RTT_MS + other
  const ids = ['you', 'router', 'core', 'server']
  const st: Record<string, Status> = {}
  const big = xfer >= 10_000
  const unit = big ? 's' : 'ms'
  const val = (ms: number) => (big ? Math.round(ms / 1000) : Math.round(ms))
  const steps: Step[] = []
  const push = (key: string, at: string, tag: Step['tag'], lat: number | null, tr: number | null) =>
    steps.push({
      key,
      tag,
      scene: route(ids, st, at, file === 'page' ? 'page' : file === 'photo' ? 'photo' : 'movie'),
      metrics: [m('latency', lat, 'ms', lat === null ? 'idle' : 'running'), m('transfer', tr === null ? null : val(tr), unit, tr === null ? 'idle' : 'running'), m('total', lat !== null && tr !== null ? val(lat + tr) : null, unit, lat !== null && tr !== null ? 'ok' : 'idle')],
      params: { file: `t:files.${file}`, rtt: RTT_MS, xfer: val(xfer), unit: `t:unitName.${big ? 's' : 'ms'}`, total: val(total), other: val(other), otherTotal: val(otherTotal), mbps: bw / 1_000_000, share: Math.round((RTT_MS / total) * 100), saved: val(Math.abs(total - otherTotal)) },
    })

  st.you = 'running'
  push('link', 'you', 'trigger', null, null)
  st.you = 'ok'; st.server = 'running'
  push('latency', 'server', 'build', RTT_MS, null)
  st.server = 'ok'
  push('transfer', 'server', 'build', RTT_MS, xfer)
  push('total', 'you', 'result', RTT_MS, xfer)
  push('upgrade', 'you', 'idea', RTT_MS, xfer)
  return steps
}

export const bandwidthLatency: Lesson = {
  id: 'bandwidth-latency',
  minutes: 3,
  controls: [
    { id: 'file', kind: 'select', options: ['page', 'photo', 'movie'] },
    { id: 'faster', kind: 'toggle' },
  ],
  defaults: { file: 'page', faster: false },
  story: bandwidthStory,
}

/* ---------- 16: why IPv6 exists ---------- */

function ipv6Story(p: Params): Step[] {
  const v6 = p.ipv6 === true
  const devices = 6
  const ids = ['you', 'router', 'server']
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  const push = (key: string, at: string, tag: Step['tag'], publicIps: number, chips = {}) =>
    steps.push({
      key,
      tag,
      scene: route(ids, st, at, v6 ? 'IPv6' : 'IPv4', chips),
      metrics: [m('devices', devices, 'count', 'ok'), m('publicIps', publicIps, 'count', publicIps === devices ? 'ok' : 'running')],
      params: { n: devices },
    })

  st.you = 'running'
  push('many', 'you', 'trigger', 0)
  st.you = 'ok'; st.router = 'running'
  if (!v6) {
    push('one', 'router', 'build', 1, { router: chip('chips.publicIp') })
    st.router = 'ok'
    push('limit', 'router', 'problem', 1, { router: chip('chips.nat') })
    st.server = 'ok'
    push('shared', 'server', 'result', 1, { router: chip('chips.nat') })
    return steps
  }
  push('block', 'router', 'build', devices, { router: chip('chips.block') })
  st.router = 'ok'; st.server = 'ok'
  push('direct', 'server', 'deploy', devices, { router: chip('chips.firewall') })
  push('size', 'server', 'idea', devices, { router: chip('chips.firewall') })
  return steps
}

export const ipv6: Lesson = {
  id: 'ipv6',
  minutes: 3,
  controls: [{ id: 'ipv6', kind: 'toggle' }],
  defaults: { ipv6: false },
  story: ipv6Story,
}
