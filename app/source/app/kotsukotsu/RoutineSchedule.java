package app.kotsukotsu;

import java.time.*;
import java.time.temporal.ChronoUnit;
import org.json.*;

final class RoutineSchedule {

  private RoutineSchedule() {}

  static boolean occurs(JSONObject routine, LocalDate day) throws JSONException {
    if (routine.optBoolean("paused") || routine.optBoolean("archived")) return false;
    LocalDate start = LocalDate.parse(routine.getString("start"));
    if (
      day.isBefore(start) ||
      (!routine.optString("until").isEmpty() && day.isAfter(LocalDate.parse(routine.getString("until"))))
    ) return false;
    switch (routine.getString("repeat")) {
      case "daily":
        return true;
      case "interval":
        return ChronoUnit.DAYS.between(start, day) % Math.max(1, routine.optInt("every")) == 0;
      case "weekly":
        JSONArray days = routine.getJSONArray("days");
        for (int weekdayIndex = 0; weekdayIndex < days.length(); weekdayIndex++) if (
          days.getInt(weekdayIndex) == day.getDayOfWeek().getValue() % 7
        ) return true;
        return false;
      case "monthly":
        return day.getDayOfMonth() == Math.min(start.getDayOfMonth(), day.lengthOfMonth());
      default:
        return start.equals(day);
    }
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
