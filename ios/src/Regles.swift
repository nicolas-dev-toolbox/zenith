import Foundation

/// Quand relever le ciel, et qui a traversé le cercle entre deux relevés. Même calcul que Plan.java : changer les deux.
enum Plan {
    struct Obs { var e, n, gs, tr, alt, t: Double; var sol: Bool; var la, lo: Double; var flou = false, annonce = false, deja = false }
    static let RAYON = 25.0, PRES = 7.0, ZONE = 111.0, LARGE = 250.0
    static func enKm(_ a: Double, _ b: Double, _ c: Double, _ d: Double) -> (Double, Double) { ((d - b) * 111.32 * cos(a * .pi / 180), (c - a) * 110.57) }
    static func vit(_ o: Obs) -> (Double, Double) { let v = o.gs * 1.852 / 3600, k = o.tr * .pi / 180; return (v * sin(k), v * cos(k)) }
    static func entree(_ o: Obs, _ r: Double) -> Double {
        let v = vit(o), A = v.0 * v.0 + v.1 * v.1, B = o.e * v.0 + o.n * v.1, C = o.e * o.e + o.n * o.n - r * r, D = B * B - A * C
        if C <= 0 { return 0 }; if A < 1e-9 || B >= 0 || D < 0 { return -1 }
        let t = (-B - D.squareRoot()) / A; return t < 600 ? t : -1
    }
    static func cpa(_ o: Obs, _ max: Double = 300) -> Double {
        let v = vit(o), c = v.0 * v.0 + v.1 * v.1, t = c > 0 ? Swift.max(0, min(max, -(o.e * v.0 + o.n * v.1) / c)) : 0
        return hypot(o.e + v.0 * t, o.n + v.1 * t)
    }
    static func prochain(_ L: [Obs], _ r: Double, _ zone: Double, _ cap: Double, _ pas: Double) -> Double {
        var best = min((zone - r) / 0.28, cap)
        for o in L {
            let d = hypot(o.e, o.n)
            if o.annonce && !o.sol && d > PRES { let t = entree(o, PRES * 0.97); if t >= 0 { best = min(best, max(15, t + 4)) } }
            if o.deja && d > PRES { continue }
            if d <= RAYON { if !o.sol && o.alt < 5000 && d <= PRES { best = min(best, pas) }; continue }
            if o.sol { continue }
            if o.alt < 5000 && d < 60 && o.gs > 20 { best = min(best, max(pas, atteint(o, RAYON) + 12)) }
        }
        return max(15, best)
    }
    static func avant(_ b: Obs, _ depuis: Double) -> (Double, Double, Double)? { droit(b, min(depuis, b.alt > 5000 ? 900 : 120), -1) }
    static func apres(_ a: Obs, _ duree: Double) -> (Double, Double, Double)? { a.sol ? nil : droit(a, min(duree, a.alt > 5000 ? 900 : 120), 1) }
    private static func droit(_ o: Obs, _ u0: Double, _ sens: Double) -> (Double, Double, Double)? {
        let v = vit(o), c = v.0 * v.0 + v.1 * v.1, s = -sens * (o.e * v.0 + o.n * v.1); if c < 1e-6 || s <= 0 || o.flou { return nil }
        let u = min(u0, s / c); return (hypot(o.e + sens * v.0 * u, o.n + sens * v.1 * u) + (o.alt > 5000 ? 0 : 2), o.t + sens * u * 1000, o.alt)
    }
    static func atteint(_ o: Obs, _ r: Double) -> Double {
        let d = hypot(o.e, o.n), v = max(o.gs, 60) * 1.852 / 3600 * 1.1, go = (d - r) / v
        let c = (atan2(-o.e, -o.n) * 180 / .pi - o.tr).truncatingRemainder(dividingBy: 360) + 540
        let off = abs(c.truncatingRemainder(dividingBy: 360) - 180) - asin(min(1, r / d)) * 180 / .pi
        return off <= 0 ? go : max(go, off / min(5, 324 / (v * 1000)) + 0.7 * go)
    }
    /// Au plus près entre deux relevés du même appareil : écart km, temps ms, altitude m.
    static func proche(_ a: Obs, _ b: Obs) -> (Double, Double, Double) {
        let dt = (b.t - a.t) / 1000
        if a.sol {
            let air = min(dt, max(5, b.alt / 16)), sol = hypot(a.e, a.n), d = hypot(b.e, b.n)
            if sol < RAYON - 1 { return d < sol ? (d, b.t, b.alt) : (sol, b.t - air * 1000, b.alt / 2) }
            if let c = droit(b, air, -1), c.0 < d { return c }; return (d, b.t, b.alt)
        }
        let va = vit(a), vb = vit(b), n = Int(max(8, min(240, dt))); var best = 1e9, at = b.t, alt = b.alt
        for i in 0...n {
            let u = Double(i) / Double(n), u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2
            let x = h0 * a.e + h1 * dt * va.0 + h2 * b.e + h3 * dt * vb.0, y = h0 * a.n + h1 * dt * va.1 + h2 * b.n + h3 * dt * vb.1, d = hypot(x, y)
            if d < best { best = d; at = a.t + u * (b.t - a.t); alt = a.alt + u * (b.alt - a.alt) }
        }
        return (best, at, alt)
    }
    /// Vitesse et cap, tirés des deux dernières positions quand le service ne les donne pas ; vrai si inconnus.
    static func allure(_ p: inout Obs?, _ e: Double, _ n: Double, _ t: Double, _ gs: Double, _ tr: Double) -> (Double, Double, Bool) {
        func cap(_ x: Double, _ y: Double) -> Double { (atan2(x, y) * 180 / .pi + 360).truncatingRemainder(dividingBy: 360) }
        var v = -1.0, c = 0.0
        if let q = p { let dt = (t - q.t) / 1000; if dt >= 5 && dt < 480 { v = hypot(e - q.e, n - q.n) / dt * 3600 / 1.852; c = cap(e - q.e, n - q.n); if v > 900 { v = -1 } } }
        if v >= 0, p?.flou == true { p!.gs = v; p!.tr = c; p!.flou = false }
        if gs > 0 && tr >= 0 { return (gs, tr, false) }
        if v >= 0 { return (gs > 0 ? gs : v, tr >= 0 ? tr : c, false) }
        if gs == 0 && tr >= 0 { return (0, tr, false) }
        return (gs > 0 ? gs : 450, tr >= 0 ? tr : cap(-e, -n), true)
    }
}

