package com.kronos.monitor;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;

public class MainActivity extends Activity {
  private WebView web;
  private SharedPreferences prefs;
  private AlertDialog dialog;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    prefs = getSharedPreferences("km", MODE_PRIVATE);
    web = new WebView(this);
    web.setBackgroundColor(Color.BLACK);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true);
    web.getSettings().setMediaPlaybackRequiresUserGesture(false);
    web.setWebViewClient(new WebViewClient() {
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
        if (r.isForMainFrame()) askAddress();
      }
    });
    setContentView(web);
    String ip = prefs.getString("ip", "");
    if (ip.isEmpty()) askAddress(); else open(ip);
  }

  private void open(String ip) { web.clearCache(true); web.loadUrl("http://" + ip + ":8090/"); }

  private void askAddress() {
    if (dialog != null && dialog.isShowing()) return;
    final EditText field = new EditText(this);
    field.setHint("192.168.0.34");
    field.setText(prefs.getString("ip", ""));
    field.setSingleLine(true);
    dialog = new AlertDialog.Builder(this).setTitle("IP do PC").setMessage("Mesmo Wi-Fi do PC, com o KRONOS MONITOR aberto. Ex.: 192.168.0.34").setView(field).setCancelable(false)
        .setPositiveButton("Conectar", (d, w) -> {
          String ip = field.getText().toString().replaceAll("\\s", "").replace(',', '.').replaceFirst("(?i)^https?://", "").split("[/:]")[0];
          prefs.edit().putString("ip", ip).apply();
          open(ip);
        }).show();
  }

  @Override public void onBackPressed() { askAddress(); }

  @Override public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
        | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
  }
}
