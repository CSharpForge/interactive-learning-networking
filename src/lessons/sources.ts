/** Official documentation each lesson's facts were checked against (shown under "Checked against"). */
export interface Source { label: string; url: string }

export const SOURCES: Record<string, Source[]> = {
  'dhcp': [
    { label: "RFC 2131: Dynamic Host Configuration Protocol", url: 'https://www.rfc-editor.org/rfc/rfc2131' },
  ],
  'dns': [
    { label: "RFC 1034: Domain names, concepts and facilities", url: 'https://www.rfc-editor.org/rfc/rfc1034' },
    { label: "RFC 5737: IPv4 Address Blocks Reserved for Documentation", url: 'https://www.rfc-editor.org/rfc/rfc5737' },
  ],
  'fast-sites': [
    { label: "RFC 8446: TLS 1.3", url: 'https://www.rfc-editor.org/rfc/rfc8446' },
    { label: "RFC 9000: QUIC", url: 'https://www.rfc-editor.org/rfc/rfc9000' },
    { label: "MDN: Connection management in HTTP/1.x", url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Connection_management_in_HTTP_1.x' },
  ],
  'handshake': [
    { label: "RFC 9293: Transmission Control Protocol", url: 'https://www.rfc-editor.org/rfc/rfc9293' },
    { label: "RFC 6298: Computing TCP's Retransmission Timer", url: 'https://www.rfc-editor.org/rfc/rfc6298' },
  ],
  'hops-and-ttl': [
    { label: "RFC 791: Internet Protocol", url: 'https://www.rfc-editor.org/rfc/rfc791' },
    { label: "RFC 792: Internet Control Message Protocol", url: 'https://www.rfc-editor.org/rfc/rfc792' },
    { label: "RFC 8200: IPv6 Specification", url: 'https://www.rfc-editor.org/rfc/rfc8200' },
  ],
  'http': [
    { label: "RFC 9110: HTTP Semantics", url: 'https://www.rfc-editor.org/rfc/rfc9110' },
    { label: "MDN: HTTP response status codes", url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status' },
    { label: "MDN: Redirections in HTTP", url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Redirections' },
  ],
  'nat': [
    { label: "RFC 3022: Traditional IP Network Address Translator", url: 'https://www.rfc-editor.org/rfc/rfc3022' },
    { label: "RFC 1918: Address Allocation for Private Internets", url: 'https://www.rfc-editor.org/rfc/rfc1918' },
  ],
  'packet-anatomy': [
    { label: "RFC 791: Internet Protocol", url: 'https://www.rfc-editor.org/rfc/rfc791' },
    { label: "RFC 9293: Transmission Control Protocol", url: 'https://www.rfc-editor.org/rfc/rfc9293' },
    { label: "RFC 8200: IPv6 Specification", url: 'https://www.rfc-editor.org/rfc/rfc8200' },
  ],
  'ports': [
    { label: "IANA: Service Name and Transport Protocol Port Number Registry", url: 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml' },
    { label: "RFC 9293: Transmission Control Protocol", url: 'https://www.rfc-editor.org/rfc/rfc9293' },
  ],
  'tcp-vs-udp': [
    { label: "RFC 5681: TCP Congestion Control", url: 'https://www.rfc-editor.org/rfc/rfc5681' },
    { label: "RFC 9293: Transmission Control Protocol", url: 'https://www.rfc-editor.org/rfc/rfc9293' },
    { label: "RFC 9000: QUIC", url: 'https://www.rfc-editor.org/rfc/rfc9000' },
  ],
  'tls': [
    { label: "RFC 8446: TLS 1.3", url: 'https://www.rfc-editor.org/rfc/rfc8446' },
    { label: "RFC 5280: X.509 certificate path validation", url: 'https://www.rfc-editor.org/rfc/rfc5280' },
    { label: "MDN: Transport Layer Security", url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Transport_Layer_Security' },
  ],
  'web-journey': [
    { label: "RFC 4271: A Border Gateway Protocol 4 (BGP-4)", url: 'https://www.rfc-editor.org/rfc/rfc4271' },
  ],
  'arp': [
    { label: "RFC 826: An Ethernet Address Resolution Protocol", url: 'https://www.rfc-editor.org/rfc/rfc826' },
    { label: "RFC 4861: Neighbor Discovery for IPv6", url: 'https://www.rfc-editor.org/rfc/rfc4861' },
  ],
  'cert-chain': [
    { label: "RFC 5280: Internet X.509 PKI Certificate and CRL Profile", url: 'https://www.rfc-editor.org/rfc/rfc5280' },
    { label: "MDN: Transport Layer Security", url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Transport_Layer_Security' },
  ],
  'bandwidth-latency': [
    { label: "RFC 5681: TCP Congestion Control (slow start)", url: 'https://www.rfc-editor.org/rfc/rfc5681' },
    { label: "MDN: Connection management in HTTP/1.x", url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Connection_management_in_HTTP_1.x' },
  ],
  'ipv6': [
    { label: "RFC 8200: Internet Protocol, Version 6 (IPv6) Specification", url: 'https://www.rfc-editor.org/rfc/rfc8200' },
    { label: "RFC 6092: Recommended Simple Security Capabilities in CPE for IPv6", url: 'https://www.rfc-editor.org/rfc/rfc6092' },
    { label: "Google: IPv6 statistics", url: 'https://www.google.com/intl/en/ipv6/statistics.html' },
  ],
}
