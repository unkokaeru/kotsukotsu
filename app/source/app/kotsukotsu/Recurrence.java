package app.kotsukotsu;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Set;

final class Recurrence {

  private Recurrence() {}

  static boolean occurs(
    String repeat,
    LocalDate start,
    String until,
    int interval,
    Set<Integer> weekdays,
    LocalDate day
  ) {
    if (day.isBefore(start) || (!until.isEmpty() && day.isAfter(LocalDate.parse(until)))) return false;
    switch (repeat) {
      case "once":
        return start.equals(day);
      case "daily":
        return true;
      case "weekly":
        return weekdays.contains(day.getDayOfWeek().getValue() % 7);
      case "interval":
        return interval > 0 && ChronoUnit.DAYS.between(start, day) % interval == 0;
      case "monthly":
        return day.getDayOfMonth() == Math.min(start.getDayOfMonth(), day.lengthOfMonth());
      default:
        return false;
    }
  }
}