/// Habitudes du ciel là où se trouve le téléphone (Rythme.java).
struct Rythme {
    var o = [Double](repeating: 0, count: 48), s = [Double](repeating: 0, count: 48), lieu = ""
    static func lieu(_ a: Double, _ b: Double) -> String { pf("%.1f,%.1f", (a * 2).rounded() / 2, (b * 2).rounded() / 2) }
    init(_ l: String) {
        lieu = l; let v = Reserve.s("rythme").components(separatedBy: ";"); if v.count == 3 && v[0] == l { let a = v[1].split(separator: ",").compactMap { Double($0) }, b = v[2].split(separator: ",").compactMap { Double($0) }; if a.count == 48 && b.count == 48 { o = a; s = b } }
    }
    mutating func note(_ t: Int, _ sec: Double, _ n: Int) { o[t] += sec; s[t] += Double(n); if o[t] > 72000 { o[t] /= 2; s[t] /= 2 }; let f = { (d: [Double]) in d.map { String(($0 * 10).rounded() / 10) }.joined(separator: ",") }; Reserve.met("rythme", lieu + ";" + f(o) + ";" + f(s)) }
    private func un(_ t: Int) -> Double { if o[t] < 10800 { return 210 }; let h = s[t] / (o[t] / 3600); return h < 0.7 ? 300 : h < 1.5 ? 255 : 210 }
    func cap(_ t: Int, _ min: Int) -> Double { let a = un(t); return min >= 50 ? Swift.min(a, un((t % 24 + 1) % 24 + t / 24 * 24)) : a }
    static func creneau() -> Int { let c = Calendar.current.dateComponents([.weekday, .hour], from: Date()); return (c.weekday == 1 || c.weekday == 7 ? 24 : 0) + (c.hour ?? 0) }
}

