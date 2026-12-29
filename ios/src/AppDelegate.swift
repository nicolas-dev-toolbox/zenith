import UIKit
import UserNotifications
import WebKit

@main final class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UNUserNotificationCenter.current().delegate = self; SkyWatch.visible = a.applicationState != .background; Lang.initiated(); Notices.prepare(); a.isIdleTimerDisabled = true
        Walkthrough.note("start", "\(Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") ?? "?"), language \(Lang.code)")
        if Place.hereNow.allowed { SkyWatch.hereNow.granted() } // Restarted by iOS after a move: the watch takes over again.
        return true
    }
    func application(_ a: UIApplication, configurationForConnecting s: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration { let c = UISceneConfiguration(name: nil, sessionRole: s.role); c.delegateClass = Scene.self; return c }
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound, .list] }
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse) async {
        if r.actionIdentifier == "muet" { Storage.store("muet", AlertRules.midnight()); Storage.finished(); return }
        let t = r.notification.request.content.userInfo["cible"] as? String ?? ""; if !t.isEmpty { await MainActor.run { if let e = Screen.alone { e.openTarget(t) } else { Screen.targetOf = t } } }
    }
}

final class Scene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ s: UIScene, willConnectTo x: UISceneSession, options o: UIScene.ConnectionOptions) {
        guard let w = s as? UIWindowScene else { return }; if let u = o.urlContexts.first?.url { Screen.targetOf = "lien:" + u.absoluteString }
        let f = UIWindow(windowScene: w), e = Screen(); f.rootViewController = e; window = f; f.makeKeyAndVisible(); Walkthrough.launch(e)
    }
    func scene(_ s: UIScene, openURLContexts L: Set<UIOpenURLContext>) { if let u = L.first?.url.absoluteString, u.hasPrefix("zenith:"), u.count < 400 { Screen.alone?.openTarget("lien:" + u) } }
    func sceneWillEnterForeground(_ s: UIScene) { let earlier = SkyWatch.visible; SkyWatch.visible = true; Place.hereNow.setUp(); if !earlier { Screen.alone?.restoreFrom() } }
    func sceneDidEnterBackground(_ s: UIScene) {
        SkyWatch.visible = false; Screen.alone?.leaves(); Place.hereNow.setUp()
        /* Time to save and, if the watch is active, for the position to take over. */
        let id = UIApplication.shared.beginBackgroundTask()
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { Storage.finished(); SkyWatch.hereNow.granted(); UIApplication.shared.endBackgroundTask(id) }
    }
}

// Automatic walk-through in the simulator: none of this exists in the iPhone app.
enum Walkthrough {
    #if targetEnvironment(simulator)
    static let activity = ProcessInfo.processInfo.environment["ZENITH_WALKTHROUGH"] != nil
    private static let q = DispatchQueue(label: "walkthrough"), f = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("walkthrough.txt")
    static let earlier = activity ? "window.__er=[];addEventListener('error',function(e){__er.push('error '+(e.message||(e.target&&(e.target.src||e.target.href)))+' '+(e.filename||'')+':'+(e.lineno||''))},true);addEventListener('unhandledrejection',function(e){__er.push('rejection '+(e.reason&&(e.reason.stack||e.reason.message)||e.reason))});['error','warn'].forEach(function(k){var o=console[k];console[k]=function(){__er.push(k+' '+[].map.call(arguments,String).join(' '));o.apply(console,arguments)}});\n" : ""
    static func note(_ k: String, _ t: String) { if !activity { return }; let l = "\(Date().formatted(.iso8601)) \(k) : \(t)\n"; q.async { if let h = try? FileHandle(forWritingTo: f) { h.seekToEndOfFile(); h.write(Data(l.utf8)); try? h.close() } else { try? l.write(to: f, atomically: true, encoding: .utf8) } } }
    static func launch(_ e: Screen) {
        if !activity { return }
        /* One step after the other: wait, script, name of the screenshot taken by the walk-through script. */
        let free = "Col.game().q=[];if(!document.getElementById('hg').hidden)Hangar.close();"
        let P: [(Double, String, String)] = [
            (14, "JSON.stringify({sur:isSecureContext,subtle:!!(window.crypto&&crypto.subtle),media:!!navigator.mediaDevices,inset:N.inset(),sante:N.health(),lang:N.langTel(),pos:N.lastPos(),compress:typeof CompressionStream})", ""),
            (6, "'paquet'", "1-pack"), (1, free, ""),
            (16, "JSON.stringify({body:document.getElementById('main').innerText.slice(0,300),plane:!!window.Plane,vivant:!!document.querySelector('#viv canvas')})", "2-sky"),
            (1, free + "document.getElementById('hangar').click()", ""), (5, "document.getElementById('hg').innerText.slice(0,200)", "3-hangar"),
            (1, free + "Hangar.open({type:'A388'})", ""), (12, "'fiche, 3D : '+!!document.querySelector('#hv canvas')", "4-details"),
            (1, free + "document.getElementById('amis').click()", ""), (1, "document.querySelector('.vac').click()", ""), (10, "'vitrine, 3D : '+!!document.querySelector('.vpl canvas')", "5-showcase"),
            (1, free + "document.getElementById('gear').click();document.querySelector('#set [data-pg=veille]').click();document.querySelector('[data-sw=collect]').click()", ""), (3, "document.getElementById('set').innerText.slice(0,400)", "6-watch"),
            (1, "JSON.stringify(window.__er||[]).slice(0,3000)", "end")]
        Task { @MainActor in
            for (t, s, n) in P {
                try? await Task.sleep(nanoseconds: UInt64(t * 1e9))
                let r: String = await withCheckedContinuation { c in e.viewOf.evaluateJavaScript("(function(){try{return String(" + (s.hasPrefix("Col.") ? "(function(){" + s + "})()" : s) + ")}catch(x){return'ERREUR '+x.message}})()") { r, x in c.resume(returning: "\(r ?? "") \(x.map { "\($0)" } ?? "")") } }
                note("page", r); if !n.isEmpty { note("photo", n); try? await Task.sleep(nanoseconds: 5_000_000_000) }
            }
        }
    }
    #else
    static let activity = false, earlier = ""
    static func note(_ k: String, _ t: @autoclosure () -> String) { }
    static func launch(_ e: Screen) { }
    #endif
}
extension Screen { var viewOf: WKWebView { web } }
