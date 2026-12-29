import Foundation
import CoreLocation
import CoreMotion

// Position: precise while the app is open, thrifty in the background. It is what lets the watch go on.
final class Place: NSObject, CLLocationManagerDelegate {
    static let hereNow = Place()
    private let g = CLLocationManager()
    private var wantedOne = false, queryService = false, lastOne: CLLocation?
    var page: ((String) -> Void)?
    override init() { super.init(); g.delegate = self; g.activityType = .other; g.pausesLocationUpdatesAutomatically = false; g.showsBackgroundLocationIndicator = true }
    static func pos() -> (Double, Double, Double)? { guard let a = Double(Storage.s("lat")), let b = Double(Storage.s("lon")) else { return nil }; return (a, b, Double(Storage.s("alt", "50")) ?? 50) }
    static func textOf(_ p: (Double, Double, Double)?, _ accuracyM: Double) -> String { p.map { pf("{\"lat\":%.6f,\"lon\":%.6f,\"alt\":%.1f,\"acc\":%.0f}", $0.0, $0.1, $0.2, accuracyM) } ?? "null" }
    var allowed: Bool { g.authorizationStatus == .authorizedAlways || g.authorizationStatus == .authorizedWhenInUse }
    var always: Bool { g.authorizationStatus == .authorizedAlways }
    func watchPlace() { queryService = true; if g.authorizationStatus == .notDetermined { g.requestWhenInUseAuthorization() } else if allowed { setUp() } else { page?("window.__loc(null,'denied')") } }
    func requestAlways() -> Bool { if g.authorizationStatus == .authorizedWhenInUse && !Storage.b("toujoursVu") { Storage.store("toujoursVu", true); g.requestAlwaysAuthorization(); return true }; return false }
    func backdrop(_ v: Bool) { DispatchQueue.main.async { self.wantedOne = v; self.setUp() } }
    func setUp() {
        guard allowed else { return }
        if SkyWatch.visible {
            g.desiredAccuracy = kCLLocationAccuracyNearestTenMeters; g.distanceFilter = wantedOne ? kCLDistanceFilterNone : 5; g.allowsBackgroundLocationUpdates = wantedOne; g.startUpdatingLocation()
        } else if wantedOne {
            /* Since iOS 16.4, with less than 100 m accuracy or a distance filter, the app is put to sleep. */
            g.desiredAccuracy = kCLLocationAccuracyHundredMeters; g.distanceFilter = kCLDistanceFilterNone; g.allowsBackgroundLocationUpdates = true; g.startUpdatingLocation()
        } else { g.stopUpdatingLocation() }
        /* If iOS closes the app for lack of memory, it restarts it at the next move. */
        if wantedOne && always { g.startMonitoringSignificantLocationChanges() } else { g.stopMonitoringSignificantLocationChanges() }
    }
    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        if m.authorizationStatus == .notDetermined { return }
        if allowed { if queryService { setUp(); Notices.queryService { self.page?("window.__resume&&window.__resume(true)") } } } else if queryService { page?("window.__loc(null,'denied')") }
        page?("window.__resume&&window.__resume(true)")
    }
    func locationManager(_ m: CLLocationManager, didUpdateLocations L: [CLLocation]) {
        if !SkyWatch.visible { SkyWatch.hereNow.wakeTick() }
        guard let l = L.last, l.horizontalAccuracy >= 0, l.horizontalAccuracy < 5000 else { return }
        if let d = lastOne, l.horizontalAccuracy > d.horizontalAccuracy * 2 + 20, l.timestamp.timeIntervalSince(d.timestamp) < 30 { return }
        lastOne = l; let alt = l.verticalAccuracy > 0 ? l.altitude : 50
        Storage.store("lat", "\(l.coordinate.latitude)"); Storage.store("lon", "\(l.coordinate.longitude)"); Storage.store("alt", "\(alt)")
        if SkyWatch.visible { page?("window.__loc(" + Place.textOf((l.coordinate.latitude, l.coordinate.longitude, alt), l.horizontalAccuracy) + ")") }
    }
    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) { if (e as? CLError)?.code == .denied { page?("window.__loc(null,'\(allowed ? "off" : "denied")')") } }
}

// Orientation of the phone, given as on Android: device -> world matrix (East, North, Up).
final class Motion {
    private let m = CMMotionManager(); private(set) var trueOne = false; private var toDevice = true
    var send: ((String) -> Void)?
    func onListen(_ on: Bool) {
        m.stopDeviceMotionUpdates(); send?(""); if !on { return }
        guard m.isDeviceMotionAvailable else { return }
        let R = CMMotionManager.availableAttitudeReferenceFrames(); trueOne = R.contains(.xTrueNorthZVertical) && Place.hereNow.allowed
        m.deviceMotionUpdateInterval = 1.0 / 60; m.showsDeviceMovementDisplay = true
        m.startDeviceMotionUpdates(using: trueOne ? .xTrueNorthZVertical : R.contains(.xMagneticNorthZVertical) ? .xMagneticNorthZVertical : .xArbitraryZVertical, to: .main) { [weak self] d, _ in
            guard let self = self, let d = d else { return }; let r = d.attitude.rotationMatrix, q = d.gravity
            /* The direction of the matrix is checked with gravity, always pointing down. */
            let a = abs(r.m13 + q.x) + abs(r.m23 + q.y) + abs(r.m33 + q.z), b = abs(r.m31 + q.x) + abs(r.m32 + q.y) + abs(r.m33 + q.z); if abs(a - b) > 0.2 { self.toDevice = a < b }
            let n = self.toDevice ? [r.m11, r.m21, r.m31] : [r.m11, r.m12, r.m13], o = self.toDevice ? [r.m12, r.m22, r.m32] : [r.m21, r.m22, r.m23], h = self.toDevice ? [r.m13, r.m23, r.m33] : [r.m31, r.m32, r.m33]
            let p = d.magneticField.accuracy, k = p == .high ? 3 : p == .medium ? 2 : p == .low ? 1 : 0
            self.send?((o.map { -$0 } + n + h).map { pf("%.5f", $0) }.joined(separator: ",") + ",\(k)")
        }
    }
}