/// Le trajet annoncé colle-t-il au vol observé ? Même règle que Route.java et Sky.fits.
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
    static func texte(_ call: String, _ lat: Double, _ lon: Double, _ tr: Double, _ gs: Double, _ alt: Double, _ vs: Double) async -> String {
        if !colle("[A-Z]{3}\\d[A-Z0-9]*", call) { return "" }; var best = "", bs = 9.0
        func essai(_ o: Fiche, _ d: Fiche, _ la: String, _ lo: String, _ v: String) {
            guard let a = nb(o[la]), let b = nb(o[lo]), let c = nb(d[la]), let e = nb(d[lo]) else { return }
            let s = score(a, b, c, e, lat, lon, tr, gs, alt, vs); if s >= 0 && s < bs { bs = s; best = propre(txt(o[v])) + " " + Lang.t("vers") + " " + propre(txt(d[v])) }
        }
        if let d = try? await Api.get("https://api.adsbdb.com/v0/callsign/" + call), let f = ((lisJSON(d) as? Fiche)?["response"] as? Fiche)?["flightroute"] as? Fiche, let o = f["origin"] as? Fiche, let q = f["destination"] as? Fiche { essai(o, q, "latitude", "longitude", "municipality") }
        if let d = try? await Api.get("https://vrs-standing-data.adsb.lol/routes/\(call.prefix(2))/\(call).json"), let l = (lisJSON(d) as? Fiche)?["_airports"] as? [Fiche], l.count > 1 { for i in 1..<l.count { essai(l[i - 1], l[i], "lat", "lon", "location") } }
        return best
    }
}

/// Règles des notifications : mêmes que Notif.java et notif.js.
enum Annonces {
    static func de(_ cfg: Fiche) -> Fiche { cfg["n"] as? Fiche ?? ["on": vrai(cfg["alerts"]) || vrai(cfg["issAlerts"])] }
    static func vrai(_ x: Any?, _ d: Bool = false) -> Bool { (x as? NSNumber)?.boolValue ?? d }
    private static func ent(_ n: Fiche, _ k: String, _ d: Int) -> Int { nb(n[k]).map { Int($0) } ?? d }
    static func ouvert(_ de: Int, _ a: Int, _ jours: String, _ jour: Int, _ h: Int) -> Bool { jours.contains("\(jour)") && (de < a ? h >= de && h < a : h >= de || h < a) }
    static func ouvert(_ n: Fiche) -> Bool { let c = Calendar.current.dateComponents([.weekday, .hour], from: Date()); return ouvert(ent(n, "de", 9), ent(n, "a", 20), n["jours"] as? String ?? "1234567", ((c.weekday ?? 1) + 5) % 7 + 1, c.hour ?? 0) }
    static func veut(_ neuf: Bool, _ rare0: Int, _ prox: Int, _ cat: String, _ fort: Bool, _ ouvert: Bool, _ nu: Bool, _ rare: Int, _ km: Double, _ cats: String) -> Int {
        if fort && rare >= 5 { return 2 }; if !ouvert { return 0 }
        if cat.count < 5 && !cats.contains(where: { cat.contains($0) }) { return 0 }
        if neuf && nu { return 2 }
        if rare0 > 0 && rare >= rare0 || prox > 0 && km <= Double(prox) { return rare >= 5 ? 2 : 1 }
        return 0
    }
    static func minuit() -> Int64 { Int64(Calendar.current.startOfDay(for: Calendar.current.date(byAdding: .day, value: 1, to: Date())!).timeIntervalSince1970 * 1000) }
    static func muet() -> Bool { Reserve.l("muet") > maintenant() }
    static func jour() -> Int { Calendar.current.component(.year, from: Date()) * 1000 + (Calendar.current.ordinality(of: .day, in: .year, for: Date()) ?? 0) }
    private static func faits() -> Int { Reserve.i("nj") == jour() ? Reserve.i("nc") : 0 }
    static func place(_ n: Fiche, _ rare: Int) -> Bool { let m = ent(n, "max", 0); return m == 0 || rare >= 5 || faits() < m }
    static func compte() { let k = faits(); Reserve.met("nj", jour()); Reserve.met("nc", k + 1); Reserve.met("lastAlert", maintenant()) }
    static func avion(_ cfg: Fiche, _ type: String, _ nu: Bool, _ km: Double) -> Bool {
        let n = de(cfg); if !vrai(n["on"]) || muet() { return false }; let rare = Noms.rare(type)
        let v = veut(vrai(n["neuf"], true), ent(n, "rare", 0), ent(n, "prox", 0), n["cat"] as? String ?? "LMHAG", vrai(n["fort"]), ouvert(n), nu, rare, km, Noms.cats(type))
        if v == 0 || !place(n, rare) { return false }
        return v == 2 || maintenant() - Reserve.l("lastAlert") >= Int64(ent(n, "gap", 0)) * 60000
    }
    static func objet(_ cfg: Fiche, _ id: String, _ nu: Bool, _ km: Double) -> Bool {
        let n = de(cfg), e = ent(n, "esp", 1); return vrai(n["on"]) && !muet() && ouvert(n) && place(n, 0) && (e >= 1 && nu || e >= 2 && id == "sat:25544" || e == 3 && km <= 7)
    }
    static func active(_ cfg: Fiche) -> Bool { let n = de(cfg); return vrai(n["on"]) && !muet() && (ouvert(n) || vrai(n["fort"])) }
    static func note(_ nom: String, _ nu: Bool, _ rare: Int) {
        let j = Reserve.i("bj") == jour(); Reserve.met("bj", jour()); Reserve.met("bn", (j ? Reserve.i("bn") : 0) + 1); Reserve.met("bu", (j ? Reserve.i("bu") : 0) + (nu ? 1 : 0))
        if !j || rare > Reserve.i("br") { Reserve.met("br", rare); Reserve.met("bt", nom) }
    }
    static func bilan(_ cfg: Fiche) {
        let n = de(cfg), h = ent(n, "bilan", 0); if !vrai(n["on"]) || h == 0 || Calendar.current.component(.hour, from: Date()) != h || Reserve.i("bd") == jour() || Reserve.i("bj") != jour() { return }
        Reserve.met("bd", jour()); let k = Reserve.i("bn"), u = Reserve.i("bu"), r = Reserve.i("br"), top = Reserve.s("bt")
        var s = u == 0 ? Lang.t("Aucune nouveauté.") : u == 1 ? Lang.t("1 nouveauté.") : Lang.f("{0} nouveautés.", u)
        if r > 1 && !top.isEmpty { s += " " + Lang.t("Le plus rare :") + " " + top + ", " + Lang.t(Noms.NIV[r]).lowercased() + "." }
        Avis.envoie(id: "bilan", titre: Lang.f(k > 1 ? "{0} passages aujourd'hui" : "{0} passage aujourd'hui", k), texte: s)
    }
}

