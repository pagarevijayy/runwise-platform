import SwiftUI

struct WatchHomeView: View {
    @EnvironmentObject var sessionManager: WatchSessionManager
    @State private var showWorkout = false

    var body: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 10) {
                Text("RunWise")
                    .font(.headline)
                    .foregroundStyle(Color(hex: "17221D"))

                Text(sessionManager.activeWorkoutTitle)
                    .font(.subheadline)
                    .fontWeight(.semibold)
                    .foregroundStyle(Color(hex: "17221D"))
                    .lineLimit(2)

                Text(sessionManager.statusLabel)
                    .font(.caption2)
                    .foregroundStyle(Color(hex: "66706B"))

                Spacer()

                Button {
                    showWorkout = true
                } label: {
                    Text("Start")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .background(Color(hex: "D9FB41"))
                        .foregroundStyle(Color(hex: "17221D"))
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                }
                .buttonStyle(.plain)
            }
            .padding()
            .background(Color(hex: "FAF8F5"))
            .navigationDestination(isPresented: $showWorkout) {
                WatchWorkoutView()
            }
        }
    }
}
