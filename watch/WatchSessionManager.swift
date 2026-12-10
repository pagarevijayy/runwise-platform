import Foundation
import SwiftUI
import WatchConnectivity

struct WatchStep: Identifiable, Codable {
    var id: String { label + String(durationSeconds) }
    let label: String
    let durationSeconds: Int
}

final class WatchSessionManager: NSObject, ObservableObject, WCSessionDelegate {
    @Published var activeWorkoutTitle = "First Steps"
    @Published var statusLabel = "Week 1 · 20 min"
    @Published var steps: [WatchStep] = [
        WatchStep(label: "Warm-up Walk", durationSeconds: 300),
        WatchStep(label: "Easy Run", durationSeconds: 120),
        WatchStep(label: "Walk", durationSeconds: 120),
        WatchStep(label: "Easy Run", durationSeconds: 120),
        WatchStep(label: "Walk", durationSeconds: 120),
        WatchStep(label: "Easy Run", durationSeconds: 120),
        WatchStep(label: "Cooldown Walk", durationSeconds: 300),
    ]

    override init() {
        super.init()
        if WCSession.isSupported() {
            let session = WCSession.default
            session.delegate = self
            session.activate()
        }
    }

    func sendWorkoutCompleted() {
        guard WCSession.default.isReachable else { return }
        WCSession.default.sendMessage(["event": "workout_completed"], replyHandler: nil, errorHandler: nil)
    }

    func session(
        _ session: WCSession,
        activationDidCompleteWith activationState: WCSessionActivationState,
        error: Error?
    ) {}

    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        DispatchQueue.main.async {
            if let title = applicationContext["title"] as? String {
                self.activeWorkoutTitle = title
            }
            if let status = applicationContext["statusLabel"] as? String {
                self.statusLabel = status
            }
            if let rawSteps = applicationContext["steps"] as? [[String: Any]] {
                self.steps = rawSteps.compactMap { item in
                    guard let label = item["label"] as? String,
                          let duration = item["durationSeconds"] as? Int else { return nil }
                    return WatchStep(label: label, durationSeconds: duration)
                }
            }
        }
    }
}

extension Color {
    init(hex: String) {
        let scanner = Scanner(string: hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted))
        var rgb: UInt64 = 0
        scanner.scanHexInt64(&rgb)
        self.init(
            red: Double((rgb >> 16) & 0xFF) / 255.0,
            green: Double((rgb >> 8) & 0xFF) / 255.0,
            blue: Double(rgb & 0xFF) / 255.0
        )
    }
}
