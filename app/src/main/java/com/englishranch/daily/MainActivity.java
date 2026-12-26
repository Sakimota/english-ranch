package com.englishranch.daily;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;

public class MainActivity extends Activity {
    private WebView web;
    private static final int REQUEST_NOTIFY = 17;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(251,244,229));
        getWindow().setNavigationBarColor(Color.rgb(255,250,240));
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(251,244,229));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.addJavascriptInterface(new FarmBridge(), "FarmBridge");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return !req.getUrl().toString().startsWith("file:///android_asset/");
            }
        });
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(251,244,229));
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left,bars.top,bars.right,bars.bottom);
                return insets;
            });
        }
        setContentView(root);
        web.loadUrl("file:///android_asset/index.html");
        CareReminder.schedule(this);
    }
    private class FarmBridge {
        @JavascriptInterface public void syncCare(String date, int pending, int ready, int active) {
            getSharedPreferences(CareReminder.PREFS,MODE_PRIVATE).edit()
                .putString("date",date).putInt("pending",Math.max(0,pending)).putInt("ready",Math.max(0,ready))
                .putInt("active",Math.max(0,active)).apply();
        }
        @JavascriptInterface public void configureReminder(boolean enabled, String time) {
            if(time==null || !time.matches("([01]\\d|2[0-3]):[0-5]\\d"))time="19:00";
            getSharedPreferences(CareReminder.PREFS,MODE_PRIVATE).edit().putBoolean("enabled",enabled).putString("time",time).apply();
            runOnUiThread(() -> {
                CareReminder.schedule(MainActivity.this);
                if(enabled && Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},REQUEST_NOTIFY);
            });
        }
    }
    @Override public void onBackPressed() {
        if(web==null){ super.onBackPressed(); return; }
        web.evaluateJavascript("typeof window.closeRanchPopup==='function' && window.closeRanchPopup()", r -> { if(!"true".equals(r)) goBackOrExit(); });
    }
    private void goBackOrExit(){
        if(web!=null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy(){ if(web!=null){web.removeJavascriptInterface("FarmBridge");web.destroy();web=null;}super.onDestroy();}
}
