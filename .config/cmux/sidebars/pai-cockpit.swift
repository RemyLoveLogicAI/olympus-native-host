// PAI Cockpit Sidebar Integration
import SwiftUI

struct PAIWidget: View {
    @State private var status: String = "Checking..."

    var body: some View {
        VStack {
            Text("PAI Orchestration Theater")
            Text("Suno API Status: \(status)")
                .onAppear {
                    // This would call the wsh wrapper
                    let task = Process()
                    task.executableURL = URL(fileURLWithPath: "/Users/lovelogic/.local/bin/wsh-suno-health")
                    try? task.run()
                    status = "Checked"
                }
        }
    }
}
