import SwiftUI
import WebKit

private let kAppHost = "career-os-1.vercel.app"
private let kAppURL = URL(string: "https://\(kAppHost)/?mode=app")!

final class CareerOSWebBridge: ObservableObject {
    weak var webView: WKWebView?
    @Published var hasError = false

    func handleDeepLink(_ url: URL) {
        guard url.scheme?.lowercased() == "careeros",
              url.host?.lowercased() == "auth" else { return }

        var idToken: String?
        if let fragment = url.fragment, fragment.hasPrefix("credential=") {
            let raw = String(fragment.dropFirst("credential=".count))
            idToken = raw.removingPercentEncoding ?? raw
        } else if let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
                  let queryItem = components.queryItems?.first(where: { $0.name == "credential" }) {
            idToken = queryItem.value
        }

        guard let token = idToken, !token.isEmpty else { return }
        hasError = false

        // Deliver verified token directly to JS (zero reload), falling back to hash navigation
        if let data = try? JSONSerialization.data(withJSONObject: [token]),
           let jsonArray = String(data: data, encoding: .utf8),
           let webView = self.webView {
            let js = "window.__careerosNativeGoogleLogin ? window.__careerosNativeGoogleLogin((\(jsonArray))[0]) : 'missing'"
            webView.evaluateJavascript(js) { result, _ in
                if let res = result as? String, res.contains("ok") {
                    return
                }
                let encoded = token.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? token
                if let target = URL(string: "https://\(kAppHost)/student#google_credential=\(encoded)") {
                    webView.load(URLRequest(url: target))
                }
            }
        }
    }

    func reload() {
        hasError = false
        guard let webView else { return }
        if let current = webView.url, current.host != nil {
            webView.reload()
        } else {
            webView.load(URLRequest(url: kAppURL))
        }
    }
}

struct ContentView: View {
    @ObservedObject var bridge: CareerOSWebBridge
    @Environment(\.colorScheme) private var colorScheme

    private var bgColor: Color {
        colorScheme == .dark
            ? Color(red: 17/255, green: 20/255, blue: 28/255)   // #11141c
            : Color(red: 238/255, green: 241/255, blue: 247/255) // #eef1f7
    }

    var body: some View {
        ZStack {
            bgColor.ignoresSafeArea()

            // Instant fullscreen WebView — no splash/loading screen
            CareerOSWebView(bridge: bridge, colorScheme: colorScheme)
                .opacity(bridge.hasError ? 0 : 1)

            if bridge.hasError {
                VStack(spacing: 14) {
                    Text("No internet connection")
                        .font(.title3.bold())
                    Text("Please check your connection and try again to open Career OS.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                    Button("Retry") {
                        bridge.reload()
                    }
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(colorScheme == .dark ? Color(red: 20/255, green: 25/255, blue: 38/255) : .white)
                    .padding(.horizontal, 28)
                    .padding(.vertical, 12)
                    .background(colorScheme == .dark ? Color(red: 227/255, green: 231/255, blue: 251/255) : Color(red: 20/255, green: 25/255, blue: 38/255))
                    .clipShape(Capsule())
                }
                .padding(28)
                .background(.background, in: RoundedRectangle(cornerRadius: 24, style: .continuous))
                .padding(24)
            }
        }
    }
}

struct CareerOSWebView: UIViewRepresentable {
    @ObservedObject var bridge: CareerOSWebBridge
    let colorScheme: ColorScheme

    func makeCoordinator() -> Coordinator {
        Coordinator(bridge: bridge)
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        webView.scrollView.bounces = true
        webView.scrollView.showsHorizontalScrollIndicator = false
        webView.customUserAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 CareerOSiOS/1.0"
        webView.isOpaque = false

        let uiColor = colorScheme == .dark
            ? UIColor(red: 17/255, green: 20/255, blue: 28/255, alpha: 1)
            : UIColor(red: 238/255, green: 241/255, blue: 247/255, alpha: 1)
        webView.backgroundColor = uiColor
        webView.scrollView.backgroundColor = uiColor

        let refresh = UIRefreshControl()
        refresh.addTarget(context.coordinator, action: #selector(Coordinator.handleRefresh(_:)), for: .valueChanged)
        webView.scrollView.refreshControl = refresh

        bridge.webView = webView
        webView.load(URLRequest(url: kAppURL))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {
        let uiColor = colorScheme == .dark
            ? UIColor(red: 17/255, green: 20/255, blue: 28/255, alpha: 1)
            : UIColor(red: 238/255, green: 241/255, blue: 247/255, alpha: 1)
        uiView.backgroundColor = uiColor
        uiView.scrollView.backgroundColor = uiColor
    }

    final class Coordinator: NSObject, WKNavigationDelegate {
        let bridge: CareerOSWebBridge

        init(bridge: CareerOSWebBridge) {
            self.bridge = bridge
        }

        @objc func handleRefresh(_ sender: UIRefreshControl) {
            bridge.webView?.reload()
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) {
                sender.endRefreshing()
            }
        }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = navigationAction.request.url else {
                decisionHandler(.allow)
                return
            }

            let scheme = url.scheme?.lowercased() ?? ""
            if scheme == "careeros" {
                bridge.handleDeepLink(url)
                decisionHandler(.cancel)
                return
            }

            if scheme == "http" || scheme == "https" {
                let host = url.host?.lowercased() ?? ""
                let isAllowedInApp = host == kAppHost
                    || host.hasSuffix(".vercel.app")
                    || host == "github.com" || host.hasSuffix(".github.com")
                    || host == "linkedin.com" || host.hasSuffix(".linkedin.com")
                    || host == "accounts.google.com"

                if isAllowedInApp {
                    decisionHandler(.allow)
                } else {
                    UIApplication.shared.open(url)
                    decisionHandler(.cancel)
                }
                return
            }

            UIApplication.shared.open(url)
            decisionHandler(.cancel)
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            DispatchQueue.main.async {
                self.bridge.hasError = false
            }
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            let nsErr = error as NSError
            if nsErr.code == NSURLErrorCancelled { return }
            DispatchQueue.main.async {
                self.bridge.hasError = true
            }
        }
    }
}
