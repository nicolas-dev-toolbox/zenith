import Foundation
import UserNotifications

/// Surveille le ciel, écran éteint ou appli en arrière-plan. iOS ne laisse travailler une appli en arrière-plan que si elle suit la position : c'est ce que fait Lieu.
/// Mêmes règles que Watch.java : changer les deux.
final class Veille {
    static let ici = Veille()
    static var visible = true
    static func voulue() -> Bool { let c = Reserve.cfg(); return ["alerts", "issAlerts", "collect"].contains { Annonces.vrai(c[$0]) } }
    private var tache: Task<Void, Never>?, somme: Task<Void, Never>?
    private var erreurs = 0, suite = 30000.0
    private var vus: [String: Int64] = [:], avantO: [String: Plan.Obs] = [:]
    private var ry: Rythme?, avantAt: Int64 = 0, passeAt: Int64 = 0, fouilleAt: Int64 = 0, ognAt: Int64 = 0, sonAt: Int64 = 0
    private var anno: [String: Bool] = [:], annoAt: Int64 = 0

    /// Démarre, arrête ou relance tout de suite, selon les réglages.
    func accorde() {
        Lieu.ici.fond(Veille.voulue())
        if !Veille.voulue() { tache?.cancel(); somme?.cancel(); tache = nil; return }
        if tache == nil { tache = Task.detached(priority: .utility) { [self] in await boucle() } } else { somme?.cancel() }
    }
    /// Une position reçue en arrière-plan : si iOS a laissé passer l'heure du relevé, on le fait maintenant.
    private var heure = Date.distantFuture
    func tic() { if Date() > heure.addingTimeInterval(5) { somme?.cancel() } }
    private func boucle() async {
        while !Task.isCancelled {
            let t0 = Date(), cfg = Reserve.cfg(); var pause = 300000.0
            espace(cfg); Annonces.bilan(cfg)
            if Annonces.vrai(cfg["alerts"]) || Annonces.vrai(cfg["collect"]) {
                do { try await avions(cfg); erreurs = 0; pause = suite } catch { erreurs += 1; NSLog("Zenith releve %@", "\(error)"); pause = min(120000, 30000 * Double(erreurs)) }
            }
            Journal.actif(maintenant(), Int64(Date().timeIntervalSince(t0) * 1000))
            Essai.note("veille", "relevé, prochain dans \(Int(pause / 1000)) s, visible \(Veille.visible), suivis \(avantO.count), vus \(vus.count)")
            let s = Task { _ = try? await Task.sleep(nanoseconds: UInt64(pause * 1_000_000)) }; somme = s; heure = Date().addingTimeInterval(pause / 1000); await s.value; heure = .distantFuture
        }
    }

    /// Objets spatiaux calculés par l'interface : prévenus 5 minutes avant, une fois chacun.
    private func espace(_ cfg: Fiche) {
        let now = maintenant()
        for p in cfg["passes"] as? [Fiche] ?? [] {
            guard p["name"] != nil, let t = nb(p["t"]).map({ Int64($0) }), t - now < 330000, t - now > -60000, t > Reserve.l("issLast") else { continue }
            Reserve.met("issLast", t); let id = txt(p["id"])
            if !Annonces.objet(cfg, id, Annonces.vrai(p["nu"]), nb(p["d"]) ?? 0) { continue }
            Annonces.compte(); let m = max(0, Int((Double(t - now) / 60000).rounded()))
            Avis.envoie(id: "espace", cible: id, titre: txt(p["name"]) + " " + (m > 0 ? Lang.f("passe dans {0} min", m) : Lang.t("passe maintenant")), texte: txt(p["text"]))
        }
    }

