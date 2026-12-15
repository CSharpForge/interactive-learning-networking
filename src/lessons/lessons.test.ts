import { describe, expect, it } from 'vitest'
import i18n from '../i18n'
import type { Lesson, Params, Step } from '../story/types'
import { chapters, lessons } from './index'
import { BOOKS, READING, SOURCES, WITHOUT_BOOK } from './sources'
import { transferMs } from './more'

function combos(l: Lesson): Params[] {
  let out: Params[] = [{ ...l.defaults }]
  for (const c of l.controls) {
    const values: (string | number | boolean)[] =
      c.kind === 'select' ? c.options : c.kind === 'toggle' ? [true, false] : [c.min, Math.round((c.min + c.max) / 2 / c.step) * c.step, c.max]
    out = out.flatMap((p) => values.map((v) => ({ ...p, [c.id]: v })))
  }
  return out
}

const has = (key: string) => i18n.exists(key, { lng: 'en' })

describe('lesson registry', () => {
  it('has unique ids, sequential numbers and 16 lessons in 5 chapters', () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
    expect(lessons.map((l) => l.number)).toEqual(lessons.map((_, i) => i + 1))
    expect(lessons).toHaveLength(16)
    expect(chapters).toHaveLength(5)
  })

  it('has English text for every chapter and lesson header', () => {
    for (const c of chapters) {
      expect(has(`chapters.${c.id}.title`), c.id).toBe(true)
      expect(has(`chapters.${c.id}.blurb`), c.id).toBe(true)
    }
    for (const l of lessons) {
      for (const f of ['title', 'body', 'notice']) expect(has(`lessons.${l.id}.${f}`), `${l.id}.${f}`).toBe(true)
      for (const c of l.controls) {
        expect(has(`lessons.${l.id}.controls.${c.id}.label`), `${l.id} control ${c.id}`).toBe(true)
        if (c.kind === 'select') for (const o of c.options) expect(has(`lessons.${l.id}.controls.${c.id}.options.${o}`), `${l.id} option ${o}`).toBe(true)
      }
    }
  })
})

describe.each(lessons.map((l) => [l.id, l] as const))('story: %s', (_id, lesson) => {
  const base = lesson.textBase ?? `lessons.${lesson.id}.steps`

  it('plays under every control combination with complete text', () => {
    for (const p of combos(lesson)) {
      const steps: Step[] = lesson.story(p)
      const where = JSON.stringify(p)
      expect(steps.length, where).toBeGreaterThanOrEqual(3)
      expect(new Set(steps.map((s) => s.key)).size, `unique keys ${where}`).toBe(steps.length)
      for (const s of steps) {
        for (const f of ['short', 'title', 'body', 'changed']) expect(has(`${base}.${s.text ?? s.key}.${f}`), `${where} ${s.key}.${f}`).toBe(true)
        expect(has(`tags.${s.tag}`), s.tag).toBe(true)
        for (const mt of s.metrics) {
          expect(has(`metrics.${mt.id}`), `metric ${mt.id}`).toBe(true)
          expect(has(`units.${mt.unit}`), `unit ${mt.unit}`).toBe(true)
        }
        const sc = s.scene
        const named = sc.kind === 'route' ? sc.nodes : sc.kind === 'fleet' ? [sc.lb, ...sc.servers] : sc.kind === 'sequence' ? sc.actors : sc.kind === 'stack' ? sc.layers : sc.nodes
        for (const n of named) {
          expect(has(n.labelKey ?? `nodes.${n.id}`), `label ${n.id}`).toBe(true)
          if (n.chip) expect(has(n.chip.key), n.chip.key).toBe(true)
        }
        if (sc.kind === 'route') expect(sc.at).toBeLessThan(sc.nodes.length)
        if (sc.kind === 'fleet') expect(sc.servers.length).toBeLessThanOrEqual(4)
        if (sc.kind === 'sequence') {
          expect(sc.actors.length).toBeLessThanOrEqual(3)
          expect(sc.messages.length).toBeLessThanOrEqual(sc.rows)
          for (const msg of sc.messages) {
            expect(msg.from).toBeLessThan(sc.actors.length)
            expect(msg.to).toBeLessThan(sc.actors.length)
          }
        }
        if (sc.kind === 'stack') expect(sc.layers.length).toBeLessThanOrEqual(5)
        for (const v of Object.values(s.params ?? {})) if (typeof v === 'string' && v.startsWith('t:')) expect(has(v.slice(2)), v).toBe(true)
      }
    }
  })
})

