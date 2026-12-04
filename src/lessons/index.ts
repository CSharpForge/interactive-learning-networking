import type { Chapter, Lesson } from '../story/types'
import { dhcp, dns, nat } from './names'
import { handshake, ports, tcpVsUdp } from './delivery'
import { hopsAndTtl, packetAnatomy, webJourney } from './getting'
import { fastSites, http, tls } from './web'
import { arp, bandwidthLatency, certChain, ipv6 } from './more'

export { TOPIC } from './topic'

export const chapters: Chapter[] = [
  { id: 'getting', lessons: [webJourney, hopsAndTtl, packetAnatomy] },
  { id: 'names', lessons: [dhcp, dns, nat] },
  { id: 'delivery', lessons: [handshake, ports, tcpVsUdp] },
  { id: 'web', lessons: [tls, http, fastSites] },
  { id: 'more', lessons: [arp, certChain, bandwidthLatency, ipv6] },
]

export interface NumberedLesson extends Lesson {
  number: number
  chapterId: string
}

/** All lessons in reading order, numbered from 1. */
export const lessons: NumberedLesson[] = chapters
  .flatMap((c) => c.lessons.map((l) => ({ ...l, chapterId: c.id })))
  .map((l, i) => ({ ...l, number: i + 1 }))
