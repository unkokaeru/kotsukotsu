package app.kotsukotsu;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import java.time.*;
import java.util.*;
import org.json.*;

final class ReminderQueue {

  final Class<? extends BroadcastReceiver> receiver;
  static final String CHANNEL = "routines",
    SNOOZE = "app.kotsukotsu.LATER";
  static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
  static final long MILLISECONDS_PER_MINUTE = 60_000L;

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

  ReminderQueue(
    Class<? extends BroadcastReceiver> receiver,
    Context applicationContext,
    SharedPreferences storedPreferences,
    JSONObject configuration
  ) {
    this.receiver = receiver;
    context = applicationContext;
    data = storedPreferences;
    settings = configuration;
    long planned = storedPreferences.getLong(PlannerStore.NEXT_ALARM, 0);
    since = planned > 0 && planned <= now ? Math.max(now - 60 * MILLISECONDS_PER_MINUTE, planned) : now + 1;
  }

  void event(String key, String title, String message, long at, boolean snoozable) {
    if (RoutineSchedule.quiet(settings, at)) return;
    if (Math.abs(at - now) <= 15 * MILLISECONDS_PER_MINUTE) nearby = true;
    if (at < since) return;
    if (at > now) {
      next = Math.min(next, at);
      return;
    }
    if (RoutineSchedule.quiet(settings, now)) return;
    Intent intent = new Intent(context, MainActivity.class)
      .putExtra("ticket", PlannerStore.token(context))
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
      Intent later = new Intent(context, receiver)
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
