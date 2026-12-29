import Foundation
import Security

typealias Fiche = [String: Any]

// Number read from JSON, like optDouble in Java: also accepts a number written between quotes.
func nb(_ x: Any?) -> Double? {
    if let n = x as? NSNumber { return n.doubleValue }
    if let s = x as? String { return Double(s) }
    return nil
}
func txt(_ x: Any?) -> String { if let s = x as? String { return s }; if let n = x as? NSNumber { return n.stringValue }; return "" }
func json(_ x: Any) -> String {
    guard let d = try? JSONSerialization.data(withJSONObject: x, options: [.fragmentsAllowed]), let s = String(data: d, encoding: .utf8) else { return "null" }
    return s
}
func lisJSON(_ s: String) -> Any? { try? JSONSerialization.jsonObject(with: Data(s.utf8), options: [.fragmentsAllowed]) }
func lisJSON(_ d: Data) -> Any? { try? JSONSerialization.jsonObject(with: d, options: [.fragmentsAllowed]) }
func maintenant() -> Int64 { Int64(Date().timeIntervalSince1970 * 1000) }
func pf(_ f: String, _ a: CVarArg...) -> String { String(format: f, locale: Locale(identifier: "en_US_POSIX"), arguments: a) }

// Settings and collection. One file per key, with the same names and types as on Android: a copy made on one side can be restored on the other.
enum Reserve {
    enum Val { case s(String), l(Int64), i(Int), b(Bool) }
    private static let verrou = NSRecursiveLock()
    private static let disque = DispatchQueue(label: "zenith.reserve")
    private static var M: [String: Val] = [:]
    private static var lu = false
    static let base: URL = {
        var u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("zenith")
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()
    private static var dossier: URL = {
        let u = base.appendingPathComponent("reglages"); try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true); return u
    }()
    private static func fichier(_ k: String) -> URL { dossier.appendingPathComponent(k.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? k) }
    private static func charge() {
        if lu { return }; lu = true
        for u in (try? FileManager.default.contentsOfDirectory(at: dossier, includingPropertiesForKeys: nil)) ?? [] {
            guard let k = u.lastPathComponent.removingPercentEncoding, let t = try? String(contentsOf: u, encoding: .utf8), let c = t.first else { continue }
            let v = String(t.dropFirst())
            switch c {
            case "s": M[k] = .s(v)
            case "l": M[k] = .l(Int64(v) ?? 0)
            case "i": M[k] = .i(Int(v) ?? 0)
            case "b": M[k] = .b(v == "1")
            default: break
            }
        }
    }
    private static func met(_ k: String, _ v: Val?) {
        verrou.lock(); defer { verrou.unlock() }; charge(); M[k] = v; let f = fichier(k)
        var t: String?
        switch v { case .s(let x)?: t = "s" + x; case .l(let x)?: t = "l\(x)"; case .i(let x)?: t = "i\(x)"; case .b(let x)?: t = x ? "b1" : "b0"; case nil: t = nil }
        disque.async { if let t = t { try? t.write(to: f, atomically: true, encoding: .utf8) } else { try? FileManager.default.removeItem(at: f) } }
    }
    private static func lit(_ k: String) -> Val? { verrou.lock(); defer { verrou.unlock() }; charge(); return M[k] }
    static func s(_ k: String, _ d: String = "") -> String { if case .s(let x)? = lit(k) { return x }; return d }
    static func l(_ k: String) -> Int64 { if case .l(let x)? = lit(k) { return x }; return 0 }
    static func i(_ k: String) -> Int { if case .i(let x)? = lit(k) { return x }; return 0 }
    static func b(_ k: String) -> Bool { if case .b(let x)? = lit(k) { return x }; return false }
    static func met(_ k: String, _ v: String) { met(k, .s(v)) }
    static func met(_ k: String, _ v: Int64) { met(k, .l(v)) }
    static func met(_ k: String, _ v: Int) { met(k, .i(v)) }
    static func met(_ k: String, _ v: Bool) { met(k, .b(v)) }
    static func enleve(_ k: String) { met(k, nil) }
    static func tout() -> [String: Val] { verrou.lock(); defer { verrou.unlock() }; charge(); return M }
    // Waits until everything is written, before the app goes to the background.
    static func finit() { disque.sync { } }
    static func cfg() -> Fiche { lisJSON(s("cfg", "{}")) as? Fiche ?? [:] }
}

