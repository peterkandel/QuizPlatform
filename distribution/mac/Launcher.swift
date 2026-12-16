import Cocoa

final class Desk: NSObject, NSApplicationDelegate, NSWindowDelegate {
    let window = NSWindow(contentRect: NSRect(x:0,y:0,width:520,height:250),
                          styleMask:[.titled,.closable,.miniaturizable], backing:.buffered, defer:false)
    let status = NSTextField(wrappingLabelWithString:"Starting local server…")
    let child = Process(), commands = Pipe(), output = Pipe()
    var controls = [NSButton]()
    var closing = false
    var buffer = Data()
    func applicationDidFinishLaunching(_ notification: Notification) {
        let version = Bundle.main.object(forInfoDictionaryKey:"QuizVersion") as? String ?? ""
        window.title = "QuizPlatform  " + version
        window.isReleasedWhenClosed = false
        window.delegate = self
        let title = NSTextField(labelWithString:"QUIZPLATFORM   /   SIGNAL")
        title.font = .boldSystemFont(ofSize:21)
        title.frame = NSRect(x:24,y:189,width:460,height:34)
        status.frame = NSRect(x:24,y:119,width:470,height:68)
        window.contentView?.addSubview(title)
        window.contentView?.addSubview(status)
        for (i,text) in ["Host desk","Projector","Save backup","Stop and close"].enumerated() {
            let button = NSButton(title:text,target:self,action:#selector(performAction(_:)))
            button.tag = i
            button.frame = NSRect(x:CGFloat(20+(i%2)*242),y:CGFloat(68-(i/2)*46),width:236,height:38)
            button.isEnabled = i == 3
            window.contentView?.addSubview(button)
            controls.append(button)
        }
        let menu = NSMenu()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle:"Quit QuizPlatform",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        menu.addItem(NSMenuItem())
        menu.items[0].submenu = appMenu
        NSApp.mainMenu = menu
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
        let root = Bundle.main.bundleURL.appendingPathComponent("Contents")
        child.executableURL = root.appendingPathComponent("MacOS/node")
        child.currentDirectoryURL = root.appendingPathComponent("Resources/App")
        child.arguments = ["server.js","--desktop"]
        child.environment = ProcessInfo.processInfo.environment.filter { !$0.key.hasPrefix("NODE_") }
        child.standardInput = commands
        child.standardOutput = output
        child.standardError = FileHandle.nullDevice
        output.fileHandleForReading.readabilityHandler = { [weak self] handle in
            let data = handle.availableData
            if data.isEmpty { handle.readabilityHandler = nil; return }
            DispatchQueue.main.async { self?.receive(data) }
        }
        child.terminationHandler = { [weak self] proc in
            DispatchQueue.main.async {
                guard let desk = self else { return }
                if desk.closing {
                    if proc.terminationStatus != 0 {
                        let alert = NSAlert()
                        alert.messageText = "The server could not save the final pause. Check disk space."
                        alert.runModal()
                    }
                    NSApp.reply(toApplicationShouldTerminate:true)
                } else {
                    desk.controls.prefix(3).forEach { $0.isEnabled = false }
                    if desk.status.stringValue.hasPrefix("ERROR ") == false {
                        desk.status.stringValue = "Server stopped. Check port 8787 and storage, then reopen QuizPlatform."
                    }
                }
            }
        }
        do { try child.run() } catch { status.stringValue = "Cannot start bundled runtime. Reinstall the complete app." }
    }
    func receive(_ data: Data) {
        buffer.append(data)
        while let i = buffer.firstIndex(of:10) {
            let line = String(decoding:buffer[..<i],as:UTF8.self)
            buffer.removeSubrange(...i)
            if line.hasPrefix("READY ") {
                controls.prefix(3).forEach { $0.isEnabled = true }
                status.stringValue = "Server running on port 8787. Keep this window open."
                open("host")
            } else { status.stringValue = line }
        }
    }
    func open(_ page:String) {
        let url = URL(string:"http://127.0.0.1:8787/"+page)!
        let ws = NSWorkspace.shared
        if let chrome = ws.urlForApplication(withBundleIdentifier:"com.google.Chrome") {
            let config = NSWorkspace.OpenConfiguration()
            config.arguments = ["--new-window"]
            ws.open([url],withApplicationAt:chrome,configuration:config,completionHandler:nil)
        } else {
            ws.open(url)
        }
    }
    func send(_ command:String) {
        do { try commands.fileHandleForWriting.write(contentsOf:Data((command+"\n").utf8)) }
        catch { status.stringValue = "Server communication failed." }
    }
    @objc func performAction(_ button:NSButton) {
        switch button.tag {
        case 0: open("host")
        case 1: open("screen")
        case 2: send("BACKUP")
        default: NSApp.terminate(nil)
        }
    }
    func windowShouldClose(_ sender:NSWindow) -> Bool { NSApp.terminate(nil); return false }
    func applicationShouldTerminate(_ sender:NSApplication) -> NSApplication.TerminateReply {
        if !child.isRunning { return .terminateNow }
        if closing { return .terminateLater }
        let alert = NSAlert()
        alert.messageText = "Pause, save and disconnect all devices?"
        alert.addButton(withTitle:"Cancel")
        alert.addButton(withTitle:"Stop and close")
        if alert.runModal() != .alertSecondButtonReturn { return .terminateCancel }
        closing = true
        controls.forEach { $0.isEnabled = false }
        send("STOP")
        commands.fileHandleForWriting.closeFile()
        return .terminateLater
    }
}
let app = NSApplication.shared
let desk = Desk()
app.setActivationPolicy(.regular)
app.delegate = desk
app.run()
