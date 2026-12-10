import SwiftUI
import WatchKit

struct WatchWorkoutView: View {
    @EnvironmentObject var sessionManager: WatchSessionManager
    @State private var stepIndex = 0
    @State private var secondsRemaining = 300
    @State private var isPaused = false
    @State private var isCompleted = false

    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    private var currentStep: WatchStep {
        sessionManager.steps[safe: stepIndex] ?? WatchStep(label: "Easy Run", durationSeconds: 120)
    }

    private var nextStep: WatchStep? {
        sessionManager.steps[safe: stepIndex + 1]
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(isCompleted ? "Done" : "Workout")
                .font(.caption2)
                .foregroundStyle(Color(hex: "66706B"))

            if isCompleted {
                Text("Nice work.")
                    .font(.headline)
                    .foregroundStyle(Color(hex: "2E7D5B"))
                Text("5K progress saved.")
                    .font(.caption)
                    .foregroundStyle(Color(hex: "66706B"))
            } else {
                Text(currentStep.label)
                    .font(.headline)
                    .foregroundStyle(Color(hex: "17221D"))

                Text(formatSeconds(secondsRemaining))
                    .font(.system(size: 32, weight: .bold, design: .rounded))
                    .foregroundStyle(Color(hex: "17221D"))

                if let next = nextStep {
                    Text("Next: \(next.label)")
                        .font(.caption2)
                        .foregroundStyle(Color(hex: "66706B"))
                }

                Spacer()

                Button {
                    isPaused.toggle()
                    WKInterfaceDevice.current().play(.click)
                } label: {
                    Text(isPaused ? "Resume" : "Pause")
                        .font(.subheadline.weight(.semibold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 8)
                        .background(Color(hex: "D9FB41"))
                        .foregroundStyle(Color(hex: "17221D"))
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                }
                .buttonStyle(.plain)
            }
        }
        .padding()
        .background(Color(hex: "FAF8F5"))
        .onAppear {
            secondsRemaining = currentStep.durationSeconds
        }
        .onReceive(timer) { _ in
            guard !isPaused, !isCompleted else { return }
            if secondsRemaining > 1 {
                secondsRemaining -= 1
            } else {
                advanceStep()
            }
        }
    }

    private func advanceStep() {
        let nextIndex = stepIndex + 1
        if nextIndex < sessionManager.steps.count {
            stepIndex = nextIndex
            secondsRemaining = sessionManager.steps[nextIndex].durationSeconds
            WKInterfaceDevice.current().play(.notification)
        } else {
            isCompleted = true
            WKInterfaceDevice.current().play(.success)
            sessionManager.sendWorkoutCompleted()
        }
    }

    private func formatSeconds(_ total: Int) -> String {
        let mins = total / 60
        let secs = total % 60
        return String(format: "%d:%02d", mins, secs)
    }
}

private extension Array {
    subscript(safe index: Int) -> Element? {
        indices.contains(index) ? self[index] : nil
    }
}
