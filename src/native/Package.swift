// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "OlympusNativeHost",
    platforms: [
        .macOS(.v15)
    ],
    products: [
        .executable(name: "OlympusNativeHost", targets: ["OlympusNativeHost"])
    ],
    targets: [
        .executableTarget(
            name: "OlympusNativeHost",
            path: "theater",
            sources: [
                "OlympusHost.swift",
                "RendererBridge.swift",
                "main.swift"
            ]
        )
    ]
)