/// Le bon média pour le bon appareil : la légende est comparée à tous les modèles, le nôtre doit être le meilleur. Même règle que app/media.js et Media.java, motifs dans motifs.txt.
enum Media {
    struct Motif { let x: NSRegularExpression; let f: [String] }
    static let vagues: Set<String> = ["ULAC", "GLID", "GLIM", "BALL", "SHIP", "GYRO", "PARA", "DRON", "ZZZZ"]
    static let D: [String: Motif] = {
        var o: [String: Motif] = [:]
        for l in Fichiers.texte("motifs.txt").split(separator: "\n") {
            let c = l.split(separator: "\t", omittingEmptySubsequences: false).map(String.init)
            if c.count > 2, let x = try? NSRegularExpression(pattern: c[1]) { o[c[0]] = Motif(x: x, f: c[2].split(separator: " ").map(String.init)) }
        }
        return o
    }()
    static func legende(_ u: String) -> String {
        guard let r = u.range(of: "planespotters\\.net/photo/[0-9]+/[^?#]+", options: .regularExpression), let n = u[r].split(separator: "/").last else { return "" }
        return n.lowercased().replacingOccurrences(of: "[^a-z0-9]+", with: "-", options: .regularExpression)
    }
    /// Accord entre une légende et un modèle : un chiffre reconnu compte triple, le bon constructeur l'emporte.
    static func note(_ s: String, _ t: Motif?) -> Int {
        guard let t = t else { return 0 }
        let z = s as NSString; var n = 0, mot = false
        for m in t.x.matches(in: s, range: NSRange(location: 0, length: z.length)) {
            let w = z.substring(with: m.range).replacingOccurrences(of: "-", with: ""); if w.isEmpty { continue }
            let chiffre = w.contains { $0.isNumber }, lettre = w.contains { $0.isLetter }
            n += w.count * (chiffre ? 3 : 1); if lettre && w.count > 2 { mot = true }
        }
        if n == 0 { return 0 }
        let e = "-" + s + "-"; if t.f.contains(where: { e.contains("-" + $0 + "-") }) { return n + 100 }
        return mot ? n : 0
    }
    static func photo(_ u: String, _ type: String) -> Bool {
        if type.isEmpty { return true }
        var s = legende(u); if s.isEmpty { return false }
        if vagues.contains(type) { return true }
        s = s.replacingOccurrences(of: "^n[0-9][a-z0-9]*-", with: "", options: .regularExpression)
        let n = note(s, D[type]); if n == 0 { return false }
        return !D.contains { !vagues.contains($0.key) && note(s, $0.value) > n }
    }
}
