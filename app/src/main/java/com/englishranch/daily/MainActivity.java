package com.englishranch.daily;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.widget.Toast;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import java.util.ArrayList;
import org.json.JSONArray;
import android.view.View;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;

public class MainActivity extends Activity {
    private WebView web;
    private static final int REQUEST_NOTIFY = 17, REQUEST_DOG_MIC = 18;
    private SpeechRecognizer dogRecognizer;
    private String dogRequest;
    private boolean dogOffline;
    private boolean dogPermissionPending;
    private final Handler speechHandler = new Handler(Looper.getMainLooper());
    private Runnable speechDeadline;
    private static final int EXPORT_BACKUP = 41, IMPORT_BACKUP = 42;
    private static final int MAX_BACKUP = 512 * 1024;
    private String pendingBackup;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(251,244,229));
        getWindow().setNavigationBarColor(Color.rgb(255,250,240));
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(251,244,229));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.addJavascriptInterface(new FarmBridge(), "FarmBridge");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return !req.getUrl().toString().startsWith("file:///android_asset/");
            }
        });
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(251,244,229));
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left,bars.top,bars.right,bars.bottom);
                return insets;
            });
        }
        setContentView(root);
        web.loadUrl("file:///android_asset/index.html");
        CareReminder.schedule(this);
    }
    private class FarmBridge {
        private android.content.SharedPreferences devPrefs(){
            return getSharedPreferences("english_ranch_developer_pin", MODE_PRIVATE);
        }
        // 0 = verified; 1 = invalid; 2 = timed lockout. Never store the PIN itself.
        @JavascriptInterface public synchronized int verifyDeveloperPin(String pin) {
            android.content.SharedPreferences p=devPrefs();
            long now=System.currentTimeMillis(), until=p.getLong("lockUntil",0);
            if(now<until)return 2;
            if(DeveloperPin.matches(pin,p.getString("salt",DeveloperPin.INITIAL_SALT),p.getString("hash",DeveloperPin.INITIAL_HASH))){
                p.edit().remove("failures").remove("lockUntil").apply();return 0;
            }
            int fails=p.getInt("failures",0)+1;
            if(fails>=5){p.edit().remove("failures").putLong("lockUntil",now+60000).apply();return 2;}
            p.edit().putInt("failures",fails).apply();return 1;
        }
        @JavascriptInterface public synchronized int changeDeveloperPin(String oldPin,String newPin){
            if(!DeveloperPin.valid(newPin))return 3;
            int result=verifyDeveloperPin(oldPin);if(result!=0)return result;
            try{
                String salt=DeveloperPin.newSalt();
                return devPrefs().edit().putString("salt",salt).putString("hash",DeveloperPin.derive(newPin,salt)).commit()?0:3;
            }catch(Exception e){return 3;}
        }

        // One foreground, explicitly requested English command at a time.
        @JavascriptInterface public void listenDog(String request, boolean offlineOnly) {
            if(request==null||!request.matches("[0-9]{1,16}"))return;
            runOnUiThread(()->{
                cancelDogRecognition(false);
                dogRequest=request;dogOffline=offlineOnly;
                try{
                if(offlineOnly&&(Build.VERSION.SDK_INT<31||!SpeechRecognizer.isOnDeviceRecognitionAvailable(MainActivity.this))){
                    finishDogRecognition("error","此手机没有可用的本地英语识别服务。可由家长选择系统识别，或用手动指令。",null);return;
                }
                if(!offlineOnly&&!SpeechRecognizer.isRecognitionAvailable(MainActivity.this)){
                    finishDogRecognition("error","此手机未安装可用的系统语音识别服务。请使用手动指令。",null);return;
                }
                if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){
                    dogPermissionPending=true;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},REQUEST_DOG_MIC);
                }else beginDogRecognition();
                }catch(Exception e){finishDogRecognition("error","语音识别暂不可用，请使用手动指令。",null);}
            });
        }
        @JavascriptInterface public void cancelDogSpeech(String request) {
            runOnUiThread(()->{if(request!=null&&request.equals(dogRequest))cancelDogRecognition(false);});
        }

        @JavascriptInterface public void exportBackup(String json) {
            if(json==null || json.getBytes(StandardCharsets.UTF_8).length>MAX_BACKUP){ reportBackup(false,"存档过大，无法导出");return; }
            runOnUiThread(()->{
                pendingBackup=json;
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE,"英语牧场-存档-"+new java.text.SimpleDateFormat("yyyyMMdd-HHmmss",java.util.Locale.US).format(new java.util.Date())+".json");
                try{startActivityForResult(i,EXPORT_BACKUP);}catch(Exception e){pendingBackup=null;reportBackup(false,"无法打开文件保存器");}
            });
        }
        @JavascriptInterface public void importBackup() {
            runOnUiThread(()->{
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try{startActivityForResult(i,IMPORT_BACKUP);}catch(Exception e){reportBackup(false,"无法打开文件选择器");}
            });
        }
        @JavascriptInterface public void syncCare(String date, int pending, int ready, int active) {
            getSharedPreferences(CareReminder.PREFS,MODE_PRIVATE).edit()
                .putString("date",date).putInt("pending",Math.max(0,pending)).putInt("ready",Math.max(0,ready))
                .putInt("active",Math.max(0,active)).apply();
        }
        @JavascriptInterface public void configureReminder(boolean enabled, String time) {
            if(time==null || !time.matches("([01]\\d|2[0-3]):[0-5]\\d"))time="19:00";
            getSharedPreferences(CareReminder.PREFS,MODE_PRIVATE).edit().putBoolean("enabled",enabled).putString("time",time).apply();
            runOnUiThread(() -> {
                CareReminder.schedule(MainActivity.this);
                if(enabled && Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},REQUEST_NOTIFY);
            });
        }
    }
    private void sendDogSpeech(String req,String status,String message,ArrayList<String> alternatives){
        if(web==null||req==null)return;
        JSONArray result=new JSONArray();
        if(alternatives!=null)for(String item:alternatives)if(item!=null&&item.length()<=150&&result.length()<5)result.put(item);
        String json=result.toString();
        web.evaluateJavascript("window.ranchDogSpeech && window.ranchDogSpeech("+jsQuote(req)+","+jsQuote(status)+","+jsQuote(message)+","+jsQuote(json)+")",null);
    }
    private void clearDogRecognizer(){
        if(speechDeadline!=null){speechHandler.removeCallbacks(speechDeadline);speechDeadline=null;}
        SpeechRecognizer r=dogRecognizer;dogRecognizer=null;
        if(r!=null){try{r.cancel();}catch(Exception ignored){}try{r.destroy();}catch(Exception ignored){}}
    }
    private void cancelDogRecognition(boolean report){
        String old=dogRequest;dogRequest=null;dogPermissionPending=false;clearDogRecognizer();
        if(report)sendDogSpeech(old,"error","语音识别已取消，请重新点击麦克风。",null);
    }
    private void finishDogRecognition(String status,String msg,ArrayList<String> alternatives){
        String req=dogRequest;dogRequest=null;dogPermissionPending=false;clearDogRecognizer();
        sendDogSpeech(req,status,msg,alternatives);
    }
    private void beginDogRecognition(){
        if(dogRequest==null||isFinishing())return;
        final String req=dogRequest;
        dogPermissionPending=false;
        try{
            dogRecognizer=dogOffline&&Build.VERSION.SDK_INT>=31
                ?SpeechRecognizer.createOnDeviceSpeechRecognizer(this):SpeechRecognizer.createSpeechRecognizer(this);
            final SpeechRecognizer current=dogRecognizer;
            dogRecognizer.setRecognitionListener(new RecognitionListener(){
                private boolean active(){return current==dogRecognizer&&req.equals(dogRequest);}
                public void onReadyForSpeech(Bundle b){if(active()){sendDogSpeech(req,"listening","正在聆听，请说出英文指令。",null);}}
                public void onBeginningOfSpeech(){}
                public void onRmsChanged(float rms){}
                public void onBufferReceived(byte[] buffer){}
                public void onEndOfSpeech(){if(active())sendDogSpeech(req,"processing","正在识别…",null);}
                public void onError(int error){
                    if(!active())return;
                    String m=error==SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS?"请在手机设置中允许麦克风权限。":
                        error==SpeechRecognizer.ERROR_NO_MATCH||error==SpeechRecognizer.ERROR_SPEECH_TIMEOUT?"没有听清，请再试一次。":
                        error==SpeechRecognizer.ERROR_NETWORK||error==SpeechRecognizer.ERROR_NETWORK_TIMEOUT?"系统识别网络不可用，请尝试本地识别或手动指令。":
                        "识别服务暂不可用，可能未安装英语识别资源。请重试或选择手动指令。";
                    finishDogRecognition("error",m,null);
                }
                public void onResults(Bundle results){
                    if(!active())return;
                    ArrayList<String> list=results==null?null:results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    finishDogRecognition("result","识别完成",list);
                }
                public void onPartialResults(Bundle partial){}
                public void onEvent(int eventType,Bundle params){}
            });
            Intent intent=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE,"en-US");
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,false);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,5);
            if(dogOffline)intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true);
            speechDeadline=()->{if(current==dogRecognizer&&req.equals(dogRequest))finishDogRecognition("error","识别超时，请再说一次。",null);};
            speechHandler.postDelayed(speechDeadline,12000);
            dogRecognizer.startListening(intent);
        }catch(Exception error){finishDogRecognition("error","未能开启英语识别。请确认本机支持英语语音识别。",null);}
    }
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(requestCode,permissions,grants);
        if(requestCode==REQUEST_DOG_MIC&&dogPermissionPending&&dogRequest!=null){
            dogPermissionPending=false;
            if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)beginDogRecognition();
            else finishDogRecognition("error","未授予麦克风权限，可以继续使用手动指令。",null);
        }
    }
    private String jsQuote(String v){return JSONObject.quote(v).replace(String.valueOf((char)0x2028),"\\u2028").replace(String.valueOf((char)0x2029),"\\u2029");}
    private void reportBackup(boolean ok,String msg){runOnUiThread(()->{if(web!=null)web.evaluateJavascript("window.ranchBackupResult && window.ranchBackupResult("+ok+","+jsQuote(msg)+")",null);});}
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=EXPORT_BACKUP&&request!=IMPORT_BACKUP)return;
        final String raw=pendingBackup;
        if(request==EXPORT_BACKUP)pendingBackup=null;
        if(result!=RESULT_OK||data==null||data.getData()==null)return;
        final Uri uri=data.getData();
        new Thread(()->{
            try{
                if(request==EXPORT_BACKUP){
                    if(raw==null)throw new IllegalStateException("请返回应用重新导出");
                    try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                        if(out==null)throw new IllegalStateException("无法写入文件");
                        out.write(raw.getBytes(StandardCharsets.UTF_8));out.flush();
                    }
                    reportBackup(true,"存档已成功导出");
                }else{
                    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                    try(InputStream in=getContentResolver().openInputStream(uri)){
                        if(in==null)throw new IllegalStateException("无法读取文件");
                        byte[] buf=new byte[8192];int n;
                        while((n=in.read(buf))!=-1){if(bytes.size()+n>MAX_BACKUP)throw new IllegalStateException("备份文件过大");bytes.write(buf,0,n);}
                    }
                    String json=new String(bytes.toByteArray(),StandardCharsets.UTF_8);
                    runOnUiThread(()->{if(web!=null)web.evaluateJavascript("window.ranchImportBackup && window.ranchImportBackup("+jsQuote(json)+")",null);});
                }
            }catch(Exception e){reportBackup(false,request==EXPORT_BACKUP?"导出失败，请重新选择保存位置":"无法读取存档文件");}
        }).start();
    }
    @Override protected void onPause(){if(!dogPermissionPending)cancelDogRecognition(true);if(web!=null){web.evaluateJavascript("window.ranchAppPause && window.ranchAppPause()",null);web.onPause();}super.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null){web.onResume();web.evaluateJavascript("window.ranchAppResume && window.ranchAppResume()",null);}}
    @Override public void onBackPressed() {
        if(web==null){ super.onBackPressed(); return; }
        web.evaluateJavascript("typeof window.closeRanchPopup==='function' && window.closeRanchPopup()", r -> { if(!"true".equals(r)) goBackOrExit(); });
    }
    private void goBackOrExit(){
        if(web!=null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy(){ cancelDogRecognition(false);if(web!=null){web.removeJavascriptInterface("FarmBridge");web.destroy();web=null;}super.onDestroy();}
}
