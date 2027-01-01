import Foundation
import UserNotifications

// Watches the sky with the screen off or the app in the background. iOS lets an app work in the background only if it follows the position: that is what the location code does.
// Same rules as Watch.java: change both.
final class SkyWatch {
    static let hereNow = SkyWatch()
    static var visible = true
    static func wantedKey() -> Bool { let c = Storage.cfg(); return ["alerts", "issAlerts", "collect"].contains { AlertRules.trueOne(c[$0]) } }
    private var job: Task<Void, Never>?, sum: Task<Void, Never>?
    private var errorCount = 0, suite = 30000.0
    private var seenSet: [String: Int64] = [:], earlierObs: [String: Planner.Obs] = [:]
    private var ry: Rhythm?, earlierAt: Int64 = 0, passedAt: Int64 = 0, searchedAt: Int64 = 0, ognAt: Int64 = 0, soundAt: Int64 = 0
    private var announced: [String: Bool] = [:], announcedAt: Int64 = 0

    // Starts, stops or restarts at once, according to the settings.
    func granted() {
        Place.hereNow.backdrop(SkyWatch.wantedKey())
        if !SkyWatch.wantedKey() { job?.cancel(); sum?.cancel(); job = nil; return }
        if job == nil { job = Task.detached(priority: .utility) { [self] in await loopTask() } } else { sum?.cancel() }
    }
    // A position received in the background: if iOS let the time of the reading go by, do it now.
    private var hourOf = Date.distantFuture
    func wakeTick() { if Date() > hourOf.addingTimeInterval(5) { sum?.cancel() } }
    private func loopTask() async {
        while !Task.isCancelled {
            let t0 = Date(), cfg = Storage.cfg(); var pause = 300000.0
            spaceObjects(cfg); AlertRules.summary(cfg)
            if AlertRules.trueOne(cfg["alerts"]) || AlertRules.trueOne(cfg["collect"]) {
                do { try await aircraftList(cfg); errorCount = 0; pause = suite } catch { errorCount += 1; NSLog("Zenith releve %@", "\(error)"); pause = min(120000, 30000 * Double(errorCount)) }
            }
            RunLog.activity(nowMs(), Int64(Date().timeIntervalSince(t0) * 1000))
            Walkthrough.note("watch", "reading, next in \(Int(pause / 1000)) s, visible \(SkyWatch.visible), followed \(earlierObs.count), seen \(seenSet.count)")
            let s = Task { _ = try? await Task.sleep(nanoseconds: UInt64(pause * 1_000_000)) }; sum = s; hourOf = Date().addingTimeInterval(pause / 1000); await s.value; hourOf = .distantFuture
        }
    }

    // Space objects computed by the interface: notified 5 minutes before, once each.
    private func spaceObjects(_ cfg: Record) {
        let now = nowMs()
        for p in cfg["passes"] as? [Record] ?? [] {
            guard p["name"] != nil, let t = nb(p["t"]).map({ Int64($0) }), t - now < 330000, t - now > -60000, t > Storage.l("issLast") else { continue }
            Storage.store("issLast", t); let id = txt(p["id"])
            if !AlertRules.object(cfg, id, AlertRules.trueOne(p["nu"]), nb(p["d"]) ?? 0) { continue }
            AlertRules.tally(); let m = max(0, Int((Double(t - now) / 60000).rounded()))
            Notices.send(id: "espace", targetOf: id, titleOf: txt(p["name"]) + " " + (m > 0 ? Lang.f("passes in {0} min", m) : Lang.t("is passing now")), body: txt(p["text"]))
        }
    }