// Keys pasted by the user and friends' profile: in the iPhone keychain, never in a file.
enum Coffre {
    private static var vu: [String: String] = [:]
    private static let verrou = NSLock()
    private static func q(_ n: String) -> [CFString: Any] { [kSecClass: kSecClassGenericPassword, kSecAttrService: "zenith", kSecAttrAccount: n] }
    static func met(_ n: String, _ v0: String) -> Bool {
        verrou.lock(); defer { verrou.unlock() }
        let v = v0.trimmingCharacters(in: .whitespacesAndNewlines); SecItemDelete(q(n) as CFDictionary)
        if v.isEmpty { vu[n] = ""; return true }
        var a = q(n); a[kSecValueData] = Data(v.utf8); a[kSecAttrAccessible] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let r = SecItemAdd(a as CFDictionary, nil); if r != errSecSuccess { NSLog("Zenith coffre %d", Int(r)); return false }
        vu[n] = v; return true
    }
    static func lit(_ n: String) -> String {
        verrou.lock(); defer { verrou.unlock() }
        if let v = vu[n] { return v }
        var a = q(n); a[kSecReturnData] = true; a[kSecMatchLimit] = kSecMatchLimitOne; var o: CFTypeRef?
        let r = SecItemCopyMatching(a as CFDictionary, &o); let v = r == errSecSuccess ? String(data: o as? Data ?? Data(), encoding: .utf8) ?? "" : ""
        if r == errSecSuccess || r == errSecItemNotFound { vu[n] = v }
        return v
    }
}

// Copy of the app in a JSON file, in the same format as on Android (Backup.java).
enum Sauvegarde {
    struct Faux: Error { }
    private static func garde(_ k: String) -> Bool { !k.hasPrefix("c_") && !k.hasPrefix("q:") && !["fiKey", "potes", "notifVu"].contains(k) }
    static func cree(_ page: String) -> Data {
        var r: Fiche = [:]
        for (k, v) in Reserve.tout() where garde(k) {
            switch v { case .s(let x): r[k] = ["t": "s", "v": x]; case .l(let x): r[k] = ["t": "l", "v": x] as Fiche; case .i(let x): r[k] = ["t": "i", "v": x] as Fiche; case .b(let x): r[k] = ["t": "b", "v": x] as Fiche }
        }
        return Data(json(["zenith": 1, "date": maintenant(), "reglages": r, "page": lisJSON(page) as? Fiche ?? [:], "profil": Coffre.lit("potes")] as Fiche).utf8)
    }
    static func cartes(_ o: Fiche) throws -> Int {
        guard nb(o["zenith"]) == 1, let r = o["reglages"] as? Fiche else { throw Faux() }
        guard let c = (r["col"] as? Fiche)?["v"] as? String, let k = lisJSON(c) as? Fiche else { return 0 }
        return ((k["t"] as? Fiche)?.count ?? 0) + ((k["s"] as? Fiche)?.count ?? 0)
    }
    static func reprend(_ o: Fiche) throws -> String {
        guard let r = o["reglages"] as? Fiche else { throw Faux() }
        for k in Reserve.tout().keys where garde(k) { Reserve.enleve(k) }
        for (k, x) in r where garde(k) {
            guard let f = x as? Fiche else { continue }
            switch txt(f["t"]) { case "s": Reserve.met(k, txt(f["v"])); case "l": Reserve.met(k, Int64(nb(f["v"]) ?? 0)); case "i": Reserve.met(k, Int(nb(f["v"]) ?? 0)); case "b": Reserve.met(k, (f["v"] as? NSNumber)?.boolValue ?? false); default: break }
        }
        let p = txt(o["profil"]); if !p.isEmpty { _ = Coffre.met("potes", p) }
        Reserve.finit(); return json(o["page"] as? Fiche ?? [:])
    }
}
