import Cocoa

// Disable stdout buffering for immediate log delivery over pipes
setbuf(stdout, nil)

// Retain a static strong reference to prevent deallocation under release optimization (-O)
class AppController {
    static let delegate = OlympusHost()
}

/// AppEntry: Bootstraps the Olympus Native Host application.
let app = NSApplication.shared
app.delegate = AppController.delegate
app.run()