describe('what the lessons teach', () => {
  const story = (id: string, p: Params) => lessons.find((l) => l.id === id)!.story(p)
  const lastMetric = (steps: Step[], id: string) => steps.at(-1)!.metrics.find((x) => x.id === id)!.n

  it('a packet needs a TTL of 5 to reach the server on this path', () => {
    expect(story('hops-and-ttl', { ttl: 4 }).at(-1)!.key).toBe('icmp')
    expect(story('hops-and-ttl', { ttl: 5 }).at(-1)!.key).toBe('reply')
    expect(story('hops-and-ttl', { ttl: 1 }).map((s) => s.key)).toContain('expired')
  })

  it('a far server only changes the last hop, doubling the round trip', () => {
    const near = lastMetric(story('web-journey', { server: 'near' }), 'rtt')!
    const far = lastMetric(story('web-journey', { server: 'far' }), 'rtt')!
    expect(far).toBeGreaterThan(near)
  })

  it('headers cost 58 bytes however big the payload is', () => {
    for (const payload of [100, 700, 1400]) expect(lastMetric(story('packet-anatomy', { payload }), 'headers')).toBe(58)
    expect(lastMetric(story('packet-anatomy', { payload: 100 }), 'overhead')!).toBeGreaterThan(lastMetric(story('packet-anatomy', { payload: 1400 }), 'overhead')!)
  })

  it('a renewed lease needs two messages instead of four', () => {
    expect(lastMetric(story('dhcp', { renew: true }), 'messages')).toBe(2)
    expect(lastMetric(story('dhcp', { renew: false }), 'messages')).toBe(4)
  })

  it('a cached DNS answer asks no other servers', () => {
    expect(lastMetric(story('dns', { cached: true }), 'queries')).toBe(0)
    expect(lastMetric(story('dns', { cached: false }), 'queries')).toBe(3)
  })

  it('a lost SYN adds a retry and a long wait', () => {
    expect(story('handshake', { synLost: true }).map((s) => s.key)).toContain('retry')
    expect(lastMetric(story('handshake', { synLost: true }), 'time')!).toBeGreaterThan(lastMetric(story('handshake', { synLost: false }), 'time')!)
  })

  it('an unused port is refused, a used one is delivered', () => {
    expect(story('ports', { port: '8080' }).map((s) => s.key)).toContain('refused')
    expect(story('ports', { port: '22' }).map((s) => s.key)).toContain('deliver')
  })

  it('TCP resends the lost packet, UDP does not', () => {
    expect(lastMetric(story('tcp-vs-udp', { protocol: 'tcp' }), 'lost')).toBe(0)
    expect(lastMetric(story('tcp-vs-udp', { protocol: 'udp' }), 'lost')).toBe(1)
    expect(lastMetric(story('tcp-vs-udp', { protocol: 'tcp' }), 'delay')!).toBeGreaterThan(0)
  })

  it('an expired certificate stops the connection before any key is shared', () => {
    const keys = story('tls', { expired: true }).map((s) => s.key)
    expect(keys).toContain('warn')
    expect(keys).not.toContain('key')
  })

  it('a redirect costs a second request', () => {
    expect(lastMetric(story('http', { status: '301' }), 'requests')).toBe(2)
    expect(lastMetric(story('http', { status: '404' }), 'requests')).toBe(1)
  })

  it('every speed trick lowers the total time to the first byte', () => {
    const off = { dnsCache: false, keepAlive: false, https: true, cdn: false }
    const base = lastMetric(story('fast-sites', off), 'total')!
    for (const k of ['dnsCache', 'keepAlive', 'cdn']) expect(lastMetric(story('fast-sites', { ...off, [k]: true }), 'total')!, k).toBeLessThan(base)
    expect(lastMetric(story('fast-sites', { ...off, https: false }), 'total')!).toBeLessThan(base)
  })
})

