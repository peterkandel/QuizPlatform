# QuizPlatform

Stage 1 is a local auditorium buzzer and team check-in system. One Windows laptop serves every interface over IPv4. No cloud service, build, npm install or internet connection is required once Node.js 24 and these files are present.

## Run

In PowerShell from the project folder run `node --test`, then `node server.js`. Leave that terminal running. Stop with Ctrl+C. The npm equivalents are `npm.cmd test` and `npm.cmd start`.

1. Connect the laptop and phones to the same trusted Wi-Fi, wired LAN with an access point, or laptop hotspot. Use a network that allows devices to reach the laptop on TCP 8787. Guest isolation or Windows Firewall can block access. Keep the laptop awake.
2. On the laptop open [Host](http://127.0.0.1:8787/host). Use this literal address. Host access trusts local processes and users of the laptop. Use extended display mode so the private desktop stays off the auditorium screen.
3. Open [Projector](http://127.0.0.1:8787/screen), move it to the second display and press F11. Show QR returns to check-in and clears the order. Select the laptop address for the event network in Host. Wi-Fi and Ethernet are prioritized over virtual adapters. A 127.0.0.1 link only works on this laptop.
4. Set a limit of 1–32 teams (default 5). Pre-create teams or approve new names as phones join. Each phone scans the QR or opens the exact displayed HTTP URL in a regular browser. For laptop rehearsal use separate browser profiles for different phones.
5. Compare the six characters on the phone with the request before approving. An existing name pairs an unpaired team or offers replacement. Reject unwanted requests. Use arrows to reorder, Rename to edit, Unpair to revoke access or Remove to discard a team and its buzz.
6. Open buzzing starts a fresh order. Tap BUZZ once per team. Close freezes results. Reset order clears the list and leaves buzzing closed. Joining and replacement require closed buzzing or check-in.
7. For a lost phone, close buzzing and enter the same team name on a new phone. Verify the code and choose Replace phone. The previous browser loses access immediately. The team keeps its place.

## Recovery and operation

Restart with the same command. SQLite restores the last saved roster, requests, bindings, limit, network preference and order from `data/event.sqlite`. Interrupted open rounds return closed. Keep the same IP and browser with cookies enabled. Tabs in a profile share a device cookie for seven days. If the address changes, rescan and approve replacement. For a separate event stop the server and archive the entire data folder before restarting.

Use a trusted private network. HTTP traffic is unencrypted. Only loopback can administer. Keep team names public-safe. Timing follows server receipt of complete requests, so network latency can affect placement. A phone may continue to appear online briefly after loss of signal. Keep browsers foregrounded.

## Code

- server.js handles HTTP, role boundaries, SQLite, network discovery and Server-Sent Events with periodic snapshots.
- event.js handles state transitions and role-specific views. Private request and pairing data are excluded from the projector view.
- index.html, style.css and app.js provide browser interfaces. Tests use Node's built-in runner.
- vendor/QRCode includes the offline encoder from qrcode-terminal 0.12.0. See vendor/LICENSE and vendor/QRCode/LICENSE-MIT.
- AGENTS.md defines mandatory approval gates. PROGRESS.md records scope, research and limitations.
