package app.kotsukotsu;

import android.content.res.AssetManager;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.IOException;

final class PlannerAssets {

  static final String ORIGIN = "https://appassets.androidplatform.net/";

  private PlannerAssets() {}

  static WebResourceResponse respond(AssetManager assets, String path) {
    if (path.startsWith(ORIGIN)) {
      String name = path.substring(ORIGIN.length());
      if (name.matches("[a-zA-Z0-9_-]+\\.(html|js|css|png|ttf)")) {
        String type = name.endsWith(".html")
          ? "text/html"
          : name.endsWith(".js")
            ? "text/javascript"
            : name.endsWith(".css")
              ? "text/css"
              : name.endsWith(".png")
                ? "image/png"
                : "font/ttf";
        try {
          return new WebResourceResponse(type, type.startsWith("text") ? "UTF-8" : null, assets.open(name));
        } catch (IOException ignored) {}
      }
    }
    return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
  }
}
