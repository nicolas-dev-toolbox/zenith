import UIKit
import WebKit
import AVFoundation
import CoreHaptics
import UniformTypeIdentifiers
import UserNotifications

extension Avis {
    /// Demandées une seule fois d'office ; ensuite, par les réglages de l'iPhone.
    static func demande(_ fin: @escaping () -> Void) {
        if Essai.actif { return }
        UNUserNotificationCenter.current().getNotificationSettings { s in
            if s.authorizationStatus != .notDetermined { return }
            UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in etat { DispatchQueue.main.async(execute: fin) } }
        }
    }
    private(set) static var permis = false
    static func etat(_ fin: (() -> Void)? = nil) { UNUserNotificationCenter.current().getNotificationSettings { s in permis = [.authorized, .provisional].contains(s.authorizationStatus); fin?() } }
}

/// L'écran : la page d'Android dans une WKWebView, et le pont N.
final class Ecran: UIViewController, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler, WKURLSchemeHandler, UIDocumentPickerDelegate {
    static weak var seul: Ecran?
    static var cible = ""
    static let HOME = URL(string: "app://zenith.local/")!
    var web: WKWebView!
    private var sens = Sens(), sombre = false, page = "{}", repris = "", prise: URL?, vibre: CHHapticEngine?
    private var taches: Set<ObjectIdentifier> = []

