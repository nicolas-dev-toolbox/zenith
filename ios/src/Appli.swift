import UIKit
import UserNotifications
import WebKit

@main final class Appli: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UNUserNotificationCenter.current().delegate = self; Veille.visible = a.applicationState != .background; Lang.initie(); Avis.prepare(); a.isIdleTimerDisabled = true
        Essai.note("départ", "\(Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") ?? "?"), langue \(Lang.code)")
        if Lieu.ici.droit { Veille.ici.accorde() } // relancée par iOS après un déplacement : la veille reprend
        return true
    }
    func application(_ a: UIApplication, configurationForConnecting s: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration { let c = UISceneConfiguration(name: nil, sessionRole: s.role); c.delegateClass = Scene.self; return c }
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound, .list] }
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse) async {
        if r.actionIdentifier == "muet" { Reserve.met("muet", Annonces.minuit()); Reserve.finit(); return }
        let t = r.notification.request.content.userInfo["cible"] as? String ?? ""; if !t.isEmpty { await MainActor.run { if let e = Ecran.seul { e.ouvre(t) } else { Ecran.cible = t } } }
    }
}

final class Scene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ s: UIScene, willConnectTo x: UISceneSession, options o: UIScene.ConnectionOptions) {
        guard let w = s as? UIWindowScene else { return }; if let u = o.urlContexts.first?.url { Ecran.cible = "lien:" + u.absoluteString }
        let f = UIWindow(windowScene: w), e = Ecran(); f.rootViewController = e; window = f; f.makeKeyAndVisible(); Essai.lance(e)
    }
    func scene(_ s: UIScene, openURLContexts L: Set<UIOpenURLContext>) { if let u = L.first?.url.absoluteString, u.hasPrefix("zenith:"), u.count < 400 { Ecran.seul?.ouvre("lien:" + u) } }
    func sceneWillEnterForeground(_ s: UIScene) { let avant = Veille.visible; Veille.visible = true; Lieu.ici.regle(); if !avant { Ecran.seul?.reprend() } }
    func sceneDidEnterBackground(_ s: UIScene) {
        Veille.visible = false; Ecran.seul?.quitte(); Lieu.ici.regle()
        /* le temps d'enregistrer et, si la veille est active, que la position prenne le relais */
        let id = UIApplication.shared.beginBackgroundTask()
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { Reserve.finit(); Veille.ici.accorde(); UIApplication.shared.endBackgroundTask(id) }
    }
}

/// Parcours automatique dans le simulateur (essai.sh) : rien de tout cela n'existe dans l'appli de l'iPhone.
enum Essai {
    #if targetEnvironment(simulator)
    static let actif = ProcessInfo.processInfo.environment["ZENITH_ESSAI"] != nil
    private static let q = DispatchQueue(label: "essai"), f = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("essai.txt")
    static let avant = actif ? "window.__er=[];addEventListener('error',function(e){__er.push('erreur '+(e.message||(e.target&&(e.target.src||e.target.href)))+' '+(e.filename||'')+':'+(e.lineno||''))},true);addEventListener('unhandledrejection',function(e){__er.push('rejet '+(e.reason&&(e.reason.stack||e.reason.message)||e.reason))});['error','warn'].forEach(function(k){var o=console[k];console[k]=function(){__er.push(k+' '+[].map.call(arguments,String).join(' '));o.apply(console,arguments)}});\n" : ""
    static func note(_ k: String, _ t: String) { if !actif { return }; let l = "\(Date().formatted(.iso8601)) \(k) : \(t)\n"; q.async { if let h = try? FileHandle(forWritingTo: f) { h.seekToEndOfFile(); h.write(Data(l.utf8)); try? h.close() } else { try? l.write(to: f, atomically: true, encoding: .utf8) } } }
    static func lance(_ e: Ecran) {
        if !actif { return }
        /* une étape après l'autre : attente, script, nom de la capture que prend essai.sh */
        let libre = "Col.game().q=[];if(!document.getElementById('hg').hidden)Hangar.close();"
        let P: [(Double, String, String)] = [
            (14, "JSON.stringify({sur:isSecureContext,subtle:!!(window.crypto&&crypto.subtle),media:!!navigator.mediaDevices,inset:N.inset(),sante:N.health(),lang:N.langTel(),pos:N.lastPos(),compress:typeof CompressionStream})", ""),
            (6, "'paquet'", "1-paquet"), (1, libre, ""),
            (16, "JSON.stringify({texte:document.getElementById('main').innerText.slice(0,300),plane:!!window.Plane,vivant:!!document.querySelector('#viv canvas')})", "2-ciel"),
            (1, libre + "document.getElementById('hangar').click()", ""), (5, "document.getElementById('hg').innerText.slice(0,200)", "3-hangar"),
            (1, libre + "Hangar.open({type:'A388'})", ""), (12, "'fiche, 3D : '+!!document.querySelector('#hv canvas')", "4-fiche"),
            (1, libre + "document.getElementById('amis').click()", ""), (1, "document.querySelector('.vac').click()", ""), (10, "'vitrine, 3D : '+!!document.querySelector('.vpl canvas')", "5-vitrine"),
            (1, libre + "document.getElementById('gear').click();document.querySelector('#set [data-pg=veille]').click();document.querySelector('[data-sw=collect]').click()", ""), (3, "document.getElementById('set').innerText.slice(0,400)", "6-veille"),
            (1, "JSON.stringify(window.__er||[]).slice(0,3000)", "fin")]
        Task { @MainActor in
            for (t, s, n) in P {
                try? await Task.sleep(nanoseconds: UInt64(t * 1e9))
                let r: String = await withCheckedContinuation { c in e.vue.evaluateJavaScript("(function(){try{return String(" + (s.hasPrefix("Col.") ? "(function(){" + s + "})()" : s) + ")}catch(x){return'ERREUR '+x.message}})()") { r, x in c.resume(returning: "\(r ?? "") \(x.map { "\($0)" } ?? "")") } }
                note("page", r); if !n.isEmpty { note("photo", n); try? await Task.sleep(nanoseconds: 5_000_000_000) }
            }
        }
    }
    #else
    static let actif = false, avant = ""
    static func note(_ k: String, _ t: @autoclosure () -> String) { }
    static func lance(_ e: Ecran) { }
    #endif
}
extension Ecran { var vue: WKWebView { web } }