    // MARK: services d'avions, dans l'ordre de préférence (RADAR dans app.js)
    static let U = ["https://opendata.adsb.fi/api/v3/lat/%.2f/lon/%.2f/dist/60", "https://api.flyitalyadsb.com/v2/lat/%.2f/lon/%.2f/dist/111", "https://api.adsb.lol/v2/point/%.2f/%.2f/60", "", "https://avioadsb.org/v1/point/%.2f/%.2f/60"]
    private var src = 0, srcAt: Int64 = 0, maigreAt: Int64 = 0, ctrlAt: Int64 = 0, videAt: Int64 = 0, tour = 0
    static func sansAllure(_ a: Fiche) -> Bool { (nb(a["gs"]) ?? 0) == 0 && (nb(a["track"]) ?? nb(a["true_heading"]) ?? 0) == 0 }
    static func auSol(_ a: Fiche) -> Bool { a["alt_baro"] as? String == "ground" }
    static func enVol(_ L: [Fiche]) -> Int { L.filter { $0["lat"] != nil && !auSol($0) }.count }
    static func maigre(_ L: [Fiche]) -> Bool { let V = L.filter { $0["lat"] != nil && !auSol($0) }; return V.count > 1 && V.filter { sansAllure($0) || txt($0["t"]).isEmpty && $0["os"] == nil }.count * 2 > V.count }
    static func fusion(_ A: [Fiche], _ B: [Fiche]) -> [Fiche] {
        var m: [String: Fiche] = [:]; for b in B { m[txt(b["hex"])] = b }
        return A.map { a0 in var a = a0; guard let b = m[txt(a["hex"])] else { return a }
            for k in ["t", "flight", "r"] where txt(a[k]).trimmingCharacters(in: .whitespaces).isEmpty && !txt(b[k]).trimmingCharacters(in: .whitespaces).isEmpty { a[k] = b[k] }
            if sansAllure(a) && !sansAllure(b) { a["gs"] = nb(b["gs"]) ?? 0; a["track"] = nb(b["track"]) ?? 0 }; return a }
    }
    static func union(_ A: [Fiche], _ B: [Fiche]) -> [Fiche] { var h = Set(A.map { txt($0["hex"]) }), R = A; for b in B where b["lat"] != nil && (nb(b["seen_pos"]) ?? 0) <= 45 && h.insert(txt(b["hex"])).inserted { R.append(b) }; return R }
    static func boite(_ lat: Double, _ lon: Double, _ km: Double, _ f: String) -> String { let a = km / 111, o = a / cos(lat * .pi / 180); return pf(f, lat - a, lon - o, lat + a, lon + o) }
    static func demande(_ i: Int, _ lat: Double, _ lon: Double, _ km: Double) async throws -> [Fiche] {
        var u = i == 3 ? boite(lat, lon, km, "https://opensky-network.org/api/states/all?lamin=%.2f&lomin=%.2f&lamax=%.2f&lomax=%.2f") : pf(U[i], lat, lon)
        if km > Plan.ZONE { u = u.replacingOccurrences(of: "/60$", with: "/\(Int((km / 1.852).rounded(.up)))", options: .regularExpression).replacingOccurrences(of: "/111$", with: "/\(Int(km))", options: .regularExpression) }
        let r = visible ? Api.recent(u, 25000) : nil, age = r.map { Double(maintenant() - $0.1) / 1000 } ?? 0
        let d: Data; if let x = r { d = x.0 } else { d = try await Api.get(u) }
        guard let o = lisJSON(d) as? Fiche else { throw Refus("relevé") }
        if i == 3 { if o["states"] == nil { throw Refus("relevé") }; return opensky(o["states"] as? [[Any]] ?? [], Date().timeIntervalSince1970) }
        guard let L = (o["ac"] ?? o["aircraft"]) as? [Fiche] else { throw Refus("relevé") }
        return age > 1 ? L.map { var a = $0; a["seen_pos"] = (nb(a["seen_pos"]) ?? 0) + age; return a } : L
    }
    static func opensky(_ S: [[Any]], _ now: Double) -> [Fiche] {
        S.compactMap { s in guard s.count > 13, let la = nb(s[6]), let lo = nb(s[5]) else { return nil }
            let h = nb(s[13]), b = nb(s[7]); var a: Fiche = ["hex": txt(s[0]), "lat": la, "lon": lo, "os": 1, "seen_pos": nb(s[3]).map { max(0, now - $0) } ?? 60]; if let n = s[1] as? String { a["flight"] = n }
            if (s[8] as? NSNumber)?.boolValue == true { a["alt_baro"] = "ground" } else { guard let z = b ?? h else { return nil }; a["alt_baro"] = z / 0.3048; if let h = h { a["alt_geom"] = h / 0.3048 } }
            if let v = nb(s[9]) { a["gs"] = v * 1.943844 }; if let c = nb(s[10]) { a["track"] = c }; if let z = nb(s[11]) { a["baro_rate"] = z * 196.85 }; return a }
    }
    /// Open Glider Network : planeurs, ballons et petits avions.
    static func ogn(_ x: String) -> [Fiche] {
        cherche("<m a=\"([^\"]*)\"", x).compactMap { m in let f = m[1].components(separatedBy: ","); guard f.count >= 14, let g = Int(f[10]), let v = Double(f[8]), let age = Double(f[6]), let la = Double(f[0]), let lo = Double(f[1]), let al = Double(f[4]), let c = Double(f[7]), let z = Double(f[9]) else { return nil }
            let ball = g == 11 || g == 12, id = f[12].lowercased(), hex = colle("[0-9a-f]{6}", id), moteur = [2, 3, 5, 8, 9].contains(g) && colle("[A-Z0-9]{1,2}-[A-Z0-9]{3,5}", f[3]) && hex
            if g != 1 && !ball && !moteur || !ball && v < 30 || age > 60 { return nil }
            return ["hex": hex ? id : "ogn" + f[13], "lat": la, "lon": lo, "t": g == 1 ? "GLID" : g == 11 ? "BALL" : g == 12 ? "SHIP" : "", "r": f[3].contains("-") ? f[3] : "", "alt_geom": al / 0.3048, "track": c, "gs": v / 1.852, "baro_rate": z * 196.85, "seen_pos": age, "os": 1] }
    }
    /// SondeHub : ballons-sondes et ballons amateurs, position ramenée à maintenant.
    static func sondes(_ j: Fiche, _ now: Int64, _ ham: Bool) -> [Fiche] {
        let F = DateFormatter(); F.locale = Locale(identifier: "en_US_POSIX"); F.timeZone = TimeZone(identifier: "UTC"); F.dateFormat = "yyyy-MM-dd'T'HH:mm:ss"
        return j.compactMap { k, x in guard var v = x as? Fiche else { return nil }; if v["lat"] == nil { guard let z = v.keys.max(), let w = v[z] as? Fiche else { return nil }; v = w }
            guard let d = F.date(from: String(txt(v["datetime"]).prefix(19))), let la = nb(v["lat"]), let lo = nb(v["lon"]), let al = nb(v["alt"]) else { return nil }
            var g = Double(now) / 1000 - d.timeIntervalSince1970; if g < -120 || g > 900 { return nil }; g = max(0, g)
            let vv = nb(v["vel_v"]) ?? 0, vh = nb(v["vel_h"]) ?? 0, cap = nb(v["heading"]) ?? 0, c = cap * .pi / 180; if al + vv * g < 300 || abs(vv) < 1 && al < 2500 { return nil }
            let T = txt(v["type"]).uppercased(), t = ham ? "HAMB" : T.contains("RS41") ? "RS41" : T.contains("M10") ? "MM10" : T.contains("M20") ? "MM20" : T.contains("DFM") ? "GDFM" : T.contains("IMET") ? "IMET" : "SOND"
            return ["hex": "so-" + k, "lat": la + vh * g * cos(c) / 111195, "lon": lo + vh * g * sin(c) / (111195 * cos(la * .pi / 180)), "t": t, "r": k, "alt_geom": (al + vv * g) / 0.3048, "gs": vh * 1.943844, "track": cap, "baro_rate": vv * 196.85, "seen_pos": 0, "os": 1] }
    }
    private func ballons(_ lat: Double, _ lon: Double, _ now: Int64) async -> [Fiche] {
        if now < sonAt { return [] }; sonAt = now + 1800000; var L: [Fiche] = []
        for h in 0..<2 { if h > 0 { try? await Task.sleep(nanoseconds: 1_600_000_000) }
            if let d = try? await Api.get(pf("https://api.v2.sondehub.org/%@?lat=%.2f&lon=%.2f&distance=150000&last=900", h == 0 ? "sondes" : "amateur", lat, lon)), let j = lisJSON(d) as? Fiche { L = Veille.union(L, Veille.sondes(j, now, h > 0)) } }
        if !L.isEmpty { sonAt = now + 280000 }; return L
    }
    /// Une liste vide n'est crue que confirmée, une fiche vide non plus ; toutes les 20 minutes, un autre service complète le relevé.
    private func releve(_ lat: Double, _ lon: Double, _ km: Double) async throws -> [Fiche] {
        let now = maintenant(); if src > 0 && now - srcAt > 1800000 { src = 0 }
        let tout = now - maigreAt > 600000, ctrl = now - ctrlAt > 1200000, n = Veille.U.count, i0 = src; var mieux: [Fiche]?, bon: [Fiche]?, err: Error?, vides = 0, d = 0
        if ctrl { d = tour % (n - 1); tour += 1 }
        for k in 0..<n {
            let i = k == 0 ? i0 : (i0 + 1 + (k - 1 + d) % (n - 1)) % n, L: [Fiche]
            do { L = try await Veille.demande(i, lat, lon, km) } catch { if err == nil || (error as? Http)?.code != Quota.NON { err = error }; if mieux != nil && !tout { break }; continue }
            let v = Veille.enVol(L)
            if v == 0 { vides += 1; if bon != nil || vides > 2 || now - videAt < 900000 { break }; continue }
            if Veille.maigre(L) { mieux = mieux.map { Veille.fusion($0, L) } ?? L; if bon != nil || !tout { break }; continue }
            guard let b = bon else { bon = L; if src != i { src = i; srcAt = now }; if !ctrl || vides > 0 { break }; ctrlAt = now; continue }
            if Double(v) > Double(Veille.enVol(b)) * 1.3 + 2 { src = i; srcAt = now; bon = Veille.union(L, b) } else { bon = Veille.union(b, L) }
            break
        }
        if let b = bon { maigreAt = 0; return b }; if let m = mieux { maigreAt = now; return m }
        if vides > 0 { if vides > 1 { videAt = now }; return [] }
        throw err ?? Refus("relevé")
    }
    private func fouille(_ lat: Double, _ lon: Double, _ km: Double) async throws -> [Fiche] {
        var T: [Fiche]?, m = -1, err: Error = Refus("fouille")
        for i in 0..<Veille.U.count { do { let L = try await Veille.demande(i, lat, lon, km), v = Veille.enVol(L); if v > m + 1 { m = v; src = i; srcAt = maintenant() }
            if let t = T { T = Veille.maigre(t) || Veille.maigre(L) ? Veille.union(Veille.fusion(t, L), L) : Veille.union(t, L) } else { T = L } } catch { err = error } }
        guard let t = T else { throw err }; ctrlAt = maintenant(); return t
    }

