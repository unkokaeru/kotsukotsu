package app.kotsukotsu;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import org.json.*;

public class Reminders extends BroadcastReceiver {

  private static final String CHANNEL = "routines",
    SNOOZE = "app.kotsukotsu.LATER";
  private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
  private static final long MILLISECONDS_PER_MINUTE = 60_000L;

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

  static void channel(Context context) {
    NotificationChannel notificationChannel = new NotificationChannel(
      CHANNEL,
      "Routines and focus",
      NotificationManager.IMPORTANCE_DEFAULT
    );
    notificationChannel.setDescription("Only the reminders you choose");
    context.getSystemService(NotificationManager.class).createNotificationChannel(notificationChannel);
    PlanCard.channel(context);
  }

  static boolean allowed(Context context) {
    NotificationManager notificationManager = context.getSystemService(NotificationManager.class);
    NotificationChannel notificationChannel = notificationManager.getNotificationChannel(CHANNEL);
    return (
      notificationManager.areNotificationsEnabled() &&
      notificationChannel != null &&
      notificationChannel.getImportance() != NotificationManager.IMPORTANCE_NONE
    );
  }

  static boolean exact(Context context) {
    return (
      android.os.Build.VERSION.SDK_INT < 31 ||
      context.getSystemService(AlarmManager.class).canScheduleExactAlarms()
    );
  }

  @Override
  public void onReceive(Context context, Intent intent) {
    channel(context);
    if (PlanCard.HIDE.equals(intent.getAction())) {
      String shown = intent.getStringExtra("cardDate");
      if (LocalDate.now().toString().equals(shown)) preferences(context)
        .edit()
        .putString("hideDate", shown)
        .apply();
    }
    if (SNOOZE.equals(intent.getAction())) {
      String key = intent.getStringExtra("key");
      preferences(context)
        .edit()
        .putLong("later:" + key, System.currentTimeMillis() + 10 * MILLISECONDS_PER_MINUTE)
        .apply();
      context.getSystemService(NotificationManager.class).cancel(key, 1);
    }
    PendingResult result = goAsync();
    worker.execute(() -> {
      try {
        schedule(context, true);
      } finally {
        result.finish();
      }
    });
  }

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

  static class Queue {

    Context context;
    SharedPreferences data;
    JSONObject settings;
    Set<String> live = new HashSet<>();
    long now = System.currentTimeMillis(),
      since,
      next = Long.MAX_VALUE;
    boolean nearby = false;

    void wake(long at) {
      if (at > now) next = Math.min(next, at);
    }

    Queue(Context applicationContext, SharedPreferences storedPreferences, JSONObject configuration) {
      context = applicationContext;
      data = storedPreferences;
      settings = configuration;
      long planned = storedPreferences.getLong("next", 0);
      since = planned > 0 && planned <= now ? Math.max(now - 60 * MILLISECONDS_PER_MINUTE, planned) : now + 1;
    }

