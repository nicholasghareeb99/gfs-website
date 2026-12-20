import UIKit
import WebKit
import ARKit
import AVFoundation
import SceneKit
import simd

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = FieldController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}

// Only local, bundled content gets access to the AR session. Camera frames
// stay in ARSCNView. The renderer receives matrices, tracking and ambient lux.
final class FieldController: UIViewController, ARSessionDelegate, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    private let camera = ARSCNView(frame: .zero)
    private var web: WKWebView!
    private var origin: ARAnchor?
    private var active = false
    private var sending = false
    private var lastFrame: TimeInterval = 0
    private var lastTracking: Bool?
    private var suspended = false
    private var orientation: UIInterfaceOrientation {
        view.window?.windowScene?.interfaceOrientation ?? .portrait
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(white: 0.1, alpha: 1)
        camera.scene = SCNScene()
        camera.session.delegateQueue = .main
        camera.session.delegate = self
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "field")
        web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.navigationDelegate = self
        for layer: UIView in [camera, web!] {
            layer.frame = view.bounds
            layer.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            view.addSubview(layer)
        }
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("Web") else { return }
        web.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(suspend), name: UIApplication.didEnterBackgroundNotification, object: nil)
        center.addObserver(self, selector: #selector(resume), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        camera.session.pause()
        active = false
        webView.reload()
    }

    private func run() {
        let config = ARWorldTrackingConfiguration()
        config.planeDetection = [.horizontal]
        config.isLightEstimationEnabled = true
        origin = nil
        lastTracking = nil
        lastFrame = 0
        active = true
        suspended = false
        camera.session.run(config, options: [.resetTracking, .removeExistingAnchors])
    }

    @objc private func suspend() {
        guard active else { return }
        suspended = true
        camera.session.pause()
    }

    @objc private func resume() {
        guard active, suspended, UIApplication.shared.applicationState == .active else { return }
        web.evaluateJavaScript("window.fieldReset?.()")
        run()
    }

    func sessionWasInterrupted(_ session: ARSession) {
        guard active else { return }
        suspended = true
        web.evaluateJavaScript("window.fieldPose?.({tracking:false})")
    }

    func sessionInterruptionEnded(_ session: ARSession) { resume() }

    func session(_ session: ARSession, didFailWithError error: Error) {
        guard active else { return }
        active = false
        web.evaluateJavaScript("window.fieldFailed?.()")
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
              let body = message.body as? [String: Any], let op = body["op"] as? String else {
            return replyHandler(nil, "Local editor required")
        }
        switch op {
        case "start":
            guard ARWorldTrackingConfiguration.isSupported else { return replyHandler(nil, "ARKit unavailable") }
            AVCaptureDevice.requestAccess(for: .video) { allowed in
                DispatchQueue.main.async {
                    guard allowed else { return replyHandler(nil, "Camera access required") }
                    self.run()
                    replyHandler(true, nil)
                }
            }
        case "pause":
            active = false
            camera.session.pause()
            replyHandler(true, nil)
        case "anchor":
            guard active, !suspended, let x = body["x"] as? Double, let y = body["y"] as? Double,
                  (0...1).contains(x), (0...1).contains(y) else { return replyHandler(false, nil) }
            replyHandler(place(at: CGPoint(x: CGFloat(x)*camera.bounds.width, y: CGFloat(y)*camera.bounds.height)), nil)
        default:
            replyHandler(nil, "Unknown field command")
        }
    }

    private func place(at screen: CGPoint) -> Bool {
        let session = camera.session
        guard let frame = session.currentFrame, case .normal = frame.camera.trackingState,
              let query = camera.raycastQuery(from: screen, allowing: .existingPlaneGeometry, alignment: .horizontal),
              let hit = session.raycast(query).first else { return false }
        let position = hit.worldTransform.columns.3
        let delta = frame.camera.transform.columns.3 - position
        // Reject desks near eye height and extremely distant, low-confidence hits.
        guard delta.y > 0.3, simd_length(delta) <= 10 else { return false }
        var back = SIMD3<Float>(delta.x, 0, delta.z)
        back = simd_length(back) < 0.01 ? SIMD3<Float>(0,0,1) : simd_normalize(back)
        let up = SIMD3<Float>(0,1,0)
        let pose = simd_float4x4(columns: (SIMD4<Float>(simd_cross(up,back),0), SIMD4<Float>(up,0),
                                           SIMD4<Float>(back,0), position))
        if let old = origin { session.remove(anchor: old) }
        let anchor = ARAnchor(name: "Fence origin", transform: pose)
        session.add(anchor: anchor)
        origin = anchor
        return true
    }

    private func elements(_ m: simd_float4x4) -> [Float] {
        [m.columns.0,m.columns.1,m.columns.2,m.columns.3].flatMap { [$0.x,$0.y,$0.z,$0.w] }
    }

    func session(_ session: ARSession, didUpdate frame: ARFrame) {
        guard active, !suspended, !sending, frame.timestamp - lastFrame >= 0.031,
              !camera.bounds.isEmpty, orientation != .unknown else { return }
        lastFrame = frame.timestamp
        let normal: Bool
        if case .normal = frame.camera.trackingState { normal = true } else { normal = false }
        let anchor = origin.flatMap { saved in frame.anchors.first { $0.identifier == saved.identifier } }
        let ready = normal && (origin == nil ? frame.anchors.contains { ($0 as? ARPlaneAnchor)?.alignment == .horizontal } : anchor != nil)
        if (!ready || anchor == nil) && lastTracking == ready { return }
        var payload: [String:Any] = ["tracking": ready]
        if ready, let anchor = anchor {
            let view = frame.camera.viewMatrix(for: orientation) * anchor.transform
            let projection = frame.camera.projectionMatrix(for: orientation, viewportSize: camera.bounds.size,
                                                           zNear: 0.02, zFar: 125)
            payload["viewMatrix"] = elements(view)
            payload["projection"] = elements(projection)
            payload["light"] = frame.lightEstimate?.ambientIntensity ?? 1000
        }
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else { return }
        lastTracking = ready
        sending = true
        web.evaluateJavaScript("window.fieldPose?.(\(json))") { [weak self] _, _ in self?.sending = false }
    }
}
