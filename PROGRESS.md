# Project progress

## Stage 1 · Implementation approved by owner

Built on the original two-file prototype. The untouched originals remain locally under ignored prototype/. Implemented Windows hosting, independent host, screen and phone views, IPv4 selection, local QR, approval codes, roster management, device replacement, connection status, authoritative buzz order and recovery. The workflow lives in AGENTS.md.

Decisions include a single event per laptop, one approved browser identity per team, stable UUIDs, hashed device cookies in SQLite, serialized writes before publication, fresh round IDs and closed recovery. HTTP POST plus Server-Sent Events builds on the prototype and avoids a socket framework. The host is restricted by loopback peer and exact Host header. Mutations require a matching Origin and JSON. Protect physical access to the laptop.

Verified with Node 24 on Windows. Tests cover client transitions with a simulated DOM, limits and names, five concurrent phone streams, queue integrity, duplicate and premature attempts, origin checks, restart, stale rounds and phone replacement. Physical phones, firewall traversal, real projector fit and QR scanning still need owner rehearsal. The browser automation provider was unavailable. Session recovery assumes an intact database. The review build uses plain HTTP on a trusted LAN. A new IP requires phones to rejoin.

Git initialized on main. The GitHub connector located peterkandel/QuizPlatform. During Stage 1, workspace permissions blocked GitHub CLI configuration access, local remote configuration and staging.

## Source review

- [Surge-Tech/jeopardy](https://github.com/Surge-Tech/jeopardy) · MIT. backend/src/index.ts and socket/hostAuth.ts use Express, Socket.IO and host-room membership. TypeScript backend also uses multer and cors. Local-only host access fits this deployment.
- [ggirelli/quaesito](https://github.com/ggirelli/quaesito) · MIT. Cargo workspace separates core and server. crates/server/src/live.rs uses typed Dioxus WebSockets with distinct host and player views. Kept distinct views without a Rust toolchain.
- [Sallu-k/LAN-Quiz](https://github.com/Sallu-k/LAN-Quiz) · MIT. server.js uses built-in Node HTTP, synchronous handling and file replacement. No runtime npm dependencies. Used built-in SQLite for atomic updates.
- [bhaveshraheja/jeopardybuzzer](https://github.com/bhaveshraheja/jeopardybuzzer) · server/wsHandlers.js redacts role-specific state and sessionStore.js saves JSON. Express, multer, qrcode and ws. No license found in root, README or manifest. No code copied.

No application code imported from these projects. Reused the existing prototype's approach and bundled the local QR implementation with notices. This removes runtime dependency on npm's private installation layout.

## Remaining work

Follow the separate commit and push gates in AGENTS.md. Stage 2 quiz engine and question management, Stage 3 professional UI/UX and presentation, and Stage 4 testing, optimization and distribution have not started.
