package app.kotsukotsu;

import android.content.*;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.json.JSONObject;

final class PlannerStore {

  private PlannerStore() {}

  static final String STATE = "state",
    NEXT_ALARM = "next",
    SNOOZE_PREFIX = "later:",
    HIDDEN_DATE = "hideDate",
    LAST_EXPORT = "lastExport";

  static SharedPreferences preferences(Context context) {
    return context.getSharedPreferences("local", 0);
  }

  static synchronized String token(Context context) {
    SharedPreferences data = preferences(context);
    String saved = data.getString("ticket", null);
    if (saved == null) {
      saved = UUID.randomUUID().toString();
      data.edit().putString("ticket", saved).apply();
    }
    return saved;
  }

  static void clearAlarms(SharedPreferences preferences, boolean resetCard) {
    SharedPreferences.Editor reset = preferences.edit().remove(NEXT_ALARM);
    if (resetCard) reset.remove(HIDDEN_DATE);
    for (String preferenceKey : preferences.getAll().keySet())
      if (preferenceKey.startsWith(SNOOZE_PREFIX)) reset.remove(preferenceKey);
    reset.apply();
  }

  static synchronized boolean writeState(SharedPreferences preferences, String data, boolean replace) {
    try {
      if (
        data.getBytes(StandardCharsets.UTF_8).length > 8000000 || new JSONObject(data).optInt("version") != 1
      ) return false;
      String previous = preferences.getString(STATE, null);
      if (!preferences.edit().putString(STATE, data).commit()) {
        preferences.edit().putString(STATE, previous).commit();
        return false;
      }
      if (replace) clearAlarms(preferences, true);
      return true;
    } catch (Exception failure) {
      return false;
    }
  }
}
