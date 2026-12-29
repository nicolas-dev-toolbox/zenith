import Foundation

// When to read the sky, and who crossed the circle between two readings. Same computation as Planner.java: change both.
enum Planner {
    struct Obs { var e, n, gs, tr, alt, t: Double; var landed: Bool; var la, lo: Double; var blurred = false, announces = false, deja = false }
    static let RADIUS = 25.0, CLOSE_KM = 7.0, ZONE = 111.0, LARGE = 250.0
    static func toKm(_ a: Double, _ b: Double, _ c: Double, _ d: Double) -> (Double, Double) { ((d - b) * 111.32 * cos(a * .pi / 180), (c - a) * 110.57) }
    static func vit(_ o: Obs) -> (Double, Double) { let v = o.gs * 1.852 / 3600, k = o.tr * .pi / 180; return (v * sin(k), v * cos(k)) }
    static func input(_ o: Obs, _ r: Double) -> Double {
        let v = vit(o), A = v.0 * v.0 + v.1 * v.1, B = o.e * v.0 + o.n * v.1, C = o.e * o.e + o.n * o.n - r * r, D = B * B - A * C
        if C <= 0 { return 0 }; if A < 1e-9 || B >= 0 || D < 0 { return -1 }
        let t = (-B - D.squareRoot()) / A; return t < 600 ? t : -1
    }
    static func closestApproach(_ o: Obs, _ max: Double = 300) -> Double {
        let v = vit(o), c = v.0 * v.0 + v.1 * v.1, t = c > 0 ? Swift.max(0, min(max, -(o.e * v.0 + o.n * v.1) / c)) : 0
        return hypot(o.e + v.0 * t, o.n + v.1 * t)
    }
    static func nextTime(_ L: [Obs], _ r: Double, _ zone: Double, _ cap: Double, _ pas: Double) -> Double {
        var best = min((zone - r) / 0.28, cap)
        for o in L {
            let d = hypot(o.e, o.n)
            if o.announces && !o.landed && d > CLOSE_KM { let t = input(o, CLOSE_KM * 0.97); if t >= 0 { best = min(best, max(15, t + 4)) } }
            if o.deja && d > CLOSE_KM { continue }
            if d <= RADIUS { if !o.landed && o.alt < 5000 && d <= CLOSE_KM { best = min(best, pas) }; continue }
            if o.landed { continue }
            if o.alt < 5000 && d < 60 && o.gs > 20 { best = min(best, max(pas, reached(o, RADIUS) + 12)) }
        }
        return max(15, best)
    }
    static func earlier(_ b: Obs, _ elapsed: Double) -> (Double, Double, Double)? { straightAhead(b, min(elapsed, b.alt > 5000 ? 900 : 120), -1) }
    static func after(_ a: Obs, _ seconds: Double) -> (Double, Double, Double)? { a.landed ? nil : straightAhead(a, min(seconds, a.alt > 5000 ? 900 : 120), 1) }
    private static func straightAhead(_ o: Obs, _ u0: Double, _ direction: Double) -> (Double, Double, Double)? {
        let v = vit(o), c = v.0 * v.0 + v.1 * v.1, s = -direction * (o.e * v.0 + o.n * v.1); if c < 1e-6 || s <= 0 || o.blurred { return nil }
        let u = min(u0, s / c); return (hypot(o.e + direction * v.0 * u, o.n + direction * v.1 * u) + (o.alt > 5000 ? 0 : 2), o.t + direction * u * 1000, o.alt)
    }
    static func reached(_ o: Obs, _ r: Double) -> Double {
        let d = hypot(o.e, o.n), v = max(o.gs, 60) * 1.852 / 3600 * 1.1, go = (d - r) / v
        let c = (atan2(-o.e, -o.n) * 180 / .pi - o.tr).truncatingRemainder(dividingBy: 360) + 540
        let off = abs(c.truncatingRemainder(dividingBy: 360) - 180) - asin(min(1, r / d)) * 180 / .pi
        return off <= 0 ? go : max(go, off / min(5, 324 / (v * 1000)) + 0.7 * go)
    }
    // Closest point between two readings of the same aircraft: distance km, time ms, altitude m.
    static func nearest(_ a: Obs, _ b: Obs) -> (Double, Double, Double) {
        let dt = (b.t - a.t) / 1000
        if a.landed {
            let air = min(dt, max(5, b.alt / 16)), landed = hypot(a.e, a.n), d = hypot(b.e, b.n)
            if landed < RADIUS - 1 { return d < landed ? (d, b.t, b.alt) : (landed, b.t - air * 1000, b.alt / 2) }
            if let c = straightAhead(b, air, -1), c.0 < d { return c }; return (d, b.t, b.alt)
        }
        let va = vit(a), vb = vit(b), n = Int(max(8, min(240, dt))); var best = 1e9, at = b.t, alt = b.alt
        for i in 0...n {
            let u = Double(i) / Double(n), u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2
            let x = h0 * a.e + h1 * dt * va.0 + h2 * b.e + h3 * dt * vb.0, y = h0 * a.n + h1 * dt * va.1 + h2 * b.n + h3 * dt * vb.1, d = hypot(x, y)
            if d < best { best = d; at = a.t + u * (b.t - a.t); alt = a.alt + u * (b.alt - a.alt) }
        }
        return (best, at, alt)
    }
    // Speed and heading, from the last two positions when the service does not give them; true if unknown.
    static func speedAndTrack(_ p: inout Obs?, _ e: Double, _ n: Double, _ t: Double, _ gs: Double, _ tr: Double) -> (Double, Double, Bool) {
        func cap(_ x: Double, _ y: Double) -> Double { (atan2(x, y) * 180 / .pi + 360).truncatingRemainder(dividingBy: 360) }
        var v = -1.0, c = 0.0
        if let q = p { let dt = (t - q.t) / 1000; if dt >= 5 && dt < 480 { v = hypot(e - q.e, n - q.n) / dt * 3600 / 1.852; c = cap(e - q.e, n - q.n); if v > 900 { v = -1 } } }
        if v >= 0, p?.blurred == true { p!.gs = v; p!.tr = c; p!.blurred = false }
        if gs > 0 && tr >= 0 { return (gs, tr, false) }
        if v >= 0 { return (gs > 0 ? gs : v, tr >= 0 ? tr : c, false) }
        if gs == 0 && tr >= 0 { return (0, tr, false) }
        return (gs > 0 ? gs : 450, tr >= 0 ? tr : cap(-e, -n), true)
    }
}

