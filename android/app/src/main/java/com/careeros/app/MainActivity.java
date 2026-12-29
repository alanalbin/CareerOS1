package com.careeros.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.animation.DecelerateInterpolator;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;

public class MainActivity extends Activity {

    private static final int FILE_CHOOSER_REQUEST = 1001;
    private static final String APP_BASE = "https://career-os-1.vercel.app";
    private static final String APP_HOST = "career-os-1.vercel.app";
    private static final float TARGET_REFRESH_RATE = 120f;

    private static final int COLOR_ACTIVE = Color.parseColor("#135f52");
    private static final int COLOR_MUTED = Color.parseColor("#5f706a");

    private WebView webView;
    private ProgressBar progressBar;
    private View splashOverlay;
    private View errorOverlay;
    private TextView refreshBadge;

    private View pillHome;
    private View pillWorkspace;
    private View pillProfiles;
    private ImageView iconHome;
    private ImageView iconWorkspace;
    private ImageView iconProfiles;
    private ImageView iconRefresh;
    private TextView labelHome;
    private TextView labelWorkspace;
    private TextView labelProfiles;

    private ValueCallback<Uri[]> filePathCallback;
    private boolean firstLoadFinished = false;
    private boolean hasMainFrameError = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        enableHighRefreshRate();
        setContentView(R.layout.activity_main);

