package app.kotsukotsu;

import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.concurrent.*;

final class PlanDocuments {

  private static final int LOAD = 21,
    SAVE = 22,
    PLAN = 23;
  private final Activity activity;
  private final SharedPreferences preferences;
  private final Runnable onImport, onExport;
  private final ExecutorService files = Executors.newSingleThreadExecutor();
  private String incoming;
  private int pendingDocument;

  PlanDocuments(Activity activity, SharedPreferences preferences, Runnable onImport, Runnable onExport) {
    this.activity = activity;
    this.preferences = preferences;
    this.onImport = onImport;
    this.onExport = onExport;
  }

  void close() {
    files.shutdown();
  }

  void pickPlan() {
    chooseDocument(PLAN);
  }

  void backup(boolean write) {
    chooseDocument(write ? SAVE : LOAD);
  }

  synchronized String takeBackup() {
    String text = incoming;
    incoming = null;
    return text;
  }

  String pendingCallback() {
    if (pendingDocument == 0) return null;
    boolean plan = pendingDocument == PLAN;
    pendingDocument = 0;
    return (plan ? "window.receivePlanFile" : "window.readBackup") + "(Kotsu.takeBackup())";
  }

  private void message(String messageText) {
    activity.runOnUiThread(() -> Toast.makeText(activity, messageText, Toast.LENGTH_LONG).show());
  }

  void receive(int request, int result, Intent data) {
    if (result != Activity.RESULT_OK || data == null || data.getData() == null) return;
    final Uri documentLocation = data.getData();
    if (!"content".equals(documentLocation.getScheme())) return;
    files.execute(() -> readOrWrite(request, documentLocation));
  }

  private void readOrWrite(int request, Uri documentLocation) {
    if (request == SAVE) {
      try (
        OutputStream outputStream = activity.getContentResolver().openOutputStream(documentLocation, "wt")
      ) {
        outputStream.write(preferences.getString(PlannerStore.STATE, "").getBytes(StandardCharsets.UTF_8));
      } catch (Exception failure) {
        message("Could not write backup");
        return;
      }
      preferences.edit().putString(PlannerStore.LAST_EXPORT, LocalDate.now().toString()).apply();
      message("Backup saved");
      activity.runOnUiThread(onExport);
    } else if (request == LOAD || request == PLAN) {
      try (
        InputStream inputStream = activity.getContentResolver().openInputStream(documentLocation);
        ByteArrayOutputStream buffer = new ByteArrayOutputStream()
      ) {
        byte[] block = new byte[8192];
        for (int bytesRead; (bytesRead = inputStream.read(block)) >= 0; ) {
          if (buffer.size() + bytesRead > (request == PLAN ? 262144 : 8000000)) throw new IOException();
          buffer.write(block, 0, bytesRead);
        }
        String copy = buffer.toString("UTF-8");
        activity.runOnUiThread(() -> {
          if (!activity.isDestroyed()) {
            synchronized (PlanDocuments.this) {
              incoming = copy;
            }
            pendingDocument = request;
            onImport.run();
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

  private void chooseDocument(int request) {
    boolean write = request == SAVE;
    activity.runOnUiThread(() -> {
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
        activity.startActivityForResult(intent, request);
      } catch (ActivityNotFoundException failure) {
        message("No document picker available");
      }
    });
  }
}
