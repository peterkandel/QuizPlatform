# Cross-platform releases

## Architecture

The shared HTML, CSS, server, quiz engine, QR code and SQLite implementation run in one version-pinned Node process. The host is restricted to the laptop. Projector and phone views use HTTP on a trusted IPv4 LAN. Native controllers provide browser launch, backups and shutdown over private child process pipes. Controllers keep the server alive until stopped. Normal shutdown requests a paused snapshot. Loss of the control pipe also requests shutdown.

Electron would duplicate the browser and increase download size. Tauri would add a second toolchain, webview differences and a Node sidecar for the existing server. Keeping the current architecture allows phones and the projector to use the existing pages, preserves Windows upgrades and avoids native npm add-ons. Costs include testing three native controllers and relying on system browsers and codecs.

## Experimental platform testing

For v1.1.0 keep macOS and Linux marked experimental in the README, installation guide and draft notes. All build and verification jobs remain required. Record device results separately for both Mac architectures and both Linux formats. Keep the designation until the owner reviews physical tests and approves promotion.

## Version and compatibility

Read AGENTS.md first. Inspect main, remote tags, public releases and drafts. The first stable version v1.0.0 already exists. v1.1.0 is proposed for this compatible feature release. Use package.json as the authority. Run `npm version 1.1.1 --no-git-tag-version` with the intended version and review package-lock.json and CHANGELOG.md. Use major for incompatible changes, minor for compatible features, patch for fixes. Beta and RC examples are 1.2.0-beta.1 and 1.2.0-rc.1. Git tags add v. Never reuse a released version.

distribution/version.js validates the lock, tag and Windows limits. Major and minor are 0–255, patch 0–654, prerelease counters 1–48. EXE metadata retains SemVer and an ordered fourth numeric field. Windows Installer stores three numbers, encoding the third as patch × 100 plus beta counter, 50 + RC counter, or 99 for stable. For example 1.1.0 uses MSI ProductVersion 1.1.99. Keep UpgradeCode and component paths stable. The wizard, MSI comments and release notes identify the public version. macOS uses the numeric public version and an ordered build number. Debian uses ~beta.N or ~rc.N before stable.

Keep v1 package semantics independent. Validate legacy examples, duplicate-key handling, UTF-8, embedded media, folder imports and old database migration. Use disposable copies for upgrade tests. See [Installation](INSTALLATION.md) for data locations, installation switches and backup moves. Never downgrade an active profile in place.

## Common developer setup

Build only from a reviewed checkout. Use official Node 24.16.0 matching the build platform. Update the runtime pin, workflow, checksums and notices together when changing Node. Use the runner tool cache. There are no external npm dependencies to cache. Stop any host using port 8787 before package tests.

```sh
npm ci --offline --ignore-scripts --no-audit --no-fund
node distribution/version.js
node --test
```

Use npm.cmd on Windows if needed. Keep all files under dist outside commits. The inventory in distribution/payload.js excludes user data, logs, tests and engineering tools. Never archive a working installation.

### Windows x64

Use Windows 11 with Windows tar, .NET Framework 4.8 x64 compiler, Windows Installer COM, MakeCab and Expand. Run `node distribution/build.js` then `node distribution/verify.js`. Outputs live in dist/windows. The EXE embeds the portable ZIP and removal utility. The MSI uses native Installer tables, product identity per version, related product detection, per-user program storage and an embedded cabinet. Build verification rereads that cabinet and compares every extracted file to the allowlisted source. This check does not execute Windows Installer's installation transaction.

The isolated harness tests EXE file operations, repair, simulated earlier launcher replacement, removal, startup with an empty PATH, backup, media and recovery. distribution/runner-install.ps1 runs only on a clean hosted account. It exercises registrations, shortcuts, installer conflict checks, MSI repair, removal and a data sentinel. Test a real previous-version MSI upgrade once one exists. The Windows manifest is local only. The aggregate job generates a new manifest for all targets.

### macOS universal

Use a Mac with Xcode command line tools, Swift, lipo, iconutil, codesign, hdiutil and network access to nodejs.org at build time. Run `bash distribution/mac/build.sh`. The script compiles AppKit for arm64 and x86_64, validates official Node archives against the version's published SHA-256 list, assembles both universal executables, checks architectures and signatures and mounts the generated dist/mac DMG. Runtime verification uses the mounted copy with an isolated profile. Verify Finder launch and local network prompts separately on both architectures.

