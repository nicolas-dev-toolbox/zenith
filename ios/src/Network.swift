import Foundation

struct Http: Error { let code: Int }
struct Refusal: Error { let saysAloud: String; init(_ d: String) { saysAloud = d } }

// HTTPS reading limited to known sources: same list as Api.java.
enum Api {
    static let UA = "Zenith/1 (iOS; +https://github.com/nicolas-dev-toolbox/zenith)"
    static let HOSTS: Set<String> = ["hexdb.io", "db.satnogs.org", "api.adsb.lol", "adsb.lol", "opendata.adsb.fi", "api.flyitalyadsb.com", "opensky-network.org", "avioadsb.org", "live.glidernet.org", "api.v2.sondehub.org", "api.adsbdb.com", "api.planespotters.net",
        "vrs-standing-data.adsb.lol", "en.wikipedia.org", "commons.wikimedia.org", "celestrak.org", "api.open-meteo.com", "raw.githubusercontent.com", "api.github.com"]
    static let KEY = "api.flyitalyadsb.com"
    private static func session(_ n: Int) -> URLSession { let c = URLSessionConfiguration.ephemeral; c.requestCachePolicy = .reloadIgnoringLocalCacheData; c.urlCache = nil; c.httpMaximumConnectionsPerHost = n; return URLSession(configuration: c) }
    private static let S = session(6)
    static func secretKey() -> String { Vault.readValue("fiKey") }
    static func radar(_ u: String) -> Bool { Quota.S[URL(string: u)?.host ?? ""] != nil }

    static func oneOf(_ url: String, timeout: TimeInterval? = nil) async throws -> Data {
        guard let u = URL(string: url), u.scheme == "https", let h = u.host else { throw Refusal("adresse") }
        let r = radar(url); var q = URLRequest(url: u, timeoutInterval: timeout ?? (r ? 9 : 16))
        q.setValue(UA, forHTTPHeaderField: "User-Agent"); q.setValue("*/*", forHTTPHeaderField: "Accept"); if h == KEY { q.setValue(secretKey(), forHTTPHeaderField: "X-Api-Key") }
        let (d, rep) = try await S.data(for: q); let p = rep as? HTTPURLResponse, c = p?.statusCode ?? 0
        if r { let a = p?.value(forHTTPHeaderField: "Retry-After") ?? p?.value(forHTTPHeaderField: "X-Rate-Limit-Retry-After-Seconds"); Quota.record(h, c, Int64(a ?? "") ?? 0, nowMs()) }
        if c != 200 { throw Http(code: c) }
        return d
    }

    // Last reading of each service, shared by the interface and the watch: one request serves both.
    private struct Rec { let a: Double, b: Double, t: Int64, o: Data }
    private static var REC: [String: Rec] = [:]; private static let lockBox = NSLock()
    private static func placeName(_ u: String) -> (Double, Double)? { let m = search("-?\\d+\\.\\d\\d", u); return m.count < 2 ? nil : (Double(m[0][0])!, Double(m[1][0])!) }
    private static func keyFor(_ u: String) -> String { let x = URL(string: u); let h = x?.host ?? ""; return h + (h.hasSuffix("sondehub.org") ? x?.path ?? "" : "") }
    static func recent(_ u: String, _ age: Int64) -> (Data, Int64)? {
        lockBox.lock(); defer { lockBox.unlock() }
        guard let r = REC[keyFor(u)], let d = placeName(u), nowMs() - r.t <= age, abs(d.0 - r.a) <= 0.03, abs(d.1 - r.b) <= 0.03 else { return nil }
        return (r.o, r.t)
    }
    private static func keepIt(_ u: String, _ o: Data) { guard let d = placeName(u) else { return }; lockBox.lock(); REC[keyFor(u)] = Rec(a: d.0, b: d.1, t: nowMs(), o: o); lockBox.unlock() }

    static func get(_ url: String) async throws -> Data {
        guard let u = URL(string: url), u.scheme == "https", let h = u.host, HOSTS.contains(h) else { throw Refusal("source refused") }
        if !radar(url) { return try await oneOf(url) }
        if let x = recent(url, 4000) { return x.0 }
        if h == KEY && secretKey().isEmpty || !Quota.take(h, nowMs()) { throw Http(code: Quota.REFUSED) }
        let o = try await oneOf(url); keepIt(url, o); return o
    }
}