    override func viewDidLoad() {
        super.viewDidLoad(); Ecran.seul = self; let encre = UIColor(red: 12 / 255, green: 26 / 255, blue: 31 / 255, alpha: 1); view.backgroundColor = encre
        let c = WKWebViewConfiguration(); c.setURLSchemeHandler(self, forURLScheme: "app"); c.allowsInlineMediaPlayback = true; c.mediaTypesRequiringUserActionForPlayback = []; c.dataDetectorTypes = []
        c.userContentController.add(self, name: "zenith"); c.userContentController.addUserScript(WKUserScript(source: Essai.avant + (String(data: (try? Data(contentsOf: Bundle.main.url(forResource: "pont", withExtension: "js")!)) ?? Data(), encoding: .utf8) ?? ""), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: view.bounds, configuration: c); web.uiDelegate = self; web.navigationDelegate = self; web.isOpaque = false; web.backgroundColor = encre
        let s = web.scrollView; s.contentInsetAdjustmentBehavior = .never; s.bounces = false; s.isScrollEnabled = false; s.pinchGestureRecognizer?.isEnabled = false
        web.allowsLinkPreview = false; if #available(iOS 16.4, *), Essai.actif { web.isInspectable = true }
        web.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(web)
        NSLayoutConstraint.activate([web.topAnchor.constraint(equalTo: view.topAnchor), web.leadingAnchor.constraint(equalTo: view.leadingAnchor), web.trailingAnchor.constraint(equalTo: view.trailingAnchor), web.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor)])
        /* iOS n'a pas de bouton retour : glisser depuis le bord gauche fait la même chose */
        let g = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(retour)); g.edges = .left; view.addGestureRecognizer(g)
        Lieu.ici.page = { [weak self] s in self?.js(s) }; sens.envoie = { [weak self] s in self?.js("window.__rot('" + s + "')") }
        Avis.etat()
    }
    private var charge = false
    override func viewDidLayoutSubviews() { super.viewDidLayoutSubviews(); if !charge && view.window != nil { charge = true; web.load(URLRequest(url: Ecran.HOME)) } } // la hauteur de la barre du haut est connue ici
    override var preferredStatusBarStyle: UIStatusBarStyle { sombre ? .darkContent : .lightContent }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }
    @objc private func retour(_ g: UIGestureRecognizer) { if g.state == .recognized { js("window.__back&&window.__back()") } }

    func js(_ s: String) { DispatchQueue.main.async { self.web?.evaluateJavaScript(s) } }
    func dit(_ t: String) { js("window.__toast&&window.__toast(" + json(Lang.t(t)) + ")") }
    func ouvre(_ t: String) { Ecran.cible = t; js("window.__target&&window.__target()") }
    func reprend() { Avis.etat { self.js("window.__resume&&window.__resume(true)") } }
    func quitte() { js("window.__resume&&window.__resume(false)"); sens.ecoute(false) }

    // MARK: valeurs rendues tout de suite
    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText d: String?, initiatedByFrame f: WKFrameInfo, completionHandler fin: @escaping (String?) -> Void) {
        guard p.hasPrefix("zenith:"), f.isMainFrame, f.request.url?.host == "zenith.local" || f.securityOrigin.host == "zenith.local" else { fin(nil); return }
        let a = lisJSON(d ?? "[]") as? [Any] ?? []; fin(json(rend(String(p.dropFirst(7)), a)))
    }
    private func rend(_ k: String, _ a: [Any]) -> Any {
        let s0 = a.first.map(txt) ?? ""
        switch k {
        case "getCfg": return Reserve.s("cfg", "{}")
        case "setCfg": Reserve.met("cfg", s0); if a.count > 1, Annonces.vrai(a[1]) { Lang.initie(); Avis.prepare(); Veille.ici.accorde() }; return true
        case "getModels": return Modeles.catalogue()
        case "services": return Quota.etats()
        case "hasFi": return !Api.cle().isEmpty
        case "setFi": let b = Coffre.met("fiKey", s0); Quota.leve(); return b
        case "avanceModels": return Modeles.avance()
        case "getCol": return Reserve.s("col")
        case "setCol": Reserve.met("col", s0); return true
        case "veille": return Reserve.s("actif", "{}")
        case "takeGap": return Int(Journal.prendsTrou(maintenant()) / 60000)
        case "takeCaught": return Journal.prendsPassages()
        case "tracks": return Journal.traces()
        case "connus": return Journal.connus()
        case "takeTarget": let t = Ecran.cible; Ecran.cible = ""; return t
        case "lastPos": return Lieu.texte(Lieu.pos(), 0)
        case "inset": return Double(view.window?.safeAreaInsets.top ?? view.safeAreaInsets.top) * Double(UIScreen.main.scale)
        case "decl": return 0.0 // le nord donné est déjà le vrai nord
        case "focal": if let c = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back) { let v = Double(c.activeFormat.videoFieldOfView); if v > 0 { return 1 / (2 * tan(v * .pi / 360)) } }; return 0
        case "coffre": return Coffre.lit("potes")
        case "setCoffre": return Coffre.met("potes", s0)
        case "repris": let r = repris; repris = ""; return r
        case "majEtat": return json(["v": txt(Bundle.main.infoDictionary?["CFBundleShortVersionString"]), "ios": true])
        case "langTel": return Lang.tel()
        case "health": return json(["notif": Avis.permis, "battery": true, "always": Lieu.ici.toujours])
        case "muet": return Double(Reserve.l("muet"))
        case "demute": Reserve.enleve("muet"); return true
        default: return NSNull()
        }
    }

    // MARK: demandes sans réponse immédiate
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, let L = m.body as? [Any], let k = L.first as? String else { return }; let a = Array(L.dropFirst()), s0 = a.first.map(txt) ?? ""
        switch k {
        case "get":
            guard a.count > 1, let id = nb(a[0]).map({ Int($0) }) else { return }; let u = txt(a[1])
            Task.detached { var c = 0, t = ""; do { t = String(decoding: try await Api.get(u), as: UTF8.self); c = 200 } catch let e as Http { c = e.code } catch { t = "\(error.localizedDescription)" }; if c != 200 { Essai.note("réseau", "\(c) \(u.prefix(90)) \(t.prefix(80))") }; let code = c, x = t; await MainActor.run { self.js("window.__cb(\(id),\(code)," + json(x) + ")") } }
        case "leve": Quota.leve()
        case "syncModels": Task.detached { let r = await Modeles.sync(); Essai.note("modèles", r); await MainActor.run { self.js("window.__models&&window.__models('" + r + "')") } }
        case "follow": Lieu.ici.suis()
        case "bars": couleurs(s0, a.count > 2 && Annonces.vrai(a[2]))
        case "askAlways": if !Lieu.ici.demandeToujours() { reglages() }
        case "details", "appSettings": reglages()
        case "askNotif": UNUserNotificationCenter.current().getNotificationSettings { s in DispatchQueue.main.async { if s.authorizationStatus == .notDetermined { Avis.demande { self.reprend() } } else { self.reglages() } } }
        case "askCamera": AVCaptureDevice.requestAccess(for: .video) { b in self.js("window.__cam(\(b))") }
        case "sensors": sens.ecoute(Annonces.vrai(a.first))
        case "vibe": motif(s0)
        case "buzz": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        case "copie": UIPasteboard.general.string = s0
        case "partage": partage([s0])
        case "partageImage": if a.count > 4 { image(a) }
        case "sauve":
            let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"; let u = FileManager.default.temporaryDirectory.appendingPathComponent("Zenith-" + f.string(from: Date()) + ".json")
            do { try Sauvegarde.cree(s0).write(to: u); prise = u; let p = UIDocumentPickerViewController(forExporting: [u], asCopy: true); p.delegate = self; present(p, animated: true) } catch { dit("Copie non enregistrée") }
        case "ouvreCopie": prise = nil; let p = UIDocumentPickerViewController(forOpeningContentTypes: [.json, .text, .data], asCopy: true); p.delegate = self; present(p, animated: true)
        case "open": if let u = URL(string: s0), u.scheme == "https" { UIApplication.shared.open(u) }
        case "testNotif": Avis.envoie(id: "exemple", titre: Lang.t("Exemple : Nouveau ! Airbus A380"), texte: Lang.t("Tu verras ici sa photo, son trajet et à quelle distance de toi il passe."))
        default: break
        }
    }
    private func reglages() { if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) } }
    private func couleurs(_ h: String, _ fonce: Bool) {
        guard h.hasPrefix("#"), h.count == 7, let v = Int(h.dropFirst(), radix: 16) else { return }
        view.backgroundColor = UIColor(red: CGFloat(v >> 16 & 255) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1); sombre = fonce; setNeedsStatusBarAppearanceUpdate()
    }
    /// « attente,durée,attente,durée… » en ms : la révélation d'une carte.
    private func motif(_ p: String) {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }; var t = 0.0, E: [CHHapticEvent] = []
        for (i, x) in p.split(separator: ",").prefix(24).enumerated() { let d = Double(max(0, min(800, Int(x.trimmingCharacters(in: .whitespaces)) ?? 0))) / 1000; if i % 2 == 1 && d > 0 { E.append(CHHapticEvent(eventType: .hapticContinuous, parameters: [CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.8), CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.4)], relativeTime: t, duration: d)) }; t += d }
        do { if vibre == nil { vibre = try CHHapticEngine(); vibre?.isAutoShutdownEnabled = true }; try vibre?.start(); try vibre?.makePlayer(with: CHHapticPattern(events: E, parameters: [])).start(atTime: 0) } catch { vibre = nil }
    }
    private func partage(_ x: [Any]) { let v = UIActivityViewController(activityItems: x, applicationActivities: nil); v.popoverPresentationController?.sourceView = view; v.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1); present(v, animated: true) }
    private func image(_ a: [Any]) {
        let k = UIScreen.main.scale, v = a.prefix(4).map { CGFloat(nb($0) ?? 0) / k }, t = txt(a[4]), r = CGRect(x: v[0], y: v[1], width: v[2], height: v[3]).intersection(web.bounds)
        if r.isNull || r.width < 20 || r.height < 20 { partage([t]); return }
        let im = UIGraphicsImageRenderer(bounds: r).image { _ in web.drawHierarchy(in: web.bounds, afterScreenUpdates: false) }; partage(t.isEmpty ? [im] : [im, t])
    }

    // MARK: copie et reprise
    func documentPicker(_ c: UIDocumentPickerViewController, didPickDocumentsAt L: [URL]) {
        if prise != nil { prise = nil; dit("Copie enregistrée"); return }
        guard let u = L.first, let d = try? Data(contentsOf: u), let o = lisJSON(d) as? Fiche, let n = try? Sauvegarde.cartes(o) else { dit("Ce fichier n’est pas une copie de Zénith"); return }
        let f = DateFormatter(); f.locale = Lang.loc; f.dateStyle = .long
        let v = UIAlertController(title: Lang.t("Reprendre cette collection ?"), message: Lang.f("{0} cartes, copie du {1}. Elle remplace ce qui est dans l’appli.", n, f.string(from: Date(timeIntervalSince1970: (nb(o["date"]) ?? 0) / 1000))), preferredStyle: .alert)
        v.addAction(UIAlertAction(title: Lang.t("Annuler"), style: .cancel)); v.addAction(UIAlertAction(title: Lang.t("Reprendre"), style: .default) { _ in self.applique(o, n) }); present(v, animated: true)
    }
    /// La page est d'abord fermée : elle ne peut plus réécrire l'ancienne collection par-dessus.
    private func applique(_ o: Fiche, _ n: Int) {
        web.load(URLRequest(url: URL(string: "about:blank")!))
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) { var ok = false; if let r = try? Sauvegarde.reprend(o) { self.repris = r; ok = true }; Lang.initie(); Veille.ici.accorde(); self.web.load(URLRequest(url: Ecran.HOME))
            DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { self.js("window.__toast&&window.__toast(" + json(ok ? Lang.f("{0} cartes retrouvées", n) : Lang.t("Reprise impossible")) + ")") } }
    }

    // MARK: page
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping (WKNavigationActionPolicy) -> Void) { let u = a.request.url; d(u?.scheme == "app" || u?.absoluteString == "about:blank" || u?.scheme == "blob" ? .allow : .cancel) }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { Essai.note("page", "arrêtée par iOS, relancée"); w.load(URLRequest(url: Ecran.HOME)) }
    func webView(_ w: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType, decisionHandler d: @escaping (WKPermissionDecision) -> Void) { d(o.host == "zenith.local" && type == .camera ? .grant : .deny) }

    static let TYPES = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json; charset=utf-8", "txt": "text/plain; charset=utf-8", "webp": "image/webp", "png": "image/png", "woff2": "font/woff2", "glb": "model/gltf-binary"]
    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        let id = ObjectIdentifier(t); taches.insert(id); let u = t.request.url!; var p = u.path; if p == "/" || p.isEmpty { p = "/index.html"; Lang.initie(); Avis.prepare() }; let q = String(p.dropFirst())
        Task.detached(priority: .userInitiated) {
            var d = Modeles.ouvre(q); if d == nil && q.hasPrefix("modeles/") { d = try? await Modeles.atlas(String(q.dropFirst(8))) } else if d == nil && !q.contains("..") { d = Lang.ouvre(q) }
            let x = d; if x == nil { Essai.note("absent", q) }
            await MainActor.run {
                guard self.taches.remove(id) != nil else { return }
                t.didReceive(HTTPURLResponse(url: u, statusCode: x == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": Ecran.TYPES[(q as NSString).pathExtension] ?? "application/octet-stream", "Content-Length": "\(x?.count ?? 0)", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache"])!)
                if let x = x { t.didReceive(x) }; t.didFinish()
            }
        }
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) { taches.remove(ObjectIdentifier(t)) }
}
