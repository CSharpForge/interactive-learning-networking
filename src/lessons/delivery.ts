import type { FleetServer, Lesson, Params, SeqMessage, Status, Step } from '../story/types'
import { actor, chip, m, sequence } from './helpers'

/* ---------- 7: the TCP handshake ---------- */

const RTT = 40
const TIMEOUT = 1000

function handshakeStory(p: Params): Step[] {
  const lost = p.synLost === true
  const rows = lost ? 4 : 3
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let time = 0
  let open = 0

  const push = (key: string, tag: Step['tag'], me: [Status, string], srv: [Status, string]) =>
    steps.push({
      key, tag,
      scene: sequence([actor('you', me[0], chip(me[1])), actor('server', srv[0], chip(srv[1]))], sent, rows),
      metrics: [m('messages', sent.length, 'count', sent.length > 0 ? 'ok' : 'idle'), m('time', time > 0 ? time : null, 'ms', time > 0 ? (lost ? 'fail' : 'ok') : 'idle'), m('open', open, 'count', open ? 'ok' : 'idle')],
      params: { rtt: RTT, timeout: TIMEOUT, total: RTT + (lost ? TIMEOUT : 0) },
    })

  push('idle', 'trigger', ['idle', 'chips.closed'], ['idle', 'chips.listening'])
  if (lost) {
    sent.push({ from: 0, to: 1, label: 'SYN', kind: 'lost' })
    push('synLost', 'problem', ['running', 'chips.synSent'], ['idle', 'chips.listening'])
    sent[0] = { ...sent[0], kind: 'lost' }
    time = TIMEOUT
    sent.push({ from: 0, to: 1, label: 'SYN', kind: 'ok' })
    push('retry', 'build', ['running', 'chips.synSent'], ['idle', 'chips.listening'])
  } else {
    sent.push({ from: 0, to: 1, label: 'SYN', kind: 'ok' })
    push('syn', 'build', ['running', 'chips.synSent'], ['idle', 'chips.listening'])
  }
  sent.push({ from: 1, to: 0, label: 'SYN-ACK', kind: 'ok' })
  time += RTT
  push('synack', 'build', ['running', 'chips.synSent'], ['running', 'chips.synReceived'])
  sent.push({ from: 0, to: 1, label: 'ACK', kind: 'ok' })
  open = 1
  push('ack', 'deploy', ['ok', 'chips.established'], ['ok', 'chips.established'])
  push('ready', 'idea', ['ok', 'chips.established'], ['ok', 'chips.established'])
  return steps
}

export const handshake: Lesson = {
  id: 'handshake',
  minutes: 3,
  controls: [{ id: 'synLost', kind: 'toggle' }],
  defaults: { synLost: false },
  story: handshakeStory,
}

/* ---------- 8: ports ---------- */

const APPS = [
  { id: 'web', icon: 'globe', hue: 'mint' as const, port: 443 },
  { id: 'mail', icon: 'mail', hue: 'butter' as const, port: 25 },
  { id: 'ssh', icon: 'terminal', hue: 'sky' as const, port: 22 },
  { id: 'db', icon: 'cache', hue: 'peach' as const, port: 5432 },
]