Without credentials the app uses ad-hoc signing and the DMG is unsigned and unnotarized. Gatekeeper may block it. To enable official distribution, an authorized maintainer with existing Developer ID Application credentials must configure GitHub secrets MAC_CERT_P12 (base64 certificate with private key), MAC_CERT_PASSWORD, MAC_IDENTITY (full Developer ID Application identity), MAC_TEAM_ID, MAC_APPLE_ID and MAC_APP_PASSWORD (app-specific). Supply all or none. Use only trusted code and restrict who can trigger signing. The signing path uses a temporary keychain, hardened runtime, Node JIT entitlement, timestamps, notarytool and stapler. The build fails on missing credentials or failed validation. Do not commit secrets, purchase credentials or disable protections. See [Apple notarization](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution).

### Linux x86-64

Use Ubuntu 22.04 x86-64 with build-essential, pkg-config, libgtk-3-dev, dpkg-dev, squashfs-tools, desktop-file-utils, curl and coreutils. Run `bash distribution/linux/build.sh`. It builds the GTK launcher, desktop metadata, .deb and AppImage under dist/linux. The pinned type2 runtime, libfuse and runtime source are retrieved at build time. Keep the associated notices and source with the AppImage. Check runtime permissions and the hash pin after upgrades. Both extracted packages exercise the bundled server with temporary XDG data. The hosted runner also installs the .deb, launches under Xvfb, verifies QR and removes it. A mounted AppImage needs a compatible desktop. Check FUSE, permissions, real display and browser launch independently.

## Controlled GitHub Actions process

1. Follow implementation review, full diff and credential review, commit approval, verified commit, push approval and verified remote synchronization in AGENTS.md. The owner runs Git commands. Keep visibility unchanged.
2. Before execution inspect [standard runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), [billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions), visibility, artifact use and approvals. The existing repository is public. Use only standard GitHub-hosted runners. The workflow skips private repositories. No paid services or visibility changes without authorization.
3. Obtain approval for version, strategy and verification run. In Actions → Cross-platform release → Run workflow choose main and **leave tag empty**. This builds and verifies without a release. Confirm source SHA and monitor all three independent builds. Inspect the verified artifact, checksums and [physical checklist](TESTING_CHECKLIST.md). An ordinary push to main does not start packaging.
4. Reconfirm the tested commit matches main and the version is unused. Ask explicitly for permission to tag and push the exact approved SHA. Only then the owner may run the following with the approved version and SHA.

```powershell
git tag -a v1.1.0 APPROVED_SHA -m "QuizPlatform 1.1.0"
git push origin refs/tags/v1.1.0
```

5. The tag rebuilds that commit. All jobs must pass. Collection expects exactly QuizPlatform-Windows-Setup.exe, QuizPlatform-Windows-Setup.msi, QuizPlatform-Windows-Portable.zip, QuizPlatform-macOS-Universal.dmg, QuizPlatform-Linux-x86_64.AppImage, QuizPlatform-Linux-amd64.deb, Sample-Quizzes.zip and Import-Templates.zip. SHA256SUMS.txt covers those eight. Verify the nine-file archive from the same run, since timestamps and signing can change hashes. Intermediate artifacts expire in three days and the combined artifact in seven.
6. The separate write job creates only a draft, marks beta and RC as prerelease and refuses an existing release. It downloads every attachment and checks bytes, size and digest. Compare draft notes, commit, release type and actual signing status. Present the complete asset table, hashes, compatibility, test scope and limitations. Request separate explicit permission to publish.
7. After approval only, publish the reviewed draft in Releases. Check the public release and tag, download and hash every file and follow each README link. For stable releases check latest redirects. For prereleases confirm the previous stable remains latest. Provide final URLs and report outstanding hardware checks.

## Recovery and future updates

Inspect failed job logs and any draft before retrying. For a transient failure rerun all jobs so attempt-specific artifacts match. A manual draft retry uses main and the already approved tag only if no draft or published release exists. Never overwrite an asset or move a tag. Request permission before any draft cleanup. Changes to source require the review, commit and push gates again. If already tagged, use a fresh version. Keep the last published build available until a replacement passes. Subsequent releases follow the same process. Advise operators to back up, close the server and update using their current installation method.
