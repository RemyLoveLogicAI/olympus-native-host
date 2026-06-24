// PAI Cockpit Sidebar Integration
import SwiftUI

struct PAIWidget: View {
    @State private var status: String = "Checking..."

    /// Name of the health-check helper this widget shells out to.
    private static let healthCheckTool = "wsh-suno-health"

    var body: some View {
        VStack {
            Text("PAI Orchestration Theater")
            Text("Suno API Status: \(status)")
                .onAppear(perform: runHealthCheck)
        }
    }

    /// Resolves and runs the health-check helper, reporting the outcome via `status`.
    private func runHealthCheck() {
        guard let executableURL = Self.resolveExecutable(Self.healthCheckTool) else {
            status = "Unavailable (\(Self.healthCheckTool) not found)"
            return
        }

        let task = Process()
        task.executableURL = executableURL

        do {
            try task.run()
            task.waitUntilExit()
            status = task.terminationStatus == 0
                ? "Healthy"
                : "Unhealthy (exit \(task.terminationStatus))"
        } catch {
            status = "Error: \(error.localizedDescription)"
        }
    }

    /// Locates `name` without hard-coding a user-specific path.
    ///
    /// Resolution order:
    ///   1. An explicit override via the `WSH_SUNO_HEALTH` environment variable.
    ///   2. Common per-user install locations (`~/.local/bin`, `~/bin`).
    ///   3. Each directory listed in `PATH`.
    ///
    /// Returns the first existing, executable match, or `nil` if none is found.
    private static func resolveExecutable(_ name: String) -> URL? {
        let fileManager = FileManager.default
        let environment = ProcessInfo.processInfo.environment

        func isRunnable(_ path: String) -> Bool {
            var isDirectory: ObjCBool = false
            return fileManager.fileExists(atPath: path, isDirectory: &isDirectory)
                && !isDirectory.boolValue
                && fileManager.isExecutableFile(atPath: path)
        }

        // 1. Explicit override.
        if let override = environment["WSH_SUNO_HEALTH"], isRunnable(override) {
            return URL(fileURLWithPath: override)
        }

        // 2. Per-user install locations.
        let home = fileManager.homeDirectoryForCurrentUser
        let userCandidates = [
            home.appendingPathComponent(".local/bin").appendingPathComponent(name),
            home.appendingPathComponent("bin").appendingPathComponent(name),
        ]
        for candidate in userCandidates where isRunnable(candidate.path) {
            return candidate
        }

        // 3. Anything on PATH.
        if let pathVariable = environment["PATH"] {
            for directory in pathVariable.split(separator: ":") {
                let candidate = URL(fileURLWithPath: String(directory))
                    .appendingPathComponent(name)
                if isRunnable(candidate.path) {
                    return candidate
                }
            }
        }

        return nil
    }
}
