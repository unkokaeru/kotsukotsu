package app.kotsukotsu;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.json.*;

/** The card follows Today without starting quietStart service or polling the clock. */
final class PlanCard {

  static final String HIDE = "app.kotsukotsu.HIDE_TODAY";
  private static final String CARD = "today",
    TAG = "plan";
  private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;

  static void channel(Context context) {
    NotificationChannel notificationChannel = new NotificationChannel(
      CARD,
      "Up next card",
      NotificationManager.IMPORTANCE_LOW
    );
    notificationChannel.setDescription("A silent view of the next routine during waking hours");
    notificationChannel.setShowBadge(false);
    notificationChannel.setSound(null, null);
    notificationChannel.enableVibration(false);
    context.getSystemService(NotificationManager.class).createNotificationChannel(notificationChannel);
  }

  static boolean allowed(Context context) {
    NotificationManager notificationManager = context.getSystemService(NotificationManager.class);
    NotificationChannel notificationChannel = notificationManager.getNotificationChannel(CARD);
    return (
      notificationManager.areNotificationsEnabled() &&
      notificationChannel != null &&
      notificationChannel.getImportance() != NotificationManager.IMPORTANCE_NONE
    );
  }

  static boolean hidden(SharedPreferences storedPreferences) {
    return LocalDate.now().toString().equals(storedPreferences.getString("hideDate", ""));
  }

  private static PendingIntent open(Context context, String key, boolean begin, int identifier) {
    Intent intent = new Intent(context, MainActivity.class)
      .setAction("app.kotsukotsu.PLAN." + identifier)
      .putExtra("ticket", Reminders.token(context))
      .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
      .putExtra("key", key)
      .putExtra("begin", begin);
    return PendingIntent.getActivity(context, identifier, intent, FLAGS);
  }

  private static String firstStep(
    JSONObject routine,
    JSONObject checkIn,
    boolean light
  ) throws JSONException {
    if (light && !routine.optString("mini").isEmpty()) return routine.optString("mini");
    JSONArray steps = routine.optJSONArray("steps"),
      checked = checkIn.optJSONArray("steps");
    if (steps != null) for (int stepIndex = 0; stepIndex < steps.length(); stepIndex++) {
      boolean done = false;
      if (checked != null) for (int checkedIndex = 0; checkedIndex < checked.length(); checkedIndex++) if (
        checked.optInt(checkedIndex) == stepIndex
      ) done = true;
      if (!done) return steps.getString(stepIndex);
    }
    if (steps != null && steps.length() > 0) return "All steps checked. Ready to finish?";
    if (!routine.optString("cue").isEmpty()) return routine.optString("cue");
    if (!routine.optString("mini").isEmpty()) return routine.optString("mini");
    return routine.optInt("minutes") + " min · Tap for details";
  }

