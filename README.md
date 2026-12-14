# QuizPlatform

Run a live quiz from a Windows laptop, project questions and scores, and turn team phones into buzzers. The competition runs on your local network. No accounts, cloud services or internet connection are needed during play.

[![Download for Windows](docs/setup.svg)](https://github.com/peterkandel/QuizPlatform/releases/latest/download/QuizPlatform-Setup.exe) [![Download portable ZIP](docs/portable.svg)](https://github.com/peterkandel/QuizPlatform/releases/latest/download/QuizPlatform-Portable.zip)

[Latest stable release](https://github.com/peterkandel/QuizPlatform/releases/latest) · [Sample quizzes](https://github.com/peterkandel/QuizPlatform/releases/latest/download/Sample-Quizzes.zip) · [Import templates](https://github.com/peterkandel/QuizPlatform/releases/latest/download/Import-Templates.zip) · [SHA-256 checksums](https://github.com/peterkandel/QuizPlatform/releases/latest/download/SHA256SUMS.txt)

These links target the latest published stable version. Until the first stable release is published, use the [releases page](https://github.com/peterkandel/QuizPlatform/releases) to check availability.

![Audience view of a timed question from Signal Open](docs/screen.jpg)

## Choose your Windows download

Use a Windows 11 x64 PC with .NET Framework 4.8 or later, local writable storage and a modern browser. Chrome is the tested browser. The launcher also looks for Microsoft Edge when Chrome is absent. The runtime is bundled. No source checkout, terminal or development tools are needed.

- **Installer** — Open QuizPlatform-Setup.exe, choose whether to add a desktop shortcut, select Install and finish. Open QuizPlatform from Start. To update, save a backup, close the controller and run the newer installer. Windows Settings → Apps → Installed apps removes the program. Your data stays in `%LOCALAPPDATA%\QuizPlatform\Data`.
- **Portable** — Choose Extract All on QuizPlatform-Portable.zip. Open the extracted QuizPlatform folder and double-click QuizPlatform.exe. Keep App and Data beside it. For an update, extract to a new directory and copy the previous Data folder while both applications are stopped.
- **Security** — The executables are unsigned. SmartScreen may warn about an unfamiliar app. Use this repository's release page, verify the checksum and follow your venue's software policy. Keep Windows protections enabled.

## Host your first event

1. Connect the laptop and phones to a trusted Wi-Fi router or hotspot. They must be able to reach each other on TCP 8787. Leave the controller running.
2. In **Setup**, choose **Full demo → Use this package → Review & launch → Check offline readiness → Save & launch**. The nine-round demo includes images, audio and video.
3. Extend the laptop desktop. Open **Projector** on the audience display, enable sound and press F11. Keep the answers and judging controls on the laptop.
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

1. Start Chrome and use Windows extended display mode. Keep the desktop with the operator controls private. Move only **Projector** to the auditorium display. Move the pointer there to expose **Enable sound** and **Fullscreen**. Enable sound once after each page load. F11 also toggles fullscreen. The small host preview is silent.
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

1. Connect the laptop and phones to the same trusted Wi-Fi, wired LAN with an access point, or laptop hotspot. Use a network that allows devices to reach the laptop on TCP 8787. Guest isolation or Windows Firewall can block access. Keep the laptop awake.
2. On the laptop open [Host](http://127.0.0.1:8787/host). Use this literal address. Host access trusts local processes and users of the laptop. Use extended display mode so the private desktop stays off the auditorium screen.
3. Open [Projector](http://127.0.0.1:8787/screen), move it to the second display and press F11. Show QR returns to check-in and clears the order. Select the laptop address for the event network in Host. Wi-Fi and Ethernet are prioritized over virtual adapters. A 127.0.0.1 link only works on this laptop.
4. Set a limit of 1–32 teams (default 5). Pre-create teams or approve new names as phones join. Each phone scans the QR or opens the exact displayed HTTP URL in a regular browser. For laptop rehearsal use separate browser profiles for different phones.
5. Compare the six characters on the phone with the request before approving. An existing name pairs an unpaired team or offers replacement. Reject unwanted requests. Use arrows to reorder, Rename to edit, Unpair to revoke access or Remove to discard a team and its buzz.
6. Open buzzing starts a fresh order. Tap BUZZ once per team. Close freezes results. Reset order clears the list and leaves buzzing closed. Joining and replacement require closed buzzing or check-in.
7. For a lost phone, close buzzing and enter the same team name on a new phone. Verify the code and choose Replace phone. The previous browser loses access immediately. The team keeps its place.

## Recovery and operation

Restart with the same command. SQLite restores the saved quiz, scores, roster, requests, bindings, network preference and order from `data/event.sqlite`. Live quizzes recover paused. Check the remaining time and resume. Standalone buzzing recovers closed. Closing a browser tab leaves the server clock running. Keep the same IP and browser with cookies enabled. Tabs in a profile share a device cookie for seven days. If the address changes, rescan and approve replacement. Back up the data folder with the server stopped. It contains private material.

Use a trusted private network. HTTP traffic is unencrypted. Only loopback can administer. Keep team names public-safe. Timing follows server receipt of complete requests, so network latency can affect placement. A phone may continue to appear online briefly after loss of signal. Keep browsers foregrounded.

## Developers · Run from source

Development uses a separate data directory. With both servers stopped, a copy of a verified SQLite backup can be placed in a fresh portable Data folder as event.sqlite. Keep the original safe.

To rebuild from source on Windows use the official Node 24.16.0 x64 runtime, .NET Framework x64 compiler and Windows tar. Stop the portable app before running `node distribution/build.js`. It verifies the pinned runtime and license and writes the installer, archives and SHA-256 manifest under dist/release. Use `node distribution/verify.js` with port 8787 free. The ZIP excludes working databases.

In PowerShell from the project folder run `node --test`, then `node server.js`. Leave that terminal running. Stop with Ctrl+C. The npm equivalents are `npm.cmd test` and `npm.cmd start`.

See [RELEASE.md](RELEASE.md) for reproducible build steps, versioning and draft release checks.

## Code

startup.js manages startup, local backups and shutdown. session.js stores the active definition separately from live checkpoints. distribution/Launcher.cs controls the portable server over private process pipes.

- server.js handles HTTP, role boundaries, SQLite, network discovery and Server-Sent Events with periodic snapshots.
- event.js handles state transitions and role-specific views. Private request and pairing data are excluded from the projector view.
- engine.js runs round rules, timeouts, scoring, checkpoints and public projections. live.js renders live controls and scores.
- format.js validates packages in both browser and server. library.js manages SQLite packages, private media and HTTP range delivery. studio.html and studio.js provide the private editor.
- index.html, phone.html, app.js, live.js and signal.js implement the host and team interfaces. screen.html, stage.js and sounds.js render the public feed. presentation.js selects scenes, cues and role-specific information. style.css and signal.css provide the offline styles. Tests use Node's built-in runner.
- vendor/QRCode includes the offline encoder from qrcode-terminal 0.12.0. See vendor/LICENSE and vendor/QRCode/LICENSE-MIT.
- AGENTS.md defines mandatory approval gates. PROGRESS.md records scope, research and limitations.
