import Cocoa

/// AppEntry: Bootstraps the Olympus Native Host application.
let app = NSApplication.shared
let delegate = OlympusHost()
app.delegate = delegate
app.run()