        View rootContainer = findViewById(R.id.rootContainer);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            rootContainer.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()
                );
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        } else {
            rootContainer.setFitsSystemWindows(true);
        }

        webView = findViewById(R.id.webView);
        progressBar = findViewById(R.id.progressBar);
        splashOverlay = findViewById(R.id.splashOverlay);
        errorOverlay = findViewById(R.id.errorOverlay);
        refreshBadge = findViewById(R.id.refreshBadge);
        Button retryButton = findViewById(R.id.retryButton);

        pillHome = findViewById(R.id.pillHome);
        pillWorkspace = findViewById(R.id.pillWorkspace);
        pillProfiles = findViewById(R.id.pillProfiles);
        iconHome = findViewById(R.id.iconHome);
        iconWorkspace = findViewById(R.id.iconWorkspace);
        iconProfiles = findViewById(R.id.iconProfiles);
        iconRefresh = findViewById(R.id.iconRefresh);
        labelHome = findViewById(R.id.labelHome);
        labelWorkspace = findViewById(R.id.labelWorkspace);
        labelProfiles = findViewById(R.id.labelProfiles);

        // Use Chromium's native tiled GPU compositor (do NOT force LAYER_TYPE_HARDWARE
        // on WebView, which snapshots the entire page into one layer and causes scroll lag).
        webView.setScrollContainer(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            try {
                webView.setRequestedFrameRate(TARGET_REFRESH_RATE);
            } catch (Throwable ignored) {
                // Fallback gracefully on devices without frame-rate hint support
            }
        }

        updateActiveNav(APP_BASE + "/");
        if (refreshBadge != null) {
            float activeRate = detectBestRefreshRate();
            refreshBadge.setText(Math.round(activeRate) + "Hz SMOOTH DISPLAY");
            refreshBadge.setVisibility(View.VISIBLE);
        }

        setupBottomNav();
        configureWebView();

        retryButton.setOnClickListener(v -> {
            hasMainFrameError = false;
            errorOverlay.setVisibility(View.GONE);
            splashOverlay.setAlpha(1f);
            splashOverlay.setVisibility(View.VISIBLE);
            String currentUrl = webView.getUrl();
            if (currentUrl == null || currentUrl.isEmpty() || currentUrl.startsWith("about:")) {
                webView.loadUrl(getString(R.string.app_url));
            } else {
                webView.reload();
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
            hideSplash();
            updateActiveNav(webView.getUrl());
        } else {
            webView.loadUrl(getString(R.string.app_url));
        }
    }

    private float detectBestRefreshRate() {
        Display display = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                ? getDisplay()
                : getWindowManager().getDefaultDisplay();
        if (display == null) {
            return 60f;
        }
        float bestRate = display.getRefreshRate();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Display.Mode[] modes = display.getSupportedModes();
            for (Display.Mode mode : modes) {
                if (mode.getRefreshRate() > bestRate && mode.getRefreshRate() <= TARGET_REFRESH_RATE) {
                    bestRate = mode.getRefreshRate();
                }
            }
        }
        return bestRate;
    }

    private void enableHighRefreshRate() {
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
    }

    private void setupBottomNav() {
        iconRefresh.setImageTintList(ColorStateList.valueOf(COLOR_MUTED));

        findViewById(R.id.navHome).setOnClickListener(v -> {
            webView.loadUrl(APP_BASE + "/");
            updateActiveNav(APP_BASE + "/");
        });

        findViewById(R.id.navWorkspace).setOnClickListener(v -> {
            webView.loadUrl(APP_BASE + "/student");
            updateActiveNav(APP_BASE + "/student");
        });

        findViewById(R.id.navProfiles).setOnClickListener(v -> {
            webView.loadUrl(APP_BASE + "/student?tab=profiles");
            updateActiveNav(APP_BASE + "/student?tab=profiles");
        });

        findViewById(R.id.navRefresh).setOnClickListener(v -> {
            iconRefresh.animate()
                    .rotationBy(360f)
                    .setDuration(420)
                    .setInterpolator(new DecelerateInterpolator())
                    .start();
            hasMainFrameError = false;
            errorOverlay.setVisibility(View.GONE);
            webView.reload();
        });
    }

    private void updateActiveNav(String url) {
        String safeUrl = url != null ? url : "";
        boolean isProfiles = safeUrl.contains("tab=profiles") || safeUrl.contains("profile-data");
        boolean isWorkspace = !isProfiles && (safeUrl.contains("/student") || safeUrl.contains("/college") || safeUrl.contains("/recruiter"));
        boolean isHome = !isProfiles && !isWorkspace;

        applyNavItem(pillHome, iconHome, labelHome, isHome);
        applyNavItem(pillWorkspace, iconWorkspace, labelWorkspace, isWorkspace);
        applyNavItem(pillProfiles, iconProfiles, labelProfiles, isProfiles);
    }

    private void applyNavItem(View pill, ImageView icon, TextView label, boolean active) {
        if (active) {
            pill.setBackgroundResource(R.drawable.bg_nav_pill);
            icon.setImageTintList(ColorStateList.valueOf(COLOR_ACTIVE));
            label.setTextColor(COLOR_ACTIVE);
            label.setTypeface(null, Typeface.BOLD);
        } else {
            pill.setBackground(null);
            icon.setImageTintList(ColorStateList.valueOf(COLOR_MUTED));
            label.setTextColor(COLOR_MUTED);
            label.setTypeface(null, Typeface.NORMAL);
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

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "";
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";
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
                updateActiveNav(url);
                if (firstLoadFinished) {
                    progressBar.setVisibility(View.VISIBLE);
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                progressBar.setVisibility(View.GONE);
                updateActiveNav(url);
                if (!hasMainFrameError) {
                    errorOverlay.setVisibility(View.GONE);
                    firstLoadFinished = true;
                    hideSplash();
                }
                CookieManager.getInstance().flush();
            }

            @Override
            public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
                super.doUpdateVisitedHistory(view, url, isReload);
                updateActiveNav(url);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request.isForMainFrame()) {
                    hasMainFrameError = true;
                    progressBar.setVisibility(View.GONE);
                    splashOverlay.setVisibility(View.GONE);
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

    private void hideSplash() {
        if (splashOverlay.getVisibility() == View.VISIBLE) {
            splashOverlay.animate()
                    .alpha(0f)
                    .setDuration(240)
                    .setInterpolator(new DecelerateInterpolator())
                    .withEndAction(() -> splashOverlay.setVisibility(View.GONE))
                    .start();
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
