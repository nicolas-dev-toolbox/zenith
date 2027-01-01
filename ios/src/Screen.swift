import UIKit
import WebKit
import AVFoundation
import CoreHaptics
import UniformTypeIdentifiers
import UserNotifications

extension Notices {
    // Asked only once automatically; then from the iPhone settings.
    static func queryService(_ ending: @escaping () -> Void) {
        if Walkthrough.activity { return }
        UNUserNotificationCenter.current().getNotificationSettings { s in
            if s.authorizationStatus != .notDetermined { return }
            UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in status { DispatchQueue.main.async(execute: ending) } }
        }
    }
    private(set) static var permis = false
    static func status(_ ending: (() -> Void)? = nil) { UNUserNotificationCenter.current().getNotificationSettings { s in permis = [.authorized, .provisional].contains(s.authorizationStatus); ending?() } }
}

// The screen: the Android page in a WKWebView, and the N bridge.
final class Screen: UIViewController, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler, WKURLSchemeHandler, UIDocumentPickerDelegate {
    static weak var alone: Screen?
    static var targetOf = ""
    static let HOME = URL(string: "app://zenith.local/")!
    var web: WKWebView!
    private var direction = Motion(), dimmed = false, page = "{}", takeRestored = "", socket: URL?, vibre: CHHapticEngine?
    private var jobs: Set<ObjectIdentifier> = []