  static void update(
    Reminders.Queue queue,
    JSONObject state,
    boolean card,
    boolean daily,
    LocalDate today,
    ZoneId zone
  ) throws JSONException {
    Context context = queue.context;
    NotificationManager notificationManager = context.getSystemService(NotificationManager.class);
    JSONObject configuration = queue.settings;
    if (!card) notificationManager.cancel(TAG, 2);
    if (!daily) notificationManager.cancel(TAG, 3);
    if (!card && !daily) return;
    long midnight = today.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
    long cutoff = midnight;
    queue.wake(midnight);
    if (configuration.optBoolean("quiet")) {
      long from = today
        .atTime(LocalTime.parse(configuration.getString("from")))
        .atZone(zone)
        .toInstant()
        .toEpochMilli();
      long to = today
        .atTime(LocalTime.parse(configuration.getString("to")))
        .atZone(zone)
        .toInstant()
        .toEpochMilli();
      if (from > queue.now) cutoff = from;
      queue.wake(from);
      queue.wake(to);
    }
    long prompt = today
      .atTime(LocalTime.parse(configuration.optString("dailyAt", "09:00")))
      .atZone(zone)
      .toInstant()
      .toEpochMilli();
    if (daily && !RoutineSchedule.quiet(configuration, prompt)) queue.wake(prompt);
    if (RoutineSchedule.quiet(configuration, queue.now)) {
      notificationManager.cancel(TAG, 2);
      notificationManager.cancel(TAG, 3);
      return;
    }
    JSONArray items = state.getJSONArray("tasks");
    JSONObject logs = state.getJSONObject("logs"),
      focus = state.optJSONObject("focus");
    String active = focus == null ? "" : focus.optString("key");
    JSONObject journal = state.getJSONObject("journal").optJSONObject(today.toString());
    JSONObject pace = state.optJSONObject("pace");
    String mode =
      pace != null && today.toString().equals(pace.optString("date")) ? pace.optString("mode") : "auto";
    boolean light =
      "rest".equals(mode) ||
      "light".equals(mode) ||
      ("auto".equals(mode) && journal != null && "low".equals(journal.optString("energy")));
    int done = 0,
      left = 0,
      bestRank = Integer.MAX_VALUE;
    JSONObject best = null,
      entry = null;
    String key = "",
      time = "";
    for (int routineIndex = 0; routineIndex < items.length(); routineIndex++) {
      JSONObject routine = items.getJSONObject(routineIndex);
      String routineKey = routine.getString("id") + "@" + today;
      JSONObject checkIn = logs.optJSONObject(routineKey);
      if (checkIn == null) checkIn = new JSONObject();
      String status = checkIn.optString("status", "open");
      if ("done".equals(status) || "mini".equals(status)) {
        done++;
        continue;
      }
      if (checkIn.has("held") || !"open".equals(status) || !RoutineSchedule.occurs(routine, today)) continue;
      left++;
      String at = checkIn.optString("time", routine.optString("time"));
      // Mirror the stable ordering in model.js choose(). Each band is wider than a day.
      int rank = 4000;
      if (!at.isEmpty()) {
        LocalTime local = LocalTime.parse(at);
        int minute = local.toSecondOfDay() / 60;
        long start = today.atTime(local).atZone(zone).toInstant().toEpochMilli();
        long expires = start + (routine.optInt("minutes") + 16L) * 60000L;
        if (card) {
          queue.wake(start);
          queue.wake(expires);
        }
        rank = queue.now < start ? 2000 + minute : queue.now < expires ? 1440 - minute : 6000 - minute;
      }
      if (active.equals(routineKey)) rank = -1;
      if (rank < bestRank || (rank == bestRank && (rank < 2000 || rank >= 4500))) {
        best = routine;
        entry = checkIn;
        key = routineKey;
        time = at;
        bestRank = rank;
      }
    }
    if (best == null) {
      notificationManager.cancel(TAG, 2);
      notificationManager.cancel(TAG, 3);
      return;
    }
    boolean inFocus = key.equals(active);
    String title = best.getString("title"),
      step = firstStep(best, entry, light && !inFocus && !"fixed".equals(best.optString("planSource")));
    String stamp = time.isEmpty()
      ? "Anytime"
      : LocalTime.parse(time).format(
          DateTimeFormatter.ofPattern(configuration.optBoolean("clock24") ? "HH:mm" : "h:mm a", Locale.UK)
        );
    if (card && inFocus) queue.wake(focus.optLong("end"));
    if (card && !hidden(queue.data)) {
      PendingIntent hide = PendingIntent.getBroadcast(
        context,
        0,
        new Intent(context, Reminders.class)
          .setAction(HIDE)
          .setData(android.net.Uri.fromParts("kotsu", today.toString(), null))
          .putExtra("cardDate", today.toString()),
        FLAGS
      );
      String status = inFocus
        ? focus.optLong("end") == 0
          ? "Paused"
          : focus.optLong("end") <= queue.now
            ? "Time’s up"
            : "In focus"
        : "Up next · " + stamp;
      Notification notification = new Notification.Builder(context, CARD)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setShowWhen(false)
        .setLocalOnly(true)
        .setVisibility(Notification.VISIBILITY_PRIVATE)
        .setSmallIcon(R.drawable.leaf)
        .setColor(Color.rgb(32, 101, 78))
        .setSubText(done + "/" + (left + done) + " done")
        .setContentTitle(title + " · " + status)
        .setContentText(step)
        .setStyle(new Notification.BigTextStyle().bigText(step))
        .setTimeoutAfter(Math.max(1, cutoff - queue.now))
        .setContentIntent(open(context, key, false, 2))
        .setDeleteIntent(hide)
        .addAction(
          new Notification.Action.Builder(
            null,
            inFocus ? "Open timer" : "Start",
            open(context, key, true, 4)
          ).build()
        )
        .addAction(new Notification.Action.Builder(null, "Hide today", hide).build())
        .build();
      notificationManager.notify(TAG, 2, notification);
    } else notificationManager.cancel(TAG, 2);
    boolean eligible =
      daily && done == 0 && focus == null && !queue.nearby && !RoutineSchedule.quiet(configuration, prompt);
    if (!eligible || queue.now < prompt || queue.now >= prompt + 3600000L) notificationManager.cancel(TAG, 3);
    if (
      eligible &&
      queue.now < prompt + 3600000L &&
      prompt >= queue.since &&
      prompt <= queue.now &&
      !today.toString().equals(queue.data.getString("lastDaily", ""))
    ) {
      String message = title + " · " + step;
      Notification notification = new Notification.Builder(context, "routines")
        .setSmallIcon(R.drawable.leaf)
        .setColor(Color.rgb(32, 101, 78))
        .setContentTitle("Today’s plan")
        .setContentText(message)
        .setStyle(new Notification.BigTextStyle().bigText(message))
        .setVisibility(Notification.VISIBILITY_PRIVATE)
        .setContentIntent(open(context, key, false, 3))
        .setAutoCancel(true)
        .setTimeoutAfter(Math.max(1, Math.min(cutoff, prompt + 3600000L) - queue.now))
        .build();
      notificationManager.notify(TAG, 3, notification);
      queue.data.edit().putString("lastDaily", today.toString()).apply();
    }
  }
}
