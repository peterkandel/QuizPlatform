# Project progress

## Stage 1 · Complete and synchronized

Built on the original two-file prototype. The untouched originals remain locally under ignored prototype/. Implemented Windows hosting, independent host, screen and phone views, IPv4 selection, local QR, approval codes, roster management, device replacement, connection status, authoritative buzz order and recovery. The workflow lives in AGENTS.md.

Decisions include a single event per laptop, one approved browser identity per team, stable UUIDs, hashed device cookies in SQLite, serialized writes before publication, fresh round IDs and closed recovery. HTTP POST plus Server-Sent Events builds on the prototype and avoids a socket framework. The host is restricted by loopback peer and exact Host header. Mutations require a matching Origin and JSON. Protect physical access to the laptop.

Verified with Node 24 on Windows. Tests cover client transitions with a simulated DOM, limits and names, five concurrent phone streams, queue integrity, duplicate and premature attempts, origin checks, restart, stale rounds and phone replacement. Physical phones, firewall traversal, real projector fit and QR scanning still need owner rehearsal. The browser automation provider was unavailable. Session recovery assumes an intact database. The review build uses plain HTTP on a trusted LAN. A new IP requires phones to rejoin.

Local main and GitHub main verified at 03c3b4737b26b05bd931710215cf3bde5b736c24 before Stage 2. The owner runs commit and push commands from their terminal.

## Source review

