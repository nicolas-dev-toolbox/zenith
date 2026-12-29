import Foundation

struct Http: Error { let code: Int }
struct Refus: Error { let dit: String; init(_ d: String) { dit = d } }

/// Lecture HTTPS limitée aux sources connues : même liste qu'Api.java.
enum Api {
    static let UA = "Zenith/1 (iOS; +https://github.com/nicolas-dev-toolbox/zenith)"
    static let HOSTS: Set<String> = ["hexdb.io", "db.satnogs.org", "api.adsb.lol", "adsb.lol", "opendata.adsb.fi", "api.flyitalyadsb.com", "opensky-network.org", "avioadsb.org", "api.adsb.one", "live.glidernet.org", "api.v2.sondehub.org", "api.adsbdb.com", "api.planespotters.net",
        "vrs-standing-data.adsb.lol", "en.wikipedia.org", "commons.wikimedia.org", "celestrak.org", "api.open-meteo.com", "raw.githubusercontent.com", "api.github.com"]
    static let KEY = "api.flyitalyadsb.com"
    private static func session(_ n: Int) -> URLSession { let c = URLSessionConfiguration.ephemeral; c.requestCachePolicy = .reloadIgnoringLocalCacheData; c.urlCache = nil; c.httpMaximumConnectionsPerHost = n; return URLSession(configuration: c) }
    private static let S = session(6)
    static func cle() -> String { Coffre.lit("fiKey") }
    static func radar(_ u: String) -> Bool { Quota.S[URL(string: u)?.host ?? ""] != nil }

    static func une(_ url: String, delai: TimeInterval? = nil) async throws -> Data {
        guard let u = URL(string: url), u.scheme == "https", let h = u.host else { throw Refus("adresse") }
        let r = radar(url); var q = URLRequest(url: u, timeoutInterval: delai ?? (r ? 9 : 16))
        q.setValue(UA, forHTTPHeaderField: "User-Agent"); q.setValue("*/*", forHTTPHeaderField: "Accept"); if h == KEY { q.setValue(cle(), forHTTPHeaderField: "X-Api-Key") }
        let (d, rep) = try await S.data(for: q); let p = rep as? HTTPURLResponse, c = p?.statusCode ?? 0
        if r { let a = p?.value(forHTTPHeaderField: "Retry-After") ?? p?.value(forHTTPHeaderField: "X-Rate-Limit-Retry-After-Seconds"); Quota.note(h, c, Int64(a ?? "") ?? 0, maintenant()) }
        if c != 200 { throw Http(code: c) }
        return d
    }

    /// Dernier relevé de chaque service, partagé entre l'interface et la veille : une seule demande sert aux deux.
    private struct Rec { let a: Double, b: Double, t: Int64, o: Data }
    private static var REC: [String: Rec] = [:]; private static let verrou = NSLock()
    private static func lieu(_ u: String) -> (Double, Double)? { let m = cherche("-?\\d+\\.\\d\\d", u); return m.count < 2 ? nil : (Double(m[0][0])!, Double(m[1][0])!) }
    private static func cleRec(_ u: String) -> String { let x = URL(string: u); let h = x?.host ?? ""; return h + (h.hasSuffix("sondehub.org") ? x?.path ?? "" : "") }
    static func recent(_ u: String, _ age: Int64) -> (Data, Int64)? {
        verrou.lock(); defer { verrou.unlock() }
        guard let r = REC[cleRec(u)], let d = lieu(u), maintenant() - r.t <= age, abs(d.0 - r.a) <= 0.03, abs(d.1 - r.b) <= 0.03 else { return nil }
        return (r.o, r.t)
    }
    private static func garde(_ u: String, _ o: Data) { guard let d = lieu(u) else { return }; verrou.lock(); REC[cleRec(u)] = Rec(a: d.0, b: d.1, t: maintenant(), o: o); verrou.unlock() }

    static func get(_ url: String) async throws -> Data {
        guard let u = URL(string: url), u.scheme == "https", let h = u.host, HOSTS.contains(h) else { throw Refus("source refusée") }
        if !radar(url) { return try await une(url) }
        if let x = recent(url, 4000) { return x.0 }
        if h == KEY && cle().isEmpty || !Quota.prend(h, maintenant()) { throw Http(code: Quota.NON) }
        let o = try await une(url); garde(url, o); return o
    }
}

/// Budget de demandes par service d'avions : mêmes limites que Quota.java, communes à l'interface et à la veille.
enum Quota {
    static let NON = -1
    static let ordre = ["opendata.adsb.fi", "api.flyitalyadsb.com", "api.adsb.lol", "opensky-network.org", "avioadsb.org", "api.adsb.one", "api.v2.sondehub.org", "live.glidernet.org"]
    static let S: [String: (max: Int, ecart: Int64)] = ["opendata.adsb.fi": (0, 1100), "api.flyitalyadsb.com": (9500, 2100), "api.adsb.lol": (480, 20000), "opensky-network.org": (390, 20000), "avioadsb.org": (95, 60000), "api.adsb.one": (0, 5000), "api.v2.sondehub.org": (240, 1500), "live.glidernet.org": (3000, 15000)]
    /// jour UTC, demandes, pause jusqu'à, dernière demande, dernière réponse, dernier code
    private static var E: [String: [Int64]] = [:]; private static let verrou = NSRecursiveLock()
    private static func etat(_ h: String, _ now: Int64) -> [Int64] {
        var e = E[h] ?? { let v = Reserve.s("q:" + h).split(separator: ",").compactMap { Int64($0) }; return v.count == 6 ? v : [0, 0, 0, 0, 0, 0] }()
        let j = now / 86400000; if e[0] != j { e[0] = j; e[1] = 0 }; return e
    }
    private static func garde(_ h: String, _ e: [Int64]) { E[h] = e; Reserve.met("q:" + h, e.map { String($0) }.joined(separator: ",")) }
    static func permis(_ max: Int, _ now: Int64) -> Int64 { Int64((Double(max) * (0.15 + 0.85 * Double(now % 86400000) / 86400000)).rounded()) }
    static func prend(_ h: String, _ now: Int64) -> Bool {
        guard let r = S[h] else { return true }; verrou.lock(); defer { verrou.unlock() }; var e = etat(h, now)
        if now < e[2] || r.max > 0 && e[1] >= permis(r.max, now) || now - e[3] < r.ecart && now >= e[3] { E[h] = e; return false }
        e[1] += 1; e[3] = now; garde(h, e); return true
    }
    static func note(_ h: String, _ code: Int, _ attente: Int64, _ now: Int64) {
        if S[h] == nil { return }; verrou.lock(); defer { verrou.unlock() }; var e = etat(h, now); e[5] = Int64(code)
        if code == 200 { e[4] = now; e[2] = 0 } else if code == 429 { e[2] = now + (attente > 0 ? min(attente, 86400) : 900) * 1000 } else if [401, 403, 404, 410].contains(code) { e[2] = now + 12 * 3600000 } else if code >= 500 { e[2] = now + 60000 }
        garde(h, e)
    }
    static func leve() { verrou.lock(); defer { verrou.unlock() }; let now = maintenant(); for h in ordre { var e = etat(h, now); if e[5] != 429 { e[2] = 0; garde(h, e) } } }
    static func etats() -> String {
        verrou.lock(); defer { verrou.unlock() }; let now = maintenant()
        return "{" + ordre.map { h in let e = etat(h, now); return "\"\(h)\":{\"n\":\(e[1]),\"max\":\(S[h]!.max),\"pause\":\(e[2]),\"ok\":\(e[4]),\"code\":\(e[5])}" }.joined(separator: ",") + "}"
    }
}
