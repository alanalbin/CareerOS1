import SwiftUI

@main
struct CareerOSApp: App {
    @StateObject private var bridge = CareerOSWebBridge()

    var body: some Scene {
        WindowGroup {
            ContentView(bridge: bridge)
                .ignoresSafeArea(.container, edges: .bottom)
                .onOpenURL { url in
                    bridge.handleDeepLink(url)
                }
        }
    }
}
