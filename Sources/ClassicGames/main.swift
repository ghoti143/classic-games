import AppKit
import WebKit

// A window around the games in Resources/web. Swift only handles the window, the menu bar
// and saving; the games themselves are plain JavaScript.

let saveKey = "savedData"

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private var window: NSWindow!
    private var web: WKWebView!
    /// `--self-test <folder>` opens every game, saves a picture of each, and exits (used by CI).
    private let testFolder: String? = {
        let args = CommandLine.arguments
        guard let i = args.firstIndex(of: "--self-test"), i + 1 < args.count else { return nil }
        return args[i + 1]
    }()

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        let content = config.userContentController
        content.add(self, name: "save")
        // Hand the saved text to the page as a JavaScript string; JSON escaping makes it safe.
        let saved = testFolder == nil ? UserDefaults.standard.string(forKey: saveKey) ?? "" : ""
        if let data = try? JSONEncoder().encode([saved]), let json = String(data: data, encoding: .utf8) {
            content.addUserScript(WKUserScript(source: "window.savedData = \(json)[0];",
                                               injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self

        let area = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1280, height: 800)
        window = NSWindow(contentRect: area, styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "Classic Games"
        window.isReleasedWhenClosed = false
        window.backgroundColor = NSColor(red: 0x17 / 255, green: 0x1a / 255, blue: 0x2b / 255, alpha: 1)
        window.appearance = NSAppearance(named: .darkAqua)
        window.contentMinSize = NSSize(width: 1040, height: 660)
        window.collectionBehavior = [.fullScreenPrimary]
        window.contentView = web
        window.delegate = self
        window.setFrame(area, display: true)
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
        NSApp.activate(ignoringOtherApps: true)

        guard let folder = Bundle.main.resourceURL?.appendingPathComponent("web") else { fatalError("no resources") }
        web.loadFileURL(folder.appendingPathComponent("index.html"), allowingReadAccessTo: folder)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    // Pause and go quiet when another app, or the time tracker's screen, takes over.
    func applicationDidResignActive(_ notification: Notification) { setAway(true) }
    func windowDidResignKey(_ notification: Notification) { setAway(true) }
    func windowDidBecomeKey(_ notification: Notification) { setAway(false) }
    private func setAway(_ away: Bool) {
        if testFolder == nil { web?.evaluateJavaScript("window.Arcade && Arcade.setAway(\(away))") }
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard testFolder == nil, let text = message.body as? String else { return }
        UserDefaults.standard.set(text, forKey: saveKey)
    }

    /// Only the bundled page may load, for example if a file is dropped on the window.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let root = Bundle.main.resourceURL?.standardizedFileURL.path ?? "/"
        let ours = action.request.url.map { $0.isFileURL && $0.standardizedFileURL.path.hasPrefix(root) } ?? false
        decisionHandler(ours ? .allow : .cancel)
    }

    /// If macOS kills the page's process (low memory), start it again instead of staying blank.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    // MARK: - Self test

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let folder = testFolder else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 90) { print("self-test timed out"); exit(1) }
        web.evaluateJavaScript("Arcade.games.map(g => g.id)") { result, error in
            guard let ids = result as? [String], ids.count == 12 else {
                print("self-test: games did not load: \(String(describing: error))"); exit(1)
            }
            self.snapshot("menu", in: folder) { self.testNext(ids[...], in: folder) }
        }
    }

    private func testNext(_ ids: ArraySlice<String>, in folder: String) {
        guard let id = ids.first else { print("self-test ok"); exit(0) }
        // An exception in any game comes back here as an error.
        web.evaluateJavaScript("Arcade.open('\(id)'); Arcade.start(); Arcade.skip(4); Arcade.state()") { result, error in
            guard error == nil, let state = result as? String else {
                print("self-test: \(id) failed: \(String(describing: error))"); exit(1)
            }
            print("\(id): \(state)")
            self.snapshot(id, in: folder) { self.testNext(ids.dropFirst(), in: folder) }
        }
    }

    private func snapshot(_ name: String, in folder: String, then next: @escaping () -> Void) {
        web.takeSnapshot(with: nil) { image, error in
            guard let tiff = image?.tiffRepresentation,
                  let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]),
                  (try? png.write(to: URL(fileURLWithPath: folder).appendingPathComponent("\(name).png"))) != nil else {
                print("self-test: no picture of \(name): \(String(describing: error))"); exit(1)
            }
            next()
        }
    }
}

func makeMenu() -> NSMenu {
    let bar = NSMenu()
    func submenu(_ title: String) -> NSMenu {
        let item = NSMenuItem(), menu = NSMenu(title: title)
        item.submenu = menu
        bar.addItem(item)
        return menu
    }
    let main = submenu("Classic Games")
    main.addItem(withTitle: "About Classic Games", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
    main.addItem(.separator())
    main.addItem(withTitle: "Hide Classic Games", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
    main.addItem(withTitle: "Quit Classic Games", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
    let window = submenu("Window")
    window.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
    window.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
    let full = window.addItem(withTitle: "Enter Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
    full.keyEquivalentModifierMask = [.command, .control]
    return bar
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.mainMenu = makeMenu()
app.setActivationPolicy(.regular)
app.run()
