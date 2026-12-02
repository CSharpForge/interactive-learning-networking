import type { Lesson, Params, SeqMessage, Status, Step } from '../story/types'
import { actor, chip, m, route, sequence } from './helpers'

/* ---------- 10: TLS ---------- */

const RTT = 40

function tlsStory(p: Params): Step[] {
  const expired = p.expired === true
  const rows = expired ? 3 : 6
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let trips = 0
  let secure = 0

  const push = (key: string, tag: Step['tag'], me: [Status, string], srv: [Status, string]) =>
    steps.push({
      key, tag,
      scene: sequence([actor('you', me[0], chip(me[1])), actor('server', srv[0], chip(srv[1]))], sent, rows),
      metrics: [m('trips', trips, 'count', trips > 0 ? 'ok' : 'idle'), m('time', trips > 0 ? trips * RTT : null, 'ms', trips > 0 ? 'ok' : 'idle'), m('encrypted', secure, 'pct', secure ? 'ok' : expired && sent.length >= 3 ? 'fail' : 'idle')],
      params: { rtt: RTT },
    })

  push('plain', 'trigger', ['idle', 'chips.plain'], ['idle', 'chips.plain'])
  sent.push({ from: 0, to: 1, label: 'HELLO', kind: 'ok' })
  push('hello', 'build', ['running', 'chips.plain'], ['running', 'chips.plain'])
  sent.push({ from: 1, to: 0, label: 'CERT', kind: 'ok' })
  trips = 1
  push('cert', 'build', ['running', 'chips.checking'], ['ok', 'chips.plain'])
  if (expired) {
    push('verifyBad', 'problem', ['fail', 'chips.expired'], ['ok', 'chips.plain'])
    sent.push({ from: 0, to: 1, label: 'ALERT', kind: 'warn' })
    push('warn', 'problem', ['fail', 'chips.expired'], ['skipped', 'chips.plain'])
    push('stop', 'idea', ['fail', 'chips.expired'], ['skipped', 'chips.plain'])
    return steps
  }
  push('verify', 'build', ['ok', 'chips.trusted'], ['ok', 'chips.plain'])
  sent.push({ from: 0, to: 1, label: 'KEY', kind: 'ok' })
  push('key', 'build', ['ok', 'chips.trusted'], ['running', 'chips.plain'])
  sent.push({ from: 1, to: 0, label: 'DONE', kind: 'ok' })
  trips = 2
  secure = 100
  push('done', 'deploy', ['ok', 'chips.encrypted'], ['ok', 'chips.encrypted'])
  sent.push({ from: 0, to: 1, label: 'DATA', kind: 'ok' })
  push('data', 'result', ['ok', 'chips.encrypted'], ['ok', 'chips.encrypted'])
  return steps
}

export const tls: Lesson = {
  id: 'tls',
  minutes: 3,
  controls: [{ id: 'expired', kind: 'toggle' }],
  defaults: { expired: false },
  story: tlsStory,
}

/* ---------- 11: HTTP ---------- */

const EXCHANGE = 45