// Request budget per aircraft service: same limits as Quota.java, shared by the interface and the watch.
enum Quota {
    static let REFUSED = -1
    static let ordre = ["opendata.adsb.fi", "api.flyitalyadsb.com", "api.adsb.lol", "opensky-network.org", "avioadsb.org", "api.v2.sondehub.org", "live.glidernet.org"]
    static let S: [String: (max: Int, gap: Int64)] = ["opendata.adsb.fi": (0, 1100), "api.flyitalyadsb.com": (9500, 2100), "api.adsb.lol": (480, 20000), "opensky-network.org": (390, 20000), "avioadsb.org": (95, 60000), "api.v2.sondehub.org": (240, 1500), "live.glidernet.org": (3000, 15000)]
    // UTC day, requests, paused until, last request, last answer, last code
    private static var E: [String: [Int64]] = [:]; private static let lockBox = NSRecursiveLock()
    private static func status(_ h: String, _ now: Int64) -> [Int64] {
        var e = E[h] ?? { let v = Storage.s("q:" + h).split(separator: ",").compactMap { Int64($0) }; return v.count == 6 ? v : [0, 0, 0, 0, 0, 0] }()
        let j = now / 86400000; if e[0] != j { e[0] = j; e[1] = 0 }; return e
    }
    private static func keepIt(_ h: String, _ e: [Int64]) { E[h] = e; Storage.store("q:" + h, e.map { String($0) }.joined(separator: ",")) }
    static func permis(_ max: Int, _ now: Int64) -> Int64 { Int64((Double(max) * (0.15 + 0.85 * Double(now % 86400000) / 86400000)).rounded()) }
    static func take(_ h: String, _ now: Int64) -> Bool {
        guard let r = S[h] else { return true }; lockBox.lock(); defer { lockBox.unlock() }; var e = status(h, now)
        if now < e[2] || r.max > 0 && e[1] >= permis(r.max, now) || now - e[3] < r.gap && now >= e[3] { E[h] = e; return false }
        e[1] += 1; e[3] = now; keepIt(h, e); return true
    }
    static func record(_ h: String, _ code: Int, _ pauseMs: Int64, _ now: Int64) {
        if S[h] == nil { return }; lockBox.lock(); defer { lockBox.unlock() }; var e = status(h, now); e[5] = Int64(code)
        if code == 200 { e[4] = now; e[2] = 0 } else if code == 429 { e[2] = now + (pauseMs > 0 ? min(pauseMs, 86400) : 900) * 1000 } else if [401, 403, 404, 410].contains(code) { e[2] = now + 12 * 3600000 } else if code >= 500 { e[2] = now + 60000 }
        keepIt(h, e)
    }
    static func retryServices() { lockBox.lock(); defer { lockBox.unlock() }; let now = nowMs(); for h in ordre { var e = status(h, now); if e[5] != 429 { e[2] = 0; keepIt(h, e) } } }
    static func stateList() -> String {
        lockBox.lock(); defer { lockBox.unlock() }; let now = nowMs()
        return "{" + ordre.map { h in let e = status(h, now); return "\"\(h)\":{\"n\":\(e[1]),\"max\":\(S[h]!.max),\"pause\":\(e[2]),\"ok\":\(e[4]),\"code\":\(e[5])}" }.joined(separator: ",") + "}"
    }
}

// The aircraft service that sees the most, place by place. Same rule in main/best-service.js and BestService.java.
enum BestService {
    private static func placeOf(_ lat: Double, _ lon: Double) -> String { "\(Int((lat / 3).rounded())),\(Int((lon / 3).rounded())):" }
    private static func read() -> [String] { Storage.s("bestService").components(separatedBy: ";").filter { !$0.isEmpty } }
    static func at(_ lat: Double, _ lon: Double, _ count: Int) -> Int {
        let place = placeOf(lat, lon); guard let e = read().first(where: { $0.hasPrefix(place) }), let i = Int(e.dropFirst(place.count)), i < count else { return 0 }
        return i
    }
    // Service 0 is not written down: it is the rule when nothing is known.
    static func remember(_ lat: Double, _ lon: Double, _ service: Int) {
        let place = placeOf(lat, lon), before = read(), others = before.filter { !$0.hasPrefix(place) }, L = Array(((service > 0 ? [place + "\(service)"] : []) + others).prefix(40))
        if L != before { Storage.store("bestService", L.joined(separator: ";")) }
    }
}
