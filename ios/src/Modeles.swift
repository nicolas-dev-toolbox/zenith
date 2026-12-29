import Foundation
import CryptoKit

// 3D models added without reinstalling, read from the public repository (LiveModels.java).
enum Modeles {
    private static let verrou = NSRecursiveLock()
    private static var fichiers: [String: String]?
    private static var enCours = false
    private static var fait = 0, tot = 0, oct = 0
    static let dossier: URL = {
        var u = Reserve.base.appendingPathComponent("live"); try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        var v = URLResourceValues(); v.isExcludedFromBackup = true; try? u.setResourceValues(v); return u
    }()
    static func okChemin(_ p: String) -> Bool { colle("(x3d|espace|vignettes|modeles/[a-z0-9]{3,5}(/tex|/liv)?)/[A-Za-z0-9_.-]{1,60}\\.(glb|webp)", p) && !p.contains("..") }
    static func catalogue() -> String { (try? String(contentsOf: dossier.appendingPathComponent("catalogue.json"), encoding: .utf8)) ?? "" }
    private static func table(_ j: Any?) -> [String: String] { var m: [String: String] = [:]; for (k, v) in (j as? Fiche)?["files"] as? Fiche ?? [:] { m[k] = txt((v as? Fiche)?["sha"]) }; return m }
    static func ouvre(_ p: String) -> Data? {
        verrou.lock(); if fichiers == nil { fichiers = table(lisJSON(catalogue())) }; let s = fichiers?[p]; verrou.unlock()
        return s.flatMap { $0.isEmpty ? nil : try? Data(contentsOf: dossier.appendingPathComponent($0)) }
    }
    static func avance() -> String { verrou.lock(); defer { verrou.unlock() }; return "[\(fait),\(tot),\(oct)]" }
    private static func prend(_ p: String, _ s: String) async throws {
        var i = 0
        while true {
            do {
                let d = try await Api.une(Fichiers.conf("modeles") + p, delai: 40)
                if SHA256.hash(data: d).map({ String(format: "%02x", $0) }).joined() != s { throw Refus("fichier abîmé") }
                try d.write(to: dossier.appendingPathComponent(s), options: .atomic); verrou.withLock { fait += 1 }; return
            } catch let e as Http where e.code < 500 { throw e } catch { if i >= 2 { throw error }; i += 1; try await Task.sleep(nanoseconds: 1_500_000_000 * UInt64(i)) }
        }
    }
    // Everything is downloaded and checked before the new catalogue is activated. Returns "neuf", "ok" or an error.
    static func sync() async -> String {
        let occupe: Bool = verrou.withLock { if enCours { return true }; enCours = true; return false }
        if occupe { return "ok" }
        defer { verrou.withLock { enCours = false; tot = 0 } }
        do {
            let b = try await Api.une(Fichiers.conf("modeles") + "catalogue.json", delai: 40)
            if String(data: b, encoding: .utf8) == catalogue() { return "ok" }
            guard let j = lisJSON(b) as? Fiche, let F = j["files"] as? Fiche else { throw Refus("catalogue") }
            var garde: Set<String> = ["catalogue.json"], manque: [String: String] = [:], o = 0
            for (p, v) in F {
                let s = txt((v as? Fiche)?["sha"]); if !okChemin(p) || !colle("[0-9a-f]{64}", s) { throw Refus("catalogue") }
                garde.insert(s); if !FileManager.default.fileExists(atPath: dossier.appendingPathComponent(s).path), manque.updateValue(p, forKey: s) == nil { o += Int(nb((v as? Fiche)?["n"]) ?? 0) }
            }
            let n = manque.count, oo = o; verrou.withLock { fait = 0; tot = n; oct = oo }
            var L = Array(manque)
            try await withThrowingTaskGroup(of: Void.self) { g in
                for _ in 0..<min(6, L.count) { let m = L.removeLast(); g.addTask { try await prend(m.value, m.key) } }
                while try await g.next() != nil { if !L.isEmpty { let m = L.removeLast(); g.addTask { try await prend(m.value, m.key) } } }
            }
            try b.write(to: dossier.appendingPathComponent("catalogue.json"), options: .atomic); verrou.withLock { fichiers = table(j) }
            for u in (try? FileManager.default.contentsOfDirectory(at: dossier, includingPropertiesForKeys: nil)) ?? [] where !garde.contains(u.lastPathComponent) { try? FileManager.default.removeItem(at: u) }
            return "neuf"
        } catch let e as Http { return "http-\(e.code)" } catch { NSLog("Zenith modeles %@", "\(error)"); return "reseau" }
    }

    // FlightGear models and liveries: in the app if they are there, otherwise downloaded once (pinned version) and kept.
    static let ATLAS = "https://raw.githubusercontent.com/Angel-Informatico/atlaspop-models/a5e5d0cc6366d2e37c8bde62bd38609acaff190c/"
    static func atlas(_ p: String) async throws -> Data {
        guard colle("[a-z0-9]{3,5}/(model\\.glb|(tex|liv)/[A-Za-z0-9 _.+-]{1,60}\\.webp)", p), !p.contains("..") else { throw Refus("modèle") }
        if let d = Fichiers.lit("modeles/" + p) { return d }
        let D = Reserve.base.appendingPathComponent("modeles"), f = D.appendingPathComponent(p.replacingOccurrences(of: "/", with: "_"))
        if let d = try? Data(contentsOf: f), !d.isEmpty { return d }
        let d = try await Api.une(ATLAS + p.replacingOccurrences(of: " ", with: "%20"), delai: 40)
        try? FileManager.default.createDirectory(at: D, withIntermediateDirectories: true); try? d.write(to: f, options: .atomic); return d
    }
}
extension NSRecursiveLock { func withLock<T>(_ f: () throws -> T) rethrows -> T { lock(); defer { unlock() }; return try f() } }
