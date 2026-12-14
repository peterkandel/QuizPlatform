# Windows release handbook

## Scope and gates

Only the project owner authorizes releases. Use AGENTS.md for review, commit and push gates. The owner runs commit and push commands. Request separate permission for the exact tag, its push and the resulting draft workflow. Publishing needs a further explicit decision after draft inspection. Keep repository visibility unchanged.

## Version and compatibility

Use package.json as the version source. Check remote tags and both draft and published releases before reserving a version. The first proposed stable version is 1.0.0. Increase MAJOR for incompatible changes, MINOR for compatible features and PATCH for fixes. Use 1.1.0-beta.1 then 1.1.0-rc.1 before 1.1.0. Tag names add a lowercase v. Each component is 0–65534. Prerelease counters are 1–29999. Windows file revisions sort beta before rc before stable. ProductVersion carries the exact semantic version.

Use `npm version 1.0.1 --no-git-tag-version` with the intended version to update both package files. Review CHANGELOG.md for user-visible changes, breaking changes, backup instructions and known issues. Keep old examples and test their import. Application versions and JSON format versions are independent. Preserve v1 defaults and readers. Add explicit migration for new formats. Test database changes on a disposable copy. Keep the original backup. Never downgrade a live database in place.

## Local build

Use Windows x64 with the official Node 24.16.0 x64 executable, Windows tar, .NET Framework 4.8 and its Framework64 C# compiler. The build checks the Node executable SHA-256 and upstream license blob. Update runtime, license, notices, build pins and workflow together after reviewing upstream changes. The lockfile has no external npm dependencies. Keep the event server stopped while verifying.

```powershell
npm.cmd ci --offline --ignore-scripts --no-audit --no-fund
node --test
node distribution/build.js
node distribution/verify.js
```

Check each command succeeded. The build uses an explicit file list and creates a native Windows Forms setup wizard with an embedded portable ZIP and removal utility. The wizard installs for the current account under %LOCALAPPDATA%\QuizPlatform\Program. The sibling Data folder survives repair and removal. Never store personal files in Program. A portable copy stores Data beside its launcher. Back up before moving between installations. Only copy into an empty destination when both servers are stopped.

Distribute only the following files from dist/release. Keep the entire dist tree out of Git.

| File | Contents |
| --- | --- |
| QuizPlatform-Setup.exe | Per-user setup, Start menu entry, optional desktop shortcut and Windows uninstall entry |
| QuizPlatform-Portable.zip | Extractable application, offline runtime, documentation, samples and license notices |
| Sample-Quizzes.zip | Three working JSON examples and guide |
| Import-Templates.zip | Editable single-round and seven-round JSON templates and guide |
| SHA256SUMS.txt | SHA-256 for the four preceding files |

## Release tests

The verifier checks the inventory, hashes, JSON, executable versions, QR, bundled runtime without a developer PATH, demo, video, backup, paused recovery, repair, simulated older launcher and removal. It uses an isolated folder with spaces and accented characters. It skips Windows registration. The hosted Windows runner separately exercises the actual setup and removal executables and checks shortcuts, registry and preservation of a test file.

Before publishing, rehearse in a disposable Windows 11 x64 profile without development tools. Use a trusted download. Unsigned applications may trigger a [SmartScreen reputation warning](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation). Follow local policy and leave protections enabled.

- [ ] Run setup as a standard user. Inspect icon, version, optional desktop link, Start menu launch, Host and Projector.
- [ ] Disconnect internet, keep the LAN, scan the QR on phones and play embedded media. Follow TESTING_CHECKLIST.md.
- [ ] Save a custom event, logo, settings and backup. Stop cleanly. Repair and upgrade from a previous build where available. Verify the same data and session.
- [ ] Remove through Windows Installed apps. Verify shortcuts and program are gone and Data remains. Reinstall and confirm restoration.
- [ ] Extract portable into a writable path such as Café Quiz. Run without installation. Check isolated data, restart, import all examples and edit both templates.

## Create the approved draft

After the approved main push, compare local HEAD with GitHub main. Confirm the selected tag and release are unused. Only after explicit tag and draft approval, the owner can run the following from the verified commit, substituting the approved tag.

```powershell
git tag -a v1.0.0 -m "QuizPlatform 1.0.0" HEAD
git push origin refs/tags/v1.0.0
```

Pushing a new matching tag starts Windows release. Ordinary main pushes do nothing. Restrict tag creation to trusted maintainers. For a manual retry use Actions → Windows release → Run workflow on main and specify an existing approved tag. Never start a second run while one is active. The workflow checks tag syntax, main ancestry, version and commit, runs tests, uploads a build artifact and creates a [draft only](https://cli.github.com/manual/gh_release_create). Beta and rc drafts are prereleases.

Monitor both jobs. Open the draft under Releases. Verify its tag resolves to the reviewed SHA. Download all five attachments to a new folder. Verify each size and SHA-256 against the corresponding Actions artifact and job summary, including the checksum file. The manifest covers the other four files. Use `Get-ChildItem -File | Get-FileHash -Algorithm SHA256` in each folder. Build timestamps can differ between local and hosted packages. Test the actual draft downloads. Present all names, sizes, hashes, tag, notes and remaining limitations to the owner.

## Publish and verify

Only after explicit publication approval, open the reviewed draft, check the tag, notes, assets and prerelease flag again, and choose Publish release. Confirm stable releases appear as latest. Verify the release page, version-specific downloads and [latest stable links](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases) in README from a fresh browser session. Download and hash the served files again. Prereleases must leave stable links unchanged. Report the release URL and direct links. Do not modify repository visibility.

## Recovery and subsequent updates

If a job fails, inspect its logs and any draft first. A transient failure with no draft can be retried from the same approved tag. Rerun all jobs so the artifact attempt matches. Never overwrite an existing draft or published assets. For a partial draft, pause and request permission before any cleanup. If code changes are necessary, make a new version through the full review, commit, push and tag gates. Never move the failed tag. For a published defect, document it and ship a new patch. Advise users to save a backup, close the server and run the new installer or extract a separate portable folder. Keep a verified pre-upgrade backup for restoration.
