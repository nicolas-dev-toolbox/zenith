import Foundation
import CryptoKit

// 3D models added without reinstalling, read from the public repository (LiveModels.java).
enum Models3D {
    private static let lockBox = NSRecursiveLock()
    private static var documents: [String: String]?
    private static var running = false
    static let folder: URL = {
        var u = Storage.base.appendingPathComponent("live"); try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        var v = URLResourceValues(); v.isExcludedFromBackup = true; try? u.setResourceValues(v); return u
    }()
    static func okPath(_ p: String) -> Bool { paste("(x3d|space|thumbnails|airliners/[a-z0-9]{3,5}(/tex|/liv)?)/[A-Za-z0-9_.-]{1,60}\\.(glb|webp)", p) && !p.contains("..") }
    static func catalogue() -> String { (try? String(contentsOf: folder.appendingPathComponent("catalogue.json"), encoding: .utf8)) ?? "" }
    private static func table(_ j: Any?) -> [String: String] { var m: [String: String] = [:]; for (k, v) in (j as? Record)?["files"] as? Record ?? [:] { m[k] = txt((v as? Record)?["sha"]) }; return m }
    // File of the catalogue: from the phone, or downloaded the first time it is shown, then kept.
    static func openTarget(_ p: String) async -> Data? {
        let sha: String? = lockBox.withLock { if documents == nil { documents = table(parseJSON(catalogue())) }; return documents?[p] }
        guard let s = sha, !s.isEmpty else { return nil }
        if let d = try? Data(contentsOf: folder.appendingPathComponent(s)), !d.isEmpty { return d }
        return try? await take(p, s)
    }
    private static func take(_ p: String, _ s: String) async throws -> Data {
        var again = false
        while true {
            do {
                let d = try await Api.oneOf(AppFiles.conf("models") + p, timeout: 40)
                if SHA256.hash(data: d).map({ String(format: "%02x", $0) }).joined() != s { throw Refusal("damaged file") }
                try d.write(to: folder.appendingPathComponent(s), options: .atomic); return d
            } catch let e as Http where e.code < 500 { throw e } catch { if again { throw error }; again = true; try await Task.sleep(nanoseconds: 700_000_000) }
        }
    }
    // Only the list is downloaded: each file comes when it is shown for the first time. Returns "new", "ok" or an error.
    static func sync() async -> String {
        let busy: Bool = lockBox.withLock { if running { return true }; running = true; return false }
        if busy { return "ok" }
        defer { lockBox.withLock { running = false } }
        do {
            let b = try await Api.oneOf(AppFiles.conf("models") + "catalogue.json", timeout: 40)
            if String(data: b, encoding: .utf8) == catalogue() { return "ok" }
            guard let j = parseJSON(b) as? Record, let F = j["files"] as? Record else { throw Refusal("catalogue") }
            var keepIt: Set<String> = ["catalogue.json"]
            for (p, v) in F {
                let s = txt((v as? Record)?["sha"]); if !okPath(p) || !paste("[0-9a-f]{64}", s) { throw Refusal("catalogue") }
                keepIt.insert(s)
            }
            try b.write(to: folder.appendingPathComponent("catalogue.json"), options: .atomic); lockBox.withLock { documents = table(j) }
            for u in (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? [] where !keepIt.contains(u.lastPathComponent) { try? FileManager.default.removeItem(at: u) }
            return "new"
        } catch let e as Http { return "http-\(e.code)" } catch { NSLog("Zenith models %@", "\(error)"); return "network" }
    }

    // FlightGear models and liveries: downloaded the first time they are shown (pinned version), then kept.
    static let ATLAS = "https://raw.githubusercontent.com/Angel-Informatico/atlaspop-models/a5e5d0cc6366d2e37c8bde62bd38609acaff190c/"
    static func atlas(_ p: String) async throws -> Data {
        guard paste("[a-z0-9]{3,5}/(model\\.glb|(tex|liv)/[A-Za-z0-9 _.+-]{1,60}\\.webp)", p), !p.contains("..") else { throw Refusal("model") }
        let D = Storage.base.appendingPathComponent("models"), f = D.appendingPathComponent(p.replacingOccurrences(of: "/", with: "_"))
        if let d = try? Data(contentsOf: f), !d.isEmpty { return d }
        let d = try await Api.oneOf(ATLAS + p.replacingOccurrences(of: " ", with: "%20"), timeout: 40)
        try? FileManager.default.createDirectory(at: D, withIntermediateDirectories: true); try? d.write(to: f, options: .atomic); return d
    }
}
extension NSRecursiveLock { func withLock<T>(_ f: () throws -> T) rethrows -> T { lock(); defer { unlock() }; return try f() } }