    // MARK: ce qu'on sait des appareils suivis
    private func savoir(_ hex: String, _ a: inout Fiche) {
        var v = Journal.su(hex) ?? ["", "", ""]; for (i, k) in ["t", "flight", "r"].enumerated() { let z = txt(a[k]).trimmingCharacters(in: .whitespaces); if !z.isEmpty { v[i] = z } else if !v[i].isEmpty { a[k] = v[i] } }; Journal.sait(hex, v)
    }
    private func identifie(_ hex: String, _ a: inout Fiche) async -> String {
        if !colle("[0-9a-f]{6}", hex) { return "" }
        for b in 0..<2 {
            guard let d = try? await Api.get((b == 0 ? "https://api.adsbdb.com/v0/aircraft/" : "https://hexdb.io/api/v2/aircraft/") + hex), var o = lisJSON(d) as? Fiche else { continue }
            if b == 0 { guard let x = (o["response"] as? Fiche)?["aircraft"] as? Fiche else { continue }; o = x }
            let t = txt(o[b == 0 ? "icao_type" : "icao_type_code"]).uppercased(); if Noms.type(t).isEmpty { continue }
            a["t"] = t; if txt(a["r"]).isEmpty { a["r"] = txt(o["registration"]) }; return t
        }
        return ""
    }
    private func possible(_ cfg: Fiche, _ type: String) -> Bool {
        if type.isEmpty { return true }; let t = maintenant(); if t - annoAt > 600000 { anno = [:]; annoAt = t }
        if let b = anno[type] { return b }; let b = Annonces.avion(cfg, type, Journal.nouveau(type), 0); anno[type] = b; return b
    }

