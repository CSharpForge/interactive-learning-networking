/** What each lesson is based on: book chapters first, then at most one official page to check it online. */
export interface Source { label: string; url: string }
export interface Book { title: string; authors: string; edition?: string; year: number; url: string; chapters: Record<number, string> }
/** A chapter of a book; `url` points at that chapter when the book is free to read online. */
export interface Reading { book: keyof typeof BOOKS; chapter: number; url?: string }

/** Chapter titles are copied from each publisher's table of contents (checked 2026-12-15). */
export const BOOKS = {
  kurose: { title: "Computer Networking: A Top-Down Approach", authors: "James F. Kurose, Keith W. Ross", edition: "9th edition", year: 2025, url: "https://gaia.cs.umass.edu/kurose_ross/ninth.php",
    chapters: { 1: "The Internet and its structure", 2: "The application layer", 3: "The transport layer", 4: "The network layer: data plane", 5: "The network layer: control plane", 6: "The link layer and LANs", 7: "Wireless and mobile networks", 8: "Security in computer networks" } },
} satisfies Record<string, Book>

export const READING: Record<string, Reading[]> = {
  'arp': [{ book: 'kurose', chapter: 6 }],
  'bandwidth-latency': [{ book: 'kurose', chapter: 1 }],
  'cert-chain': [{ book: 'kurose', chapter: 8 }],
  'dhcp': [{ book: 'kurose', chapter: 4 }, { book: 'kurose', chapter: 6 }],
  'dns': [{ book: 'kurose', chapter: 2 }],
  'fast-sites': [{ book: 'kurose', chapter: 2 }, { book: 'kurose', chapter: 3 }],
  'handshake': [{ book: 'kurose', chapter: 3 }],
  'hops-and-ttl': [{ book: 'kurose', chapter: 4 }, { book: 'kurose', chapter: 5 }],
  'http': [{ book: 'kurose', chapter: 2 }],
  'ipv6': [{ book: 'kurose', chapter: 4 }],
  'nat': [{ book: 'kurose', chapter: 4 }],
  'packet-anatomy': [{ book: 'kurose', chapter: 1 }, { book: 'kurose', chapter: 4 }],
  'ports': [{ book: 'kurose', chapter: 3 }],
  'tcp-vs-udp': [{ book: 'kurose', chapter: 3 }],
  'tls': [{ book: 'kurose', chapter: 8 }],
  'web-journey': [{ book: 'kurose', chapter: 1 }, { book: 'kurose', chapter: 5 }, { book: 'kurose', chapter: 6 }],
}

/** Lessons no book on the list covers, and why; they rest on their official page instead. */
export const WITHOUT_BOOK: Record<string, string> = {
}

/** One official page per lesson, so a reader without the book can still check the idea. */
export const SOURCES: Record<string, Source[]> = {
  'arp': [{ label: "RFC 826: An Ethernet Address Resolution Protocol", url: "https://www.rfc-editor.org/rfc/rfc826" }],
  'bandwidth-latency': [{ label: "RFC 5681: TCP Congestion Control (slow start)", url: "https://www.rfc-editor.org/rfc/rfc5681" }],
  'cert-chain': [{ label: "RFC 5280: Internet X.509 PKI Certificate and CRL Profile", url: "https://www.rfc-editor.org/rfc/rfc5280" }],
  'dhcp': [{ label: "RFC 2131: Dynamic Host Configuration Protocol", url: "https://www.rfc-editor.org/rfc/rfc2131" }],
  'dns': [{ label: "RFC 1034: Domain names, concepts and facilities", url: "https://www.rfc-editor.org/rfc/rfc1034" }],
  'fast-sites': [{ label: "MDN: Connection management in HTTP/1.x", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Connection_management_in_HTTP_1.x" }],
  'handshake': [{ label: "RFC 9293: Transmission Control Protocol", url: "https://www.rfc-editor.org/rfc/rfc9293" }],
  'hops-and-ttl': [{ label: "RFC 791: Internet Protocol", url: "https://www.rfc-editor.org/rfc/rfc791" }],
  'http': [{ label: "RFC 9110: HTTP Semantics", url: "https://www.rfc-editor.org/rfc/rfc9110" }],
  'ipv6': [{ label: "RFC 8200: Internet Protocol, Version 6 (IPv6) Specification", url: "https://www.rfc-editor.org/rfc/rfc8200" }],
  'nat': [{ label: "RFC 3022: Traditional IP Network Address Translator", url: "https://www.rfc-editor.org/rfc/rfc3022" }],
  'packet-anatomy': [{ label: "RFC 791: Internet Protocol", url: "https://www.rfc-editor.org/rfc/rfc791" }],
  'ports': [{ label: "IANA: Service Name and Transport Protocol Port Number Registry", url: "https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml" }],
  'tcp-vs-udp': [{ label: "RFC 9293: Transmission Control Protocol", url: "https://www.rfc-editor.org/rfc/rfc9293" }],
  'tls': [{ label: "RFC 8446: TLS 1.3", url: "https://www.rfc-editor.org/rfc/rfc8446" }],
  'web-journey': [{ label: "RFC 4271: A Border Gateway Protocol 4 (BGP-4)", url: "https://www.rfc-editor.org/rfc/rfc4271" }],
}
