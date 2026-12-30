import Foundation

// Interface files, copied into the app by build.sh: exactly those of Android.
enum AppFiles {
    static let rootFolder = Bundle.main.resourceURL!.appendingPathComponent("app")
    static func readValue(_ f: String) -> Data? { try? Data(contentsOf: rootFolder.appendingPathComponent(f)) }
    static func textOf(_ f: String) -> String { readValue(f).flatMap { String(data: $0, encoding: .utf8) } ?? "" }
    static func conf(_ k: String) -> String { txt((parseJSON(readValue("config.json") ?? Data()) as? Record)?[k]) }
}

// Same rule as Lang.java: chosen language, otherwise that of the phone if it is translated, otherwise English.
enum Lang {
    private(set) static var code = ""
    private static var D: [String: String] = [:]
    // The source language, English, is at the root; each translation has its folder.
    private static func folder(_ l: String) -> String { l.isEmpty || l == "en" ? "" : l + "/" }
    static func isThere(_ l: String) -> Bool { FileManager.default.fileExists(atPath: AppFiles.rootFolder.appendingPathComponent(folder(l) + "native.json").path) }
    static func phoneOnly() -> String { let l = String((Locale.preferredLanguages.first ?? "en").prefix(2)); return isThere(l) ? l : "en" }
    static func initiated() {
        let v = txt(Storage.cfg()["lang"]), l = !v.isEmpty && isThere(v) ? v : phoneOnly()
        if l == code { return }
        D = parseJSON(AppFiles.readValue(folder(l) + "native.json") ?? Data()) as? [String: String] ?? [:]; code = l; AircraftNames.empty()
    }
    static func openTarget(_ f: String) -> Data? { if let d = AppFiles.readValue(folder(code) + f) { return d }; return AppFiles.readValue(f) }
    static func t(_ s: String) -> String { D[s.replacingOccurrences(of: "\u{2019}", with: "'")] ?? s }
    static func f(_ s: String, _ x: Any) -> String { t(s).replacingOccurrences(of: "{0}", with: "\(x)") }
    static func f(_ s: String, _ x: Any, _ y: Any) -> String { f(s, x).replacingOccurrences(of: "{1}", with: "\(y)") }
    static var loc: Locale { Locale(identifier: code == "fr" ? "fr_FR" : code) }
    static func number(_ n: Int) -> String { let k = NumberFormatter(); k.locale = loc; k.numberStyle = .decimal; return k.string(from: NSNumber(value: n)) ?? "\(n)" }
}

// Regular expressions: groups of each result.
func search(_ patternOf: String, _ s: String) -> [[String]] {
    guard let r = try? NSRegularExpression(pattern: patternOf) else { return [] }; let n = s as NSString
    return r.matches(in: s, range: NSRange(location: 0, length: n.length)).map { m in (0..<m.numberOfRanges).map { m.range(at: $0).location == NSNotFound ? "" : n.substring(with: m.range(at: $0)) } }
}
func paste(_ patternOf: String, _ s: String) -> Bool { s.range(of: "^(?:" + patternOf + ")$", options: .regularExpression) != nil }

