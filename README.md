# QuizPlatform

Run a live quiz on a laptop, send questions and scores to a projector, and turn phones into team buzzers. Your event stays on the local network. No cloud account or terminal is needed to host a prepared competition.

[![Download for Windows](docs/setup.svg)](https://github.com/peterkandel/QuizPlatform/releases/latest/download/QuizPlatform-Windows-Setup.exe) [![Download for macOS](docs/mac.svg)](https://github.com/peterkandel/QuizPlatform/releases/latest/download/QuizPlatform-macOS-Universal.dmg)

[Latest stable release](https://github.com/peterkandel/QuizPlatform/releases/latest) · [Windows portable](https://github.com/peterkandel/QuizPlatform/releases/latest/download/QuizPlatform-Windows-Portable.zip) · [Institutional MSI](https://github.com/peterkandel/QuizPlatform/releases/latest/download/QuizPlatform-Windows-Setup.msi) · [Linux AppImage](https://github.com/peterkandel/QuizPlatform/releases/latest/download/QuizPlatform-Linux-x86_64.AppImage) · [Debian / Ubuntu](https://github.com/peterkandel/QuizPlatform/releases/latest/download/QuizPlatform-Linux-amd64.deb)

**Availability** — These buttons target the cross-platform release filenames. If the latest release is still v1.0.0, use its [Windows installer](https://github.com/peterkandel/QuizPlatform/releases/download/v1.0.0/QuizPlatform-Setup.exe) or [portable ZIP](https://github.com/peterkandel/QuizPlatform/releases/download/v1.0.0/QuizPlatform-Portable.zip). Only assets listed on the published release are available.

[Sample quizzes](https://github.com/peterkandel/QuizPlatform/releases/latest/download/Sample-Quizzes.zip) · [Import templates](https://github.com/peterkandel/QuizPlatform/releases/latest/download/Import-Templates.zip) · [SHA-256 checksums](https://github.com/peterkandel/QuizPlatform/releases/latest/download/SHA256SUMS.txt)

![Signal Open projected question and timer](docs/screen.jpg)

## Choose a download

| Target | Requirements | Start here |
| --- | --- | --- |
| Windows x64 | Windows 11, .NET Framework 4.8 or later | Run Setup and open QuizPlatform from Start. Or extract the ZIP and double-click QuizPlatform.exe. IT can use the per-user MSI. |
| Mac arm64 or x86-64 | macOS 13.5 or later | Open the universal DMG and drag QuizPlatform to Applications. Check release signing status first. |
| Linux x86-64 | Ubuntu 22.04+ or Debian 12+ desktop with GTK 3 | Open the .deb in Software Install, or allow execution of the AppImage on a compatible desktop with FUSE. |

These are build targets. Check the release notes for verification and signing status. Each application bundles Node. Use a current graphical browser, local writable storage and a trusted IPv4 network. Chrome is the reference browser. Windows and Linux files are unsigned. macOS may block an unnotarized build. Keep system protections enabled.

Read [Installation and updates](INSTALLATION.md) for the correct data location, permissions, supported installer switches and troubleshooting.

## Host your first event

1. Connect the laptop and phones to a trusted Wi-Fi router or hotspot. They must be able to reach each other on TCP 8787. Leave the controller running.
2. In **Setup**, choose **Full demo → Use this package → Review & launch → Check offline readiness → Save & launch**. The nine-round demo includes images, audio and video.
3. Extend the laptop desktop. Open **Projector** on the audience display, enable sound and select Fullscreen. Keep the answers and judging controls on the laptop.
4. Select **Join QR**. Have one phone per team scan the code or enter the displayed address. Compare the pairing codes and approve each team.
5. Show the rules and start the round. Use C for correct, W for incorrect, S for skip and P for pause. Pause before using **Save backup**. End with **Stop and close**.

![Private host showing a demo answer, upcoming question and projector preview](docs/host.jpg)

## Features and help

- Direct, clockwise pass, rapid fire, buzzer, audiovisual, category selection and sudden death rounds.
- Private question editor, versioned JSON import and export, offline media, team approval and phone replacement.
- Live scoring, timed judging, undo, private quizmaster view, audience standings and recovery after restart.

If the host fails to open, visit [Host](http://127.0.0.1:8787/host) on the laptop. If phones cannot connect, check the selected adapter and router isolation. See [Troubleshooting](TROUBLESHOOTING.md).

[Host manual](HOST_MANUAL.md) · [Venue setup](VENUE_SETUP.md) · [Rehearsal checklist](TESTING_CHECKLIST.md) · [Import guide](IMPORT_GUIDE.md) · [Changes](CHANGELOG.md)

## Licensing

The repository does not currently specify a license for the original application code. Bundled third-party components retain their own licenses. See [third-party notices](THIRD_PARTY_NOTICES.md).

## Prepare a quiz

Open [Private setup](http://127.0.0.1:8787/studio) in Chrome. For a full rehearsal select **Try all seven rounds → Use this package → Review & launch → Check offline readiness → Save & launch**. This opens the host dashboard. The sample includes Cedar, Maple and Willow. Launch replaces the check-in list and clears pending requests and old buzzes. Exact name matches retain phone pairing.

For a custom event, name it and order seats clockwise. Add round types, duplicate rounds to repeat them and use arrows to move them. In Question bank select a round, enter questions, answers and alternatives, then set seat assignments and individual overrides as needed. Moving a question between rounds clears its overrides. Search spans the current event. A reserve is a replacement outside the normal rotation. Review the settings, private answers and difficulty sequences before launch.

Use **Save event** for a valid package, then select its name and **Open** to resume editing. Unsaved edits are local to the page. Use **Export JSON** to transfer the package to another laptop. See [IMPORT_GUIDE.md](IMPORT_GUIDE.md) for version 1 rules and examples. Attach media locally or prepare authorized direct HTTPS links before the event. Internet access is only needed for fetching external files. Keep the setup screen private.

## Run a prepared event

Open [Host](http://127.0.0.1:8787/host) and [Projector](http://127.0.0.1:8787/screen) in separate windows. Use an extended desktop. Approve matching phone names and check the displayed codes. Each team needs a phone only for buzzer-based play. The setup roster is fixed during live play. Use the host's network link for late pairings.

## Signal · Show operation

1. Start Chrome and extend the desktop in display settings. Keep the desktop with the operator controls private. Move only **Projector** to the auditorium display. Move the pointer there to expose **Enable sound** and **Fullscreen**. Enable sound once after each page load. F11 also toggles fullscreen on Windows and Linux. The small host preview is silent.
2. Use **Show settings** after launching an event to enter an organizer name and upload an optional PNG, JPEG or WebP logo up to 1 MB. These settings are local to the saved event name and stored separately from exported packages. Sound settings persist across events. Nine independent switches control opening, registered buzz, correct, incorrect, pass, last five seconds, time up, round introduction and winner cues. Master mute also mutes projected question media. Use one audio-enabled projector to avoid echo.
3. Start on **Welcome**, then choose **Join QR**, **Teams** and **Rules** beside the preview. Return to check-in between questions as needed. **Standings** and **Break** are available at the same times. **Live** restores the current public content. Changing scenes preserves scores, roster and buzz order. Starting a question returns to live automatically. During play use P for emergency pause. After a server restart verify the restored state before choosing Resume.
4. Read the prompt and private answer from the center column. The next preview is private. Expand entries in the left question list to inspect the round or select a matching reserve. **Setup** opens the package editor separately. Saved edits apply on the next launch. Click a score to adjust it. Select **Teams** for phone approval and unpairing. The public answer appears only after confirming **Reveal answer**. Returning to Live after a break restores a previously revealed answer.
5. For two-person production, open [Quizmaster](http://127.0.0.1:8787/host?reader) in another private window on the host laptop. The quizmaster can read the present and upcoming prompts, private answers, scores and timer without judging shortcuts. The operator controls play in Host. Both windows are trusted laptop views. Never mirror them to the audience.
6. A phone shows WAIT while closed, BUZZ when enabled and a checkmark plus position after acceptance. Connection loss disables the button. Reloading in the same browser restores the binding.

Typography uses installed system fonts. All nine original cues are synthesized with Web Audio. Projector text and scores adapt to their available area. For legibility in large rooms keep names short and split exceptionally long prompts. Reduced motion follows the device setting. Test actual sound levels, media playback, network and visibility from the last row before doors open.

## Judging and recovery controls

- **Start round** presents the first question. C judges correct, W judges wrong, S skips or passes, P pauses or resumes. Judge spoken answers using the private answer key. **Reveal answer** is available after a question or set ends. Rapid Fire advances immediately and displays only the last prompt for reveal.
- Direct and pass use clockwise original turns. Incorrect answers deduct the configured penalty. Skips and timeouts are free. Rapid Fire starts a continuous clock for each team. A skipped question returns once if revisit is enabled.
- For buzzer questions choose **Open buzzing**. The first buzz starts answer time. Close freezes admissions. Wrong, skip, timeout and invalidate move to the next eligible team. Invalidate discards the current attempt without penalty. Reset clears attempts and the queue for a fresh activation, retaining prior score changes. Use Undo to correct a judgment.
- In media rounds inspect the image or use **Play on screen**. Start guessing begins the answer clock or opens buzzing. Test sound on the projector first. Chrome may require a click to start audio. Replay restarts the clip. Host preview controls are independent.
- On a category board click the tile chosen by the indicated team. Used tiles remain marked. In sudden death, check the equal-scoring teams before starting. If all questions run out, add an extra live question. Extras stay in this live session.
- Pause freezes time and closes buzzing. Use ±5 seconds to adjust time. Adjust score accepts a signed integer up to 10,000 in magnitude. Undo restores the last recorded checkpoint, up to 50 steps. History displays the latest 25 actions. **Go to round** restarts that round while retaining scores and used tiles. **Final rankings** shows shared ranks for ties. **Exit event** clears live progress and returns to check-in.

## Standalone buzzer rehearsal

1. Connect the laptop and phones to the same trusted Wi-Fi, wired LAN with an access point, or laptop hotspot. Use a network that allows devices to reach the laptop on TCP 8787. Guest isolation or a firewall can block access. Keep the laptop awake.
2. On the laptop open [Host](http://127.0.0.1:8787/host). Use this literal address. Host access trusts local processes and users of the laptop. Use extended display mode so the private desktop stays off the auditorium screen.
3. Open [Projector](http://127.0.0.1:8787/screen), move it to the second display and select Fullscreen. Show QR returns to check-in and clears the order. Select the laptop address for the event network in Host. Wi-Fi and Ethernet are prioritized over virtual adapters. A 127.0.0.1 link only works on this laptop.
4. Set a limit of 1–32 teams (default 5). Pre-create teams or approve new names as phones join. Each phone scans the QR or opens the exact displayed HTTP URL in a regular browser. For laptop rehearsal use separate browser profiles for different phones.
5. Compare the six characters on the phone with the request before approving. An existing name pairs an unpaired team or offers replacement. Reject unwanted requests. Use arrows to reorder, Rename to edit, Unpair to revoke access or Remove to discard a team and its buzz.
6. Open buzzing starts a fresh order. Tap BUZZ once per team. Close freezes results. Reset order clears the list and leaves buzzing closed. Joining and replacement require closed buzzing or check-in.
7. For a lost phone, close buzzing and enter the same team name on a new phone. Verify the code and choose Replace phone. The previous browser loses access immediately. The team keeps its place.

## Recovery and operation

Reopen the same application. SQLite restores the saved quiz, scores, roster, requests, bindings, network preference and order from the [profile database](INSTALLATION.md). Live quizzes recover paused. Check the remaining time and resume. Standalone buzzing recovers closed. Closing a browser tab leaves the server clock running. Keep the same IP and browser with cookies enabled. Tabs in a profile share a device cookie for seven days. If the address changes, rescan and approve replacement. Back up the data folder with the server stopped. It contains private material.

Use a trusted private network. HTTP traffic is unencrypted. Only loopback can administer. Keep team names public-safe. Timing follows server receipt of complete requests, so network latency can affect placement. A phone may continue to appear online briefly after loss of signal. Keep browsers foregrounded.

## Developers · Run from source

Development uses a separate data directory. With both servers stopped, a copy of a verified SQLite backup can be placed in a fresh portable Data folder as event.sqlite. Keep the original safe.

Build installers on the matching operating system. Follow [RELEASE.md](RELEASE.md) for tooling, platform verification and release gates. The development server keeps its database in `data/event.sqlite`.

In PowerShell from the project folder run `node --test`, then `node server.js`. Leave that terminal running. Stop with Ctrl+C. The npm equivalents are `npm.cmd test` and `npm.cmd start`.


## Code

startup.js manages startup, local backups and shutdown. session.js stores the active definition separately from live checkpoints. Windows, macOS and Linux launchers control the same server over private process pipes.

- server.js handles HTTP, role boundaries, SQLite, network discovery and Server-Sent Events with periodic snapshots.
- event.js handles state transitions and role-specific views. Private request and pairing data are excluded from the projector view.
- engine.js runs round rules, timeouts, scoring, checkpoints and public projections. live.js renders live controls and scores.
- format.js validates packages in both browser and server. library.js manages SQLite packages, private media and HTTP range delivery. studio.html and studio.js provide the private editor.
- index.html, phone.html, app.js, live.js and signal.js implement the host and team interfaces. screen.html, stage.js and sounds.js render the public feed. presentation.js selects scenes, cues and role-specific information. style.css and signal.css provide the offline styles. Tests use Node's built-in runner.
- vendor/QRCode includes the offline encoder from qrcode-terminal 0.12.0. See vendor/LICENSE and vendor/QRCode/LICENSE-MIT.
- AGENTS.md defines mandatory approval gates. PROGRESS.md records scope, research and limitations.