// Habits of the sky where the phone is (Rhythm.java).
struct Rhythm {
    var o = [Double](repeating: 0, count: 48), s = [Double](repeating: 0, count: 48), placeName = ""
    static func placeName(_ a: Double, _ b: Double) -> String { pf("%.1f,%.1f", (a * 2).rounded() / 2, (b * 2).rounded() / 2) }
    init(_ l: String) {
        placeName = l; let v = Storage.s("rythme").components(separatedBy: ";"); if v.count == 3 && v[0] == l { let a = v[1].split(separator: ",").compactMap { Double($0) }, b = v[2].split(separator: ",").compactMap { Double($0) }; if a.count == 48 && b.count == 48 { o = a; s = b } }
    }
    mutating func note(_ t: Int, _ sec: Double, _ n: Int) { o[t] += sec; s[t] += Double(n); if o[t] > 72000 { o[t] /= 2; s[t] /= 2 }; let f = { (d: [Double]) in d.map { String(($0 * 10).rounded() / 10) }.joined(separator: ",") }; Storage.store("rythme", placeName + ";" + f(o) + ";" + f(s)) }
    private func slotCap(_ t: Int) -> Double { if o[t] < 10800 { return 210 }; let h = s[t] / (o[t] / 3600); return h < 0.7 ? 300 : h < 1.5 ? 255 : 210 }
    func cap(_ t: Int, _ min: Int) -> Double { let a = slotCap(t); return min >= 50 ? Swift.min(a, slotCap((t % 24 + 1) % 24 + t / 24 * 24)) : a }
    static func slot() -> Int { let c = Calendar.current.dateComponents([.weekday, .hour], from: Date()); return (c.weekday == 1 || c.weekday == 7 ? 24 : 0) + (c.hour ?? 0) }
}

