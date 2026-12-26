package app.kotsukotsu;

import static app.kotsukotsu.ReminderQueue.*;

import android.app.*;
import android.content.*;
import java.time.*;
import java.util.*;
import org.json.*;

public class Reminders extends BroadcastReceiver {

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
      if (LocalDate.now().toString().equals(shown)) PlannerStore.preferences(context)
        .edit()
        .putString(PlannerStore.HIDDEN_DATE, shown)
        .apply();
    }
    if (SNOOZE.equals(intent.getAction())) {
      String key = intent.getStringExtra("key");
      PlannerStore.preferences(context)
        .edit()
        .putLong(PlannerStore.SNOOZE_PREFIX + key, System.currentTimeMillis() + 10 * MILLISECONDS_PER_MINUTE)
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

  private static final java.util.concurrent.ExecutorService worker =
    java.util.concurrent.Executors.newSingleThreadExecutor();

  static void refresh(Context context, boolean alarm) {
    Context applicationContext = context.getApplicationContext();
    worker.execute(() -> schedule(applicationContext, alarm));
  }

  private static void schedule(Context context, boolean alarm) {
    SharedPreferences storedPreferences = PlannerStore.preferences(context);
    NotificationManager notificationManager = context.getSystemService(NotificationManager.class);
    AlarmManager alarmManager = context.getSystemService(AlarmManager.class);
    PendingIntent alarmIntent = PendingIntent.getBroadcast(
      context,
      0,
      new Intent(context, Reminders.class),
      FLAGS
    );
    try {
      JSONObject state = new JSONObject(storedPreferences.getString(PlannerStore.STATE, "{}"));
      JSONObject configuration = state.optJSONObject("settings");
      boolean timed = configuration != null && configuration.optBoolean("alerts") && allowed(context);
      boolean card = configuration != null && configuration.optBoolean("card") && PlanCard.allowed(context);
      boolean daily = configuration != null && configuration.optBoolean("daily") && allowed(context);
      if (!timed && !card && !daily) {
        alarmManager.cancel(alarmIntent);
        notificationManager.cancelAll();
        PlannerStore.clearAlarms(storedPreferences, false);
        return;
      }
      ReminderQueue queue = new ReminderQueue(Reminders.class, context, storedPreferences, configuration);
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
          if (!RoutineSchedule.occurs(routine, scheduledDate)) continue;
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
          long delay = storedPreferences.getLong(PlannerStore.SNOOZE_PREFIX + key, 0);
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
          preferenceKey.startsWith(PlannerStore.SNOOZE_PREFIX) &&
          !queue.live.contains(preferenceKey.substring(PlannerStore.SNOOZE_PREFIX.length()))
        ) editor.remove(preferenceKey);
      if (queue.next == Long.MAX_VALUE) {
        alarmManager.cancel(alarmIntent);
        editor.remove(PlannerStore.NEXT_ALARM);
      } else {
        if (alarm || storedPreferences.getLong(PlannerStore.NEXT_ALARM, 0) != queue.next) {
          if (exact(context)) {
            try {
              alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, queue.next, alarmIntent);
            } catch (SecurityException revoked) {
              alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, queue.next, alarmIntent);
            }
          } else alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, queue.next, alarmIntent);
        }
        editor.putLong(PlannerStore.NEXT_ALARM, queue.next);
      }
      editor.apply();
    } catch (Exception failure) {
      android.util.Log.e("Kotsu", "Unable to schedule reminders", failure);
    }
  }
}