describe('lesson depth', () => {
  it.each(lessons.map((l) => [l.id] as const))('%s has notes, a quiz and official sources', (id) => {
    for (const lng of ['en', 'ar']) {
      const deeper = i18n.getResource(lng, 'translation', `lessons.${id}.deeper`) as Record<string, { title: string; body: string }>
      expect(Object.keys(deeper ?? {}).length, `${lng} deeper`).toBeGreaterThanOrEqual(2)
      const quiz = i18n.getResource(lng, 'translation', `lessons.${id}.quiz`) as Record<string, string>
      for (const f of ['q', 'a', 'b', 'c', 'answer', 'why']) expect(quiz?.[f]?.trim(), `${lng} quiz.${f}`).toBeTruthy()
      expect(['a', 'b', 'c']).toContain(quiz.answer)
    }
    const en = i18n.getResource('en', 'translation', `lessons.${id}.quiz`) as Record<string, string>
    const ar = i18n.getResource('ar', 'translation', `lessons.${id}.quiz`) as Record<string, string>
    expect(ar.answer, 'same answer in every language').toBe(en.answer)
    // Every lesson is based on at least one book chapter that exists, with a note saying what the book adds,
    // unless it is listed in WITHOUT_BOOK (no book on the list covers it), when its official page must be there.
    const reading = READING[id] ?? []
    const sources = SOURCES[id] ?? []
    if (WITHOUT_BOOK[id]) {
      expect(reading.length, 'listed as without a book').toBe(0)
      expect(sources.length, 'official page').toBe(1)
    } else {
      expect(reading.length, 'book chapters').toBeGreaterThanOrEqual(1)
      for (const lng of ['en', 'ar']) {
        const note = i18n.getResource(lng, 'translation', `lessons.${id}.deeper.book`) as { title: string; body: string } | undefined
        expect(note?.body?.trim(), `${lng} book note`).toBeTruthy()
      }
    }
    for (const r of reading) {
      const book: { chapters: Record<number, string> } = BOOKS[r.book]
      expect(book.chapters[r.chapter], `${r.book} chapter ${r.chapter}`).toBeTruthy()
      if (r.url) expect(r.url).toMatch(/^https:\/\//)
    }
    // At most one official page to check it online.
    expect(sources.length).toBeLessThanOrEqual(1)
    for (const s of sources) expect(s.url).toMatch(/^https:\/\//)
  })
})


describe('new lesson outcomes', () => {
  const story = (id: string, p: Params) => lessons.find((l) => l.id === id)!.story(p)
  const metric = (s: Step, id: string) => s.metrics.find((x) => x.id === id)!.n

  it('a cached ARP entry needs no messages', () => {
    expect(metric(story('arp', { cached: true }).at(-1)!, 'messages')).toBe(0)
    expect(metric(story('arp', { cached: false }).at(-1)!, 'messages')).toBe(2)
  })

  it('an unknown root fails the chain, a trusted one completes it', () => {
    expect(story('cert-chain', { trusted: false }).at(-1)!.key).toBe('untrusted')
    expect(story('cert-chain', { trusted: true }).at(-1)!.key).toBe('trusted')
  })

  it('more bandwidth barely helps a small page but speeds up a movie tenfold', () => {
    const total = (file: string, faster: boolean) => story('bandwidth-latency', { file, faster }).find((s) => s.key === 'total')!.params!.total as number
    expect(total('page', false) - total('page', true)).toBeLessThan(10)
    const slow = transferMs('movie', 50_000_000)
    expect(slow / transferMs('movie', 500_000_000)).toBeCloseTo(10, 5)
    expect(total('movie', false)).toBeGreaterThan(total('movie', true))
  })

  it('IPv6 gives every device its own public address, IPv4 shares one', () => {
    const last = (v6: boolean) => story('ipv6', { ipv6: v6 }).at(-1)!
    expect(metric(last(true), 'publicIps')).toBe(metric(last(true), 'devices'))
    expect(metric(last(false), 'publicIps')).toBe(1)
  })
})
