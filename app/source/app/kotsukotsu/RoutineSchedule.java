package app.kotsukotsu;

import java.time.*;
import java.util.HashSet;
import java.util.Set;
import org.json.*;

final class RoutineSchedule {

  private RoutineSchedule() {}

  static boolean occurs(JSONObject routine, LocalDate day) throws JSONException {
    if (routine.optBoolean("paused") || routine.optBoolean("archived")) return false;
    String repeat = routine.getString("repeat");
    Set<Integer> weekdays = new HashSet<>();
    if ("weekly".equals(repeat)) {
      JSONArray days = routine.getJSONArray("days");
      for (int index = 0; index < days.length(); index++) weekdays.add(days.getInt(index));
    }
    return Recurrence.occurs(
      repeat,
      LocalDate.parse(routine.getString("start")),
      routine.optString("until"),
      routine.optInt("every"),
      weekdays,
      day
    );
  }

  static boolean quiet(JSONObject settings, long when) {
    if (!settings.optBoolean("quiet")) return false;
    LocalTime quietStart = LocalTime.parse(settings.optString("from", "22:00")),
      quietEnd = LocalTime.parse(settings.optString("to", "08:00"));
    LocalTime localTime = Instant.ofEpochMilli(when).atZone(ZoneId.systemDefault()).toLocalTime();
    return quietStart.isBefore(quietEnd)
      ? !localTime.isBefore(quietStart) && localTime.isBefore(quietEnd)
      : !localTime.isBefore(quietStart) || localTime.isBefore(quietEnd);
  }
}
