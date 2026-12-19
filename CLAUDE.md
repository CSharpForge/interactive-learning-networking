# networking — Networking, interactive

Follows the standard in `../CLAUDE.md` (same approach as the Dilum Sanjaya style:
one topic, short visual lessons, original content). Only app-specific notes live here.

- Topic: networking. Live at https://networking.visualizedalgorithms.org. Route topic id: `networking`.
- Accent color: blue (`--accent` in `src/styles/tokens.css`, light + dark values).
- Languages: English (source) and Arabic (RTL). The Arabic should be reviewed by a native speaker.
- 16 lessons in 5 chapters (see `src/lessons/index.ts`):
  1. Getting connected: the journey of a web request (server near/far), hops and TTL (TTL slider),
     what is inside a packet (payload slider).
  2. Names and addresses: DHCP (renew toggle), DNS (cache toggle), NAT (devices slider).
  3. Reliable delivery: the TCP handshake (lost SYN toggle), ports (port select), TCP vs UDP (protocol select).
  4. The secure, fast web: TLS (expired certificate toggle), HTTP (status select), why sites feel fast (4 toggles).
- Scenes: `RouteScene` (a packet moving along devices), `FleetScene` (one device and up to four others),
  `SequenceScene` (two machines and the messages between them) and `StackScene` (protocol layers as slabs).
  Packet labels such as SYN or D3 are literal protocol tokens, not translated.
- Adding a lesson: write its story in `src/lessons/<chapter>.ts`, register it in `src/lessons/index.ts`,
  add `lessons/text/<id>.en.json` and `.ar.json`. `npm test` tells you exactly which keys are missing.
- Lint is ESLint on purpose: `oxlint` crashes on CPUs without AVX2. TypeScript is pinned to 6.0.x
  because typescript-eslint does not support 7 yet.
- Deploy: `./deploy.sh` (CI builds the image, the shared script in CSharpForge/app-deploy runs container `ila-networking` on 192.168.0.200 behind NPM; `--rollback`, `--status`). Runbook: `../CLAUDE.md`.

## Books
Lessons are based on: Computer Networking: A Top-Down Approach, 9th edition (Kurose & Ross). See `src/lessons/sources.ts` and the parent CLAUDE.md, "Books first".