    // MARK: aircraft services, by order of preference (same list as in main/services.js)
    static let U = ["https://opendata.adsb.fi/api/v3/lat/%.2f/lon/%.2f/dist/60", "https://api.flyitalyadsb.com/v2/lat/%.2f/lon/%.2f/dist/111", "https://api.adsb.lol/v2/point/%.2f/%.2f/60", "", "https://avioadsb.org/v1/point/%.2f/%.2f/60"]
    private var src = 0, srcAt: Int64 = 0, thinAt: Int64 = 0, ctrlAt: Int64 = 0, emptyAt: Int64 = 0, turnIndex = 0
    static func withoutSpeed(_ a: Record) -> Bool { (nb(a["gs"]) ?? 0) == 0 && (nb(a["track"]) ?? nb(a["true_heading"]) ?? 0) == 0 }
    static func onGround(_ a: Record) -> Bool { a["alt_baro"] as? String == "ground" }
    static func flying(_ L: [Record]) -> Int { L.filter { $0["lat"] != nil && !onGround($0) }.count }
    static func isThin(_ L: [Record]) -> Bool { let V = L.filter { $0["lat"] != nil && !onGround($0) }; return V.count > 1 && V.filter { withoutSpeed($0) || txt($0["t"]).isEmpty && $0["os"] == nil }.count * 2 > V.count }
    static func fusion(_ A: [Record], _ B: [Record]) -> [Record] {
        var m: [String: Record] = [:]; for b in B { m[txt(b["hex"])] = b }
        return A.map { a0 in var a = a0; guard let b = m[txt(a["hex"])] else { return a }
            for k in ["t", "flight", "r"] where txt(a[k]).trimmingCharacters(in: .whitespaces).isEmpty && !txt(b[k]).trimmingCharacters(in: .whitespaces).isEmpty { a[k] = b[k] }
            if withoutSpeed(a) && !withoutSpeed(b) { a["gs"] = nb(b["gs"]) ?? 0; a["track"] = nb(b["track"]) ?? 0 }; return a }
    }
    static func union(_ A: [Record], _ B: [Record]) -> [Record] { var h = Set(A.map { txt($0["hex"]) }), R = A; for b in B where b["lat"] != nil && (nb(b["seen_pos"]) ?? 0) <= 45 && h.insert(txt(b["hex"])).inserted { R.append(b) }; return R }
    static func boundingBox(_ lat: Double, _ lon: Double, _ km: Double, _ f: String) -> String { let a = km / 111, o = a / cos(lat * .pi / 180); return pf(f, lat - a, lon - o, lat + a, lon + o) }
    static func queryService(_ i: Int, _ lat: Double, _ lon: Double, _ km: Double) async throws -> [Record] {
        var u = i == 3 ? boundingBox(lat, lon, km, "https://opensky-network.org/api/states/all?lamin=%.2f&lomin=%.2f&lamax=%.2f&lomax=%.2f") : pf(U[i], lat, lon)
        if km > Planner.ZONE { u = u.replacingOccurrences(of: "/60$", with: "/\(Int((km / 1.852).rounded(.up)))", options: .regularExpression).replacingOccurrences(of: "/111$", with: "/\(Int(km))", options: .regularExpression) }
        let r = visible ? Api.recent(u, 25000) : nil, age = r.map { Double(nowMs() - $0.1) / 1000 } ?? 0
        let d: Data; if let x = r { d = x.0 } else { d = try await Api.get(u) }
        guard let o = parseJSON(d) as? Record else { throw Refusal("reading") }
        if i == 3 { if o["states"] == nil { throw Refusal("reading") }; return opensky(o["states"] as? [[Any]] ?? [], Date().timeIntervalSince1970) }
        guard let L = (o["ac"] ?? o["aircraft"]) as? [Record] else { throw Refusal("reading") }
        return age > 1 ? L.map { var a = $0; a["seen_pos"] = (nb(a["seen_pos"]) ?? 0) + age; return a } : L
    }
    static func opensky(_ S: [[Any]], _ now: Double) -> [Record] {
        S.compactMap { s in guard s.count > 13, let la = nb(s[6]), let lo = nb(s[5]) else { return nil }
            let h = nb(s[13]), b = nb(s[7]); var a: Record = ["hex": txt(s[0]), "lat": la, "lon": lo, "os": 1, "seen_pos": nb(s[3]).map { max(0, now - $0) } ?? 60]; if let n = s[1] as? String { a["flight"] = n }
            if (s[8] as? NSNumber)?.boolValue == true { a["alt_baro"] = "ground" } else { guard let z = b ?? h else { return nil }; a["alt_baro"] = z / 0.3048; if let h = h { a["alt_geom"] = h / 0.3048 } }
            if let v = nb(s[9]) { a["gs"] = v * 1.943844 }; if let c = nb(s[10]) { a["track"] = c }; if let z = nb(s[11]) { a["baro_rate"] = z * 196.85 }; return a }
    }
    // Open Glider Network: gliders, balloons and small aircraft.
    static func ogn(_ x: String) -> [Record] {
        search("<m a=\"([^\"]*)\"", x).compactMap { m in let f = m[1].components(separatedBy: ","); guard f.count >= 14, let g = Int(f[10]), let v = Double(f[8]), let age = Double(f[6]), let la = Double(f[0]), let lo = Double(f[1]), let al = Double(f[4]), let c = Double(f[7]), let z = Double(f[9]) else { return nil }
            let ball = g == 11 || g == 12, id = f[12].lowercased(), hex = paste("[0-9a-f]{6}", id), engine = [2, 3, 5, 8, 9].contains(g) && paste("[A-Z0-9]{1,2}-[A-Z0-9]{3,5}", f[3]) && hex
            if g != 1 && !ball && !engine || !ball && v < 30 || age > 60 { return nil }
            return ["hex": hex ? id : "ogn" + f[13], "lat": la, "lon": lo, "t": g == 1 ? "GLID" : g == 11 ? "BALL" : g == 12 ? "SHIP" : "", "r": f[3].contains("-") ? f[3] : "", "alt_geom": al / 0.3048, "track": c, "gs": v / 1.852, "baro_rate": z * 196.85, "seen_pos": age, "os": 1] }
    }
    // SondeHub: weather and amateur balloons, position brought to now.
    static func weatherBalloons(_ j: Record, _ now: Int64, _ amateur: Bool) -> [Record] {
        let F = DateFormatter(); F.locale = Locale(identifier: "en_US_POSIX"); F.timeZone = TimeZone(identifier: "UTC"); F.dateFormat = "yyyy-MM-dd'T'HH:mm:ss"
        return j.compactMap { k, x in guard var v = x as? Record else { return nil }; if v["lat"] == nil { guard let z = v.keys.max(), let w = v[z] as? Record else { return nil }; v = w }
            guard let d = F.date(from: String(txt(v["datetime"]).prefix(19))), let la = nb(v["lat"]), let lo = nb(v["lon"]), let al = nb(v["alt"]) else { return nil }
            var g = Double(now) / 1000 - d.timeIntervalSince1970; if g < -120 || g > 900 { return nil }; g = max(0, g)
            let vv = nb(v["vel_v"]) ?? 0, vh = nb(v["vel_h"]) ?? 0, cap = nb(v["heading"]) ?? 0, c = cap * .pi / 180; if al + vv * g < 300 || abs(vv) < 1 && al < 2500 { return nil }
            let T = txt(v["type"]).uppercased(), t = amateur ? "HAMB" : T.contains("RS41") ? "RS41" : T.contains("M10") ? "MM10" : T.contains("M20") ? "MM20" : T.contains("DFM") ? "GDFM" : T.contains("IMET") ? "IMET" : "SOND"
            return ["hex": "so-" + k, "lat": la + vh * g * cos(c) / 111195, "lon": lo + vh * g * sin(c) / (111195 * cos(la * .pi / 180)), "t": t, "r": k, "alt_geom": (al + vv * g) / 0.3048, "gs": vh * 1.943844, "track": cap, "baro_rate": vv * 196.85, "seen_pos": 0, "os": 1] }
    }
    private func balloons(_ lat: Double, _ lon: Double, _ now: Int64) async -> [Record] {
        if now < soundAt { return [] }; soundAt = now + 1800000; var L: [Record] = []
        for h in 0..<2 { if h > 0 { try? await Task.sleep(nanoseconds: 1_600_000_000) }
            if let d = try? await Api.get(pf("https://api.v2.sondehub.org/%@?lat=%.2f&lon=%.2f&distance=150000&last=900", h == 0 ? "sondes" : "amateur", lat, lon)), let j = parseJSON(d) as? Record { L = SkyWatch.union(L, SkyWatch.weatherBalloons(j, now, h > 0)) } }
        if !L.isEmpty { soundAt = now + 280000 }; return L
    }
    // An empty list is believed only if confirmed, an empty record neither; every 20 minutes another service completes the reading.
    private func readSky(_ lat: Double, _ lon: Double, _ km: Double) async throws -> [Record] {
        let now = nowMs(); if now - srcAt > 1800000 { src = BestService.at(lat, lon, SkyWatch.U.count) }
        let everything = now - thinAt > 600000, ctrl = now - ctrlAt > 1200000, n = SkyWatch.U.count, i0 = src; var better: [Record]?, valid: [Record]?, err: Error?, emptyCount = 0, d = 0
        if ctrl { d = turnIndex % (n - 1); turnIndex += 1 }
        for k in 0..<n {
            let i = k == 0 ? i0 : (i0 + 1 + (k - 1 + d) % (n - 1)) % n, L: [Record]
            do { L = try await SkyWatch.queryService(i, lat, lon, km) } catch { if err == nil || (error as? Http)?.code != Quota.REFUSED { err = error }; if better != nil && !everything { break }; continue }
            let v = SkyWatch.flying(L)
            if v == 0 { emptyCount += 1; if valid != nil || emptyCount > 2 || now - emptyAt < 900000 { break }; continue }
            if SkyWatch.isThin(L) { better = better.map { SkyWatch.fusion($0, L) } ?? L; if valid != nil || !everything { break }; continue }
            guard let b = valid else { valid = L; if src != i { src = i; srcAt = now }; if !ctrl || emptyCount > 0 { break }; ctrlAt = now; continue }
            if Double(v) > Double(SkyWatch.flying(b)) * 1.3 + 2 { src = i; srcAt = now; valid = SkyWatch.union(L, b); BestService.remember(lat, lon, i) } else { if i == 0 && v >= SkyWatch.flying(b) { BestService.remember(lat, lon, 0) }; valid = SkyWatch.union(b, L) }
            break
        }
        if let b = valid { thinAt = 0; return b }; if let m = better { thinAt = now; return m }
        if emptyCount > 0 { if emptyCount > 1 { emptyAt = now }; return [] }
        throw err ?? Refusal("reading")
    }
    private func searchEverywhere(_ lat: Double, _ lon: Double, _ km: Double) async throws -> [Record] {
        var T: [Record]?, m = -1, err: Error = Refusal("fouille")
        for i in 0..<SkyWatch.U.count { do { let L = try await SkyWatch.queryService(i, lat, lon, km), v = SkyWatch.flying(L); if v > m + 1 { m = v; src = i; srcAt = nowMs() }
            if let t = T { T = SkyWatch.isThin(t) || SkyWatch.isThin(L) ? SkyWatch.union(SkyWatch.fusion(t, L), L) : SkyWatch.union(t, L) } else { T = L } } catch { err = error } }
        guard let t = T else { throw err }; ctrlAt = nowMs(); return t
    }

