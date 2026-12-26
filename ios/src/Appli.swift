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
        var id = UIBackgroundTaskIdentifier.invalid; id = UIApplication.shared.beginBackgroundTask { UIApplication.shared.endBackgroundTask(id) }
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
        let P: [(Double, String)] = [
            (6, "JSON.stringify({sur:isSecureContext,subtle:!!(window.crypto&&crypto.subtle),media:!!navigator.mediaDevices,cfg:N.getCfg().length,inset:N.inset(),sante:N.health(),lang:N.langTel(),pos:N.lastPos(),compress:typeof CompressionStream,gl:!!document.createElement('canvas').getContext('webgl2')})"),
            (24, "JSON.stringify({texte:document.getElementById('main').innerText.slice(0,400),plane:!!window.Plane,vivant:!!document.querySelector('#viv canvas'),classe:document.body.className})"),
            (25, "(function(){var c=document.querySelector('#viv canvas');if(!c)return'pas de 3D';var k=document.createElement('canvas');k.width=k.height=48;var x=k.getContext('2d');return new Promise(function(f){requestAnimationFrame(function(){x.drawImage(c,0,0,48,48);var d=x.getImageData(0,0,48,48).data,n=0;for(var i=3;i<d.length;i+=4)if(d[i]>30)n++;f('pixels 3D '+n+' sur 2304, '+c.width+'x'+c.height)})}),'demandé'})()"),
            (26, "document.getElementById('hangar').click();'hangar'"), (34, "document.getElementById('hg').innerText.slice(0,300)"),
            (36, "document.getElementById('amis').click();'amis'"), (42, "document.getElementById('gear').click();'réglages'"),
            (46, "(function(){var b=document.querySelector('#set [data-pg=veille]');b.click();var c=document.querySelector('[data-sw=collect]');c.click();return document.getElementById('set').innerText.slice(0,500)})()"),
            (54, "document.getElementById('ciel').click();JSON.stringify(window.__er||[]).slice(0,3000)")]
        for (t, s) in P { DispatchQueue.main.asyncAfter(deadline: .now() + t) { e.vue.evaluateJavaScript(s) { r, x in note("page", "\(r ?? "") \(x.map { "\($0)" } ?? "")") } } }
    }
    #else
    static let actif = false, avant = ""
    static func note(_ k: String, _ t: @autoclosure () -> String) { }
    static func lance(_ e: Ecran) { }
    #endif
}
extension Ecran { var vue: WKWebView { web } }
