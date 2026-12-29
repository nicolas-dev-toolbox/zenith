import Foundation

/// Fichiers de l'interface, copiés dans l'appli par build.sh : exactement ceux d'Android.
enum Fichiers {
    static let racine = Bundle.main.resourceURL!.appendingPathComponent("app")
    static func lit(_ f: String) -> Data? { try? Data(contentsOf: racine.appendingPathComponent(f)) }
    static func texte(_ f: String) -> String { lit(f).flatMap { String(data: $0, encoding: .utf8) } ?? "" }
    static func conf(_ k: String) -> String { txt((lisJSON(lit("config.json") ?? Data()) as? Fiche)?[k]) }
}

/// Même règle que Lang.java : langue choisie, sinon celle du téléphone si elle est traduite, sinon l'anglais. Le français est la source.
enum Lang {
    private(set) static var code = "fr"
    private static var D: [String: String] = [:]
    static func existe(_ l: String) -> Bool { FileManager.default.fileExists(atPath: Fichiers.racine.appendingPathComponent(l + "/natif.json").path) }
    static func tel() -> String { let l = String((Locale.preferredLanguages.first ?? "en").prefix(2)); return l == "fr" || existe(l) ? l : "en" }
    static func initie() {
        let v = txt(Reserve.cfg()["lang"]), l = v == "fr" || !v.isEmpty && existe(v) ? v : tel()
        if l == code { return }
        D = l == "fr" ? [:] : (lisJSON(Fichiers.lit(l + "/natif.json") ?? Data()) as? [String: String] ?? [:]); code = l; Noms.vide()
    }
    static func ouvre(_ f: String) -> Data? { if code != "fr", let d = Fichiers.lit(code + "/" + f) { return d }; return Fichiers.lit(f) }
    static func t(_ s: String) -> String { D[s.replacingOccurrences(of: "\u{2019}", with: "'")] ?? s }
    static func f(_ s: String, _ x: Any) -> String { t(s).replacingOccurrences(of: "{0}", with: "\(x)") }
    static func f(_ s: String, _ x: Any, _ y: Any) -> String { f(s, x).replacingOccurrences(of: "{1}", with: "\(y)") }
    static var loc: Locale { Locale(identifier: code == "fr" ? "fr_FR" : code) }
    static func nombre(_ n: Int) -> String { let k = NumberFormatter(); k.locale = loc; k.numberStyle = .decimal; return k.string(from: NSNumber(value: n)) ?? "\(n)" }
}

/// Expressions régulières : groupes de chaque résultat.
func cherche(_ motif: String, _ s: String) -> [[String]] {
    guard let r = try? NSRegularExpression(pattern: motif) else { return [] }; let n = s as NSString
    return r.matches(in: s, range: NSRange(location: 0, length: n.length)).map { m in (0..<m.numberOfRanges).map { m.range(at: $0).location == NSNotFound ? "" : n.substring(with: m.range(at: $0)) } }
}
func colle(_ motif: String, _ s: String) -> Bool { s.range(of: "^(?:" + motif + ")$", options: .regularExpression) != nil }

/// Noms, raretés et catégories pour les notifications, lus dans les fichiers de l'interface (Names.java).
enum Noms {
    static let NIV = ["", "Commun", "Peu commun", "Rare", "Épique", "Légendaire", "Mythique"]
    private static let verrou = NSRecursiveLock()
    private static var types: [String: String]?, rares: [String: Int]?, cat: [String: String]?, cies: [String: String]?
    static func vide() { verrou.lock(); types = nil; verrou.unlock() }
    private static func entre(_ s: String) -> [String] { s.components(separatedBy: "`") }
    private static func lignes() -> [[String]] { entre(String(data: Lang.ouvre("glossaire.js") ?? Data(), encoding: .utf8) ?? "").dropFirst().first.map { $0.components(separatedBy: "\n").map { $0.components(separatedBy: "|") } } ?? [] }
    static func type(_ c: String) -> String {
        verrou.lock(); defer { verrou.unlock() }
        if types == nil { var m: [String: String] = [:]; for v in lignes() where v.count > 2 { m[v[0]] = (v[1] + " " + v[2]).trimmingCharacters(in: .whitespaces) }; types = m }
        return types?[c] ?? ""
    }
    private static func charge() {
        if rares != nil { return }
        var r: [String: Int] = [:], k: [String: String] = [:]; let b = entre(Fichiers.texte("rarete.js"))
        if b.count > 1 { for z in cherche("(\\w+?)([1-6])([LAGMH])\\d*(?= |$)", b[1]) { r[z[1]] = Int(z[2]); k[z[1]] = z[3] } }
        for v in lignes() where v.count > 3 && v[3].hasPrefix("H") { let u = k[v[0]] ?? ""; k[v[0]] = u.contains("H") ? u : u + "H" }
        if b.count > 3 { for z in cherche("(\\w{3})[1-6][^\\d ]*(\\d+)(?= |$)", b[3]) { lgn[z[1]] = Int(z[2]) } }
        for v in lignes() where v.count > 3 { mot[v[0]] = String(v[3].prefix(1)) }
        rares = r; cat = k
    }
    static func rare(_ t: String) -> Int { verrou.lock(); defer { verrou.unlock() }; charge(); return rares?[t] ?? 0 }
    static func cats(_ t: String) -> String { verrou.lock(); defer { verrou.unlock() }; charge(); return cat?[t] ?? "" }
    /// Même règle que cieSure et typePossible (models.js) et Names.java.
    private static var lgn: [String: Int] = [:], mot: [String: String] = [:]
    static func sure(_ t: String, _ call: String) -> String {
        let a = code(call); if a.isEmpty || t.isEmpty || colle("LOG BN2P|RYR LJ45|SVA (GL|F9|FA|H25|C)\\w*|KAL [A-Z]\\w*", a + " " + t) { return a }
        verrou.lock(); defer { verrou.unlock() }; charge(); let n = lgn[a] ?? 0, c = cat?[t] ?? ""
        if n >= 600 || ["MAY", "LDA", "CLH", "EWE", "FBU"].contains(a) { return c.isEmpty || c.contains("L") ? a : "" }
        return n >= 100 && mot[t] == "P" && !["BN2P", "TRIS", "C402", "C404", "P212", "PA31"].contains(t) ? "" : a
    }
    static func possible(_ t: String, _ kt: Double, _ m: Double) -> Bool {
        verrou.lock(); defer { verrou.unlock() }; charge()
        switch mot[t] ?? "" { case "P": return !(kt > 400 || m > 10700); case "H": return !(kt > 230 || m > 7600); default: return true }
    }
    static func code(_ call: String) -> String { colle("[A-Z]{3}\\d.*", call) ? String(call.prefix(3)) : "" }
    static func compagnie(_ c: String) -> String {
        if c.isEmpty { return "" }; verrou.lock(); defer { verrou.unlock() }
        if cies == nil { let s = Fichiers.texte("airlines.js"); if let a = s.firstIndex(of: "{"), let b = s.lastIndex(of: "}") { cies = lisJSON(String(s[a...b])) as? [String: String] }; if cies == nil { cies = [:] } }
        return cies?[c] ?? ""
    }
}

/// Textes mal encodés par les bases d'où ils viennent (Txt.java, propre() dans data.js).
func propre(_ s0: String) -> String {
    var s = s0
    for _ in 0..<2 {
        let m = cherche("[\\u00c2-\\u00df][^\\x00-\\x7f]|[\\u00e0-\\u00ef][^\\x00-\\x7f]{2}", s); var change = false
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
