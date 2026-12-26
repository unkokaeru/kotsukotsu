package app.kotsukotsu;

import android.app.Activity;
import android.content.*;
import android.graphics.Insets;
import android.os.*;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import org.json.JSONObject;

public class MainActivity extends Activity {

  private WebView plannerView;
  private FrameLayout root;
  private boolean ready;
  private final int LOAD = 21,
    SAVE = 22,
    PLAN = 23;
  private String pending = "";
  private boolean begin;
  private PlanDocuments documents;

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    SharedPreferences preferences = Reminders.preferences(this);
    documents = new PlanDocuments(this, preferences, this::deliverDocument, this::resumePlanner);
    Reminders.channel(this);
    root = new FrameLayout(this);
    if (!WebViewCompatibility.supported()) {
      root.addView(WebViewCompatibility.updateInstructions(this));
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
    plannerView.addJavascriptInterface(
      new PlannerBridge(this, preferences, documents, root, plannerView),
      "Kotsu"
    );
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
    resumePlanner();
    Reminders.refresh(this, true);
  }

  @Override
  protected void onDestroy() {
    ready = false;
    documents.close();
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
    resumePlanner();
  }

  private void resumePlanner() {
    if (ready && plannerView != null) plannerView.evaluateJavascript("window.resumeApp()", null);
  }

  @Override
  protected void onActivityResult(int request, int result, Intent data) {
    super.onActivityResult(request, result, data);
    documents.receive(request, result, data);
  }

  private void deliverDocument() {
    if (!ready || plannerView == null) return;
    String callback = documents.pendingCallback();
    if (callback != null) plannerView.evaluateJavascript(callback, null);
  }
}
