package app.kotsukotsu;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import org.json.*;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

public class Reminders extends BroadcastReceiver {
    private static final String CHANNEL="routines", SNOOZE="app.kotsukotsu.LATER";
    private static final int FLAGS=PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE;
    private static final long MIN=60_000L;
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("local",0);}
    static synchronized String token(Context c){
        SharedPreferences data=prefs(c);
        String saved=data.getString("ticket",null);
        if(saved==null){saved=UUID.randomUUID().toString();data.edit().putString("ticket",saved).apply();}
        return saved;
    }
    static void channel(Context c){
        NotificationChannel ch=new NotificationChannel(CHANNEL,"Routines and focus",NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription("Only the reminders you choose");
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
        PlanCard.channel(c);
    }
    static boolean allowed(Context c){
        NotificationManager n=c.getSystemService(NotificationManager.class);
        NotificationChannel ch=n.getNotificationChannel(CHANNEL);
        return n.areNotificationsEnabled() && ch!=null && ch.getImportance()!=NotificationManager.IMPORTANCE_NONE;
    }
    static boolean exact(Context c){
        return android.os.Build.VERSION.SDK_INT<31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }
    @Override public void onReceive(Context c,Intent i){
        channel(c);
        if(PlanCard.HIDE.equals(i.getAction())){
            String shown=i.getStringExtra("cardDate");
            if(LocalDate.now().toString().equals(shown))prefs(c).edit().putString("hideDate",shown).apply();
        }
        if(SNOOZE.equals(i.getAction())){
            String key=i.getStringExtra("key");
            prefs(c).edit().putLong("later:"+key,System.currentTimeMillis()+10*MIN).apply();
            c.getSystemService(NotificationManager.class).cancel(key,1);
        }
        PendingResult result=goAsync();
        worker.execute(()->{try{schedule(c,true);}finally{result.finish();}});
    }
    static boolean occurs(JSONObject t,LocalDate day) throws JSONException{
        if(t.optBoolean("paused")||t.optBoolean("archived"))return false;
        LocalDate start=LocalDate.parse(t.getString("start"));
        if(day.isBefore(start)||(!t.optString("until").isEmpty() && day.isAfter(LocalDate.parse(t.getString("until")))))return false;
        switch(t.getString("repeat")){
            case "daily":return true;
            case "interval":return ChronoUnit.DAYS.between(start,day)%Math.max(1,t.optInt("every"))==0;
            case "weekly":
                JSONArray days=t.getJSONArray("days");
                for(int k=0;k<days.length();k++)if(days.getInt(k)==day.getDayOfWeek().getValue()%7)return true;
                return false;
            case "monthly":return day.getDayOfMonth()==Math.min(start.getDayOfMonth(),day.lengthOfMonth());
            default:return start.equals(day);
        }
    }
    static boolean quiet(JSONObject p,long when){
        if(!p.optBoolean("quiet"))return false;
        LocalTime a=LocalTime.parse(p.optString("from","22:00")), b=LocalTime.parse(p.optString("to","08:00"));
        LocalTime t=Instant.ofEpochMilli(when).atZone(ZoneId.systemDefault()).toLocalTime();
        return a.isBefore(b)?!t.isBefore(a)&&t.isBefore(b):!t.isBefore(a)||t.isBefore(b);
    }
    static class Queue {
        Context context;
        SharedPreferences data;
        JSONObject settings;
        Set<String> live=new HashSet<>();
        long now=System.currentTimeMillis(), since, next=Long.MAX_VALUE;
        boolean nearby=false;
        void wake(long at){if(at>now)next=Math.min(next,at);}
        Queue(Context c,SharedPreferences p,JSONObject s){
            context=c;data=p;settings=s;
            long planned=p.getLong("next",0);
            since=(planned>0&&planned<=now)?Math.max(now-60*MIN,planned):now+1;
        }
        void event(String key,String title,String message,long at,boolean snoozable){
            if(quiet(settings,at))return;
            if(Math.abs(at-now)<=15*MIN)nearby=true;
            if(at<since)return;
            if(at>now){next=Math.min(next,at);return;}
            if(quiet(settings,now))return;
            Intent intent=new Intent(context,MainActivity.class).putExtra("ticket",token(context)).setAction("app.kotsukotsu.OPEN."+key).putExtra("key",key).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent open=PendingIntent.getActivity(context,key.hashCode(),intent,FLAGS);
            Notification.Builder n=new Notification.Builder(context,CHANNEL)
                .setSmallIcon(R.drawable.leaf).setColor(Color.rgb(27,101,79)).setContentTitle(title)
                .setContentText(message).setStyle(new Notification.BigTextStyle().bigText(message))
                .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true)
                .setContentIntent(open).setTimeoutAfter(1000L*60*90);
            if(snoozable){
                Intent later=new Intent(context,Reminders.class).setData(android.net.Uri.fromParts("kotsu",key,null)).setAction(SNOOZE).putExtra("key",key);
                n.addAction(new Notification.Action.Builder(null,"In 10 min",PendingIntent.getBroadcast(context,key.hashCode(),later,FLAGS)).build());
            }
            context.getSystemService(NotificationManager.class).notify(key,1,n.build());
        }
    }
    private static final java.util.concurrent.ExecutorService worker=java.util.concurrent.Executors.newSingleThreadExecutor();
    static void refresh(Context c,boolean alarm){
        Context app=c.getApplicationContext();
        worker.execute(()->schedule(app,alarm));
    }
    private static void schedule(Context c,boolean alarm){
        SharedPreferences p=prefs(c);
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        AlarmManager am=c.getSystemService(AlarmManager.class);
        PendingIntent pi=PendingIntent.getBroadcast(c,0,new Intent(c,Reminders.class),FLAGS);
        try{
            JSONObject state=new JSONObject(p.getString("state","{}"));
            JSONObject cfg=state.optJSONObject("settings");
            boolean timed=cfg!=null&&cfg.optBoolean("alerts")&&allowed(c);
            boolean card=cfg!=null&&cfg.optBoolean("card")&&PlanCard.allowed(c);
            boolean daily=cfg!=null&&cfg.optBoolean("daily")&&allowed(c);
            if(!timed&&!card&&!daily){
                am.cancel(pi);nm.cancelAll();
                SharedPreferences.Editor clear=p.edit().remove("next");
                for(String k:p.getAll().keySet())if(k.startsWith("later:"))clear.remove(k);
                clear.apply();return;
            }
            Queue q=new Queue(c,p,cfg);
            ZoneId zone=ZoneId.systemDefault();
            LocalDate today=LocalDate.now(zone);
            JSONArray tasks=state.getJSONArray("tasks");
            JSONObject logs=state.getJSONObject("logs"),focus=state.optJSONObject("focus");
            String active=focus==null?"":focus.optString("key");
            for(int i=0;timed&&i<tasks.length();i++){
                JSONObject t=tasks.getJSONObject(i);
                if(!t.optBoolean("remind")||t.optBoolean("paused")||t.optBoolean("archived"))continue;
                if(!t.optString("until").isEmpty() && LocalDate.parse(t.getString("until")).isBefore(today.minusDays(1)))continue;
                if(t.optString("repeat").equals("once") && LocalDate.parse(t.getString("start")).isBefore(today.minusDays(1)))continue;
                // A single rolling alarm covers even irregular schedules. Re-evaluate tomorrow.
                q.next=Math.min(q.next,today.plusDays(1).atStartOfDay(zone).plusMinutes(2).toInstant().toEpochMilli());
                for(int offset=-1;offset<=1;offset++){
                    LocalDate d=today.plusDays(offset);
                    if(!occurs(t,d))continue;
                    String key=t.getString("id")+"@"+d;
                    JSONObject l=logs.optJSONObject(key);
                    if(key.equals(active)||(l!=null&&(l.has("held")||!l.optString("status","open").equals("open"))))continue;
                    String time=l==null?t.optString("time"):l.optString("time",t.optString("time"));
                    if(time.isEmpty())continue;
                    q.live.add(key);
                    long at=d.atTime(LocalTime.parse(time)).atZone(zone).toInstant().toEpochMilli();
                    int lead=t.optInt("lead");
                    String msg=t.optString("cue");
                    if(msg.isEmpty())msg=t.optString("mini");
                    if(msg.isEmpty())msg="Tap for your first step";
                    String title=t.getString("title");
                    long delay=p.getLong("later:"+key,0);
                    if(delay>0){
                        q.event(key,title,msg,delay,false);
                    }else{
                        if(lead>0 && q.now<at)q.event(key,title+" at "+time,"A little time to switch activities",at-lead*MIN,true);
                        if(!t.optBoolean("follow")||q.now<at+15*MIN)q.event(key,title,msg,at,true);
                        if(t.optBoolean("follow"))q.event(key,title,"Still useful? "+msg,at+15*MIN,false);
                    }
                }
            }
            if(timed && focus!=null && focus.optLong("end")>0){
                q.live.add(active);
                q.event(active,"Focus time is up","Finish, take a break or add a few minutes.",focus.optLong("end"),false);
            }
            for(android.service.notification.StatusBarNotification n:nm.getActiveNotifications())
                if(n.getId()==1&&!q.live.contains(n.getTag()))nm.cancel(n.getTag(),n.getId());
            PlanCard.update(q,state,card,daily,today,zone);
            SharedPreferences.Editor editor=p.edit();
            for(String k:p.getAll().keySet())
                if(k.startsWith("later:")&&!q.live.contains(k.substring(6)))editor.remove(k);
            if(q.next==Long.MAX_VALUE){am.cancel(pi);editor.remove("next");}
            else{
                if(alarm || p.getLong("next",0)!=q.next){
                    if(exact(c)){
                        try{am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,q.next,pi);}
                        catch(SecurityException revoked){am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,q.next,pi);}
                    }else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,q.next,pi);
                }
                editor.putLong("next",q.next);
            }
            editor.apply();
        }catch(Exception e){android.util.Log.e("Kotsu","Unable to schedule reminders",e);}
    }
}