    // MARK: what is known of the followed aircraft
    private func learn(_ hex: String, _ a: inout Record) {
        var v = RunLog.su(hex) ?? ["", "", ""]; for (i, k) in ["t", "flight", "r"].enumerated() { let z = txt(a[k]).trimmingCharacters(in: .whitespaces); if !z.isEmpty { v[i] = z } else if !v[i].isEmpty { a[k] = v[i] } }; RunLog.knows(hex, v)
    }
    private func identify(_ hex: String, _ a: inout Record) async -> String {
        if !paste("[0-9a-f]{6}", hex) { return "" }
        for b in 0..<2 {
            guard let d = try? await Api.get((b == 0 ? "https://api.adsbdb.com/v0/aircraft/" : "https://hexdb.io/api/v2/aircraft/") + hex), var o = parseJSON(d) as? Record else { continue }
            if b == 0 { guard let x = (o["response"] as? Record)?["aircraft"] as? Record else { continue }; o = x }
            let t = txt(o[b == 0 ? "icao_type" : "icao_type_code"]).uppercased(); if AircraftNames.type(t).isEmpty { continue }
            a["t"] = t; if txt(a["r"]).isEmpty { a["r"] = txt(o["registration"]) }; return t
        }
        return ""
    }
    private func possible(_ cfg: Record, _ type: String) -> Bool {
        if type.isEmpty { return true }; let t = nowMs(); if t - announcedAt > 600000 { announced = [:]; announcedAt = t }
        if let b = announced[type] { return b }; let b = AlertRules.aircraft(cfg, type, RunLog.newOne(type), 0); announced[type] = b; return b
    }

