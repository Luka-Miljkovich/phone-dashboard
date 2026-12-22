package local.dashboard;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.TimePickerDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity implements LocationListener {
    // Reserved by Android for bundled files. The camera and WebAssembly need an https page.
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private LocationManager locations;
    private volatile Location here;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getAttributes().layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        getWindow().setDecorFitsSystemWindows(false); // draw behind the camera hole too
        locations = getSystemService(LocationManager.class);
        web = new WebView(this);
        web.setBackgroundColor(0xFF000000);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setTextZoom(100);
        web.getSettings().setDomStorageEnabled(true); // keeps the alarm streak
        web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW); // the Mac helper is http
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new Assets());
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                String camera = PermissionRequest.RESOURCE_VIDEO_CAPTURE;
                if (HOST.equals(request.getOrigin().getHost()) && List.of(request.getResources()).contains(camera))
                    request.grant(new String[]{camera});
                else request.deny();
            }
        });
        web.addJavascriptInterface(this, "Android");
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
        Alarm.schedule(this);
    }

    @Override protected void onStart() {
        super.onStart();
        if (hasLocation()) startLocation();
        List<String> missing = new ArrayList<>();
        for (String p : new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.CAMERA})
            if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) missing.add(p);
        if (!missing.isEmpty()) requestPermissions(missing.toArray(new String[0]), 1);
    }

    @Override protected void onStop() {
        locations.removeUpdates(this);
        super.onStop();
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (hasLocation()) startLocation();
    }

    private boolean hasLocation() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void startLocation() {
        String provider = LocationManager.NETWORK_PROVIDER;
        if (!locations.getAllProviders().contains(provider)) return;
        Location last = locations.getLastKnownLocation(provider);
        if (last != null) onLocationChanged(last);
        locations.requestLocationUpdates(provider, 30 * 60 * 1000L, 0, this);
    }

    @Override public void onLocationChanged(Location location) {
        boolean first = here == null;
        here = location;
        if (first) web.evaluateJavascript("window.loadWeather && loadWeather()", null);
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        WindowInsetsController bars = getWindow().getInsetsController();
        if (!focused || bars == null) return;
        bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsets.Type.systemBars());
    }

    /** "lat,lon" rounded to about 1 km, or "" while unknown. */
    @JavascriptInterface public String location() {
        Location l = here;
        return l == null ? "" : String.format(java.util.Locale.US, "%.2f,%.2f", l.getLatitude(), l.getLongitude());
    }

    /** Next alarm, as epoch milliseconds, or 0. */
    @JavascriptInterface public double nextAlarm() {
        AlarmManager.AlarmClockInfo next = getSystemService(AlarmManager.class).getNextAlarmClock();
        return next == null ? 0 : next.getTriggerTime();
    }

    @JavascriptInterface public void editAlarm() {
        runOnUiThread(() -> {
            int now = Alarm.minutes(this), start = now < 0 ? 7 * 60 : now;
            TimePickerDialog picker = new TimePickerDialog(this, android.R.style.Theme_DeviceDefault_Dialog_Alert,
                    (view, hour, minute) -> Alarm.set(this, hour * 60 + minute), start / 60, start % 60, true);
            if (now >= 0) picker.setButton(TimePickerDialog.BUTTON_NEUTRAL, "Off", (d, which) -> Alarm.set(this, -1));
            picker.show();
        });
    }

    @JavascriptInterface public boolean ringing() {
        return Alarm.prefs(this).getBoolean("ringing", false);
    }

    @JavascriptInterface public void bright(boolean on) {
        runOnUiThread(() -> {
            WindowManager.LayoutParams window = getWindow().getAttributes();
            window.screenBrightness = on ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_FULL : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
            getWindow().setAttributes(window);
        });
    }

    @JavascriptInterface public void stopAlarm() {
        Alarm.prefs(this).edit().putBoolean("ringing", false).commit();
        stopService(new Intent(this, RingService.class));
    }

    /** Volume keys do nothing while the alarm rings. */
    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        int key = event.getKeyCode();
        return (key == KeyEvent.KEYCODE_VOLUME_DOWN || key == KeyEvent.KEYCODE_VOLUME_UP) && ringing() || super.dispatchKeyEvent(event);
    }

    private class Assets extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return true; // the page never navigates
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (!HOST.equals(request.getUrl().getHost())) return null;
            String path = request.getUrl().getPath().substring(1);
            String type = path.endsWith(".html") ? "text/html" : path.endsWith("js") ? "text/javascript"
                    : path.endsWith(".wasm") ? "application/wasm" : "application/octet-stream";
            try {
                return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, getAssets().open(path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
            }
        }
    }
}