    override func viewDidLoad() {
        super.viewDidLoad(); Screen.alone = self; let inkColor = UIColor(red: 12 / 255, green: 26 / 255, blue: 31 / 255, alpha: 1); view.backgroundColor = inkColor
        let c = WKWebViewConfiguration(); c.setURLSchemeHandler(self, forURLScheme: "app"); c.allowsInlineMediaPlayback = true; c.mediaTypesRequiringUserActionForPlayback = []; c.dataDetectorTypes = []
        c.userContentController.add(self, name: "zenith"); c.userContentController.addUserScript(WKUserScript(source: Walkthrough.earlier + (String(data: (try? Data(contentsOf: Bundle.main.url(forResource: "pont", withExtension: "js")!)) ?? Data(), encoding: .utf8) ?? ""), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: view.bounds, configuration: c); web.uiDelegate = self; web.navigationDelegate = self; web.isOpaque = false; web.backgroundColor = inkColor
        let s = web.scrollView; s.contentInsetAdjustmentBehavior = .never; s.bounces = false; s.isScrollEnabled = false; s.pinchGestureRecognizer?.isEnabled = false
        web.allowsLinkPreview = false; if #available(iOS 16.4, *), Walkthrough.activity { web.isInspectable = true }
        web.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(web)
        NSLayoutConstraint.activate([web.topAnchor.constraint(equalTo: view.topAnchor), web.leadingAnchor.constraint(equalTo: view.leadingAnchor), web.trailingAnchor.constraint(equalTo: view.trailingAnchor), web.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor)])
        /* iOS has no back button: swiping from the left edge does the same. */
        let g = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(goBack)); g.edges = .left; view.addGestureRecognizer(g)
        Place.hereNow.page = { [weak self] s in self?.js(s) }; direction.send = { [weak self] s in self?.js("window.__rot('" + s + "')") }
        Notices.status()
    }
    private var downloading = false
    override func viewDidLayoutSubviews() { super.viewDidLayoutSubviews(); if !downloading && view.window != nil { downloading = true; web.load(URLRequest(url: Screen.HOME)) } } // The height of the top bar is known here.
    override var preferredStatusBarStyle: UIStatusBarStyle { dimmed ? .darkContent : .lightContent }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }
    @objc private func goBack(_ g: UIGestureRecognizer) { if g.state == .recognized { js("window.__back&&window.__back()") } }

    func js(_ s: String) { DispatchQueue.main.async { self.web?.evaluateJavaScript(s) } }
    func saysAloud(_ t: String) { js("window.__toast&&window.__toast(" + json(Lang.t(t)) + ")") }
    func openTarget(_ t: String) { Screen.targetOf = t; js("window.__target&&window.__target()") }
    func restoreFrom() { Notices.status { self.js("window.__resume&&window.__resume(true)") } }
    func leaves() { js("window.__resume&&window.__resume(false)"); direction.onListen(false) }

    // MARK: values returned at once
    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText d: String?, initiatedByFrame f: WKFrameInfo, completionHandler ending: @escaping (String?) -> Void) {
        guard p.hasPrefix("zenith:"), f.isMainFrame, f.request.url?.host == "zenith.local" || f.securityOrigin.host == "zenith.local" else { ending(nil); return }
        let a = parseJSON(d ?? "[]") as? [Any] ?? []; ending(json(giveBack(String(p.dropFirst(7)), a)))
    }
    private func giveBack(_ k: String, _ a: [Any]) -> Any {
        let s0 = a.first.map(txt) ?? ""
        switch k {
        case "getCfg": return Storage.s("cfg", "{}")
        case "setCfg": Storage.store("cfg", s0); if a.count > 1, AlertRules.trueOne(a[1]) { Lang.initiated(); Notices.prepare(); SkyWatch.hereNow.granted() }; return true
        case "getModels": return Models3D.catalogue()
        case "services": return Quota.stateList()
        case "hasFi": return !Api.secretKey().isEmpty
        case "setFi": let b = Vault.store("fiKey", s0); Quota.retryServices(); return b
        case "getCol": return Storage.s("col")
        case "setCol": Storage.store("col", s0); return true
        case "watchStats": return Storage.s("actif", "{}")
        case "takeGap": return Int(RunLog.takeGapMinutes(nowMs()) / 60000)
        case "takeCaught": return RunLog.takePasses()
        case "tracks": return RunLog.traces()
        case "knownTypes": return RunLog.knownTypes()
        case "takeTarget": let t = Screen.targetOf; Screen.targetOf = ""; return t
        case "lastPos": return Place.textOf(Place.pos(), 0)
        case "inset": return Double(view.window?.safeAreaInsets.top ?? view.safeAreaInsets.top) * Double(UIScreen.main.scale)
        case "declination": return 0.0 // The north given is already true north.
        case "focal": if let c = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back) { let v = Double(c.activeFormat.videoFieldOfView); if v > 0 { return 1 / (2 * tan(v * .pi / 360)) } }; return 0
        case "vault": return Vault.readValue("potes")
        case "setVault": return Vault.store("potes", s0)
        case "takeRestored": let r = takeRestored; takeRestored = ""; return r
        case "updateState": return json(["v": txt(Bundle.main.infoDictionary?["CFBundleShortVersionString"]), "ios": true])
        case "phoneLanguage": return Lang.phoneOnly()
        case "health": return json(["notif": Notices.permis, "battery": true, "always": Place.hereNow.always])
        case "mutedUntil": return Double(Storage.l("muet"))
        case "unmute": Storage.erase("muet"); return true
        default: return NSNull()
        }
    }

    // MARK: requests without an immediate answer
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, let L = m.body as? [Any], let k = L.first as? String else { return }; let a = Array(L.dropFirst()), s0 = a.first.map(txt) ?? ""
        switch k {
        case "get":
            guard a.count > 1, let id = nb(a[0]).map({ Int($0) }) else { return }; let u = txt(a[1])
            Task.detached { var c = 0, t = ""; do { t = String(decoding: try await Api.get(u), as: UTF8.self); c = 200 } catch let e as Http { c = e.code } catch { t = "\(error.localizedDescription)" }; if c != 200 { Walkthrough.note("réseau", "\(c) \(u.prefix(90)) \(t.prefix(80))") }; let code = c, x = t; await MainActor.run { self.js("window.__cb(\(id),\(code)," + json(x) + ")") } }
        case "retryServices": Quota.retryServices()
        case "syncModels": Task.detached { let r = await Models3D.sync(); Walkthrough.note("models", r); await MainActor.run { self.js("window.__models&&window.__models('" + r + "')") } }
        case "follow": Place.hereNow.watchPlace()
        case "bars": palette(s0, a.count > 2 && AlertRules.trueOne(a[2]))
        case "askAlways": if !Place.hereNow.requestAlways() { preferences() }
        case "details", "appSettings": preferences()
        case "askNotif": UNUserNotificationCenter.current().getNotificationSettings { s in DispatchQueue.main.async { if s.authorizationStatus == .notDetermined { Notices.queryService { self.restoreFrom() } } else { self.preferences() } } }
        case "askCamera": AVCaptureDevice.requestAccess(for: .video) { b in self.js("window.__cam(\(b))") }
        case "sensors": direction.onListen(AlertRules.trueOne(a.first))
        case "vibe": patternOf(s0)
        case "buzz": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        case "copyText": UIPasteboard.general.string = s0
        case "shareText": shareText([s0])
        case "shareImage": if a.count > 4 { image(a) }
        case "saveBackup":
            let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"; let u = FileManager.default.temporaryDirectory.appendingPathComponent("Zenith-" + f.string(from: Date()) + ".json")
            do { try Backup.createKey(s0).write(to: u); socket = u; let p = UIDocumentPickerViewController(forExporting: [u], asCopy: true); p.delegate = self; present(p, animated: true) } catch { saysAloud("Copy not saved") }
        case "openBackup": socket = nil; let p = UIDocumentPickerViewController(forOpeningContentTypes: [.json, .text, .data], asCopy: true); p.delegate = self; present(p, animated: true)
        case "open": if let u = URL(string: s0), u.scheme == "https" { UIApplication.shared.open(u) }
        case "remind": Notices.later(at: a.first.flatMap { ($0 as? NSNumber)?.doubleValue } ?? 0, titleOf: a.count > 1 ? txt(a[1]) : "", body: a.count > 2 ? txt(a[2]) : "")
        case "testNotif": Notices.send(id: "exemple", titleOf: Lang.t("Example: New! Airbus A380"), body: Lang.t("You will see its photo, its route and how far from you it passes."))
        default: break
        }
    }
    private func preferences() { if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) } }
    private func palette(_ h: String, _ darkMode: Bool) {
        guard h.hasPrefix("#"), h.count == 7, let v = Int(h.dropFirst(), radix: 16) else { return }
        view.backgroundColor = UIColor(red: CGFloat(v >> 16 & 255) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1); dimmed = darkMode; setNeedsStatusBarAppearanceUpdate()
    }
    // "wait,duration,wait,duration…" in ms: the reveal of a card.
    private func patternOf(_ p: String) {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }; var t = 0.0, E: [CHHapticEvent] = []
        for (i, x) in p.split(separator: ",").prefix(24).enumerated() { let d = Double(max(0, min(800, Int(x.trimmingCharacters(in: .whitespaces)) ?? 0))) / 1000; if i % 2 == 1 && d > 0 { E.append(CHHapticEvent(eventType: .hapticContinuous, parameters: [CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.8), CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.4)], relativeTime: t, duration: d)) }; t += d }
        do { if vibre == nil { vibre = try CHHapticEngine(); vibre?.isAutoShutdownEnabled = true }; try vibre?.start(); try vibre?.makePlayer(with: CHHapticPattern(events: E, parameters: [])).start(atTime: 0) } catch { vibre = nil }
    }
    private func shareText(_ x: [Any]) { let v = UIActivityViewController(activityItems: x, applicationActivities: nil); v.popoverPresentationController?.sourceView = view; v.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1); present(v, animated: true) }
    private func image(_ a: [Any]) {
        let k = UIScreen.main.scale, v = a.prefix(4).map { CGFloat(nb($0) ?? 0) / k }, t = txt(a[4]), r = CGRect(x: v[0], y: v[1], width: v[2], height: v[3]).intersection(web.bounds)
        if r.isNull || r.width < 20 || r.height < 20 { shareText([t]); return }
        let im = UIGraphicsImageRenderer(bounds: r).image { _ in web.drawHierarchy(in: web.bounds, afterScreenUpdates: false) }; shareText(t.isEmpty ? [im] : [im, t])
    }

    // MARK: copy and restore
    func documentPicker(_ c: UIDocumentPickerViewController, didPickDocumentsAt L: [URL]) {
        if socket != nil { socket = nil; saysAloud("Copy saved"); return }
        guard let u = L.first, let d = try? Data(contentsOf: u), let o = parseJSON(d) as? Record, let n = try? Backup.cards(o) else { saysAloud("This file is not a Zénith copy"); return }
        let f = DateFormatter(); f.locale = Lang.loc; f.dateStyle = .long
        let v = UIAlertController(title: Lang.t("Restore this collection?"), message: Lang.f("{0} cards, copy from {1}. It replaces what is in the app.", n, f.string(from: Date(timeIntervalSince1970: (nb(o["date"]) ?? 0) / 1000))), preferredStyle: .alert)
        v.addAction(UIAlertAction(title: Lang.t("Cancel"), style: .cancel)); v.addAction(UIAlertAction(title: Lang.t("Restore"), style: .default) { _ in self.applyBackup(o, n) }); present(v, animated: true)
    }
    // The page is closed first: it can no longer write the old collection over the new one.
    private func applyBackup(_ o: Record, _ n: Int) {
        web.load(URLRequest(url: URL(string: "about:blank")!))
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) { var ok = false; if let r = try? Backup.restoreFrom(o) { self.takeRestored = r; ok = true }; Lang.initiated(); SkyWatch.hereNow.granted(); self.web.load(URLRequest(url: Screen.HOME))
            DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { self.js("window.__toast&&window.__toast(" + json(ok ? Lang.f("{0} cards restored", n) : Lang.t("Restore failed")) + ")") } }
    }

    // MARK: page
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping (WKNavigationActionPolicy) -> Void) { let u = a.request.url; d(u?.scheme == "app" || u?.absoluteString == "about:blank" || u?.scheme == "blob" ? .allow : .cancel) }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { Walkthrough.note("page", "stopped by iOS, restarted"); w.load(URLRequest(url: Screen.HOME)) }
    func webView(_ w: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType, decisionHandler d: @escaping (WKPermissionDecision) -> Void) { d(o.host == "zenith.local" && type == .camera ? .grant : .deny) }

    static let TYPES = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json; charset=utf-8", "txt": "text/plain; charset=utf-8", "webp": "image/webp", "png": "image/png", "woff2": "font/woff2", "glb": "model/gltf-binary", "mp3": "audio/mpeg"]
    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        let id = ObjectIdentifier(t); jobs.insert(id); let u = t.request.url!; var p = u.path; if p == "/" || p.isEmpty { p = "/index.html"; Lang.initiated(); Notices.prepare() }; let q = String(p.dropFirst())
        Task.detached(priority: .userInitiated) {
            var d = await Models3D.openTarget(q); if d == nil && q.hasPrefix("airliners/") { d = try? await Models3D.atlas(String(q.dropFirst("airliners/".count))) } else if d == nil && !q.contains("..") { d = Lang.openTarget(q) }
            let x = d; if x == nil { Walkthrough.note("missing", q) }
            await MainActor.run {
                guard self.jobs.remove(id) != nil else { return }
                t.didReceive(HTTPURLResponse(url: u, statusCode: x == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": Screen.TYPES[(q as NSString).pathExtension] ?? "application/octet-stream", "Content-Length": "\(x?.count ?? 0)", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache"])!)
                if let x = x { t.didReceive(x) }; t.didFinish()
            }
        }
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) { jobs.remove(ObjectIdentifier(t)) }
}