    private func retiens(_ now: Int64) {
        var a: Fiche = [:]; for (k, o) in avantO { let v = Journal.su(k) ?? ["", "", ""]; a[k] = [o.e, o.n, o.gs, o.tr, o.alt, o.t, o.sol ? 1 : 0, o.la, o.lo, o.flou ? 1 : 0, 0, o.deja ? 1 : 0, v[0], v[1], v[2]] as [Any] }
        try? Data(json(["t": now, "a": a, "s": vus.filter { now - $0.value < 3600000 }] as Fiche).utf8).write(to: Reserve.base.appendingPathComponent("veille.json"), options: .atomic)
    }
    private func rappelle(_ now: Int64) {
        guard let d = try? Data(contentsOf: Reserve.base.appendingPathComponent("veille.json")), let m = lisJSON(d) as? Fiche, let t = nb(m["t"]).map({ Int64($0) }), t <= now else { return }
        for (k, x) in m["s"] as? Fiche ?? [:] { if let v = nb(x).map({ Int64($0) }), now - v < 3600000 { vus[k] = v } }
        if now - t < 1500000 { for (k, x) in m["a"] as? Fiche ?? [:] { guard let l = x as? [Any], l.count == 15 else { continue }; let v = (0..<12).map { nb(l[$0]) ?? 0 }
            avantO[k] = Plan.Obs(e: v[0], n: v[1], gs: v[2], tr: v[3], alt: v[4], t: v[5], sol: v[6] > 0, la: v[7], lo: v[8], flou: v[9] > 0, annonce: false, deja: v[11] > 0); Journal.sait(k, [txt(l[12]), txt(l[13]), txt(l[14])]) } }
        avantAt = t
    }