    private func remember(_ now: Int64) {
        var a: Record = [:]; for (k, o) in earlierObs { let v = RunLog.su(k) ?? ["", "", ""]; a[k] = [o.e, o.n, o.gs, o.tr, o.alt, o.t, o.landed ? 1 : 0, o.la, o.lo, o.blurred ? 1 : 0, 0, o.deja ? 1 : 0, v[0], v[1], v[2]] as [Any] }
        try? Data(json(["t": now, "a": a, "s": seenSet.filter { now - $0.value < 3600000 }] as Record).utf8).write(to: Storage.base.appendingPathComponent("veille.json"), options: .atomic)
    }
    private func recall(_ now: Int64) {
        guard let d = try? Data(contentsOf: Storage.base.appendingPathComponent("veille.json")), let m = parseJSON(d) as? Record, let t = nb(m["t"]).map({ Int64($0) }), t <= now else { return }
        for (k, x) in m["s"] as? Record ?? [:] { if let v = nb(x).map({ Int64($0) }), now - v < 3600000 { seenSet[k] = v } }
        if now - t < 1500000 { for (k, x) in m["a"] as? Record ?? [:] { guard let l = x as? [Any], l.count == 15 else { continue }; let v = (0..<12).map { nb(l[$0]) ?? 0 }
            earlierObs[k] = Planner.Obs(e: v[0], n: v[1], gs: v[2], tr: v[3], alt: v[4], t: v[5], landed: v[6] > 0, la: v[7], lo: v[8], blurred: v[9] > 0, announces: false, deja: v[11] > 0); RunLog.knows(k, [txt(l[12]), txt(l[13]), txt(l[14])]) } }
        earlierAt = t
    }