- [Surge-Tech/jeopardy](https://github.com/Surge-Tech/jeopardy) · MIT. backend/src/index.ts and socket/hostAuth.ts use Express, Socket.IO and host-room membership. TypeScript backend also uses multer and cors. Local-only host access fits this deployment.
- [ggirelli/quaesito](https://github.com/ggirelli/quaesito) · MIT. Cargo workspace separates core and server. crates/server/src/live.rs uses typed Dioxus WebSockets with distinct host and player views. Kept distinct views without a Rust toolchain.
- [Sallu-k/LAN-Quiz](https://github.com/Sallu-k/LAN-Quiz) · MIT. server.js uses built-in Node HTTP, synchronous handling and file replacement. No runtime npm dependencies. Used built-in SQLite for atomic updates.
- [bhaveshraheja/jeopardybuzzer](https://github.com/bhaveshraheja/jeopardybuzzer) · server/wsHandlers.js redacts role-specific state and sessionStore.js saves JSON. Express, multer, qrcode and ws. No license found in root, README or manifest. No code copied.

No application code imported from these projects. Reused the existing prototype's approach and bundled the local QR implementation with notices. This removes runtime dependency on npm's private installation layout.

## Stage 2 · Complete and synchronized

Local and GitHub main verified at 3df8ce288ebf17c591eafe1058c3c9664d2904f2 before Stage 3.

Implemented the private setup wizard, SQLite event library, strict portable version 1 JSON, import preview, question editor, reserve replacements, media preparation and two samples. Added direct, pass, rapid, buzzer, media, category and sudden death modes with host judgment, persistent scores, time control, score corrections, undo and rankings. The existing mobile connection model is retained. Only explicit reveal sends answers to the projector. A separate lightning round would duplicate a short Rapid Fire set, so the sample demonstrates configurable timing instead.

Server time drives progression. Restart pauses the active quiz. Each event has one live run. Saved definitions are independent of that run. Server history keeps the latest 50 undo checkpoints and displays 25 actions. A restored timer may need a manual adjustment after a crash. Moving to a round starts it again with current scores. Difficulty labels support comparison, with human review still needed for equivalent question sets.

Verification includes deterministic tests for all seven rounds, simultaneous phones, package validation, a real timer expiry, stale commands, media ranges, answer boundaries, SQLite recovery and corrections. Chrome rehearsal verified the sample preview, embedded image check, launch, keyboard scoring and unrevealed projector. Physical audio/video hardware, network-specific browser permissions, external servers and auditorium timing need venue rehearsal. Plain HTTP requires a trusted event network. Direct HTTPS preparation depends on CORS and source permission. SQLite retains imported media, including older copies. See README.md and IMPORT_GUIDE.md.

## Stage 3 · Signal · Implementation approved by owner

Owner selected concept A. The navy, white and amber system uses a horizontal scoreboard, numeric countdown and a double-stripe mark. Separate projector and phone documents omit private controls. The host includes a private round list, upcoming question, editable scores, operator controls, an independent reading view and a silent preview derived from the public projection. Server-side scene restrictions prevent hiding active timed play without pausing. Branding persists locally by event name. Sound preferences apply across events. The nine original cues use Web Audio and require a projector gesture after loading.

Chrome checks covered 1920×1080, 1366×768 and 1280×720 rendering, 360×800 and 390×844 phone viewports, long names and prompts, three, five and twelve teams, two-window scene updates, fullscreen QR, sound activation, pairing, first-place confirmation and recovery. Fixed split scores, undersized prompts, stale connections on navigation and preview connection overhead. Node tests include privacy, scoring, timers, recovery, branding, scene eligibility, audio routing and mute behavior. The pre-upgrade rehearsal snapshot is in ignored data/stage2-review.sqlite.

Limitations include desktop Chrome viewport simulation rather than physical Android or iOS verification, browser playback permissions and venue-dependent sound and contrast. Extremely large rosters or dense text reduce type size. Both private roles run on the host laptop. Branding stays on the laptop and is separate from exported v1 event packages.

## Stage 4 · Approved and synchronized

Stage 3 synchronized on main at 6c0d930. Added portable launcher, verified database backups, checkpoint migration, stale input and validation fixes, bounded media delivery, nine-round offline demo and operator documentation. See CHANGELOG.md.

Automated coverage includes complete 3, 5 and 10 team simulations, concurrent local phones, process failure, restored backups and 2,160 questions over 12 simulated hours. Run node --test and follow README for the Windows archive check. Physical rehearsal remains open in TESTING_CHECKLIST.md. The portable folder is writable and unsigned. It requires local Chrome, a trusted network and a free TCP port 8787. A checkpoint runs every two seconds during timed play. Keep independent records for power loss.

Verified main at 656c7fb locally and on GitHub before Stage 5.

## Stage 5 · Release engineering · implementation approved

Published v1.0.0 from 7cb4878. The Windows workflow passed and the release API reported five uploaded assets. Independent direct downloads were blocked locally.

GitHub reported a public repository and no tags or releases at the initial inspection. Proposed first stable version v1.0.0. Added a per-user Windows setup wizard, versioned Signal icon and launcher, data-preserving repair and removal, separate portable and example archives, checksums, actual Chrome screenshots and a tag-driven draft workflow. See RELEASE.md.

Local checks covered the isolated installation engine, repair, preserved event database, uninstall, portable Chrome startup, projector, sample imports and recovery. Hosted Windows registration checks passed on v1.0.0.

## Cross-platform distribution · implementation review

Proposed v1.1.0 because v1.0.0 is already public. Main and tag initially matched 7cb4878. Keep the public repository unchanged. Windows EXE, MSI and portable share the application allowlist. AppKit and GTK controllers use the same private stdin protocol. See RELEASE.md for architecture and release gates.

Local scope includes Windows builds, installer payload verification, isolated EXE lifecycle, all application tests, macOS and Linux file staging and shell syntax. A local MSI administrative extraction reported Windows Installer 2503 and 2502 with a denied Windows Installer state file. Embedded cabinet verification uses the MSI API and byte comparison instead. WSL enumeration was denied and no macOS toolchain was available. Native Mac, Linux, MSI maintenance, signing, hardware and cross-platform downloads are outstanding until approved checks. No new workflow, tag or publication yet.

Local Stage 6 commit 860542f follows published v1.0.0. Owner requested experimental macOS and Linux packages for device testing. Windows remains the primary target. All platform verification jobs remain required before drafting.

Canary 1 uses v1.1.0-beta.1 for a one-time prerelease. Run 50367052615 passed Linux and the macOS retry but failed Windows MSI AppSearch. The MSI table repair reached main at c66ee28. Verify the Canary commit on all platforms before tagging. Physical device checks remain open.

## v1.1.0 stable preparation

Owner reported successful Canary device testing and approved Windows, macOS and Linux support. Individual device and package results were not recorded separately. Updated version, lockfile, support documentation and draft notes. Local Node 24.16.0 passed 32 tests. Windows build, portable execution, isolated EXE lifecycle, data preservation and 48 MSI payload checks passed. Mac and Linux staging and build script syntax passed. Native builds, full MSI transactions and stable release verification remain pending. Owner approved the v1.1.0 implementation.
