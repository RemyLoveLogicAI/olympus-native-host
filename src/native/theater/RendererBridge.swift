import Cocoa
import Metal
import QuartzCore

class RendererBridge: NSObject {
    var device: MTLDevice?
    var commandQueue: MTLCommandQueue?
    private var metalLayer: CAMetalLayer?
    
    override init() {
        super.init()
        self.device = MTLCreateSystemDefaultDevice()
        if let dev = self.device {
            self.commandQueue = dev.makeCommandQueue()
        }
    }
    
    func bindSurface(layer: CALayer) {
        if let mLayer = layer as? CAMetalLayer {
            self.metalLayer = mLayer
            mLayer.device = self.device
            mLayer.pixelFormat = .bgra8Unorm
            print("Successfully bound CmuxSwiftRenderUI CAMetalLayer")
        } else {
            print("Failed to bind surface: Layer is not a CAMetalLayer")
        }
    }
}
