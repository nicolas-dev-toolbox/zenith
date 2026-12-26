import Foundation
import CoreLocation
import CoreMotion

/// Position : précise appli ouverte, économe en arrière-plan. C'est elle qui permet à la veille de continuer.
final class Lieu: NSObject, CLLocationManagerDelegate {
    static let ici = Lieu()
    private let g = CLLocationManager()
    private var voulu = false, demande = false, dernier: CLLocation?
    var page: ((String) -> Void)?
    override init() { super.init(); g.delegate = self; g.activityType = .other; g.pausesLocationUpdatesAutomatically = false; g.showsBackgroundLocationIndicator = true }
    static func pos() -> (Double, Double, Double)? { guard let a = Double(Reserve.s("lat")), let b = Double(Reserve.s("lon")) else { return nil }; return (a, b, Double(Reserve.s("alt", "50")) ?? 50) }
    static func texte(_ p: (Double, Double, Double)?, _ acc: Double) -> String { p.map { pf("{\"lat\":%.6f,\"lon\":%.6f,\"alt\":%.1f,\"acc\":%.0f}", $0.0, $0.1, $0.2, acc) } ?? "null" }
    var droit: Bool { g.authorizationStatus == .authorizedAlways || g.authorizationStatus == .authorizedWhenInUse }
    var toujours: Bool { g.authorizationStatus == .authorizedAlways }
    func suis() { demande = true; if g.authorizationStatus == .notDetermined { g.requestWhenInUseAuthorization() } else if droit { regle() } else { page?("window.__loc(null,'denied')") } }
    func demandeToujours() -> Bool { if g.authorizationStatus == .authorizedWhenInUse && !Reserve.b("toujoursVu") { Reserve.met("toujoursVu", true); g.requestAlwaysAuthorization(); return true }; return false }
    func fond(_ v: Bool) { DispatchQueue.main.async { self.voulu = v; self.regle() } }
    func regle() {
        guard droit else { return }
        if Veille.visible {
            g.desiredAccuracy = kCLLocationAccuracyNearestTenMeters; g.distanceFilter = voulu ? kCLDistanceFilterNone : 5; g.allowsBackgroundLocationUpdates = voulu; g.startUpdatingLocation()
        } else if voulu {
            /* depuis iOS 16.4, moins précis que 100 m ou avec un filtre de distance, l'appli est mise en sommeil */
            g.desiredAccuracy = kCLLocationAccuracyHundredMeters; g.distanceFilter = kCLDistanceFilterNone; g.allowsBackgroundLocationUpdates = true; g.startUpdatingLocation()
        } else { g.stopUpdatingLocation() }
        /* si iOS ferme l'appli faute de mémoire, il la relance au prochain déplacement */
        if voulu && toujours { g.startMonitoringSignificantLocationChanges() } else { g.stopMonitoringSignificantLocationChanges() }
    }
    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        if m.authorizationStatus == .notDetermined { return }
        if droit { if demande { regle(); Avis.demande { self.page?("window.__resume&&window.__resume(true)") } } } else if demande { page?("window.__loc(null,'denied')") }
        page?("window.__resume&&window.__resume(true)")
    }
    func locationManager(_ m: CLLocationManager, didUpdateLocations L: [CLLocation]) {
        if !Veille.visible { Veille.ici.tic() }
        guard let l = L.last, l.horizontalAccuracy >= 0, l.horizontalAccuracy < 5000 else { return }
        if let d = dernier, l.horizontalAccuracy > d.horizontalAccuracy * 2 + 20, l.timestamp.timeIntervalSince(d.timestamp) < 30 { return }
        dernier = l; let alt = l.verticalAccuracy > 0 ? l.altitude : 50
        Reserve.met("lat", "\(l.coordinate.latitude)"); Reserve.met("lon", "\(l.coordinate.longitude)"); Reserve.met("alt", "\(alt)")
        if Veille.visible { page?("window.__loc(" + Lieu.texte((l.coordinate.latitude, l.coordinate.longitude, alt), l.horizontalAccuracy) + ")") }
    }
    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) { if (e as? CLError)?.code == .denied { page?("window.__loc(null,'\(droit ? "off" : "denied")')") } }
}

/// Orientation du téléphone, donnée comme sur Android : matrice appareil -> monde (Est, Nord, Haut).
final class Sens {
    private let m = CMMotionManager(); private(set) var vrai = false; private var versAppareil = true
    var envoie: ((String) -> Void)?
    func ecoute(_ on: Bool) {
        m.stopDeviceMotionUpdates(); envoie?(""); if !on { return }
        guard m.isDeviceMotionAvailable else { return }
        let R = CMMotionManager.availableAttitudeReferenceFrames(); vrai = R.contains(.xTrueNorthZVertical) && Lieu.ici.droit
        m.deviceMotionUpdateInterval = 1.0 / 60; m.showsDeviceMovementDisplay = true
        m.startDeviceMotionUpdates(using: vrai ? .xTrueNorthZVertical : R.contains(.xMagneticNorthZVertical) ? .xMagneticNorthZVertical : .xArbitraryZVertical, to: .main) { [weak self] d, _ in
            guard let self = self, let d = d else { return }; let r = d.attitude.rotationMatrix, q = d.gravity
            /* le sens de la matrice se vérifie avec la pesanteur, toujours dirigée vers le bas */
            let a = abs(r.m13 + q.x) + abs(r.m23 + q.y) + abs(r.m33 + q.z), b = abs(r.m31 + q.x) + abs(r.m32 + q.y) + abs(r.m33 + q.z); if abs(a - b) > 0.2 { self.versAppareil = a < b }
            let n = self.versAppareil ? [r.m11, r.m21, r.m31] : [r.m11, r.m12, r.m13], o = self.versAppareil ? [r.m12, r.m22, r.m32] : [r.m21, r.m22, r.m23], h = self.versAppareil ? [r.m13, r.m23, r.m33] : [r.m31, r.m32, r.m33]
            let p = d.magneticField.accuracy, k = p == .high ? 3 : p == .medium ? 2 : p == .low ? 1 : 0
            self.envoie?((o.map { -$0 } + n + h).map { pf("%.5f", $0) }.joined(separator: ",") + ",\(k)")
        }
    }
}
