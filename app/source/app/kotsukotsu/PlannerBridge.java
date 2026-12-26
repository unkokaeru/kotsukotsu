package app.kotsukotsu;

import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.view.View;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public final class PlannerBridge {

  private final Activity activity;
  private final SharedPreferences preferences;
  private final PlanDocuments documents;
  private final View root;
  private final WebView plannerView;

  PlannerBridge(
    Activity activity,
    SharedPreferences preferences,
    PlanDocuments documents,
    View root,
    WebView plannerView
  ) {
    this.activity = activity;
    this.preferences = preferences;
    this.documents = documents;
    this.root = root;
    this.plannerView = plannerView;
  }

  @JavascriptInterface
  public boolean uses24HourClock() {
    return android.text.format.DateFormat.is24HourFormat(activity);
  }

  @JavascriptInterface
  public String packageId() {
    return activity.getPackageName();
  }

  @JavascriptInterface
  public String version() {
    try {
      return activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0).versionName;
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
    android.view.accessibility.AccessibilityManager accessibilityManager = activity.getSystemService(
      android.view.accessibility.AccessibilityManager.class
    );
    return accessibilityManager.getRecommendedTimeoutMillis(milliseconds, hasUndo ? 6 : 2);
  }

  @JavascriptInterface
  public String takeBackup() {
    return documents.takeBackup();
  }

  @JavascriptInterface
  public String fontLicence() {
    try (
      InputStream inputStream = activity.getAssets().open("Nunito-OFL.txt");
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
        data.getBytes(StandardCharsets.UTF_8).length > 8000000 || new JSONObject(data).optInt("version") != 1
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
        activity.getSystemService(NotificationManager.class).cancelAll();
      }
      Reminders.refresh(activity, replace);
      return true;
    } catch (Exception failure) {
      return false;
    }
  }

  @JavascriptInterface
  public void theme(boolean night, boolean sky) {
    activity.runOnUiThread(() -> {
      if (activity.isDestroyed() || plannerView.getParent() == null) return;
      int top = Color.parseColor(night ? "#17241F" : sky ? "#C1F8F4" : "#F9F9F2");
      int foot = Color.parseColor(night ? "#202F29" : "#FFFEFA");
      root.setBackground(
        new android.graphics.drawable.GradientDrawable(
          android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
          new int[] { top, foot }
        )
      );
      plannerView.setBackgroundColor(top);
      activity.getWindow().setStatusBarColor(top);
      activity.getWindow().setNavigationBarColor(foot);
      root.setSystemUiVisibility(
        night ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
      );
    });
  }

  @JavascriptInterface
  public boolean allowed() {
    return Reminders.allowed(activity);
  }

  @JavascriptInterface
  public boolean cardAllowed() {
    return PlanCard.allowed(activity);
  }

  @JavascriptInterface
  public boolean cardHidden() {
    return PlanCard.hidden(preferences);
  }

  @JavascriptInterface
  public void unhide() {
    preferences.edit().remove("hideDate").apply();
    activity.runOnUiThread(() -> Reminders.refresh(activity, true));
  }

  @JavascriptInterface
  public boolean exact() {
    return Reminders.exact(activity);
  }

  @JavascriptInterface
  public void precision() {
    if (Build.VERSION.SDK_INT >= 31) activity.runOnUiThread(() -> {
      try {
        activity.startActivity(
          new Intent(
            Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
            Uri.parse("package:" + activity.getPackageName())
          )
        );
      } catch (ActivityNotFoundException failure) {
        Toast.makeText(activity, "Precise alarms are unavailable here", Toast.LENGTH_LONG).show();
      }
    });
  }

  @JavascriptInterface
  public void request() {
    activity.runOnUiThread(() -> {
      String permission = "android.permission.POST_NOTIFICATIONS";
      if (
        Build.VERSION.SDK_INT >= 33 &&
        activity.checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED &&
        (!preferences.contains("requested") || activity.shouldShowRequestPermissionRationale(permission))
      ) {
        preferences.edit().putBoolean("requested", true).apply();
        activity.requestPermissions(new String[] { permission }, 7);
      } else {
        activity.startActivity(
          new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(
            Settings.EXTRA_APP_PACKAGE,
            activity.getPackageName()
          )
        );
      }
    });
  }

  @JavascriptInterface
  public void copyInstructions(String text) {
    if (text == null || text.length() > 262144) return;
    activity.runOnUiThread(() ->
      activity
        .getSystemService(ClipboardManager.class)
        .setPrimaryClip(ClipData.newPlainText("kotsukotsu", text))
    );
  }

  @JavascriptInterface
  public void pickPlan() {
    documents.pickPlan();
  }

  @JavascriptInterface
  public void backup(boolean write) {
    documents.backup(write);
  }
}
