package com.careeros.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.view.Display;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.ProgressBar;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;

import org.json.JSONObject;

import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import java.util.concurrent.Executors;

public class MainActivity extends Activity {

    private static final int FILE_CHOOSER_REQUEST = 1001;
    private static final String APP_HOST = "career-os-1.vercel.app";
    private static final String WEB_GOOGLE_CLIENT_ID =
            "213077350038-gegd0f1e9a0ac6fcmj9l4pncd3tf267f.apps.googleusercontent.com";
    private static final float TARGET_REFRESH_RATE = 120f;

    private WebView webView;
    private ProgressBar progressBar;
    private View errorOverlay;
    private ValueCallback<Uri[]> filePathCallback;
    private boolean firstLoadFinished = false;
    private boolean hasMainFrameError = false;
    private int safeTopDp = 0;
    private int safeBottomDp = 0;
    private CredentialManager credentialManager;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        enableHighRefreshRate();
        enableEdgeToEdge();

        credentialManager = CredentialManager.create(this);

        webView = findViewById(R.id.webView);
        progressBar = findViewById(R.id.progressBar);
        errorOverlay = findViewById(R.id.errorOverlay);
        Button retryButton = findViewById(R.id.retryButton);

        View rootContainer = findViewById(R.id.rootContainer);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            rootContainer.setOnApplyWindowInsetsListener((view, insets) -> {
                try {
                    Insets topBars = insets.getInsets(WindowInsets.Type.statusBars() | WindowInsets.Type.displayCutout());
                    Insets bottomBars = insets.getInsets(WindowInsets.Type.navigationBars() | WindowInsets.Type.ime());
                    float density = getResources().getDisplayMetrics().density;
                    if (density > 0f) {
                        safeTopDp = Math.round(topBars.top / density);
                        safeBottomDp = Math.round(bottomBars.bottom / density);
                    }
                    view.setPadding(0, 0, 0, 0);
                    if (firstLoadFinished) {
                        injectSafeAreaCss();
                    }
                } catch (Throwable ignored) {
                    // Never crash on vendor insets quirk
                }
                return insets;
            });
        } else {
            rootContainer.setFitsSystemWindows(false);
        }

        // Match native WebView canvas to app background for instant flicker-free launch
        webView.setBackgroundColor(getResources().getColor(R.color.brand_bg, getTheme()));

        // Native tiled GPU compositor (no forced LAYER_TYPE_HARDWARE snapshot)
        webView.setScrollContainer(true);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            try {
                webView.setRequestedFrameRate(TARGET_REFRESH_RATE);
            } catch (Throwable ignored) {
                // Fallback gracefully
            }
        }

        configureWebView();
        webView.addJavascriptInterface(new AndroidAuthBridge(), "CareerOSAndroid");

        retryButton.setOnClickListener(v -> {
            hasMainFrameError = false;
            errorOverlay.setVisibility(View.GONE);
            progressBar.setVisibility(View.VISIBLE);
            String currentUrl = webView.getUrl();
            if (currentUrl == null || currentUrl.isEmpty() || currentUrl.startsWith("about:")) {
                webView.loadUrl(getString(R.string.app_url));
            } else {
                webView.reload();
            }
        });

        String deepLinkUrl = extractGoogleCallbackUrl(getIntent());
        if (deepLinkUrl != null) {
            webView.loadUrl(deepLinkUrl);
        } else if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(getString(R.string.app_url));
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String deepLinkUrl = extractGoogleCallbackUrl(intent);
        if (deepLinkUrl != null && webView != null) {
            hasMainFrameError = false;
            errorOverlay.setVisibility(View.GONE);
            webView.loadUrl(deepLinkUrl);
        }
    }

    private String extractGoogleCallbackUrl(Intent intent) {
        if (intent == null || intent.getData() == null) return null;
        Uri data = intent.getData();
        if (!"careeros".equalsIgnoreCase(data.getScheme())
                || !"auth".equalsIgnoreCase(data.getHost())) {
            return null;
        }
        String path = data.getPath() != null ? data.getPath() : "";
        if (path.startsWith("/google")) {
            String fragment = data.getFragment();
            if (fragment != null && fragment.startsWith("credential=")) {
                String cred = fragment.substring("credential=".length());
                if (!cred.isEmpty()) {
                    return "https://" + APP_HOST + "/student#google_credential=" + cred;
                }
            }
            String queryCred = data.getQueryParameter("credential");
            if (queryCred != null && !queryCred.isEmpty()) {
                return "https://" + APP_HOST + "/student#google_credential=" + Uri.encode(queryCred);
            }
        }
        return getString(R.string.app_url);
    }

    private void startNativeGoogleSignIn() {
        GetGoogleIdOption googleIdOption = new GetGoogleIdOption.Builder()
                .setFilterByAuthorizedAccounts(false)
                .setServerClientId(WEB_GOOGLE_CLIENT_ID)
                .setAutoSelectEnabled(false)
                .build();

        GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(googleIdOption)
                .build();

        credentialManager.getCredentialAsync(
                this,
                request,
                new CancellationSignal(),
                Executors.newSingleThreadExecutor(),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse response) {
                        try {
                            Credential credential = response.getCredential();
                            if (credential instanceof CustomCredential
                                    && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
                                GoogleIdTokenCredential googleCred =
                                        GoogleIdTokenCredential.createFrom(credential.getData());
                                String idToken = googleCred.getIdToken();
                                runOnUiThread(() -> {
                                    hasMainFrameError = false;
                                    errorOverlay.setVisibility(View.GONE);
                                    String js = "window.__careerosNativeGoogleLogin ? window.__careerosNativeGoogleLogin("
                                            + JSONObject.quote(idToken)
                                            + ") : 'missing'";
                                    webView.evaluateJavascript(js, result -> {
                                        if (result == null || !result.contains("ok")) {
                                            webView.loadUrl(
                                                    "https://" + APP_HOST + "/student#google_credential=" + Uri.encode(idToken)
                                            );
                                        }
                                    });
                                });
                            } else {
                                runOnUiThread(() ->
                                        Toast.makeText(MainActivity.this, "Unsupported Google credential type", Toast.LENGTH_LONG).show()
                                );
                            }
                        } catch (Throwable t) {
                            runOnUiThread(() ->
                                    Toast.makeText(MainActivity.this, "Google sign-in failed: " + t.getMessage(), Toast.LENGTH_LONG).show()
                            );
                        }
                    }

                    @Override
                    public void onError(@NonNull GetCredentialException e) {
                        if (e instanceof GetCredentialCancellationException) {
                            return;
                        }
                        runOnUiThread(() ->
                                Toast.makeText(
                                        MainActivity.this,
                                        "Native Google Sign-In unavailable (" + e.getType() + "). Opening browser...",
                                        Toast.LENGTH_SHORT
                                ).show()
                        );
                        openBrowserGoogleLogin();
                    }
                }
        );
    }

    private void openBrowserGoogleLogin() {
        runOnUiThread(() -> {
            Uri authUri = Uri.parse("https://" + APP_HOST + "/google-app-auth");
            Intent chromeIntent = new Intent(Intent.ACTION_VIEW, authUri);
            chromeIntent.setPackage("com.android.chrome");
            chromeIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try {
                startActivity(chromeIntent);
            } catch (ActivityNotFoundException e) {
                Intent fallback = new Intent(Intent.ACTION_VIEW, authUri);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    startActivity(fallback);
                } catch (ActivityNotFoundException ignored) {
                    // No external browser available
                }
            }
        });
    }

    private final class AndroidAuthBridge {
        @JavascriptInterface
        public void startGoogleLogin() {
            runOnUiThread(MainActivity.this::startNativeGoogleSignIn);
        }
    }

    private void enableEdgeToEdge() {
        try {
            Window window = getWindow();
            if (window == null) return;
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                window.setDecorFitsSystemWindows(false);
                android.view.WindowInsetsController controller = window.getInsetsController();
                if (controller != null) {
                    // Keep status bar icons crisp white over the steel-blue/midnight sky
                    controller.setSystemBarsAppearance(
                            0,
                            android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    );
                }
            } else {
                int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
                window.getDecorView().setSystemUiVisibility(flags);
            }
        } catch (Throwable ignored) {
            // Fallback gracefully on devices/ROMs that disallow custom edge-to-edge calls
        }
    }

    private void injectSafeAreaCss() {
        if (webView == null) return;
        try {
            String js = "if(document.documentElement){document.documentElement.style.setProperty('--safe-top','" + safeTopDp + "px');"
                    + "document.documentElement.style.setProperty('--safe-bottom','" + safeBottomDp + "px');}";
            webView.evaluateJavascript(js, null);
        } catch (Throwable ignored) {
            // Safe ignore if WebView is not ready
        }
    }

    private void enableHighRefreshRate() {
        try {
            Window window = getWindow();
            if (window == null) return;

            WindowManager.LayoutParams params = window.getAttributes();
            params.preferredRefreshRate = TARGET_REFRESH_RATE;

            Display display = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                    ? getDisplay()
                    : getWindowManager().getDefaultDisplay();

            if (display != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Display.Mode current = display.getMode();
                Display.Mode bestMode = current;
                for (Display.Mode mode : display.getSupportedModes()) {
                    boolean sameResolution = mode.getPhysicalWidth() == current.getPhysicalWidth()
                            && mode.getPhysicalHeight() == current.getPhysicalHeight();
                    if (sameResolution && mode.getRefreshRate() > bestMode.getRefreshRate()
                            && mode.getRefreshRate() <= TARGET_REFRESH_RATE) {
                        bestMode = mode;
                    }
                }
                if (bestMode != null) {
                    params.preferredDisplayModeId = bestMode.getModeId();
                    params.preferredRefreshRate = bestMode.getRefreshRate();
                }
            }
            window.setAttributes(params);
        } catch (Throwable ignored) {
            // Fallback gracefully
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setTextZoom(100);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        // Identify native app shell so Career OS opens the App Login Hub instead of marketing web page
        String defaultUa = settings.getUserAgentString();
        if (defaultUa != null && !defaultUa.contains("CareerOSApp")) {
            settings.setUserAgentString(defaultUa + " CareerOSApp/1.5");
        }

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "";
                if ("careeros".equals(scheme)) {
                    String next = extractGoogleCallbackUrl(new Intent(Intent.ACTION_VIEW, uri));
                    if (next != null) {
                        view.loadUrl(next);
                    }
                    return true;
                }
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";
                    if (host.equals(APP_HOST) && "/google-app-auth".equals(uri.getPath())) {
                        startNativeGoogleSignIn();
                        return true;
                    }
                    if (isInAppHost(host)) {
                        return false;
                    }
                    openExternal(uri);
                    return true;
                }
                openExternal(uri);
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                hasMainFrameError = false;
                if (firstLoadFinished) {
                    progressBar.setVisibility(View.VISIBLE);
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                progressBar.setVisibility(View.GONE);
                injectSafeAreaCss();
                if (!hasMainFrameError) {
                    errorOverlay.setVisibility(View.GONE);
                    firstLoadFinished = true;
                }
                CookieManager.getInstance().flush();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request.isForMainFrame()) {
                    hasMainFrameError = true;
                    progressBar.setVisibility(View.GONE);
                    errorOverlay.setVisibility(View.VISIBLE);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progressBar.setProgress(newProgress);
                if (newProgress >= 100) {
                    progressBar.setVisibility(View.GONE);
                } else if (firstLoadFinished) {
                    progressBar.setVisibility(View.VISIBLE);
                }
            }

            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = fileChooserParams.createIntent();
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST);
                    return true;
                } catch (ActivityNotFoundException e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });
    }

    private boolean isInAppHost(String host) {
        return host.equals(APP_HOST)
                || host.endsWith(".vercel.app")
                || host.equals("github.com")
                || host.endsWith(".github.com")
                || host.equals("linkedin.com")
                || host.endsWith(".linkedin.com")
                || host.equals("accounts.google.com");
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException ignored) {
            // No handler available on device
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && filePathCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
