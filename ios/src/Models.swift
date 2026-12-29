import Foundation
import CryptoKit

// 3D models added without reinstalling, read from the public repository (LiveModels.java).
enum Models3D {
    private static let lockBox = NSRecursiveLock()
    private static var documents: [String: String]?
    private static var running = false
    private static var doneFiles = 0, totalBytes = 0, oct = 0
    static let folder: URL = {
        var u = Storage.base.appendingPathComponent("live"); try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        var v = URLResourceValues(); v.isExcludedFromBackup = true; try? u.setResourceValues(v); return u
    }()
    static func okPath(_ p: String) -> Bool { paste("(x3d|espace|vignettes|modeles/[a-z0-9]{3,5}(/tex|/liv)?)/[A-Za-z0-9_.-]{1,60}\\.(glb|webp)", p) && !p.contains("..") }
    static func catalogue() -> String { (try? String(contentsOf: folder.appendingPathComponent("catalogue.json"), encoding: .utf8)) ?? "" }
    private static func table(_ j: Any?) -> [String: String] { var m: [String: String] = [:]; for (k, v) in (j as? Record)?["files"] as? Record ?? [:] { m[k] = txt((v as? Record)?["sha"]) }; return m }
    static func openTarget(_ p: String) -> Data? {
        lockBox.lock(); if documents == nil { documents = table(parseJSON(catalogue())) }; let s = documents?[p]; lockBox.unlock()
        return s.flatMap { $0.isEmpty ? nil : try? Data(contentsOf: folder.appendingPathComponent($0)) }
    }
    static func progress() -> String { lockBox.lock(); defer { lockBox.unlock() }; return "[\(doneFiles),\(totalBytes),\(oct)]" }
    private static func take(_ p: String, _ s: String) async throws {
        var i = 0
        while true {
            do {
                let d = try await Api.oneOf(AppFiles.conf("modeles") + p, timeout: 40)
                if SHA256.hash(data: d).map({ String(format: "%02x", $0) }).joined() != s { throw Refusal("fichier abîmé") }
                try d.write(to: folder.appendingPathComponent(s), options: .atomic); lockBox.withLock { doneFiles += 1 }; return
            } catch let e as Http where e.code < 500 { throw e } catch { if i >= 2 { throw error }; i += 1; try await Task.sleep(nanoseconds: 1_500_000_000 * UInt64(i)) }
        }
    }
    // Everything is downloaded and checked before the new catalogue is activated. Returns "neuf", "ok" or an error.
    static func sync() async -> String {
        let busy: Bool = lockBox.withLock { if running { return true }; running = true; return false }
        if busy { return "ok" }
        defer { lockBox.withLock { running = false; totalBytes = 0 } }
        do {
            let b = try await Api.oneOf(AppFiles.conf("modeles") + "catalogue.json", timeout: 40)
            if String(data: b, encoding: .utf8) == catalogue() { return "ok" }
            guard let j = parseJSON(b) as? Record, let F = j["files"] as? Record else { throw Refusal("catalogue") }
            var keepIt: Set<String> = ["catalogue.json"], missing: [String: String] = [:], o = 0
            for (p, v) in F {
                let s = txt((v as? Record)?["sha"]); if !okPath(p) || !paste("[0-9a-f]{64}", s) { throw Refusal("catalogue") }
                keepIt.insert(s); if !FileManager.default.fileExists(atPath: folder.appendingPathComponent(s).path), missing.updateValue(p, forKey: s) == nil { o += Int(nb((v as? Record)?["n"]) ?? 0) }
            }
            let n = missing.count, oo = o; lockBox.withLock { doneFiles = 0; totalBytes = n; oct = oo }
            var L = Array(missing)
            try await withThrowingTaskGroup(of: Void.self) { g in
                for _ in 0..<min(6, L.count) { let m = L.removeLast(); g.addTask { try await take(m.value, m.key) } }
                while try await g.next() != nil { if !L.isEmpty { let m = L.removeLast(); g.addTask { try await take(m.value, m.key) } } }
            }
            try b.write(to: folder.appendingPathComponent("catalogue.json"), options: .atomic); lockBox.withLock { documents = table(j) }
            for u in (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? [] where !keepIt.contains(u.lastPathComponent) { try? FileManager.default.removeItem(at: u) }
            return "neuf"
        } catch let e as Http { return "http-\(e.code)" } catch { NSLog("Zenith modeles %@", "\(error)"); return "reseau" }
    }

    // FlightGear models and liveries: in the app if they are there, otherwise downloaded once (pinned version) and kept.
    static let ATLAS = "https://raw.githubusercontent.com/Angel-Informatico/atlaspop-models/a5e5d0cc6366d2e37c8bde62bd38609acaff190c/"
    static func atlas(_ p: String) async throws -> Data {
        guard paste("[a-z0-9]{3,5}/(model\\.glb|(tex|liv)/[A-Za-z0-9 _.+-]{1,60}\\.webp)", p), !p.contains("..") else { throw Refusal("modèle") }
        if let d = AppFiles.readValue("modeles/" + p) { return d }
        let D = Storage.base.appendingPathComponent("modeles"), f = D.appendingPathComponent(p.replacingOccurrences(of: "/", with: "_"))
        if let d = try? Data(contentsOf: f), !d.isEmpty { return d }
        let d = try await Api.oneOf(ATLAS + p.replacingOccurrences(of: " ", with: "%20"), timeout: 40)
        try? FileManager.default.createDirectory(at: D, withIntermediateDirectories: true); try? d.write(to: f, options: .atomic); return d
    }
}
extension NSRecursiveLock { func withLock<T>(_ f: () throws -> T) rethrows -> T { lock(); defer { unlock() }; return try f() } }
