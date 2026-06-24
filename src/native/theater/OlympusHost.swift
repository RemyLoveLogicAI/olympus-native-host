import Cocoa
import MetalKit

/// OlympusHost: Native macOS application delegate for the Spatial Orchestration Theater.
/// Initializes the glassmorphic Metal rendering window and UDS telemetry socket listener.
class OlympusHost: NSObject, NSApplicationDelegate {
    var window: NSWindow!
    var metalView: MTKView!
    var visualEffectView: NSVisualEffectView!
    var rendererBridge: RendererBridge!
    private var udsSocketFd: Int32 = -1
    private let udsPath = "/tmp/olympus_telemetry.sock"

    func applicationDidFinishLaunching(_ notification: Notification) {
        // Configure window with glassmorphic full-bleed style
        let windowSize = NSSize(width: 1440, height: 900)
        window = NSWindow(
            contentRect: NSRect(origin: .zero, size: windowSize),
            styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        window.title = "Olympus Orchestration Theater"
        window.titlebarAppearsTransparent = true
        window.titleVisibility = .hidden
        window.isMovableByWindowBackground = true
        window.center()

        // NSVisualEffectView for native glassmorphism
        visualEffectView = NSVisualEffectView(frame: window.contentView!.bounds)
        visualEffectView.autoresizingMask = [.width, .height]
        visualEffectView.material = .hudWindow
        visualEffectView.state = .active
        visualEffectView.blendingMode = .behindWindow
        window.contentView!.addSubview(visualEffectView)

        // Metal surface layered above vibrancy
        metalView = MTKView(frame: visualEffectView.bounds)
        metalView.autoresizingMask = [.width, .height]
        metalView.clearColor = MTLClearColor(red: 0.05, green: 0.05, blue: 0.10, alpha: 0.2)
        metalView.isPaused = false
        metalView.enableSetNeedsDisplay = false
        visualEffectView.addSubview(metalView)

        // Initialize Metal renderer bridge
        rendererBridge = RendererBridge()
        if let metalLayer = metalView.layer as? CAMetalLayer {
            rendererBridge.bindSurface(layer: metalLayer)
        }

        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        // Initialize UDS socket for agent telemetry stream
        setupTelemetrySocket()
    }

    private func setupTelemetrySocket() {
        unlink(udsPath)
        let fd = socket(AF_UNIX, SOCK_STREAM, 0)
        guard fd >= 0 else {
            print("[OlympusHost] ❌ Failed to create UDS socket")
            return
        }
        self.udsSocketFd = fd

        var addr = sockaddr_un()
        addr.sun_family = sa_family_t(AF_UNIX)

        let pathLen = udsPath.utf8.count
        if pathLen >= 104 {
            print("[OlympusHost] ❌ UDS path too long")
            return
        }

        _ = withUnsafeMutablePointer(to: &addr.sun_path) { sunPathPtr in
            udsPath.withCString { cString in
                memcpy(sunPathPtr, cString, pathLen + 1)
            }
        }

        let addrLen = socklen_t(MemoryLayout<sa_family_t>.size + pathLen + 1)

        let bindResult = withUnsafePointer(to: &addr) { addrPtr in
            addrPtr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sockaddrPtr in
                Darwin.bind(fd, sockaddrPtr, addrLen)
            }
        }

        guard bindResult == 0 else {
            print("[OlympusHost] ❌ Failed to bind UDS socket")
            return
        }

        guard listen(fd, 5) == 0 else {
            print("[OlympusHost] ❌ Failed to listen on UDS socket")
            return
        }

        print("[OlympusHost] ✅ UDS socket listening at \(udsPath)")

        DispatchQueue.global(qos: .background).async { [weak self] in
            self?.acceptConnections()
        }
    }

    private func acceptConnections() {
        while udsSocketFd >= 0 {
            var clientAddr = sockaddr()
            var clientAddrLen = socklen_t(MemoryLayout<sockaddr>.size)
            let clientFd = accept(udsSocketFd, &clientAddr, &clientAddrLen)

            guard clientFd >= 0 else {
                if udsSocketFd < 0 { break }
                continue
            }

            DispatchQueue.global(qos: .background).async { [weak self] in
                self?.handleClient(clientFd)
            }
        }
    }

    private func handleClient(_ clientFd: Int32) {
        var buffer = [UInt8](repeating: 0, count: 4096)
        var dataAccumulator = Data()

        while true {
            let bytesRead = read(clientFd, &buffer, buffer.count)
            guard bytesRead > 0 else {
                break
            }

            dataAccumulator.append(buffer, count: bytesRead)

            while let newlineIndex = dataAccumulator.firstIndex(of: 0x0A) {
                let lineData = dataAccumulator.prefix(upTo: newlineIndex)
                dataAccumulator.removeSubrange(0...newlineIndex)

                if let lineString = String(data: lineData, encoding: .utf8) {
                    print("[OlympusHost] Received packet: \(lineString)")
                    fflush(stdout)
                }
            }
        }

        close(clientFd)
    }

    func applicationWillTerminate(_ notification: Notification) {
        if udsSocketFd >= 0 {
            close(udsSocketFd)
            unlink(udsPath)
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        return true
    }
}