// Names, rarities and categories for the notifications, read from the files of the interface (Names.java).
enum AircraftNames {
    static let LEVELS = ["", "Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"]
    private static let lockBox = NSRecursiveLock()
    private static var types: [String: String]?, rareOnes: [String: Int]?, cat: [String: String]?, airlines: [String: String]?
    static func empty() { lockBox.lock(); types = nil; lockBox.unlock() }
    private static func enterApp(_ s: String) -> [String] { s.components(separatedBy: "`") }
    private static func rows() -> [[String]] { enterApp(String(data: Lang.openTarget("glossary.js") ?? Data(), encoding: .utf8) ?? "").dropFirst().first.map { $0.components(separatedBy: "\n").map { $0.components(separatedBy: "|") } } ?? [] }
    static func type(_ c: String) -> String {
        lockBox.lock(); defer { lockBox.unlock() }
        if types == nil { var m: [String: String] = [:]; for v in rows() where v.count > 2 { m[v[0]] = (v[1] + " " + v[2]).trimmingCharacters(in: .whitespaces) }; types = m }
        return types?[c] ?? ""
    }
    private static func downloading() {
        if rareOnes != nil { return }
        var r: [String: Int] = [:], k: [String: String] = [:]; let b = enterApp(AppFiles.textOf("rarity.js"))
        if b.count > 1 { for z in search("(\\w+?)([1-6])([LAGMH])\\d*(?= |$)", b[1]) { r[z[1]] = Int(z[2]); k[z[1]] = z[3] } }
        for v in rows() where v.count > 3 && v[3].hasPrefix("H") { let u = k[v[0]] ?? ""; k[v[0]] = u.contains("H") ? u : u + "H" }
        if b.count > 3 { for z in search("(\\w{3})[1-6][^\\d ]*(\\d+)(?= |$)", b[3]) { lgn[z[1]] = Int(z[2]) } }
        for v in rows() where v.count > 3 { word[v[0]] = v[3] }
        rareOnes = r; cat = k
    }
    static func rare(_ t: String) -> Int { lockBox.lock(); defer { lockBox.unlock() }; downloading(); return rareOnes?[t] ?? 0 }
    static func cats(_ t: String) -> String { lockBox.lock(); defer { lockBox.unlock() }; downloading(); return cat?[t] ?? "" }
    // Same rules as models.js and Names.java.
    private static var lgn: [String: Int] = [:], word: [String: String] = [:]
    static func sure(_ t: String, _ call: String) -> String {
        let a = code(call); if a.isEmpty || t.isEmpty || paste("LOG BN2P|RYR LJ45|SVA (GL|F9|FA|H25|C)\\w*|KAL [A-Z]\\w*", a + " " + t) { return a }
        lockBox.lock(); defer { lockBox.unlock() }; downloading(); let n = lgn[a] ?? 0, c = cat?[t] ?? ""
        if n >= 600 || ["MAY", "LDA", "CLH", "EWE", "FBU"].contains(a) { return c.isEmpty || c.contains("L") ? a : "" }
        return n >= 100 && (word[t] ?? "").hasPrefix("P") && !["BN2P", "TRIS", "C402", "C404", "P212", "PA31"].contains(t) ? "" : a
    }
    static func possible(_ t: String, _ kt: Double, _ m: Double) -> Bool {
        lockBox.lock(); defer { lockBox.unlock() }; downloading()
        let engine = word[t] ?? ""; if engine == "P0" && t != "ZZZZ" { return true }  // balloon, glider: no limit
        switch engine.prefix(1) { case "P": return !(kt > 400 || m > 10700); case "H": return !(kt > 230 || m > 7600); default: return true }
    }
    static func code(_ call: String) -> String { paste("[A-Z]{3}\\d.*", call) ? String(call.prefix(3)) : "" }
    static func airlineOf(_ c: String) -> String {
        if c.isEmpty { return "" }; lockBox.lock(); defer { lockBox.unlock() }
        if airlines == nil { let s = AppFiles.textOf("airlines.js"); if let a = s.firstIndex(of: "{"), let b = s.lastIndex(of: "}") { airlines = parseJSON(String(s[a...b])) as? [String: String] }; if airlines == nil { airlines = [:] } }
        return airlines?[c] ?? ""
    }
}

// Texts badly encoded by the databases they come from (TextRepair.java, data.js).
func clean(_ s0: String) -> String {
    var s = s0
    for _ in 0..<2 {
        let m = search("[\\u00c2-\\u00df][^\\x00-\\x7f]|[\\u00e0-\\u00ef][^\\x00-\\x7f]{2}", s); var change = false
        for g in Set(m.map { $0[0] }) {
            var o = Data(), ok = true
            for c in g.unicodeScalars { if c.value < 256 { o.append(UInt8(c.value)) } else if let w = String(c).data(using: .windowsCP1252), w.count == 1 { o.append(w) } else { ok = false } }
            if ok, let u = String(data: o, encoding: .utf8) { s = s.replacingOccurrences(of: g, with: u); change = true }
        }
        if !change { break }
    }
    for (a, b) in [("&quot;", "\""), ("&#39;", "'"), ("&apos;", "'"), ("&amp;", "&"), ("\u{a0}", " ")] { s = s.replacingOccurrences(of: a, with: b) }
    return s.trimmingCharacters(in: .whitespacesAndNewlines)
}
