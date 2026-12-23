package app.kotsukotsu;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.json.*;

/** The card follows Today without starting a service or polling the clock. */
final class PlanCard {
    static final String HIDE="app.kotsukotsu.HIDE_TODAY";
    private static final String CARD="today", TAG="plan";
    private static final int FLAGS=PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE;

    static void channel(Context c){
        NotificationChannel ch=new NotificationChannel(CARD,"Up next card",NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("A silent view of the next routine during waking hours");
        ch.setShowBadge(false);
        ch.setSound(null,null);
        ch.enableVibration(false);
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
    }
    static boolean allowed(Context c){
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        NotificationChannel ch=nm.getNotificationChannel(CARD);
        return nm.areNotificationsEnabled() && ch!=null && ch.getImportance()!=NotificationManager.IMPORTANCE_NONE;
    }
    static boolean hidden(SharedPreferences p){return LocalDate.now().toString().equals(p.getString("hideDate",""));}
    private static PendingIntent open(Context c,String key,boolean begin,int id){
        Intent i=new Intent(c,MainActivity.class).setAction("app.kotsukotsu.PLAN."+id)
            .putExtra("ticket",Reminders.token(c)).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("key",key).putExtra("begin",begin);
        return PendingIntent.getActivity(c,id,i,FLAGS);
    }
    private static String firstStep(JSONObject t,JSONObject l,boolean light) throws JSONException{
        if(light&&!t.optString("mini").isEmpty())return t.optString("mini");
        JSONArray steps=t.optJSONArray("steps"),checked=l.optJSONArray("steps");
        if(steps!=null)for(int i=0;i<steps.length();i++){
            boolean done=false;
            if(checked!=null)for(int k=0;k<checked.length();k++)if(checked.optInt(k)==i)done=true;
            if(!done)return steps.getString(i);
        }
        if(steps!=null&&steps.length()>0)return "All steps checked. Ready to finish?";
        if(!t.optString("cue").isEmpty())return t.optString("cue");
        if(!t.optString("mini").isEmpty())return t.optString("mini");
        return t.optInt("minutes")+" min · Tap for details";
    }
    static void update(Reminders.Queue q, JSONObject state, boolean card, boolean daily, LocalDate today, ZoneId zone) throws JSONException{
        Context c=q.context;
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        JSONObject cfg=q.settings;
        if(!card)nm.cancel(TAG,2);
        if(!daily)nm.cancel(TAG,3);
        if(!card&&!daily)return;
        long midnight=today.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
        long cutoff=midnight;
        q.wake(midnight);
        if(cfg.optBoolean("quiet")){
            long from=today.atTime(LocalTime.parse(cfg.getString("from"))).atZone(zone).toInstant().toEpochMilli();
            long to=today.atTime(LocalTime.parse(cfg.getString("to"))).atZone(zone).toInstant().toEpochMilli();
            if(from>q.now)cutoff=from;
            q.wake(from);q.wake(to);
        }
        long prompt=today.atTime(LocalTime.parse(cfg.optString("dailyAt","09:00"))).atZone(zone).toInstant().toEpochMilli();
        if(daily&&!Reminders.quiet(cfg,prompt))q.wake(prompt);
        if(Reminders.quiet(cfg,q.now)){
            nm.cancel(TAG,2);nm.cancel(TAG,3);return;
        }
        JSONArray items=state.getJSONArray("tasks");
        JSONObject logs=state.getJSONObject("logs"),focus=state.optJSONObject("focus");
        String active=focus==null?"":focus.optString("key");
        JSONObject journal=state.getJSONObject("journal").optJSONObject(today.toString());
        JSONObject pace=state.optJSONObject("pace");
        String mode=pace!=null&&today.toString().equals(pace.optString("date"))?pace.optString("mode"):"auto";
        boolean light="rest".equals(mode)||"light".equals(mode)||("auto".equals(mode)&&journal!=null&&"low".equals(journal.optString("energy")));
        int done=0,left=0,bestRank=Integer.MAX_VALUE;
        JSONObject best=null,entry=null;
        String key="",time="";
        for(int i=0;i<items.length();i++){
            JSONObject t=items.getJSONObject(i);
            String k=t.getString("id")+"@"+today;
            JSONObject l=logs.optJSONObject(k);
            if(l==null)l=new JSONObject();
            String status=l.optString("status","open");
            if("done".equals(status)||"mini".equals(status)){done++;continue;}
            if(l.has("held")||!"open".equals(status)||!Reminders.occurs(t,today))continue;
            left++;
            String at=l.optString("time",t.optString("time"));
            // Mirror the stable ordering in model.js choose(). Each band is wider than a day.
            int rank=4000;
            if(!at.isEmpty()){
                LocalTime local=LocalTime.parse(at);
                int minute=local.toSecondOfDay()/60;
                long start=today.atTime(local).atZone(zone).toInstant().toEpochMilli();
                long expires=start+(t.optInt("minutes")+16L)*60000L;
                if(card){q.wake(start);q.wake(expires);}
                rank=q.now<start?2000+minute:q.now<expires?1440-minute:6000-minute;
            }
            if(active.equals(k))rank=-1;
            if(rank<bestRank||(rank==bestRank&&(rank<2000||rank>=4500))){
                best=t;entry=l;key=k;time=at;bestRank=rank;
            }
        }
        if(best==null){nm.cancel(TAG,2);nm.cancel(TAG,3);return;}
        boolean inFocus=key.equals(active);
        String title=best.getString("title"),step=firstStep(best,entry,light&&!inFocus&&!"fixed".equals(best.optString("planSource")));
        String stamp=time.isEmpty()?"Anytime":LocalTime.parse(time).format(DateTimeFormatter.ofPattern(cfg.optBoolean("clock24")?"HH:mm":"h:mm a",Locale.UK));
        if(card&&inFocus)q.wake(focus.optLong("end"));
        if(card&&!hidden(q.data)){
            PendingIntent hide=PendingIntent.getBroadcast(c,0,new Intent(c,Reminders.class).setAction(HIDE).setData(android.net.Uri.fromParts("kotsu",today.toString(),null)).putExtra("cardDate",today.toString()),FLAGS);
            String status=inFocus?(focus.optLong("end")==0?"Paused":focus.optLong("end")<=q.now?"Time’s up":"In focus"):"Up next · "+stamp;
            Notification n=new Notification.Builder(c,CARD)
                .setOngoing(true).setOnlyAlertOnce(true).setShowWhen(false).setLocalOnly(true)
                .setVisibility(Notification.VISIBILITY_PRIVATE).setSmallIcon(R.drawable.leaf)
                .setColor(Color.rgb(32,101,78)).setSubText(done+"/"+(left+done)+" done")
                .setContentTitle(title+" · "+status).setContentText(step)
                .setStyle(new Notification.BigTextStyle().bigText(step))
                .setTimeoutAfter(Math.max(1,cutoff-q.now)).setContentIntent(open(c,key,false,2))
                .setDeleteIntent(hide)
                .addAction(new Notification.Action.Builder(null,inFocus?"Open timer":"Start",open(c,key,true,4)).build())
                .addAction(new Notification.Action.Builder(null,"Hide today",hide).build()).build();
            nm.notify(TAG,2,n);
        }else nm.cancel(TAG,2);
        boolean eligible=daily&&done==0&&focus==null&&!q.nearby&&!Reminders.quiet(cfg,prompt);
        if(!eligible||q.now<prompt||q.now>=prompt+3600000L)nm.cancel(TAG,3);
        if(eligible&&q.now<prompt+3600000L&&prompt>=q.since&&prompt<=q.now&&!today.toString().equals(q.data.getString("lastDaily",""))){
            String msg=title+" · "+step;
            Notification n=new Notification.Builder(c,"routines").setSmallIcon(R.drawable.leaf)
                .setColor(Color.rgb(32,101,78)).setContentTitle("Today’s plan")
                .setContentText(msg).setStyle(new Notification.BigTextStyle().bigText(msg))
                .setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(open(c,key,false,3))
                .setAutoCancel(true).setTimeoutAfter(Math.max(1,Math.min(cutoff,prompt+3600000L)-q.now)).build();
            nm.notify(TAG,3,n);
            q.data.edit().putString("lastDaily",today.toString()).apply();
        }
    }
}