// Does the announced route fit the observed flight? Same rule as Route.java and Sky.fits.
enum Route {
    static func km(_ a: Double, _ b: Double, _ c: Double, _ d: Double) -> Double { let R = Double.pi / 180, s = pow(sin((c - a) * R / 2), 2) + cos(a * R) * cos(c * R) * pow(sin((d - b) * R / 2), 2); return 12742 * asin(min(1, s.squareRoot())) }
    static func cap(_ a: Double, _ b: Double, _ c: Double, _ d: Double) -> Double { let R = Double.pi / 180; return (atan2(sin((d - b) * R) * cos(c * R), cos(a * R) * sin(c * R) - sin(a * R) * cos(c * R) * cos((d - b) * R)) / R + 360).truncatingRemainder(dividingBy: 360) }
    static func score(_ oa: Double, _ ob: Double, _ da: Double, _ db: Double, _ lat: Double, _ lon: Double, _ tr: Double, _ gs: Double, _ alt: Double, _ vs: Double) -> Double {
        let a = km(oa, ob, lat, lon), b = km(lat, lon, da, db), dd = km(oa, ob, da, db), near = min(a, b), det = a + b - dd; if dd < 40 { return -1 }
        let lim = near < 90 ? min(110, 2 * near + 15) : 30 + dd * 0.03; if det > lim { return -1 }
        let h = abs((tr - cap(lat, lon, da, db) + 540).truncatingRemainder(dividingBy: 360) - 180)
        if gs > 120 && (near > 110 && h > 34 || b > 70 && a > 45 && h > 95) { return -1 }
        if alt > 900 + a * 170 || alt > 1500 + b * 110 || b > 250 && a > 60 && alt < 2200 && dd > 400 || b < 70 && a > 150 && vs > 6 || a < 80 && b > 200 && vs < -6 { return -1 }
        return det / lim + h / 90 * (near > 60 ? 1 : 0.3)
    }
    static func textOf(_ call: String, _ lat: Double, _ lon: Double, _ tr: Double, _ gs: Double, _ alt: Double, _ vs: Double) async -> String {
        if !paste("[A-Z]{3}\\d[A-Z0-9]*", call) { return "" }; var best = "", bs = 9.0
        func attempt(_ o: Record, _ d: Record, _ la: String, _ lo: String, _ v: String) {
            guard let a = nb(o[la]), let b = nb(o[lo]), let c = nb(d[la]), let e = nb(d[lo]) else { return }
            let s = score(a, b, c, e, lat, lon, tr, gs, alt, vs); if s >= 0 && s < bs { bs = s; best = clean(txt(o[v])) + " " + Lang.t("vers") + " " + clean(txt(d[v])) }
        }
        if let d = try? await Api.get("https://api.adsbdb.com/v0/callsign/" + call), let f = ((parseJSON(d) as? Record)?["response"] as? Record)?["flightroute"] as? Record, let o = f["origin"] as? Record, let q = f["destination"] as? Record { attempt(o, q, "latitude", "longitude", "municipality") }
        if let d = try? await Api.get("https://vrs-standing-data.adsb.lol/routes/\(call.prefix(2))/\(call).json"), let l = (parseJSON(d) as? Record)?["_airports"] as? [Record], l.count > 1 { for i in 1..<l.count { attempt(l[i - 1], l[i], "lat", "lon", "location") } }
        return best
    }
}

