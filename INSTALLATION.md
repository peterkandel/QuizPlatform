# Installing QuizPlatform

Download the asset for your computer from [GitHub Releases](https://github.com/peterkandel/QuizPlatform/releases/latest). Use only files listed for that version. GitHub's Source code archives are for developers. Prepare a browser and test your quiz before going offline. The quiz server runtime is included.

## Windows 11 x64

**Most users** — Run QuizPlatform-Windows-Setup.exe. Choose a desktop shortcut if desired, then Install and Finish. Use Start → QuizPlatform. Windows includes the required .NET Framework 4.8 or later. Chrome is preferred and Edge is the fallback.

**Portable** — Extract all of QuizPlatform-Windows-Portable.zip to a writable local folder. Double-click QuizPlatform.exe. Keep App and Data beside it. You can use a folder with spaces or Unicode characters.

**Institutions** — Use QuizPlatform-Windows-Setup.msi in the target user's account. Double-click for standard installation. IT can deploy with the following commands from the folder containing the installer.

```powershell
msiexec.exe /i "QuizPlatform-Windows-Setup.msi" /qn /norestart
msiexec.exe /fa "QuizPlatform-Windows-Setup.msi" /qn /norestart
msiexec.exe /x "QuizPlatform-Windows-Setup.msi" /qn /norestart
```

These install, force repair and uninstall respectively. Use the matching MSI version for removal and repair. Deploy a higher version with /i. Assign per user, never as SYSTEM or with ALLUSERS. MSI and EXE share the same program and data locations. Close the server, save a backup and remove the current installed edition before changing installer types. Use Windows Settings → Apps → Installed apps for removal. Portable copies remain independent. The Windows files are unsigned. SmartScreen may show a reputation warning. Check the official source and venue policy before proceeding.

## macOS (experimental)

Use a sample quiz to test launch, phone pairing, projector playback and recovery before relying on this build.

QuizPlatform-macOS-Universal.dmg targets Intel and Apple Silicon on macOS 13.5 or later. Open the disk image, drag QuizPlatform into Applications, eject the image and launch from Applications. A system prompt may ask for local network access to allow phones to reach the server. If policy prohibits this, contact IT.

Read the release notes for signing status. Ad-hoc signing does not establish developer identity. Gatekeeper may prevent downloaded unnotarized apps from launching. Use a notarized version or an IT-approved installation if blocked. Do not disable protections. Use Quit to stop, replace the app to upgrade and move the app to Trash to uninstall.

## Linux (experimental)

Test each package separately with a sample quiz. Check launch, phone pairing, projector playback and recovery.

Target a 64-bit Intel or AMD desktop running Ubuntu 22.04 or later or Debian 12 or later with GTK 3, glibc 2.35+, libstdc++ and a graphical browser. Prefer QuizPlatform-Linux-amd64.deb. Open it with your software manager, choose Install, then start QuizPlatform in the application menu. Install a newer package to upgrade. Remove it using your software manager. Installation can require administrator approval.

For a portable option on an AppImage-compatible desktop, save QuizPlatform-Linux-x86_64.AppImage locally. In file Properties → Permissions allow executing the file, then double-click. If the desktop lacks FUSE support or refuses executable files, choose the Debian package. Replace the stopped AppImage to upgrade. Remove the file to uninstall.

## Hosting, updates and recovery

1. Connect the laptop and team phones to a trusted LAN with client-to-client traffic permitted. Offline means the router can have its internet uplink disconnected. The laptop must remain reachable on TCP 8787. The application never changes firewall rules.
2. Open Host desk. If needed, use http://127.0.0.1:8787/host on the laptop. Only one instance can host at a time. Choose Setup → Full demo → Use this package → Review & launch → Check offline readiness → Save & launch.
3. Extend displays in system settings. Open Projector. If the browser opens a tab, drag it into a separate window and move only that window to the audience display. Enable sound and select Fullscreen. Show Join QR and approve the phones.
4. Pause, use Save backup and wait for verification. Use Stop and close before switching copies, updating or moving files. Closing the browser alone leaves the server running.

| Edition | Private data and Backups folder |
| --- | --- |
| Windows installed | `%LOCALAPPDATA%\QuizPlatform\Data` |
| Windows portable | `Data` beside QuizPlatform.exe |
| Mac | `~/Library/Application Support/QuizPlatform` via Finder → Go → Go to Folder |
| Linux | `$XDG_DATA_HOME/quizplatform` or `~/.local/share/quizplatform` |

Keep personal material outside program directories. For transfer, export a validated quiz as JSON with embedded media. For live recovery copy a verified backup into an empty profile as event.sqlite with both apps stopped, using the same version first. Retain the original profile. Recheck network adapter, browser permissions and phone pairings after changing computers. See [Troubleshooting](TROUBLESHOOTING.md).