    void event(String key, String title, String message, long at, boolean snoozable) {
      if (quiet(settings, at)) return;
      if (Math.abs(at - now) <= 15 * MILLISECONDS_PER_MINUTE) nearby = true;
      if (at < since) return;
      if (at > now) {
        next = Math.min(next, at);
        return;
      }
      if (quiet(settings, now)) return;
      Intent intent = new Intent(context, MainActivity.class)
        .putExtra("ticket", token(context))
        .setAction("app.kotsukotsu.OPEN." + key)
        .putExtra("key", key)
        .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP);
      PendingIntent open = PendingIntent.getActivity(context, key.hashCode(), intent, FLAGS);
      Notification.Builder notificationBuilder = new Notification.Builder(context, CHANNEL)
        .setSmallIcon(R.drawable.leaf)
        .setColor(Color.rgb(27, 101, 79))
        .setContentTitle(title)
        .setContentText(message)
        .setStyle(new Notification.BigTextStyle().bigText(message))
        .setVisibility(Notification.VISIBILITY_PRIVATE)
        .setAutoCancel(true)
        .setContentIntent(open)
        .setTimeoutAfter(1000L * 60 * 90);
      if (snoozable) {
        Intent later = new Intent(context, Reminders.class)
          .setData(android.net.Uri.fromParts("kotsu", key, null))
          .setAction(SNOOZE)
          .putExtra("key", key);
        notificationBuilder.addAction(
          new Notification.Action.Builder(
            null,
            "In 10 min",
            PendingIntent.getBroadcast(context, key.hashCode(), later, FLAGS)
          ).build()
        );
      }
      context.getSystemService(NotificationManager.class).notify(key, 1, notificationBuilder.build());
    }
  }

  private static final java.util.concurrent.ExecutorService worker =
    java.util.concurrent.Executors.newSingleThreadExecutor();

  static void refresh(Context context, boolean alarm) {
    Context app = context.getApplicationContext();
    worker.execute(() -> schedule(app, alarm));
  }

  private static void schedule(Context context, boolean alarm) {
    SharedPreferences storedPreferences = preferences(context);
    NotificationManager notificationManager = context.getSystemService(NotificationManager.class);
    AlarmManager alarmManager = context.getSystemService(AlarmManager.class);
    PendingIntent alarmIntent = PendingIntent.getBroadcast(
      context,
      0,
      new Intent(context, Reminders.class),
      FLAGS
    );
    try {
      JSONObject state = new JSONObject(storedPreferences.getString("state", "{}"));
      JSONObject configuration = state.optJSONObject("settings");
      boolean timed = configuration != null && configuration.optBoolean("alerts") && allowed(context);
      boolean card = configuration != null && configuration.optBoolean("card") && PlanCard.allowed(context);
      boolean daily = configuration != null && configuration.optBoolean("daily") && allowed(context);
      if (!timed && !card && !daily) {
        alarmManager.cancel(alarmIntent);
        notificationManager.cancelAll();
        SharedPreferences.Editor clear = storedPreferences.edit().remove("next");
        for (String preferenceKey : storedPreferences.getAll().keySet())
          if (preferenceKey.startsWith("later:")) clear.remove(preferenceKey);
        clear.apply();
        return;
      }
      Queue queue = new Queue(context, storedPreferences, configuration);
      ZoneId zone = ZoneId.systemDefault();
      LocalDate today = LocalDate.now(zone);
      JSONArray tasks = state.getJSONArray("tasks");
      JSONObject logs = state.getJSONObject("logs"),
        focus = state.optJSONObject("focus");
      String active = focus == null ? "" : focus.optString("key");
      for (int routineIndex = 0; timed && routineIndex < tasks.length(); routineIndex++) {
        JSONObject routine = tasks.getJSONObject(routineIndex);
        if (
          !routine.optBoolean("remind") || routine.optBoolean("paused") || routine.optBoolean("archived")
        ) continue;
        if (
          !routine.optString("until").isEmpty() &&
          LocalDate.parse(routine.getString("until")).isBefore(today.minusDays(1))
        ) continue;
        if (
          routine.optString("repeat").equals("once") &&
          LocalDate.parse(routine.getString("start")).isBefore(today.minusDays(1))
        ) continue;
        // A single rolling alarm covers even irregular schedules. Re-evaluate tomorrow.
        queue.next = Math.min(
          queue.next,
          today.plusDays(1).atStartOfDay(zone).plusMinutes(2).toInstant().toEpochMilli()
        );
        for (int offset = -1; offset <= 1; offset++) {
          LocalDate scheduledDate = today.plusDays(offset);
          if (!occurs(routine, scheduledDate)) continue;
          String key = routine.getString("id") + "@" + scheduledDate;
          JSONObject checkIn = logs.optJSONObject(key);
          if (
            key.equals(active) ||
            (checkIn != null && (checkIn.has("held") || !checkIn.optString("status", "open").equals("open")))
          ) continue;
          String time =
            checkIn == null
              ? routine.optString("time")
              : checkIn.optString("time", routine.optString("time"));
          if (time.isEmpty()) continue;
          queue.live.add(key);
          long at = scheduledDate.atTime(LocalTime.parse(time)).atZone(zone).toInstant().toEpochMilli();
          int lead = routine.optInt("lead");
          String message = routine.optString("cue");
          if (message.isEmpty()) message = routine.optString("mini");
          if (message.isEmpty()) message = "Tap for your first step";
          String title = routine.getString("title");
          long delay = storedPreferences.getLong("later:" + key, 0);
          if (delay > 0) {
            queue.event(key, title, message, delay, false);
          } else {
            if (lead > 0 && queue.now < at) queue.event(
              key,
              title + " at " + time,
              "A little time to switch activities",
              at - lead * MILLISECONDS_PER_MINUTE,
              true
            );
            if (!routine.optBoolean("follow") || queue.now < at + 15 * MILLISECONDS_PER_MINUTE) queue.event(
              key,
              title,
              message,
              at,
              true
            );
            if (routine.optBoolean("follow")) queue.event(
              key,
              title,
              "Still useful? " + message,
              at + 15 * MILLISECONDS_PER_MINUTE,
              false
            );
          }
        }
      }
      if (timed && focus != null && focus.optLong("end") > 0) {
        queue.live.add(active);
        queue.event(
          active,
          "Focus time is up",
          "Finish, take a break or add a few minutes.",
          focus.optLong("end"),
          false
        );
      }
      for (android.service.notification.StatusBarNotification notification : notificationManager.getActiveNotifications())
        if (
          notification.getId() == 1 && !queue.live.contains(notification.getTag())
        ) notificationManager.cancel(notification.getTag(), notification.getId());
      PlanCard.update(queue, state, card, daily, today, zone);
      SharedPreferences.Editor editor = storedPreferences.edit();
      for (String preferenceKey : storedPreferences.getAll().keySet())
        if (
          preferenceKey.startsWith("later:") && !queue.live.contains(preferenceKey.substring(6))
        ) editor.remove(preferenceKey);
      if (queue.next == Long.MAX_VALUE) {
        alarmManager.cancel(alarmIntent);
        editor.remove("next");
      } else {
        if (alarm || storedPreferences.getLong("next", 0) != queue.next) {
          if (exact(context)) {
            try {
              alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, queue.next, alarmIntent);
            } catch (SecurityException revoked) {
              alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, queue.next, alarmIntent);
            }
          } else alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, queue.next, alarmIntent);
        }
        editor.putLong("next", queue.next);
      }
      editor.apply();
    } catch (Exception failure) {
      android.util.Log.e("Kotsu", "Unable to schedule reminders", failure);
    }
  }
}