    private func avions(_ cfg: Fiche) async throws {
        guard let at = Lieu.pos() else { suite = 60000; return }
        let (lat, lon) = (at.0, at.1), now = maintenant(), h = Calendar.current.component(.hour, from: Date()), cr = Rythme.creneau(), li = Rythme.lieu(lat, lon)
        if ry == nil || ry!.lieu != li { ry = Rythme(li) }
        let cap = ry!.cap(cr, Calendar.current.component(.minute, from: Date())); var rayon = Plan.ZONE
        if avantAt == 0 { rappelle(now) }; if avantAt > 0 && now - avantAt > 400000 { rayon = Plan.LARGE }; if passeAt == 0 { passeAt = now }
        let silence = now - max(passeAt, fouilleAt) > 2700000; if silence { fouilleAt = now }
        var ac = silence ? try await fouille(lat, lon, rayon) : try await releve(lat, lon, rayon); suite = 120000
        if h > 7 && h < 21 && now - ognAt > 170000 { ognAt = now; if let d = try? await Api.get(Veille.boite(lat, lon, 45, "https://live.glidernet.org/lxml.php?a=0&c=%.2f&e=%.2f&b=%.2f&d=%.2f")), let s = String(data: d, encoding: .utf8) { ac = Veille.union(ac, Veille.ogn(s)) } }
        ac = Veille.union(ac, await ballons(lat, lon, now))
        let depuis = avantAt > 0 ? Double(now - avantAt) / 1000 : 0; avantAt = now; var apparus = 0, zone: [Plan.Obs] = [], la_: Set<String> = []; let annonce = Annonces.vrai(cfg["alerts"]) && Annonces.active(cfg) && !Veille.visible
        for a0 in ac {
            var a = a0; guard let la = nb(a["lat"]), let lo = nb(a["lon"]), (nb(a["seen_pos"]) ?? 0) <= 45, !["GND", "TWR", "SERV", "EMER"].contains(txt(a["t"])) else { continue }
            if Veille.sansAllure(a) { a["gs"] = nil; a["track"] = nil; a["true_heading"] = nil }
            let sol = Veille.auSol(a), hex = txt(a["hex"]); var p = avantO[hex]; savoir(hex, &a)
            var type = txt(a["t"]); let vol = txt(a["flight"]).trimmingCharacters(in: .whitespaces), imm = txt(a["r"]); let call = imm.contains("-") && vol.dropFirst(3).first?.isNumber == true && imm.replacingOccurrences(of: "-", with: "") == vol ? imm : vol; var alt = sol ? 0 : (nb(a["alt_geom"]) ?? nb(a["alt_baro"]) ?? 0) * 0.3048
            let en = Plan.enKm(lat, lon, la, lo), vu = Double(now) - 1000 * (nb(a["seen_pos"]) ?? 0)
            if let q = p { let x = Plan.enKm(lat, lon, q.la, q.lo); p!.e = x.0; p!.n = x.1 } // l'utilisateur a pu bouger
            let vc = Plan.allure(&p, en.0, en.1, vu, nb(a["gs"]) ?? -1, nb(a["track"]) ?? nb(a["true_heading"]) ?? -1); if !vc.2 { a["gs"] = vc.0; a["track"] = vc.1 }
            if !sol, !type.isEmpty, !Noms.possible(type, vc.2 ? 0 : vc.0, alt) { type = ""; a["t"] = nil }
            let recentVu = vus[hex].map { now - $0 < 3600000 } ?? false
            var o = Plan.Obs(e: en.0, n: en.1, gs: vc.0, tr: vc.1, alt: alt, t: vu, sol: sol, la: la, lo: lo, flou: vc.2, annonce: annonce && !sol && possible(cfg, type), deja: recentVu)
            defer { avantO[hex] = o }
            let sonde = hex.hasPrefix("so-"), d = hypot(en.0, en.1); la_.insert(hex); if sol { if !sonde { zone.append(o) }; continue }
            if d < 60 { Journal.trace(hex, la, lo, alt, now) }
            var quand = now, seg = d, haut = alt; let dans = d <= Plan.RAYON
            if let q = p, o.t > q.t, o.t - q.t < (alt > 5000 && q.alt > 5000 ? 1500000 : 480000) { let c = Plan.proche(q, o); if c.0 < seg { seg = c.0; if !dans { quand = Int64(c.1); haut = c.2 } } }
            if p == nil && depuis > 0 { if alt < 5000 && d < 60 && !sonde { apparus += 1 }; if !vc.2, !dans, let c = Plan.avant(o, depuis), c.0 < Plan.RAYON { seg = c.0; quand = Int64(c.1); haut = c.2 } }
            if seg > Plan.RAYON { if !sonde { zone.append(o) }; continue }
            let fwd = dans && !vc.2 ? Plan.cpa(o) : seg; vus[hex] = now; o.deja = true; passeAt = now; if !sonde { zone.append(o) }
            if recentVu { Journal.plusPres(hex, seg, fwd); continue }
            alt = haut; if type.isEmpty { type = await identifie(hex, &a); if !Noms.possible(type, vc.2 ? 0 : vc.0, alt) { type = ""; a["t"] = nil }; savoir(hex, &a) }
            let nu = Journal.nouveau(type), km = min(seg, fwd); Journal.capte(hex, type, call, txt(a["r"]), alt, quand, km); Annonces.note(Noms.type(type), nu, Noms.rare(type))
            if Veille.visible || now - quand > 300000 || !Annonces.avion(cfg, type, nu, km) { continue }
            Annonces.compte(); await dit(a, type, call, alt, nu, km)
        }
        if vus.count > 600 { vus = vus.filter { now - $0.value <= 3600000 } }
        if depuis > 300 { for (hex, p0) in avantO where !la_.contains(hex) && !p0.sol && !hex.hasPrefix("so-") {
            var p = p0; let q = Plan.enKm(lat, lon, p.la, p.lo); p.e = q.0; p.n = q.1
            guard let c = Plan.apres(p, (Double(now) - p.t) / 1000), c.0 <= Plan.RAYON, !(vus[hex].map { now - $0 < 3600000 } ?? false), let v = Journal.su(hex) else { continue }
            vus[hex] = now; p.sol = true; avantO[hex] = p; Journal.capte(hex, v[0], v[1], v[2], c.2, Int64(c.1), c.0) } }
        avantO = avantO.filter { Double(now) - $0.value.t <= 1500000 }
        Journal.range(now); retiens(now); if depuis > 0 && depuis < 480 { ry!.note(cr, depuis, apparus) }
        suite = 1000 * Plan.prochain(zone, Plan.RAYON, Plan.ZONE, cap, src > 1 && src < 5 ? 120 : 90)
    }

