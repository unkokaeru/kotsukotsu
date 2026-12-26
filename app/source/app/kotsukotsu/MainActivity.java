package app.kotsukotsu;

import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import org.json.*;

public class MainActivity extends Activity {

  private WebView plannerView;
  private FrameLayout root;
  private boolean ready, dark;
  private final int LOAD = 21,
    SAVE = 22,
    PLAN = 23;
  private String pending = "";
  private boolean begin;
  private SharedPreferences preferences;
  private String incoming;
  private int pendingDocument;
  private final java.util.concurrent.ExecutorService files =
    java.util.concurrent.Executors.newSingleThreadExecutor();

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    preferences = Reminders.preferences(this);
    Reminders.channel(this);
    root = new FrameLayout(this);
    android.content.pm.PackageInfo engine = WebView.getCurrentWebViewPackage();
    if (
      engine == null ||
      engine.versionName == null ||
      !engine.versionName.matches("(10[2-9]|1[1-9][0-9]|[2-9][0-9]{2,})[.].*")
    ) {
      android.widget.TextView help = new android.widget.TextView(this);
      help.setText(
        "To open kotsukotsu, update Android System WebView in Google Play, then reopen the app. Your saved plan stays here."
      );
      help.setTextSize(20);
      help.setPadding(60, 180, 60, 60);
      root.addView(help);
      setContentView(root);
      return;
    }
    plannerView = new WebView(this);
    root.addView(plannerView);
    setContentView(root);
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      root.setOnApplyWindowInsetsListener((browserView, windowInsets) -> {
        Insets systemInsets = windowInsets.getInsets(
          WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()
        );
        root.setPadding(systemInsets.left, systemInsets.top, systemInsets.right, systemInsets.bottom);
        return WindowInsets.CONSUMED;
      });
      root.requestApplyInsets();
    }
    if (Build.VERSION.SDK_INT >= 33) {
      getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::goBack);
    }
    plannerView.getSettings().setJavaScriptEnabled(true);
    plannerView.getSettings().setAllowFileAccess(false);
    plannerView.getSettings().setAllowContentAccess(false);
    plannerView.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    plannerView.addJavascriptInterface(new Bridge(), "Kotsu");
    plannerView.setWebViewClient(
      new WebViewClient() {
        @Override
        public boolean onRenderProcessGone(WebView browserView, RenderProcessGoneDetail detail) {
          ready = false;
          root.removeView(browserView);
          browserView.destroy();
          plannerView = null;
          android.widget.Button retry = new android.widget.Button(MainActivity.this);
          retry.setText("Planner closed unexpectedly. Tap to reopen your saved plan.");
          retry.setOnClickListener(button -> recreate());
          root.addView(retry);
          return true;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView browserView, WebResourceRequest request) {
          return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView browserView, WebResourceRequest request) {
          return PlannerAssets.respond(getAssets(), request.getUrl().toString());
        }

        @Override
        public void onPageFinished(WebView browserView, String pageAddress) {
          ready = true;
          deliver();
          deliverDocument();
        }
      }
    );
    if (state == null) handle(getIntent());
    plannerView.loadUrl(PlannerAssets.ORIGIN + "index.html");
  }

  @Override
  protected void onNewIntent(Intent intent) {
    super.onNewIntent(intent);
    handle(intent);
  }

  private void handle(Intent intent) {
    if (!Reminders.token(this).equals(intent.getStringExtra("ticket"))) return;
    String key = intent.getStringExtra("key");
    if (key != null && key.matches("[a-zA-Z0-9_-]{1,64}@[0-9-]{10}")) {
      pending = key;
      begin = intent.getBooleanExtra("begin", false);
    }
    deliver();
  }

  private void deliver() {
    if (ready && !pending.isEmpty()) {
      plannerView.evaluateJavascript(
        "window.openReminder(" + JSONObject.quote(pending) + "," + begin + ")",
        null
      );
      pending = "";
    }
  }

  private void goBack() {
    if (plannerView == null) {
      finish();
      return;
    }
    plannerView.evaluateJavascript("window.kotsuBack && window.kotsuBack()", handled -> {
      if (!"true".equals(handled)) moveTaskToBack(true);
    });
  }

  @Override
  public void onBackPressed() {
    goBack();
  }

  @Override
  protected void onResume() {
    super.onResume();
    if (ready) plannerView.evaluateJavascript("window.resumeApp()", null);
    Reminders.refresh(this, true);
  }

  @Override
  protected void onDestroy() {
    files.shutdown();
    if (plannerView != null) {
      root.removeView(plannerView);
      plannerView.destroy();
      plannerView = null;
    }
    super.onDestroy();
  }

  @Override
  public void onRequestPermissionsResult(int code, String[] names, int[] results) {
    super.onRequestPermissionsResult(code, names, results);
    Reminders.refresh(this, false);
    if (ready) plannerView.evaluateJavascript("window.resumeApp()", null);
  }

  private void message(String messageText) {
    runOnUiThread(() -> Toast.makeText(this, messageText, Toast.LENGTH_LONG).show());
  }

  @Override
  protected void onActivityResult(int request, int result, Intent data) {
    super.onActivityResult(request, result, data);
    if (result != RESULT_OK || data == null || data.getData() == null) return;
    final Uri documentLocation = data.getData();
    if (!"content".equals(documentLocation.getScheme())) return;
    files.execute(() -> readOrWrite(request, documentLocation));
  }

  private void deliverDocument() {
    if (!ready || plannerView == null || pendingDocument == 0) return;
    boolean plan = pendingDocument == PLAN;
    pendingDocument = 0;
    plannerView.evaluateJavascript(
      (plan ? "window.receivePlanFile" : "window.readBackup") + "(Kotsu.takeBackup())",
      null
    );
  }

  private void readOrWrite(int request, Uri documentLocation) {
    if (request == SAVE) {
      try (OutputStream outputStream = getContentResolver().openOutputStream(documentLocation, "wt")) {
        outputStream.write(preferences.getString("state", "").getBytes(StandardCharsets.UTF_8));
      } catch (Exception failure) {
        message("Could not write backup");
        return;
      }
      preferences.edit().putString("lastExport", LocalDate.now().toString()).apply();
      message("Backup saved");
      runOnUiThread(() -> {
        if (ready && plannerView != null) plannerView.evaluateJavascript("window.resumeApp()", null);
      });
    } else if (request == LOAD || request == PLAN) {
      try (
        InputStream inputStream = getContentResolver().openInputStream(documentLocation);
        ByteArrayOutputStream buffer = new ByteArrayOutputStream()
      ) {
        byte[] block = new byte[8192];
        for (int bytesRead; (bytesRead = inputStream.read(block)) >= 0; ) {
          if (buffer.size() + bytesRead > (request == PLAN ? 262144 : 8000000)) throw new IOException();
          buffer.write(block, 0, bytesRead);
        }
        String copy = buffer.toString("UTF-8");
        runOnUiThread(() -> {
          if (!isDestroyed() && plannerView != null) {
            synchronized (MainActivity.this) {
              incoming = copy;
            }
            pendingDocument = request;
            deliverDocument();
          }
        });
      } catch (Exception failure) {
        message(
          request == PLAN
            ? "Choose a JSON plan under 256 KB."
            : "Could not read backup. Choose a kotsukotsu JSON file under 8 MB."
        );
      }
    }
  }

  public class Bridge {

    @JavascriptInterface
    public boolean uses24HourClock() {
      return android.text.format.DateFormat.is24HourFormat(MainActivity.this);
    }

    @JavascriptInterface
    public String packageId() {
      return getPackageName();
    }

    @JavascriptInterface
    public String version() {
      try {
        return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
      } catch (PackageManager.NameNotFoundException failure) {
        return "";
      }
    }

    @JavascriptInterface
    public String lastExport() {
      return preferences.getString("lastExport", "");
    }

    @JavascriptInterface
    public int messageDuration(boolean hasUndo) {
      int milliseconds = hasUndo ? 10000 : 5000;
      if (Build.VERSION.SDK_INT < 29) return milliseconds;
      android.view.accessibility.AccessibilityManager accessibilityManager = getSystemService(
        android.view.accessibility.AccessibilityManager.class
      );
      return accessibilityManager.getRecommendedTimeoutMillis(milliseconds, hasUndo ? 6 : 2);
    }

    @JavascriptInterface
    public String takeBackup() {
      synchronized (MainActivity.this) {
        String documentText = incoming;
        incoming = null;
        return documentText;
      }
    }

    @JavascriptInterface
    public String fontLicence() {
      try (
        InputStream inputStream = getAssets().open("Nunito-OFL.txt");
        ByteArrayOutputStream buffer = new ByteArrayOutputStream()
      ) {
        byte[] block = new byte[4096];
        for (int bytesRead; (bytesRead = inputStream.read(block)) >= 0; ) buffer.write(block, 0, bytesRead);
        return buffer.toString("UTF-8");
      } catch (IOException failure) {
        return "Nunito · SIL Open Font License 1.1";
      }
    }

    @JavascriptInterface
    public String load() {
      return preferences.getString("state", "");
    }

    @JavascriptInterface
    public boolean save(String data) {
      return writeState(data, false);
    }

    @JavascriptInterface
    public boolean restore(String data) {
      return writeState(data, true);
    }

    private boolean writeState(String data, boolean replace) {
      try {
        if (
          data.getBytes(StandardCharsets.UTF_8).length > 8000000 ||
          new JSONObject(data).optInt("version") != 1
        ) return false;
        String previous = preferences.getString("state", null);
        if (!preferences.edit().putString("state", data).commit()) {
          preferences.edit().putString("state", previous).commit();
          return false;
        }
        if (replace) {
          SharedPreferences.Editor reset = preferences.edit().remove("hideDate").remove("next");
          for (String preferenceKey : preferences.getAll().keySet())
            if (preferenceKey.startsWith("later:")) reset.remove(preferenceKey);
          reset.apply();
          getSystemService(NotificationManager.class).cancelAll();
        }
        Reminders.refresh(MainActivity.this, replace);
        return true;
      } catch (Exception failure) {
        return false;
      }
    }

    @JavascriptInterface
    public void theme(boolean night, boolean sky) {
      runOnUiThread(() -> {
        dark = night;
        int top = Color.parseColor(dark ? "#17241F" : sky ? "#C1F8F4" : "#F9F9F2");
        int foot = Color.parseColor(dark ? "#202F29" : "#FFFEFA");
        root.setBackground(
          new android.graphics.drawable.GradientDrawable(
            android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
            new int[] { top, foot }
          )
        );
        plannerView.setBackgroundColor(top);
        getWindow().setStatusBarColor(top);
        getWindow().setNavigationBarColor(foot);
        root.setSystemUiVisibility(
          dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        );
      });
    }

    @JavascriptInterface
    public boolean allowed() {
      return Reminders.allowed(MainActivity.this);
    }

    @JavascriptInterface
    public boolean cardAllowed() {
      return PlanCard.allowed(MainActivity.this);
    }

    @JavascriptInterface
    public boolean cardHidden() {
      return PlanCard.hidden(preferences);
    }

    @JavascriptInterface
    public void unhide() {
      preferences.edit().remove("hideDate").apply();
      runOnUiThread(() -> Reminders.refresh(MainActivity.this, true));
    }

    @JavascriptInterface
    public boolean exact() {
      return Reminders.exact(MainActivity.this);
    }

    @JavascriptInterface
    public void precision() {
      if (Build.VERSION.SDK_INT >= 31) runOnUiThread(() -> {
        try {
          startActivity(
            new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()))
          );
        } catch (ActivityNotFoundException failure) {
          message("Precise alarms are unavailable here");
        }
      });
    }

    @JavascriptInterface
    public void request() {
      runOnUiThread(() -> {
        String permission = "android.permission.POST_NOTIFICATIONS";
        if (
          Build.VERSION.SDK_INT >= 33 &&
          checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED &&
          (!preferences.contains("requested") || shouldShowRequestPermissionRationale(permission))
        ) {
          preferences.edit().putBoolean("requested", true).apply();
          requestPermissions(new String[] { permission }, 7);
        } else {
          startActivity(
            new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(
              Settings.EXTRA_APP_PACKAGE,
              getPackageName()
            )
          );
        }
      });
    }

    @JavascriptInterface
    public void copyInstructions(String text) {
      if (text == null || text.length() > 262144) return;
      runOnUiThread(() ->
        getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("kotsukotsu", text))
      );
    }

    @JavascriptInterface
    public void pickPlan() {
      chooseDocument(PLAN);
    }

    @JavascriptInterface
    public void backup(boolean write) {
      chooseDocument(write ? SAVE : LOAD);
    }

    private void chooseDocument(int request) {
      boolean write = request == SAVE;
      runOnUiThread(() -> {
        Intent intent = new Intent(write ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT)
          .addCategory(Intent.CATEGORY_OPENABLE)
          .setType(write ? "application/json" : "*/*");
        if (!write) intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[] {
          "application/json",
          "application/octet-stream",
          "text/plain",
          "text/json",
        });
        if (write) intent.putExtra(Intent.EXTRA_TITLE, "kotsukotsu-" + LocalDate.now() + ".json");
        try {
          startActivityForResult(intent, request);
        } catch (ActivityNotFoundException failure) {
          message("No document picker available");
        }
      });
    }
  }
}
