package app.kotsukotsu;

import android.app.Activity;
import android.webkit.WebView;
import android.widget.TextView;

final class WebViewCompatibility {

  private WebViewCompatibility() {}

  static boolean supported() {
    android.content.pm.PackageInfo engine = WebView.getCurrentWebViewPackage();
    return (
      engine != null &&
      engine.versionName != null &&
      engine.versionName.matches("(10[2-9]|1[1-9][0-9]|[2-9][0-9]{2,})[.].*")
    );
  }

  static TextView updateInstructions(Activity activity) {
    TextView help = new TextView(activity);
    help.setText(
      "To open kotsukotsu, update Android System WebView in Google Play, then reopen the app. Your saved plan stays here."
    );
    help.setTextSize(20);
    help.setPadding(60, 180, 60, 60);
    return help;
  }
}
