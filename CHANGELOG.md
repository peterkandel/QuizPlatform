# Change log

## 1.1.0

- Added support for macOS on Intel and Apple Silicon and Linux x86-64 through Debian and AppImage packages. Each desktop launcher includes the offline runtime and keeps event data in your profile.
- Added a per-user Windows MSI alongside the EXE and portable ZIP. Back up events and close the server before upgrading.
- Added folder imports for relative media, improved Unicode file transfers and network adapter ordering, and retained compatibility with self-contained v1 quizzes.

## 1.1.0-beta.1 · Canary 1

This one-time test snapshot shares installed profiles with the stable edition. Back up your events first. For a separate Windows test, extract the portable ZIP into a new folder.

- Added a per-user Windows MSI alongside the EXE and portable ZIP. Windows download names now include Windows. Existing installed profiles stay in place.
- Added experimental universal macOS, Debian and AppImage packages for device testing, native launchers, profile storage and verification-only Actions builds.
- Added folder imports for relative media, portable filenames, network adapter ordering and Unicode transfer tests. Self-contained v1 quizzes remain compatible.
- Check signing and actual platform results before deployment. Back up your event before changing editions.

## 1.0.0 · First Windows distribution

- Added a per-user setup wizard, Start menu entry, optional desktop shortcut and Windows uninstallation. Installed data lives separately from the program.
- Added a versioned launcher and original Signal icon. Chrome is preferred with Edge as a fallback.
- Prepared stable download names for setup, portable, quizzes, templates and checksums. Added a draft-only release workflow.
- Retained version 1 quiz packages. Back up your data before updating. Previous portable users can copy their stopped Data folder to a fresh installation.

### Event reliability

- Added a portable x64 Windows controller, runtime, local backup verification and operator guides.
- Separated active quiz content from frequent checkpoints. Preserved legacy SQLite sessions.
- Improved restart timing, stale command handling, undo, media delivery and validation.
- Added the nine-round demonstration, multi-team simulations, accelerated endurance and crash recovery tests.

## Earlier stages

3. Signal presentation, operator and reader views, phone controls and offline audio.
2. Seven round engines, quiz studio, portable JSON, media and scoring.
1. Local server, QR joining, team approval, reconnection and authoritative buzzer order.