    private func aircraftList(_ cfg: Record) async throws {
        guard let at = Place.pos() else { suite = 60000; return }
        let (lat, lon) = (at.0, at.1), now = nowMs(), h = Calendar.current.component(.hour, from: Date()), cr = Rhythm.slot(), li = Rhythm.placeName(lat, lon)
        if ry == nil || ry!.placeName != li { ry = Rhythm(li) }
        let cap = ry!.cap(cr, Calendar.current.component(.minute, from: Date())); var radiusKm = Planner.ZONE
        if earlierAt == 0 { recall(now) }; if earlierAt > 0 && now - earlierAt > 400000 { radiusKm = Planner.LARGE }; if passedAt == 0 { passedAt = now }
        let silence = now - max(passedAt, searchedAt) > 2700000; if silence { searchedAt = now }
        var ac = silence ? try await searchEverywhere(lat, lon, radiusKm) : try await readSky(lat, lon, radiusKm); suite = 120000
        if h > 7 && h < 21 && now - ognAt > 170000 { ognAt = now; if let d = try? await Api.get(SkyWatch.boundingBox(lat, lon, 45, "https://live.glidernet.org/lxml.php?a=0&c=%.2f&e=%.2f&b=%.2f&d=%.2f")), let s = String(data: d, encoding: .utf8) { ac = SkyWatch.union(ac, SkyWatch.ogn(s)) } }
        ac = SkyWatch.union(ac, await balloons(lat, lon, now))
        let elapsed = earlierAt > 0 ? Double(now - earlierAt) / 1000 : 0; earlierAt = now; var appeared = 0, zone: [Planner.Obs] = [], la_: Set<String> = []; let announces = AlertRules.trueOne(cfg["alerts"]) && AlertRules.active(cfg) && !SkyWatch.visible
        for a0 in ac {
            var a = a0; guard let la = nb(a["lat"]), let lo = nb(a["lon"]), (nb(a["seen_pos"]) ?? 0) <= 45, !["GND", "TWR", "SERV", "EMER"].contains(txt(a["t"])) else { continue }
            if SkyWatch.withoutSpeed(a) { a["gs"] = nil; a["track"] = nil; a["true_heading"] = nil }
            let landed = SkyWatch.onGround(a), hex = txt(a["hex"]); var p = earlierObs[hex]; learn(hex, &a)
            var type = txt(a["t"]); let flight = txt(a["flight"]).trimmingCharacters(in: .whitespaces), imm = txt(a["r"]); let call = imm.contains("-") && flight.dropFirst(3).first?.isNumber == true && imm.replacingOccurrences(of: "-", with: "") == flight ? imm : flight; var alt = landed ? 0 : (nb(a["alt_geom"]) ?? nb(a["alt_baro"]) ?? 0) * 0.3048
            let en = Planner.toKm(lat, lon, la, lo), vu = Double(now) - 1000 * (nb(a["seen_pos"]) ?? 0)
            if let q = p { let x = Planner.toKm(lat, lon, q.la, q.lo); p!.e = x.0; p!.n = x.1 } // the user may have moved
            let vc = Planner.speedAndTrack(&p, en.0, en.1, vu, nb(a["gs"]) ?? -1, nb(a["track"]) ?? nb(a["true_heading"]) ?? -1); if !vc.2 { a["gs"] = vc.0; a["track"] = vc.1 }
            if !landed, !type.isEmpty, !AircraftNames.possible(type, vc.2 ? 0 : vc.0, alt) { type = ""; a["t"] = nil }
            let recentlySeen = seenSet[hex].map { now - $0 < 3600000 } ?? false
            var o = Planner.Obs(e: en.0, n: en.1, gs: vc.0, tr: vc.1, alt: alt, t: vu, landed: landed, la: la, lo: lo, blurred: vc.2, announces: announces && !landed && possible(cfg, type), deja: recentlySeen)
            defer { earlierObs[hex] = o }
            let sonde = hex.hasPrefix("so-"), d = hypot(en.0, en.1); la_.insert(hex); if landed { if !sonde { zone.append(o) }; continue }
            if d < 60 { RunLog.trace(hex, la, lo, alt, now) }
            var passTime = now, seg = d, highestAlt = alt; let inside = d <= Planner.RADIUS
            if let q = p, o.t > q.t, o.t - q.t < (alt > 5000 && q.alt > 5000 ? 1500000 : 480000) { let c = Planner.nearest(q, o); if c.0 < seg { seg = c.0; if !inside { passTime = Int64(c.1); highestAlt = c.2 } } }
            if p == nil && elapsed > 0 { if alt < 5000 && d < 60 && !sonde { appeared += 1 }; if !vc.2, !inside, let c = Planner.earlier(o, elapsed), c.0 < Planner.RADIUS { seg = c.0; passTime = Int64(c.1); highestAlt = c.2 } }
            if seg > Planner.RADIUS { if !sonde { zone.append(o) }; continue }
            let fwd = inside && !vc.2 ? Planner.closestApproach(o) : seg; seenSet[hex] = now; o.deja = true; passedAt = now; if !sonde { zone.append(o) }
            if recentlySeen { RunLog.closestPass(hex, seg, fwd); continue }
            alt = highestAlt; if type.isEmpty { type = await identify(hex, &a); if !AircraftNames.possible(type, vc.2 ? 0 : vc.0, alt) { type = ""; a["t"] = nil }; learn(hex, &a) }
            let nu = RunLog.newOne(type), km = min(seg, fwd); RunLog.catches(hex, type, call, txt(a["r"]), alt, passTime, km); AlertRules.record(AircraftNames.type(type), nu, AircraftNames.rare(type))
            if SkyWatch.visible || now - passTime > 300000 || !AlertRules.aircraft(cfg, type, nu, km) { continue }
            AlertRules.tally(); await saysAloud(a, type, call, alt, nu, km)
        }
        if seenSet.count > 600 { seenSet = seenSet.filter { now - $0.value <= 3600000 } }
        if elapsed > 300 { for (hex, p0) in earlierObs where !la_.contains(hex) && !p0.landed && !hex.hasPrefix("so-") {
            var p = p0; let q = Planner.toKm(lat, lon, p.la, p.lo); p.e = q.0; p.n = q.1
            guard let c = Planner.after(p, (Double(now) - p.t) / 1000), c.0 <= Planner.RADIUS, !(seenSet[hex].map { now - $0 < 3600000 } ?? false), let v = RunLog.su(hex) else { continue }
            seenSet[hex] = now; p.landed = true; earlierObs[hex] = p; RunLog.catches(hex, v[0], v[1], v[2], c.2, Int64(c.1), c.0) } }
        earlierObs = earlierObs.filter { Double(now) - $0.value.t <= 1500000 }
        RunLog.range(now); remember(now); if elapsed > 0 && elapsed < 480 { ry!.note(cr, elapsed, appeared) }
        suite = 1000 * Planner.nextTime(zone, Planner.RADIUS, Planner.ZONE, cap, src > 1 && src < 5 ? 120 : 90)
    }

