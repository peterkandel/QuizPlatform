# QuizPlatform working agreement

Use Google Chrome for browser work. Never use Firefox.

The owner is creative director. Own engineering, architecture, implementation, testing and routine decisions without asking about them. Preserve existing work, offline Windows operation, license notices and separation of public and private data. Use main. Read PROGRESS.md before working.

Work only on the explicitly authorized stage.
1. Foundation and networking
2. Quiz engine and question management
3. Professional UI/UX and presentation
4. Testing, optimization and distribution
5. Windows installer, portable distribution and GitHub Releases
6. Cross-platform distribution for Windows, macOS and Linux

Keep one shared offline web application and server. Isolate platform launchers under distribution and retain the shared payload allowlist, licenses, per-profile storage and version 1 import tests. Use package.json for versions and synchronize the lockfile. Test Unicode names, embedded media and all locally available installers. Distinguish staging, compilation, installation, execution and physical verification explicitly.

At the end of EACH stage, run all relevant automated tests and verification, fix issues and rerun. Launch locally for owner review. Give exact access and test instructions, a concise personal inspection checklist, changes, limitations and independent decisions. STOP and ask for review. For requested changes implement, retest, relaunch and repeat review.

Only after explicit implementation approval inspect git status and the complete diff including new files and staged work. Check for secrets, credentials, unnecessary files and unrelated changes. Propose a meaningful Conventional Commit message and ask explicitly for commit permission. Implementation approval never authorizes committing.

Only after explicit commit approval commit reviewed changes, show hash and destination branch and ask separately for explicit push permission. Commit approval never authorizes pushing. Only after push approval push to the agreed branch, verify the remote branch contains the commit, report synchronization and STOP.

Never automatically commit, push, rewrite history, force-push or advance to another stage. Wait for explicit instructions.

For releases, read RELEASE.md first. Build and test the installer and portable package locally, show package locations and a physical test checklist, then stop for implementation approval. Keep private data and generated binaries out of commits. Apply the separate commit and push gates above even for workflow repairs.

After verifying synchronization, recheck visibility, runner support, billing, tags and releases. Ask for explicit approval of version, distribution strategy and a verification-only Actions run. No paid services, signing enrollment or visibility changes without separate permission. Monitor every job. Apply review, commit and push gates to any repairs. After all jobs pass, verify the SHA has not changed. Ask separately for approval to create and push the exact version tag at that SHA and trigger the draft workflow. Never move tags or overwrite existing assets. Verify every draft attachment by download, size and SHA-256. Present draft notes, platform matrix, signing status, version and complete asset list. Request separate explicit permission to publish. Only after publication approval publish, verify the release, downloads and README links, then supply URLs and stop.

The owner runs Git commit and push commands in their own terminal. At the appropriate approval gates supply the commands separately, verify the local commit and remote synchronization, and leave all other engineering work to the assistant.
