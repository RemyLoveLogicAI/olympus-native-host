import Metal
import QuartzCore

/// RendererBridge: Binds a CAMetalLayer to the system GPU for high-fidelity surface rendering.
/// Initializes the MTLDevice and MTLCommandQueue needed for Metal draw calls.
class RendererBridge: NSObject {
    private(set) var device: MTLDevice?
    private(set) var commandQueue: MTLCommandQueue?
    private var metalLayer: CAMetalLayer?

    override init() {
        super.init()
        guard let dev = MTLCreateSystemDefaultDevice() else {
            print("[RendererBridge] ❌ Metal is not available on this device.")
            return
        }
        self.device = dev
        self.commandQueue = dev.makeCommandQueue()
        print("[RendererBridge] ✅ Metal device: \(dev.name)")
    }

    /// Bind a CAMetalLayer to this renderer — configures pixel format and device.
    func bindSurface(layer: CAMetalLayer) {
        guard let dev = self.device else { return }
        layer.device = dev
        layer.pixelFormat = .bgra8Unorm
        layer.framebufferOnly = true
        self.metalLayer = layer
        print("[RendererBridge] ✅ Surface bound — CAMetalLayer ready for draw.")
    }

    /// Render a single frame with the current command queue.
    func renderFrame() {
        guard
            let queue = commandQueue,
            let layer = metalLayer,
            let drawable = layer.nextDrawable()
        else { return }

        let descriptor = MTLRenderPassDescriptor()
        descriptor.colorAttachments[0].texture = drawable.texture
        descriptor.colorAttachments[0].loadAction = .clear
        descriptor.colorAttachments[0].clearColor = MTLClearColor(red: 0.0, green: 0.0, blue: 0.05, alpha: 0.15)
        descriptor.colorAttachments[0].storeAction = .store

        guard let commandBuffer = queue.makeCommandBuffer(),
              let encoder = commandBuffer.makeRenderCommandEncoder(descriptor: descriptor)
        else { return }

        // Future: submit draw calls for glassmorphic surface layers here
        encoder.endEncoding()
        commandBuffer.present(drawable)
        commandBuffer.commit()
    }
}