// Notification rules: same as Alerts.java and the page.
enum AlertRules {
    static func de(_ cfg: Record) -> Record { cfg["n"] as? Record ?? ["on": trueOne(cfg["alerts"]) || trueOne(cfg["issAlerts"])] }
    static func trueOne(_ x: Any?, _ d: Bool = false) -> Bool { (x as? NSNumber)?.boolValue ?? d }
    private static func ent(_ n: Record, _ k: String, _ d: Int) -> Int { nb(n[k]).map { Int($0) } ?? d }
    static func opened(_ de: Int, _ a: Int, _ days: String, _ dayOf: Int, _ h: Int) -> Bool { days.contains("\(dayOf)") && (de < a ? h >= de && h < a : h >= de || h < a) }
    static func opened(_ n: Record) -> Bool { let c = Calendar.current.dateComponents([.weekday, .hour], from: Date()); return opened(ent(n, "de", 9), ent(n, "a", 20), n["jours"] as? String ?? "1234567", ((c.weekday ?? 1) + 5) % 7 + 1, c.hour ?? 0) }
    static func wants(_ brandNew: Bool, _ rare0: Int, _ prox: Int, _ cat: String, _ fort: Bool, _ opened: Bool, _ nu: Bool, _ rare: Int, _ km: Double, _ cats: String) -> Int {
        if fort && rare >= 5 { return 2 }; if !opened { return 0 }
        if cat.count < 5 && !cats.contains(where: { cat.contains($0) }) { return 0 }
        if brandNew && nu { return 2 }
        if rare0 > 0 && rare >= rare0 || prox > 0 && km <= Double(prox) { return rare >= 5 ? 2 : 1 }
        return 0
    }
    static func midnight() -> Int64 { Int64(Calendar.current.startOfDay(for: Calendar.current.date(byAdding: .day, value: 1, to: Date())!).timeIntervalSince1970 * 1000) }
    static func mutedUntil() -> Bool { Storage.l("muet") > nowMs() }
    static func dayOf() -> Int { Calendar.current.component(.year, from: Date()) * 1000 + (Calendar.current.ordinality(of: .day, in: .year, for: Date()) ?? 0) }
    private static func doneCount() -> Int { Storage.i("nj") == dayOf() ? Storage.i("nc") : 0 }
    static func place(_ n: Record, _ rare: Int) -> Bool { let m = ent(n, "max", 0); return m == 0 || rare >= 5 || doneCount() < m }
    static func tally() { let k = doneCount(); Storage.store("nj", dayOf()); Storage.store("nc", k + 1); Storage.store("lastAlert", nowMs()) }
    static func aircraft(_ cfg: Record, _ type: String, _ nu: Bool, _ km: Double) -> Bool {
        let n = de(cfg); if !trueOne(n["on"]) || mutedUntil() { return false }; let rare = AircraftNames.rare(type)
        let v = wants(trueOne(n["neuf"], true), ent(n, "rare", 0), ent(n, "prox", 0), n["cat"] as? String ?? "LMHAG", trueOne(n["fort"]), opened(n), nu, rare, km, AircraftNames.cats(type))
        if v == 0 || !place(n, rare) { return false }
        return v == 2 || nowMs() - Storage.l("lastAlert") >= Int64(ent(n, "gap", 0)) * 60000
    }
    static func object(_ cfg: Record, _ id: String, _ nu: Bool, _ km: Double) -> Bool {
        let n = de(cfg), e = ent(n, "esp", 1); return trueOne(n["on"]) && !mutedUntil() && opened(n) && place(n, 0) && (e >= 1 && nu || e >= 2 && id == "sat:25544" || e == 3 && km <= 7)
    }
    static func active(_ cfg: Record) -> Bool { let n = de(cfg); return trueOne(n["on"]) && !mutedUntil() && (opened(n) || trueOne(n["fort"])) }
    static func record(_ nameText: String, _ nu: Bool, _ rare: Int) {
        let j = Storage.i("bj") == dayOf(); Storage.store("bj", dayOf()); Storage.store("bn", (j ? Storage.i("bn") : 0) + 1); Storage.store("bu", (j ? Storage.i("bu") : 0) + (nu ? 1 : 0))
        if !j || rare > Storage.i("br") { Storage.store("br", rare); Storage.store("bt", nameText) }
    }
    static func summary(_ cfg: Record) {
        let n = de(cfg), h = ent(n, "bilan", 0); if !trueOne(n["on"]) || h == 0 || Calendar.current.component(.hour, from: Date()) != h || Storage.i("bd") == dayOf() || Storage.i("bj") != dayOf() { return }
        Storage.store("bd", dayOf()); let k = Storage.i("bn"), u = Storage.i("bu"), r = Storage.i("br"), top = Storage.s("bt")
        var s = u == 0 ? Lang.t("Aucune nouveauté.") : u == 1 ? Lang.t("1 nouveauté.") : Lang.f("{0} nouveautés.", u)
        if r > 1 && !top.isEmpty { s += " " + Lang.t("Le plus rare :") + " " + top + ", " + Lang.t(AircraftNames.LEVELS[r]).lowercased() + "." }
        Notices.send(id: "bilan", titleOf: Lang.f(k > 1 ? "{0} passages aujourd'hui" : "{0} passage aujourd'hui", k), texte: s)
    }
}

