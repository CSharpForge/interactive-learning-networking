# Networking, interactive

Sixteen short, visual lessons that teach how networks work, in English and Arabic. Follow a
packet across an isometric map, watch two computers shake hands, look inside a packet, and
change a setting (TTL, packet loss, a cached DNS answer, an expired certificate...) to see what happens.

**[Try it live →](https://networking.visualizedalgorithms.org)**

![First lesson of Networking, interactive: an interactive diagram next to step-by-step notes](docs/screenshot-lesson.png)

## What you'll learn

**1. Getting connected**

1. The journey of a web request
2. Hops and TTL
3. What is inside a packet

**2. Names and addresses**

4. Getting an address (DHCP)
5. How DNS finds a name
6. Many devices, one address

**3. Reliable delivery**

7. The TCP handshake
8. Ports: the right app
9. TCP or UDP?

**4. The secure, fast web**

10. The TLS handshake
11. HTTP: request and response
12. Why sites feel fast

**5. Going further**

13. ARP: from address to device
14. Who vouches for this certificate?
15. Bandwidth or latency?
16. Why IPv6 exists

![Course overview with all 16 lessons](docs/screenshot-overview.png)

## Stack

React, TypeScript and Vite. Hash routing, so the static build works on any host.
Tests with Vitest, linting with ESLint, translations with i18next.
Lessons are data: a story generator plus a text file per language (`src/lessons`).

## Develop

```bash
npm install
npm run dev        # local dev server
npm run typecheck && npm run lint && npm test
npm run build      # static site in dist/
```

## Docker

```bash
docker build -t interactive-learning-networking .
docker run --rm -p 8080:80 interactive-learning-networking
```

## Notes

The teaching approach (one topic per app, short step-by-step lessons with a visual that
responds to you) is inspired by the interactive learning apps of
[Dilum Sanjaya](https://dilum.dev). All lessons, diagrams and styling here are original.

## License

[MIT](LICENSE). Free and open source.