    static func ecart(_ km: Double) -> String { var m = km * 1000; m = m < 1000 ? (m / 10).rounded() * 10 : (m / 50).rounded() * 50; return m < 150 ? Lang.t("Pile au-dessus de toi.") : Lang.f("Passe {0} m à côté de toi.", Lang.nombre(Int(m))) }
    private func dit(_ a: Fiche, _ code: String, _ call: String, _ alt: Double, _ nu: Bool, _ km: Double) async {
        let hex = txt(a["hex"]), n = Noms.type(code), type = n.isEmpty ? (code.isEmpty ? Lang.t("Appareil inconnu") : code) : n, gs = nb(a["gs"]) ?? 0, ra = Noms.rare(code), cie = Noms.compagnie(Noms.sure(code, call)), reg = txt(a["r"])
        let route = await Route.texte(call, nb(a["lat"]) ?? 0, nb(a["lon"]) ?? 0, nb(a["track"]) ?? 0, gs, alt, (nb(a["baro_rate"]) ?? 0) * 0.3048 / 60)
        var photo: Data?, credit = ""
        if !hex.hasPrefix("so-"), let d = try? await Api.get("https://api.planespotters.net/pub/photos/hex/" + hex), let f = ((lisJSON(d) as? Fiche)?["photos"] as? [Fiche])?.first(where: { Media.photo(txt($0["link"]), code) }), let s = (f["thumbnail_large"] as? Fiche)?["src"] as? String, URL(string: s)?.host?.hasSuffix(".plnspttrs.net") == true {
            photo = try? await Api.une(s); if photo != nil { credit = " Photo © " + txt(f["photographer"]) + ", Planespotters" }
        }
        let qui = cie.isEmpty ? type : type + ", " + cie, kmh = Int((gs * 1.852).rounded()); var titre = nu ? Lang.t("Nouveau !") + " " + qui : qui
        if ra > 2 { titre = Lang.t(Noms.NIV[ra]) + (Lang.code == "fr" ? " ! " : "! ") + (nu ? Lang.t("Nouveau :") + " " + qui : qui) }
        let ligne = (route.isEmpty ? "" : route + ". ") + Lang.f("À {0} m", Lang.nombre(Int((alt / 10).rounded() * 10))) + (kmh > 0 ? ", \(kmh) km/h" : "") + (cie.isEmpty && !reg.isEmpty ? ", " + reg : "") + "."
        Avis.envoie(id: "p-" + hex, cible: "vu:" + hex, titre: titre, texte: Veille.ecart(km) + " " + ligne + credit, sous: nu ? Lang.t("Ajouté à ta collection") : Lang.t("Au-dessus de toi"), photo: photo, passage: true)
    }
}