function httpStory(p: Params): Step[] {
  const status = String(p.status)
  const redirect = status === '301'
  const rows = redirect ? 4 : 2
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let code: number | null = null
  let requests = 0

  const stateOf = (c: number | null): Status => (c === null ? 'idle' : c < 300 ? 'ok' : c < 400 ? 'running' : 'fail')
  const push = (key: string, text: string, tag: Step['tag'], me: Status, srv: Status) =>
    steps.push({
      key, text, tag,
      scene: sequence([actor('you', me), actor('server', srv)], sent, rows),
      metrics: [m('status', code, 'count', stateOf(code)), m('requests', requests, 'count', requests > 0 ? 'ok' : 'idle'), m('time', requests > 0 ? requests * EXCHANGE : null, 'ms', requests > 0 ? 'ok' : 'idle')],
      params: { code: code ?? 0, status },
    })

  sent.push({ from: 0, to: 1, label: 'GET /page', kind: 'ok' })
  requests = 1
  push('request', 'request', 'trigger', 'running', 'running')
  if (redirect) {
    sent.push({ from: 1, to: 0, label: '301', kind: 'warn' })
    code = 301
    push('respond', 'respond301', 'problem', 'running', 'ok')
    sent.push({ from: 0, to: 1, label: 'GET /new', kind: 'ok' })
    requests = 2
    push('follow', 'follow', 'build', 'running', 'running')
    sent.push({ from: 1, to: 0, label: '200 OK', kind: 'ok' })
    code = 200
    push('final', 'final', 'result', 'ok', 'ok')
  } else {
    const label = status === '200' ? '200 OK' : status
    sent.push({ from: 1, to: 0, label, kind: status === '200' ? 'ok' : 'warn' })
    code = Number(status)
    push('respond', `respond${status}`, status === '200' ? 'result' : 'problem', status === '200' ? 'ok' : 'fail', status === '500' ? 'fail' : 'ok')
  }
  push('meaning', `meaning${status}`, 'idea', code !== null && code < 300 ? 'ok' : 'idle', 'ok')
  return steps
}

export const http: Lesson = {
  id: 'http',
  minutes: 3,
  controls: [{ id: 'status', kind: 'select', options: ['200', '301', '404', '500'] }],
  defaults: { status: '200' },
  story: httpStory,
}

/* ---------- 12: why sites feel fast (sandbox) ---------- */

function fastStory(p: Params): Step[] {
  const dnsCache = p.dnsCache === true, keepAlive = p.keepAlive === true, https = p.https === true, cdn = p.cdn === true
  const rtt = cdn ? 15 : 80
  const dnsMs = dnsCache ? 0 : 30
  const connect = keepAlive ? 0 : rtt
  const tlsMs = https && !keepAlive ? rtt : 0
  const request = rtt + 20
  const total = dnsMs + connect + tlsMs + request
  const srv = cdn ? 'cdn' : 'origin'
  const ids = ['you', 'resolver', srv]
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  const t = { dns: null as number | null, connect: null as number | null, request: null as number | null, total: null as number | null }

  const push = (key: string, tag: Step['tag'], at: string, packet: string) =>
    steps.push({
      key, tag,
      scene: route(ids, st, at, packet),
      metrics: [m('dns', t.dns, 'ms', t.dns === null ? 'idle' : 'ok'), m('connect', t.connect, 'ms', t.connect === null ? 'idle' : 'ok'), m('request', t.request, 'ms', t.request === null ? 'idle' : 'ok'), m('total', t.total, 'ms', t.total === null ? 'idle' : total > 300 ? 'fail' : 'ok')],
      params: { rtt, dns: dnsMs, connect, tls: tlsMs, request, total },
    })

  st.you = 'running'
  push('start', 'trigger', 'you', 'URL')
  st.you = 'ok'; st.resolver = 'running'
  t.dns = dnsMs
  push(dnsCache ? 'dnsCached' : 'dns', dnsCache ? 'result' : 'build', 'resolver', 'A?')
  st.resolver = 'ok'; st[srv] = 'running'
  t.connect = connect
  push(keepAlive ? 'connectReused' : 'connect', keepAlive ? 'result' : 'build', srv, 'SYN')
  if (https) {
    t.connect = connect + tlsMs
    push(keepAlive ? 'tlsReused' : 'tls', keepAlive ? 'result' : 'build', srv, 'HELLO')
  }
  t.request = request
  push('request', 'deploy', srv, 'GET /')
  st[srv] = 'ok'
  t.total = total
  push('page', 'idea', 'you', 'HTML')
  return steps
}

export const fastSites: Lesson = {
  id: 'fast-sites',
  minutes: 4,
  controls: [
    { id: 'dnsCache', kind: 'toggle' },
    { id: 'keepAlive', kind: 'toggle' },
    { id: 'https', kind: 'toggle' },
    { id: 'cdn', kind: 'toggle' },
  ],
  defaults: { dnsCache: false, keepAlive: false, https: true, cdn: false },
  story: fastStory,
}