    static func gap(_ km: Double) -> String { var m = km * 1000; m = m < 1000 ? (m / 10).rounded() * 10 : (m / 50).rounded() * 50; return m < 150 ? Lang.t("Right above you.") : Lang.f("Passing {0} m from you.", Lang.number(Int(m))) }
    private func saysAloud(_ a: Record, _ code: String, _ call: String, _ alt: Double, _ nu: Bool, _ km: Double) async {
        let hex = txt(a["hex"]), n = AircraftNames.type(code), type = n.isEmpty ? (code.isEmpty ? Lang.t("Unknown aircraft") : code) : n, gs = nb(a["gs"]) ?? 0, ra = AircraftNames.rare(code), carrier = AircraftNames.airlineOf(AircraftNames.sure(code, call)), reg = txt(a["r"])
        let route = await Route.textOf(call, nb(a["lat"]) ?? 0, nb(a["lon"]) ?? 0, nb(a["track"]) ?? 0, gs, alt, (nb(a["baro_rate"]) ?? 0) * 0.3048 / 60)
        var photo: Data?, credit = ""
        if !hex.hasPrefix("so-"), let d = try? await Api.get("https://api.planespotters.net/pub/photos/hex/" + hex), let f = ((parseJSON(d) as? Record)?["photos"] as? [Record])?.first(where: { Media.photo(txt($0["link"]), code) }), let s = (f["thumbnail_large"] as? Record)?["src"] as? String, URL(string: s)?.host?.hasSuffix(".plnspttrs.net") == true {
            photo = try? await Api.oneOf(s); if photo != nil { credit = " Photo © " + txt(f["photographer"]) + ", Planespotters" }
        }
        let qui = carrier.isEmpty ? type : type + ", " + carrier, kmh = Int((gs * 1.852).rounded()); var titleOf = nu ? Lang.t("New!") + " " + qui : qui
        if ra > 2 { titleOf = Lang.t(AircraftNames.LEVELS[ra]) + (Lang.code == "fr" ? " ! " : "! ") + (nu ? Lang.t("New:") + " " + qui : qui) }
        let row = (route.isEmpty ? "" : route + ". ") + Lang.f("At {0} m", Lang.number(Int((alt / 10).rounded() * 10))) + (kmh > 0 ? ", \(kmh) km/h" : "") + (carrier.isEmpty && !reg.isEmpty ? ", " + reg : "") + "."
        Notices.send(id: "p-" + hex, targetOf: "vu:" + hex, titleOf: titleOf, body: SkyWatch.gap(km) + " " + row + credit, below: nu ? Lang.t("Added to your collection") : Lang.t("Above you"), photo: photo, pass: true)
    }
}