/// Passages relevés appli fermée, trajectoires suivies et compteurs : la partie de Store.java que l'interface relit à l'ouverture.
enum Journal {
    private static let verrou = NSRecursiveLock()
    private static var pistes: [String: [[Double]]] = [:], connu: [String: [String]] = [:], attente: [Fiche] = [], dernier: [String: Int64] = [:], reel: [String: Double] = [:]
    static func su(_ h: String) -> [String]? { verrou.withLock { connu[h] } }
    static func sait(_ h: String, _ v: [String]) { verrou.withLock { if connu.count > 800 { connu = [:] }; connu[h] = v } }
    static func connus() -> String { verrou.withLock { json(connu.filter { pistes[$0.key] != nil }) } }
    static func traces() -> String { verrou.withLock { json(pistes) } }
    static func trace(_ h: String, _ la: Double, _ lo: Double, _ alt: Double, _ t: Int64) { verrou.withLock { pistes[h, default: []].append([la, lo, alt, Double(t)]); if pistes[h]!.count > 150 { pistes[h]!.removeFirst() } } }
    private static func pris() -> [Fiche] { lisJSON(Reserve.s("caught", "[]")) as? [Fiche] ?? [] }
    static func nouveau(_ type: String) -> Bool { verrou.withLock { if type.isEmpty { return false }; let c = lisJSON(Reserve.s("col", "{}")) as? Fiche; let eus = Array(((c?["t"] as? Fiche) ?? [:]).keys) + (pris() + attente).map { txt($0["type"]) }, n = Noms.type(type); return !eus.contains { $0 == type || !n.isEmpty && Noms.type($0) == n } } }
    static func capte(_ h: String, _ type: String, _ call: String, _ reg: String, _ alt: Double, _ t: Int64, _ d: Double) {
        verrou.withLock { let p = dernier[h]; dernier[h] = t; if let p = p, t - p < 3600000 { return }; attente.append(["id": h, "type": type, "call": call, "reg": reg, "alt": Int(alt.rounded()), "t": t, "d": (d * 100).rounded() / 100]) }
        Essai.note("capté", h + " " + type + " " + call)
    }
    static func plusPres(_ h: String, _ seg: Double, _ fwd: Double) {
        verrou.withLock { let r = min(reel[h] ?? seg, seg); reel[h] = r; let d = (min(r, fwd) * 100).rounded() / 100; var a = pris(); if let i = a.lastIndex(where: { txt($0["id"]) == h }), nb(a[i]["d"]) != d { a[i]["d"] = d; Reserve.met("caught", json(a)) } }
    }
    static func range(_ now: Int64) {
        verrou.withLock {
            pistes = pistes.filter { Double(now) - ($0.value.last?[3] ?? 0) <= 600000 }
            if !attente.isEmpty { Reserve.met("caught", json(Array((pris() + attente).suffix(3000)))); attente = []; if reel.count > 300 { reel = [:] }; dernier = dernier.filter { now - $0.value <= 7200000 } }
            let l = Reserve.l("scan"); if l > 0 && now - l > 900000 { Reserve.met("trou", Reserve.l("trou") + now - l) }; Reserve.met("scan", now)
        }
    }
    static func prendsTrou(_ now: Int64) -> Int64 { verrou.withLock { let l = Reserve.l("scan"); var g = Reserve.l("trou"); if l > 0 && now - l > 900000 { g += now - l }; Reserve.met("scan", now); Reserve.met("trou", Int64(0)); return g } }
    static func prendsPassages() -> String { verrou.withLock { let s = Reserve.s("caught", "[]"); Reserve.enleve("caught"); return s } }
    static func actif(_ now: Int64, _ ms: Int64) {
        verrou.withLock { let h = now / 3600000; var o = (lisJSON(Reserve.s("actif", "{}")) as? Fiche ?? [:]).filter { h - (Int64($0.key) ?? 0) < 24 }; let a = o["\(h)"] as? [Any]; o["\(h)"] = [Int(nb(a?.first) ?? 0) + 1, Int(nb(a?.last) ?? 0) + Int(ms)]; Reserve.met("actif", json(o)) }
    }
}

/// Notifications.
enum Avis {
    static func prepare() {
        let pause = UNNotificationAction(identifier: "muet", title: Lang.t("Pause jusqu'à demain"))
        UNUserNotificationCenter.current().setNotificationCategories([UNNotificationCategory(identifier: "passage", actions: [pause], intentIdentifiers: [])])
    }
    static func envoie(id: String, cible: String = "", titre: String, texte: String, sous: String = "", photo: Data? = nil, passage: Bool = false) {
        let c = UNMutableNotificationContent(); c.title = titre; c.body = texte; c.subtitle = sous; c.userInfo = ["cible": cible]; if passage { c.categoryIdentifier = "passage"; c.threadIdentifier = "passages" }
        if nb(Annonces.de(Reserve.cfg())["style"]) != 1 { c.sound = .default }
        if let p = photo { let f = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".jpg"); if (try? p.write(to: f)) != nil, let a = try? UNNotificationAttachment(identifier: "photo", url: f) { c.attachments = [a] } }
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: c, trigger: nil)); Essai.note("notification", titre + " | " + texte)
    }
}
