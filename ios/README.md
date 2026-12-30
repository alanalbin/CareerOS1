# Career OS — iOS App

> Compiling a signed `.ipa` requires **macOS + Xcode** (Apple does not support building iOS apps on Windows). You have two ways to run Career OS on iPhone/iPad:

## Option 1 — Instant Install on iPhone (No Mac Needed)
1. Open **Safari** on your iPhone or iPad and go to:
   `https://career-os-1.vercel.app/?mode=app`
2. Tap the **Share** button.
3. Tap **Add to Home Screen** → **Add**.
4. Open **Career OS** from your home screen — it launches fullscreen with no Safari address bar, straight into **Powering Your career Readiness**, with Google/GitHub/LinkedIn sign-in, dark mode, safe-area inset support, and swipeable Priority Steps.

## Option 2 — Build Native iOS App with Xcode (macOS)
1. Open **Xcode** on a Mac → **File → New → Project → iOS → App**.
   - Product Name: `CareerOSApp`
   - Bundle Identifier: `com.careeros.app`
   - Interface: **SwiftUI**
   - Language: **Swift**
2. Replace the generated `CareerOSApp.swift`, `ContentView.swift`, and `Info.plist` with the files in `ios/CareerOSApp/`.
3. Add `client/public/logo.png` to `Assets.xcassets/AppIcon` (1024×1024 recommended).
4. Select your iPhone (or Simulator) and press **Run (⌘R)**.

### Notes
- The app opens directly to `https://career-os-1.vercel.app/?mode=app` with zero splash/loading screen and automatic light/dark background matching (`#eef1f7` / `#11141c`).
- Custom URL scheme `careeros://auth/google#credential=...` is wired directly into `window.__careerosNativeGoogleLogin(...)` for zero-reload Google Sign-In handoff.
- Pull down to refresh and swipe-back gestures are enabled natively.