// Passes read while the app is closed, followed paths and counters: the part of Store.java the interface reads again at the opening.
enum RunLog {
    private static let lockBox = NSRecursiveLock()
    private static var tracksOf: [String: [[Double]]] = [:], knownOne: [String: [String]] = [:], pauseMs: [Record] = [], lastOne: [String: Int64] = [:], realOne: [String: Double] = [:]
    static func su(_ h: String) -> [String]? { lockBox.withLock { knownOne[h] } }
    static func knows(_ h: String, _ v: [String]) { lockBox.withLock { if knownOne.count > 800 { knownOne = [:] }; knownOne[h] = v } }
    static func knownTypes() -> String { lockBox.withLock { json(knownOne.filter { tracksOf[$0.key] != nil }) } }
    static func traces() -> String { lockBox.withLock { json(tracksOf) } }
    static func trace(_ h: String, _ la: Double, _ lo: Double, _ alt: Double, _ t: Int64) { lockBox.withLock { tracksOf[h, default: []].append([la, lo, alt, Double(t)]); if tracksOf[h]!.count > 150 { tracksOf[h]!.removeFirst() } } }
    private static func taken() -> [Record] { parseJSON(Storage.s("caught", "[]")) as? [Record] ?? [] }
    static func newOne(_ type: String) -> Bool { lockBox.withLock { if type.isEmpty { return false }; let c = parseJSON(Storage.s("col", "{}")) as? Record; let hadBefore = Array(((c?["t"] as? Record) ?? [:]).keys) + (taken() + pauseMs).map { txt($0["type"]) }, n = AircraftNames.type(type); return !hadBefore.contains { $0 == type || !n.isEmpty && AircraftNames.type($0) == n } } }
    static func catches(_ h: String, _ type: String, _ call: String, _ reg: String, _ alt: Double, _ t: Int64, _ d: Double) {
        lockBox.withLock { let p = lastOne[h]; lastOne[h] = t; if let p = p, t - p < 3600000 { return }; pauseMs.append(["id": h, "type": type, "call": call, "reg": reg, "alt": Int(alt.rounded()), "t": t, "d": (d * 100).rounded() / 100]) }
        Walkthrough.note("caught", h + " " + type + " " + call)
    }
    static func closestPass(_ h: String, _ seg: Double, _ fwd: Double) {
        lockBox.withLock { let r = min(realOne[h] ?? seg, seg); realOne[h] = r; let d = (min(r, fwd) * 100).rounded() / 100; var a = taken(); if let i = a.lastIndex(where: { txt($0["id"]) == h }), nb(a[i]["d"]) != d { a[i]["d"] = d; Storage.store("caught", json(a)) } }
    }
    static func range(_ now: Int64) {
        lockBox.withLock {
            tracksOf = tracksOf.filter { Double(now) - ($0.value.last?[3] ?? 0) <= 600000 }
            if !pauseMs.isEmpty { Storage.store("caught", json(Array((taken() + pauseMs).suffix(3000)))); pauseMs = []; if realOne.count > 300 { realOne = [:] }; lastOne = lastOne.filter { now - $0.value <= 7200000 } }
            let l = Storage.l("scan"); if l > 0 && now - l > 900000 { Storage.store("trou", Storage.l("trou") + now - l) }; Storage.store("scan", now)
        }
    }
    static func takeGapMinutes(_ now: Int64) -> Int64 { lockBox.withLock { let l = Storage.l("scan"); var g = Storage.l("trou"); if l > 0 && now - l > 900000 { g += now - l }; Storage.store("scan", now); Storage.store("trou", Int64(0)); return g } }
    static func takePasses() -> String { lockBox.withLock { let s = Storage.s("caught", "[]"); Storage.erase("caught"); return s } }
    static func activity(_ now: Int64, _ ms: Int64) {
        lockBox.withLock { let h = now / 3600000; var o = (parseJSON(Storage.s("actif", "{}")) as? Record ?? [:]).filter { h - (Int64($0.key) ?? 0) < 24 }; let a = o["\(h)"] as? [Any]; o["\(h)"] = [Int(nb(a?.first) ?? 0) + 1, Int(nb(a?.last) ?? 0) + Int(ms)]; Storage.store("actif", json(o)) }
    }
}

