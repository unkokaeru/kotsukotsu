package app.kotsukotsu;

import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import org.json.*;

public class MainActivity extends Activity {
    private WebView web;
    private FrameLayout root;
    private boolean ready, dark;
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private final int LOAD=21, SAVE=22, PLAN=23;
    private String pending="";
    private boolean begin;
    private SharedPreferences prefs;
    private String incoming;
    private int pendingDocument;
    private final java.util.concurrent.ExecutorService files=java.util.concurrent.Executors.newSingleThreadExecutor();

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = Reminders.prefs(this);
        Reminders.channel(this);
        root=new FrameLayout(this);
        android.content.pm.PackageInfo engine=WebView.getCurrentWebViewPackage();
        if(engine==null||engine.versionName==null||!engine.versionName.matches("(10[2-9]|1[1-9][0-9]|[2-9][0-9]{2,})[.].*")){
            android.widget.TextView help=new android.widget.TextView(this);
            help.setText("To open kotsukotsu, update Android System WebView in Google Play, then reopen the app. Your saved plan stays here.");
            help.setTextSize(20);help.setPadding(60,180,60,60);
            root.addView(help);setContentView(root);return;
        }
        web=new WebView(this);
        root.addView(web);
        setContentView(root);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,i)->{
                Insets b=i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                root.setPadding(b.left,b.top,b.right,b.bottom);
                return WindowInsets.CONSUMED;
            });
            root.requestApplyInsets();
        }
        if(Build.VERSION.SDK_INT>=33){
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::goBack);
        }
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.addJavascriptInterface(new Bridge(),"Kotsu");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail detail){
                ready=false;
                root.removeView(v);
                v.destroy();
                web=null;
                android.widget.Button retry=new android.widget.Button(MainActivity.this);
                retry.setText("Planner closed unexpectedly. Tap to reopen your saved plan.");
                retry.setOnClickListener(button->recreate());
                root.addView(retry);
                return true;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){ return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r) {
                String path=r.getUrl().toString();
                if(path.startsWith(ORIGIN)){
                    String name=path.substring(ORIGIN.length());
                    if(name.matches("[a-zA-Z0-9_-]+\\.(html|js|css|png|ttf)")){
                        String type=name.endsWith(".html")?"text/html":name.endsWith(".js")?"text/javascript":name.endsWith(".css")?"text/css":name.endsWith(".png")?"image/png":"font/ttf";
                        try {return new WebResourceResponse(type,type.startsWith("text")?"UTF-8":null,getAssets().open(name));}
                        catch(IOException ignored){}
                    }
                }
                return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView w,String u){ready=true; deliver();deliverDocument();}
        });
        if(state==null)handle(getIntent());
        web.loadUrl(ORIGIN+"index.html");
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);handle(i);}
    private void handle(Intent i){
        if(!Reminders.token(this).equals(i.getStringExtra("ticket")))return;
        String key=i.getStringExtra("key");
        if (key!=null && key.matches("[a-zA-Z0-9_-]{1,64}@[0-9-]{10}")){
            pending=key;
            begin=i.getBooleanExtra("begin",false);
        }
        deliver();
    }
    private void deliver(){
        if(ready&&!pending.isEmpty()){
            web.evaluateJavascript("window.openReminder("+JSONObject.quote(pending)+","+begin+")",null);
            pending="";
        }
    }
    private void goBack(){
        if(web==null){finish();return;}
        web.evaluateJavascript("window.kotsuBack && window.kotsuBack()",r->{if(!"true".equals(r))moveTaskToBack(true);});
    }
    @Override public void onBackPressed(){goBack();}
    @Override protected void onResume(){
        super.onResume();
        if(ready)web.evaluateJavascript("window.resumeApp()",null);
        Reminders.refresh(this,true);
    }
    @Override protected void onDestroy(){
        files.shutdown();
        if(web!=null){root.removeView(web);web.destroy();web=null;}
        super.onDestroy();
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results) {
        super.onRequestPermissionsResult(code,names,results);
        Reminders.refresh(this,false);
        if(ready)web.evaluateJavascript("window.resumeApp()",null);
    }
    private void message(String s){runOnUiThread(()->Toast.makeText(this,s,Toast.LENGTH_LONG).show());}
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(result!=RESULT_OK||data==null||data.getData()==null)return;
        final Uri uri=data.getData();
        if(!"content".equals(uri.getScheme()))return;
        files.execute(()->readOrWrite(request,uri));
    }
    private void deliverDocument(){
        if(!ready||web==null||pendingDocument==0)return;
        boolean plan=pendingDocument==PLAN;
        pendingDocument=0;
        web.evaluateJavascript((plan?"window.receivePlanFile":"window.readBackup")+"(Kotsu.takeBackup())",null);
    }
    private void readOrWrite(int request,Uri uri){
        if(request==SAVE){
            try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                out.write(prefs.getString("state","").getBytes(StandardCharsets.UTF_8));
            }catch(Exception e){message("Could not write backup");return;}
            prefs.edit().putString("lastExport",LocalDate.now().toString()).apply();
            message("Backup saved");
            runOnUiThread(()->{if(ready&&web!=null)web.evaluateJavascript("window.resumeApp()",null);});
        }else if(request==LOAD||request==PLAN){
            try(InputStream in=getContentResolver().openInputStream(uri);ByteArrayOutputStream buf=new ByteArrayOutputStream()){
                byte[] block=new byte[8192];
                for(int n;(n=in.read(block))>=0;){
                    if(buf.size()+n>(request==PLAN?262144:8000000))throw new IOException();
                    buf.write(block,0,n);
                }
                String copy=buf.toString("UTF-8");
                runOnUiThread(()->{
                    if(!isDestroyed()&&web!=null){
                        synchronized(MainActivity.this){incoming=copy;}
                        pendingDocument=request;
                        deliverDocument();
                    }
                });
            }catch(Exception e){message(request==PLAN?"Choose a JSON plan under 256 KB.":"Could not read backup. Choose a kotsukotsu JSON file under 8 MB.");}
        }
    }

    public class Bridge {
        @JavascriptInterface public boolean uses24HourClock(){
            return android.text.format.DateFormat.is24HourFormat(MainActivity.this);
        }
        @JavascriptInterface public String packageId(){return getPackageName();}
        @JavascriptInterface public String version(){
            try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}
            catch(PackageManager.NameNotFoundException e){return "";}
        }
        @JavascriptInterface public String lastExport(){return prefs.getString("lastExport","");}
        @JavascriptInterface public int messageDuration(boolean hasUndo){
            int ms=hasUndo?10000:5000;
            if(Build.VERSION.SDK_INT<29)return ms;
            android.view.accessibility.AccessibilityManager a=getSystemService(android.view.accessibility.AccessibilityManager.class);
            return a.getRecommendedTimeoutMillis(ms,hasUndo?6:2);
        }
        @JavascriptInterface public String takeBackup(){
            synchronized(MainActivity.this){String r=incoming;incoming=null;return r;}
        }
        @JavascriptInterface public String fontLicence(){
            try(InputStream in=getAssets().open("Nunito-OFL.txt");ByteArrayOutputStream buf=new ByteArrayOutputStream()){
                byte[] block=new byte[4096];
                for(int n;(n=in.read(block))>=0;)buf.write(block,0,n);
                return buf.toString("UTF-8");
            }catch(IOException e){return "Nunito · SIL Open Font License 1.1";}
        }
        @JavascriptInterface public String load(){return prefs.getString("state","");}
        @JavascriptInterface public boolean save(String data){return writeState(data,false);}
        @JavascriptInterface public boolean restore(String data){return writeState(data,true);}
        private boolean writeState(String data,boolean replace){
            try{
                if(data.getBytes(StandardCharsets.UTF_8).length>8000000 || new JSONObject(data).optInt("version")!=1)return false;
                String previous=prefs.getString("state",null);
                if(!prefs.edit().putString("state",data).commit()){
                    prefs.edit().putString("state",previous).commit();
                    return false;
                }
                if(replace){
                    SharedPreferences.Editor reset=prefs.edit().remove("hideDate").remove("next");
                    for(String k:prefs.getAll().keySet())if(k.startsWith("later:"))reset.remove(k);
                    reset.apply();
                    getSystemService(NotificationManager.class).cancelAll();
                }
                Reminders.refresh(MainActivity.this,replace);
                return true;
            }catch(Exception e){return false;}
        }
        @JavascriptInterface public void theme(boolean night,boolean sky){
            runOnUiThread(()->{
                dark=night;
                int top=Color.parseColor(dark?"#17241F":sky?"#C1F8F4":"#F9F9F2");
                int foot=Color.parseColor(dark?"#202F29":"#FFFEFA");
                root.setBackground(new android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,new int[]{top,foot}));
                web.setBackgroundColor(top);
                getWindow().setStatusBarColor(top);
                getWindow().setNavigationBarColor(foot);
                root.setSystemUiVisibility(dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            });
        }
        @JavascriptInterface public boolean allowed(){return Reminders.allowed(MainActivity.this);}
        @JavascriptInterface public boolean cardAllowed(){return PlanCard.allowed(MainActivity.this);}
        @JavascriptInterface public boolean cardHidden(){return PlanCard.hidden(prefs);}
        @JavascriptInterface public void unhide(){
            prefs.edit().remove("hideDate").apply();
            runOnUiThread(()->Reminders.refresh(MainActivity.this,true));
        }
        @JavascriptInterface public boolean exact(){return Reminders.exact(MainActivity.this);}
        @JavascriptInterface public void precision(){
            if(Build.VERSION.SDK_INT>=31)runOnUiThread(()->{
                try{startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));}
                catch(ActivityNotFoundException e){message("Precise alarms are unavailable here");}
            });
        }
        @JavascriptInterface public void request(){
            runOnUiThread(()->{
                String perm="android.permission.POST_NOTIFICATIONS";
                if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(perm)!=PackageManager.PERMISSION_GRANTED &&
                    (!prefs.contains("requested")||shouldShowRequestPermissionRationale(perm))){
                    prefs.edit().putBoolean("requested",true).apply();
                    requestPermissions(new String[]{perm},7);
                }else{
                    startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
                }
            });
        }
        @JavascriptInterface public void copyInstructions(String text){
            if(text==null||text.length()>6000)return;
            runOnUiThread(()->getSystemService(ClipboardManager.class)
                .setPrimaryClip(ClipData.newPlainText("kotsukotsu plan instructions",text)));
        }
        @JavascriptInterface public void pickPlan(){chooseDocument(PLAN);}
        @JavascriptInterface public void backup(boolean write){chooseDocument(write?SAVE:LOAD);}
        private void chooseDocument(int request){
            boolean write=request==SAVE;
            runOnUiThread(()->{
                Intent i=new Intent(write?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(write?"application/json":"*/*");
                if(!write)i.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","application/octet-stream","text/plain","text/json"});
                if(write)i.putExtra(Intent.EXTRA_TITLE,"kotsukotsu-"+LocalDate.now()+".json");
                try{startActivityForResult(i,request);}
                catch(ActivityNotFoundException e){message("No document picker available");}
            });
        }
    }
}
