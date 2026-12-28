package com.hellhorde.game;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Shows the bundled web game full screen. Nothing is loaded from the network. */
public class MainActivity extends Activity {
    // Google reserves this host for bundled files. JavaScript modules and saves need an https address.
    private static final String HOST = "appassets.androidplatform.net";
    private static final int SAVE = 1;
    private static final int LOAD = 2;
    private WebView web;
    private String profile; // waits until the player has chosen where to save it
    private ValueCallback<Uri[]> chosen; // must be answered, or the page can't ask for a file again

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.ink));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setTextZoom(100); // the HUD has fixed room
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return bundled(request);
            }
        });
        // A profile saved to a file comes as a data: address, a file to load is asked for by the page.
        web.setDownloadListener((url, agent, disposition, type, length) -> {
            if (!url.startsWith("data:")) return;
            profile = Uri.decode(url.substring(url.indexOf(',') + 1));
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE, "hellhorde-profile.json"), SAVE);
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                chosen = callback;
                startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), LOAD);
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri file = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == LOAD && chosen != null) {
            chosen.onReceiveValue(file == null ? null : new Uri[] {file});
            chosen = null;
        } else if (request == SAVE && file != null && profile != null) {
            try (OutputStream out = getContentResolver().openOutputStream(file)) {
                out.write(profile.getBytes(StandardCharsets.UTF_8));
            } catch (IOException | RuntimeException failed) {
                Toast.makeText(this, R.string.not_saved, Toast.LENGTH_LONG).show();
            }
        }
    }

    private WebResourceResponse bundled(WebResourceRequest request) {
        String path = String.valueOf(request.getUrl().getPath());
        String type = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".webp") ? "image/webp" : "image/png";
        try {
            if (HOST.equals(request.getUrl().getHost())) {
                return new WebResourceResponse(type, "utf-8", getAssets().open(path.substring(1)));
            }
        } catch (IOException missing) {
            // answered with the 404 below
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsets.Type.systemBars());
        } else {
            web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