/// Notifications.
enum Notices {
    static func prepare() {
        let pause = UNNotificationAction(identifier: "muet", title: Lang.t("Pause until tomorrow"))
        UNUserNotificationCenter.current().setNotificationCategories([UNNotificationCategory(identifier: "passage", actions: [pause], intentIdentifiers: [])])
    }
    /* One message later, or none when at is 0: an aircraft of the Island is back. */
    static func later(at: Double, titleOf: String, body: String) {
        let center = UNUserNotificationCenter.current(), wait = at / 1000 - Date().timeIntervalSince1970
        center.removePendingNotificationRequests(withIdentifiers: ["island"])
        if wait < 1 { return }
        let c = UNMutableNotificationContent(); c.title = titleOf; c.body = body
        center.add(UNNotificationRequest(identifier: "island", content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false)))
    }
    static func send(id: String, targetOf: String = "", titleOf: String, body: String, below: String = "", photo: Data? = nil, pass: Bool = false) {
        let c = UNMutableNotificationContent(); c.title = titleOf; c.body = body; c.subtitle = below; c.userInfo = ["cible": targetOf]; if pass { c.categoryIdentifier = "passage"; c.threadIdentifier = "passages" }
        if nb(AlertRules.de(Storage.cfg())["style"]) != 1 { c.sound = .default }
        if let p = photo { let f = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".jpg"); if (try? p.write(to: f)) != nil, let a = try? UNNotificationAttachment(identifier: "photo", url: f) { c.attachments = [a] } }
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: c, trigger: nil)); Walkthrough.note("notification", titleOf + " | " + body)
    }
}