// The right picture for the right aircraft: the caption is compared with every model, ours has to be the best match. Same rule as app/media.js and Media.java, same patterns file.
enum Media {
    struct PatternRule { let x: NSRegularExpression; let f: [String] }
    static let vagueTypes: Set<String> = ["ULAC", "GLID", "GLIM", "BALL", "SHIP", "GYRO", "PARA", "DRON", "ZZZZ"]
    static let D: [String: PatternRule] = {
        var o: [String: PatternRule] = [:]
        for l in AppFiles.textOf("motifs.txt").split(separator: "\n") {
            let c = l.split(separator: "\t", omittingEmptySubsequences: false).map(String.init)
            if c.count > 2, let x = try? NSRegularExpression(pattern: c[1]) { o[c[0]] = PatternRule(x: x, f: c[2].split(separator: " ").map(String.init)) }
        }
        return o
    }()
    static func caption(_ u: String) -> String {
        guard let r = u.range(of: "planespotters\\.net/photo/[0-9]+/[^?#]+", options: .regularExpression), let n = u[r].split(separator: "/").last else { return "" }
        return n.lowercased().replacingOccurrences(of: "[^a-z0-9]+", with: "-", options: .regularExpression)
    }
    // Match between a caption and a model: a recognised figure counts three times, the right manufacturer wins.
    static func score(_ s: String, _ t: PatternRule?) -> Int {
        guard let t = t else { return 0 }
        let z = s as NSString; var n = 0, word = false
        for m in t.x.matches(in: s, range: NSRange(location: 0, length: z.length)) {
            let w = z.substring(with: m.range).replacingOccurrences(of: "-", with: ""); if w.isEmpty { continue }
            let digits = w.contains { $0.isNumber }, letter = w.contains { $0.isLetter }
            n += w.count * (digits ? 3 : 1); if letter && w.count > 2 { word = true }
        }
        if n == 0 { return 0 }
        let e = "-" + s + "-"; if t.f.contains(where: { e.contains("-" + $0 + "-") }) { return n + 100 }
        return word ? n : 0
    }
    static func photo(_ u: String, _ type: String) -> Bool {
        if type.isEmpty { return true }
        var s = caption(u); if s.isEmpty { return false }
        if vagueTypes.contains(type) { return true }
        s = s.replacingOccurrences(of: "^n[0-9][a-z0-9]*-", with: "", options: .regularExpression)
        let n = score(s, D[type]); if n == 0 { return false }
        return !D.contains { !vagueTypes.contains($0.key) && score(s, $0.value) > n }
    }
}