function portsStory(p: Params): Step[] {
  const port = Number(p.port)
  const target = APPS.find((a) => a.port === port)
  const steps: Step[] = []

  const push = (key: string, tag: Step['tag'], host: { status: Status; chipKey?: string }, mode: 'idle' | 'deliver', text?: string) => {
    const servers: FleetServer[] = APPS.map((a) => ({
      id: a.id, icon: a.icon, hue: a.hue,
      status: mode === 'deliver' && a === target ? 'ok' : 'idle',
      traffic: mode === 'deliver' && a === target ? 1 : mode === 'idle' ? 0.5 : 0,
      chip: chip('chips.port', { p: a.port }),
    }))
    steps.push({
      key, tag, text,
      scene: { kind: 'fleet', lb: { id: 'host', icon: 'server', hue: 'violet', status: host.status, chip: host.chipKey ? chip(host.chipKey, { p: port }) : undefined }, servers },
      metrics: [m('port', port, 'count', 'ok'), m('apps', APPS.length, 'count', 'ok'), m('delivered', mode === 'deliver' ? 1 : 0, 'count', mode === 'deliver' ? 'ok' : 'idle')],
      params: { port, app: target ? `t:nodes.${target.id}` : '' },
    })
  }

  push('host', 'trigger', { status: 'idle' }, 'idle')
  push('arrive', 'build', { status: 'running', chipKey: 'chips.toPort' }, 'idle')
  if (target) {
    push('deliver', 'result', { status: 'ok', chipKey: 'chips.toPort' }, 'deliver')
    push('others', 'idea', { status: 'ok', chipKey: 'chips.toPort' }, 'deliver')
  } else {
    push('refused', 'problem', { status: 'fail', chipKey: 'chips.noListener' }, 'idle')
    push('othersClosed', 'idea', { status: 'fail', chipKey: 'chips.noListener' }, 'idle')
  }
  return steps
}

export const ports: Lesson = {
  id: 'ports',
  minutes: 3,
  controls: [{ id: 'port', kind: 'select', options: ['443', '25', '22', '5432', '8080'] }],
  defaults: { port: '443' },
  story: portsStory,
}

/* ---------- 9: TCP vs UDP ---------- */

function tcpUdpStory(p: Params): Step[] {
  const udp = p.protocol === 'udp'
  const rows = udp ? 4 : 7
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let delivered = 0
  let lostNow = 0
  let delay = 0

  const push = (key: string, tag: Step['tag'], me: Status, srv: Status) =>
    steps.push({
      key, tag,
      scene: sequence([actor('you', me, chip(udp ? 'chips.udp' : 'chips.tcp')), actor('server', srv, chip('chips.got', { n: delivered }))], sent, rows),
      metrics: [m('delivered', delivered, 'count', delivered === 4 ? 'ok' : 'idle'), m('lost', lostNow, 'count', lostNow > 0 ? 'fail' : 'ok'), m('delay', delay, 'ms', delay > 0 ? 'running' : 'ok')],
      params: { delay: 120 },
    })

  sent.push({ from: 0, to: 1, label: 'D1', kind: 'ok' }, { from: 0, to: 1, label: 'D2', kind: 'ok' })
  delivered = 2
  push('send', 'trigger', 'running', 'running')
  sent.push({ from: 0, to: 1, label: 'D3', kind: 'lost' })
  lostNow = 1
  push('loss', 'problem', 'running', 'running')
  sent.push({ from: 0, to: 1, label: 'D4', kind: 'ok' })
  delivered = 3
  push('next', 'build', 'running', 'running')

  if (udp) {
    push('udpMoveOn', 'result', 'ok', 'ok')
    push('udpWhy', 'idea', 'ok', 'ok')
    return steps
  }
  sent.push({ from: 1, to: 0, label: 'ACK 3', kind: 'ok' })
  push('dup', 'build', 'running', 'running')
  sent.push({ from: 0, to: 1, label: 'D3', kind: 'ok' })
  delay = 120
  push('resend', 'deploy', 'running', 'running')
  sent.push({ from: 1, to: 0, label: 'ACK 5', kind: 'ok' })
  delivered = 4
  lostNow = 0
  push('done', 'result', 'ok', 'ok')
  push('tcpWhy', 'idea', 'ok', 'ok')
  return steps
}

export const tcpVsUdp: Lesson = {
  id: 'tcp-vs-udp',
  minutes: 3,
  controls: [{ id: 'protocol', kind: 'select', options: ['tcp', 'udp'] }],
  defaults: { protocol: 'tcp' },
  story: tcpUdpStory,
}
