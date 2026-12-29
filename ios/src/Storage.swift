import Foundation
import Security

typealias Record = [String: Any]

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
func parseJSON(_ s: String) -> Any? { try? JSONSerialization.jsonObject(with: Data(s.utf8), options: [.fragmentsAllowed]) }
func parseJSON(_ d: Data) -> Any? { try? JSONSerialization.jsonObject(with: d, options: [.fragmentsAllowed]) }
func nowMs() -> Int64 { Int64(Date().timeIntervalSince1970 * 1000) }
func pf(_ f: String, _ a: CVarArg...) -> String { String(format: f, locale: Locale(identifier: "en_US_POSIX"), arguments: a) }

// Settings and collection. One file per key, with the same names and types as on Android: a copy made on one side can be restored on the other.
enum Storage {
    enum Value { case s(String), l(Int64), i(Int), b(Bool) }
    private static let lockBox = NSRecursiveLock()
    private static let disk = DispatchQueue(label: "zenith.reserve")
    private static var M: [String: Value] = [:]
    private static var lu = false
    static let base: URL = {
        var u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("zenith")
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()
    private static var folder: URL = {
        let u = base.appendingPathComponent("reglages"); try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true); return u
    }()
    private static func document(_ k: String) -> URL { folder.appendingPathComponent(k.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? k) }
    private static func downloading() {
        if lu { return }; lu = true
        for u in (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? [] {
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
    private static func store(_ k: String, _ v: Value?) {
        lockBox.lock(); defer { lockBox.unlock() }; downloading(); M[k] = v; let f = document(k)
        var t: String?
        switch v { case .s(let x)?: t = "s" + x; case .l(let x)?: t = "l\(x)"; case .i(let x)?: t = "i\(x)"; case .b(let x)?: t = x ? "b1" : "b0"; case nil: t = nil }
        disk.async { if let t = t { try? t.write(to: f, atomically: true, encoding: .utf8) } else { try? FileManager.default.removeItem(at: f) } }
    }
    private static func readValue(_ k: String) -> Value? { lockBox.lock(); defer { lockBox.unlock() }; downloading(); return M[k] }
    static func s(_ k: String, _ d: String = "") -> String { if case .s(let x)? = readValue(k) { return x }; return d }
    static func l(_ k: String) -> Int64 { if case .l(let x)? = readValue(k) { return x }; return 0 }
    static func i(_ k: String) -> Int { if case .i(let x)? = readValue(k) { return x }; return 0 }
    static func b(_ k: String) -> Bool { if case .b(let x)? = readValue(k) { return x }; return false }
    static func store(_ k: String, _ v: String) { store(k, .s(v)) }
    static func store(_ k: String, _ v: Int64) { store(k, .l(v)) }
    static func store(_ k: String, _ v: Int) { store(k, .i(v)) }
    static func store(_ k: String, _ v: Bool) { store(k, .b(v)) }
    static func erase(_ k: String) { store(k, nil) }
    static func everything() -> [String: Value] { lockBox.lock(); defer { lockBox.unlock() }; downloading(); return M }
    // Waits until everything is written, before the app goes to the background.
    static func finished() { disk.sync { } }
    static func cfg() -> Record { parseJSON(s("cfg", "{}")) as? Record ?? [:] }
}

// Keys pasted by the user and friends' profile: in the iPhone keychain, never in a file.
enum Vault {
    private static var vu: [String: String] = [:]
    private static let lockBox = NSLock()
    private static func q(_ n: String) -> [CFString: Any] { [kSecClass: kSecClassGenericPassword, kSecAttrService: "zenith", kSecAttrAccount: n] }
    static func store(_ n: String, _ v0: String) -> Bool {
        lockBox.lock(); defer { lockBox.unlock() }
        let v = v0.trimmingCharacters(in: .whitespacesAndNewlines); SecItemDelete(q(n) as CFDictionary)
        if v.isEmpty { vu[n] = ""; return true }
        var a = q(n); a[kSecValueData] = Data(v.utf8); a[kSecAttrAccessible] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let r = SecItemAdd(a as CFDictionary, nil); if r != errSecSuccess { NSLog("Zenith coffre %d", Int(r)); return false }
        vu[n] = v; return true
    }
    static func readValue(_ n: String) -> String {
        lockBox.lock(); defer { lockBox.unlock() }
        if let v = vu[n] { return v }
        var a = q(n); a[kSecReturnData] = true; a[kSecMatchLimit] = kSecMatchLimitOne; var o: CFTypeRef?
        let r = SecItemCopyMatching(a as CFDictionary, &o); let v = r == errSecSuccess ? String(data: o as? Data ?? Data(), encoding: .utf8) ?? "" : ""
        if r == errSecSuccess || r == errSecItemNotFound { vu[n] = v }
        return v
    }
}

// Copy of the app in a JSON file, in the same format as on Android (Backup.java).
enum Backup {
    struct Fake: Error { }
    private static func keepIt(_ k: String) -> Bool { !k.hasPrefix("c_") && !k.hasPrefix("q:") && !["fiKey", "potes", "notifVu"].contains(k) }
    static func createKey(_ page: String) -> Data {
        var r: Record = [:]
        for (k, v) in Storage.everything() where keepIt(k) {
            switch v { case .s(let x): r[k] = ["t": "s", "v": x]; case .l(let x): r[k] = ["t": "l", "v": x] as Record; case .i(let x): r[k] = ["t": "i", "v": x] as Record; case .b(let x): r[k] = ["t": "b", "v": x] as Record }
        }
        return Data(json(["zenith": 1, "date": nowMs(), "reglages": r, "page": parseJSON(page) as? Record ?? [:], "profil": Vault.readValue("potes")] as Record).utf8)
    }
    static func cards(_ o: Record) throws -> Int {
        guard nb(o["zenith"]) == 1, let r = o["reglages"] as? Record else { throw Fake() }
        guard let c = (r["col"] as? Record)?["v"] as? String, let k = parseJSON(c) as? Record else { return 0 }
        return ((k["t"] as? Record)?.count ?? 0) + ((k["s"] as? Record)?.count ?? 0)
    }
    static func restoreFrom(_ o: Record) throws -> String {
        guard let r = o["reglages"] as? Record else { throw Fake() }
        for k in Storage.everything().keys where keepIt(k) { Storage.erase(k) }
        for (k, x) in r where keepIt(k) {
            guard let f = x as? Record else { continue }
            switch txt(f["t"]) { case "s": Storage.store(k, txt(f["v"])); case "l": Storage.store(k, Int64(nb(f["v"]) ?? 0)); case "i": Storage.store(k, Int(nb(f["v"]) ?? 0)); case "b": Storage.store(k, (f["v"] as? NSNumber)?.boolValue ?? false); default: break }
        }
        let p = txt(o["profil"]); if !p.isEmpty { _ = Vault.store("potes", p) }
        Storage.finished(); return json(o["page"] as? Record ?? [:])
    }
}
