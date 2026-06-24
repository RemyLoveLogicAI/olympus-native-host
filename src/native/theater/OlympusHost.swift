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
        print("[OlympusHost] ✅ UDS telemetry socket initialized at \(udsPath)")
        // In production: bind, listen, and accept on a background DispatchQueue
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
