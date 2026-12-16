# Recovery desk

See [Installation](INSTALLATION.md) for the profile path on each OS. Always pause, back up and stop before changing installations.

**Windows MSI** — Install in the intended user's account. If the other installer type is present, remove it first via Installed apps. Have IT inspect a verbose Windows Installer log for errors such as 1603. Preserve the user data folder. Never change Windows Installer system directory permissions to force installation.

**Mac refuses launch** — Check the release's signing and notarization status. An ad-hoc build can be rejected. Use an approved signed build or contact IT. Check local network authorization and firewall policy if phones cannot join.

**Linux does not open** — Verify x86-64 architecture, executable permission and a GTK 3 graphical desktop. If AppImage mounting is unavailable, use the .deb edition. Check the default browser and desktop permission to open local URLs.

**Display or playback** — Select extended displays in macOS Displays or Linux display settings. Move the projector tab to a new window if needed. Use Fullscreen on the projector page. Browser codecs vary. Test local MP4, sound and every embedded clip before the audience arrives.

**Port 8787 busy** — Look for an existing controller. Open Host desk there. Stop the earlier server cleanly before starting another. Check for a development terminal running node server.js.

**No browser or startup failure** — Extract all files locally into a writable folder. Keep App beside the executable. Check Chrome installation and visit http://127.0.0.1:8787/host. Check free space and venue application policy. The launcher is unsigned. Verify the archive against a trusted checksum before use.

**QR fails** — Type the displayed http address including port 8787. Check laptop adapter selection, private firewall permission and router isolation. Disable cellular fallback on the test phone. After an address change rescan and reapprove affected teams.

**Buzz missing** — Pause and inspect queue, connection, eligibility and previous attempts. Order follows server receipt. Never infer order from sound. Announce a reset before clearing a disputed queue.

**Media or sound fails** — Check projector sound activation, master and cue settings, Chrome tab mute and Windows output. Test the embedded file offline. Replace unsupported media before launch. During play pause and use a reserve question.

**Browser closed** — Reopen Host desk. Check current time immediately. For a server crash restart the same copy, verify the paused state against your record and correct time or score before resuming. A hard stop can lose time since the last checkpoint.

**Storage warning or damaged database** — Pause and record scores. Stop the server. Installed data lives in %LOCALAPPDATA%\QuizPlatform\Data. Portable Data sits beside the launcher. Preserve the whole folder including SQLite sidecars by renaming it. Create a fresh Data folder in the same location. Copy a verified Quiz-*.sqlite backup into it as event.sqlite. Keep the original backup. Start again and verify the event, roster and phones. Only changes through the backup are restored. Browser settings may need reconfiguration. For development use data in the source folder.
