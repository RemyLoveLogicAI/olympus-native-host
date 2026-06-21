import Cocoa
import MetalKit

class OlympusHost: NSObject, NSApplicationDelegate {
    var window: NSWindow!
    var metalView: MTKView!
    var visualEffectView: NSVisualEffectView!
    private var udsSocketFd: Int32 = -1
    private let udsPath = "/tmp/olympus_telemetry.sock"
    
    func applicationDidFinishLaunching(_ notification: Notification) {
        // Initialize Native App Bundle
        let windowSize = NSSize(width: 1200, height: 800)
        window = NSWindow(contentRect: NSRect(origin: .zero, size: windowSize),
                          styleMask: [.titled, .closable, .resizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "Olympus Orchestration Theater"
        window.titlebarAppearsTransparent = true
        window.titleVisibility = .hidden
        
        // Configure Glassmorphic Vibrancy
        visualEffectView = NSVisualEffectView(frame: window.contentView!.bounds)
        visualEffectView.autoresizingMask = [.width, .height]
        visualEffectView.material = .hudWindow
        visualEffectView.state = .active
        visualEffectView.blendingMode = .behindWindow
        window.contentView!.addSubview(visualEffectView)
        
        // Setup Metal Surface on top of vibrancy
        metalView = MTKView(frame: visualEffectView.bounds)
        metalView.autoresizingMask = [.width, .height]
        metalView.clearColor = MTLClearColor(red: 0.0, green: 0.0, blue: 0.0, alpha: 0.2)
        visualEffectView.addSubview(metalView)
        
        window.makeKeyAndOrderFront(nil)
        
        // Initialize UDS Telemetry Handler
        setupTelemetrySocket()
    }
    
    private func setupTelemetrySocket() {
        // Setup Unix Domain Socket for orchestration stream ingestion
        print("Initializing UDS socket at: \(udsPath)")
        unlink(udsPath)
        
        let fd = socket(AF_UNIX, SOCK_STREAM, 0)
        guard fd >= 0 else {
            print("Failed to create UDS socket")
            return
        }
        self.udsSocketFd = fd
        
        // Setting up sockaddr_un address struct and bind is simulated/scaffolded
        // In full runtime, background threads poll here for agent pulse updates.
    }
    
    func applicationWillTerminate(_ notification: Notification) {
        if udsSocketFd >= 0 {
            close(udsSocketFd)
            unlink(udsPath)
        }
    }
}
