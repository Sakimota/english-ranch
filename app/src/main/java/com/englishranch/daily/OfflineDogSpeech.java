package com.englishranch.daily;

import android.content.Context;
import android.content.res.AssetManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import org.json.JSONArray;
import org.json.JSONObject;
import org.vosk.Model;
import org.vosk.Recognizer;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

// In-app, fully offline 16-kHz ASR. No Android RecognitionService or network.
final class OfflineDogSpeech {
    private static final int RATE = 16000, LISTEN_MS = 9000;
    private static final String ASSETS = "model-en-us";
    private static final String MODEL_DIR = "dog-vosk-small-en-us-0.15";
    interface Listener { void status(String id, String status, String message, String phrase); }
    private final Context context;
    private final Listener listener;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    // Model and audio recorder are touched only by the serial worker.
    private Model model;
    private volatile Ticket active;
    private volatile boolean destroyed;
    private static final class Ticket {
        final String id,grammar;
        final boolean reading;
        volatile boolean cancelled;
        Ticket(String id,String grammar,boolean reading) { this.id=id;this.grammar=grammar;this.reading=reading; }
    }
    OfflineDogSpeech(Context context, Listener listener) {
        this.context=context.getApplicationContext();
        this.listener=listener;
    }
    void start(String id, String grammar, boolean reading) {
        cancel();
        if (destroyed) return;
        Ticket t=new Ticket(id,grammar,reading);
        active=t;
        status(t,"loading","正在加载内置英语识别模型，首次使用请稍候…",null,false);
        worker.execute(()->recognize(t));
    }
    void cancel() {
        Ticket t=active;
        active=null;
        if(t!=null)t.cancelled=true;
    }
    void releaseWhenIdle() {
        cancel();
        if(!destroyed) worker.execute(this::closeModel);
    }
    void destroy() {
        cancel();
        destroyed=true;
        worker.execute(this::closeModel);
        worker.shutdown();
    }
    private boolean live(Ticket t){return !destroyed&&!t.cancelled&&active==t;}
    private void status(Ticket t,String state,String message,String phrase,boolean terminal){
        main.post(()->{
            if(!live(t))return;
            if(terminal){active=null;t.cancelled=true;}
            listener.status(t.id,state,message,phrase);
        });
    }
    private void closeModel(){
        if(model!=null){try{model.close();}catch(Exception ignored){}model=null;}
    }
    private static void deleteTree(File f) {
        File[] entries=f.listFiles();
        if(entries!=null)for(File child:entries)deleteTree(child);
        if(f.exists()&&!f.delete())throw new IllegalStateException("model cache deletion failed");
    }
    private static void copyAsset(AssetManager assets,String source,File target) throws IOException {
        String[] children=assets.list(source);
        if(children!=null&&children.length>0){
            if(!target.isDirectory()&&!target.mkdirs())throw new IOException("model folder");
            for(String child:children)copyAsset(assets,source+"/"+child,new File(target,child));
        }else{
            File parent=target.getParentFile();
            if(parent!=null&&!parent.isDirectory()&&!parent.mkdirs())throw new IOException("model folder");
            try(InputStream in=assets.open(source);FileOutputStream out=new FileOutputStream(target)){
                byte[] buf=new byte[65536];int n;
                while((n=in.read(buf))!=-1)out.write(buf,0,n);
            }
        }
    }
    private static boolean complete(File root){
        return new File(root,"am/final.mdl").length()>=10000000L &&
                new File(root,"conf/mfcc.conf").length()>=50 &&
                new File(root,"conf/model.conf").length()>=100 &&
                new File(root,"graph/HCLr.fst").length()>=10000000L &&
                new File(root,"graph/Gr.fst").length()>=10000000L &&
                new File(root,"graph/disambig_tid.int").length()>=10 &&
                new File(root,"graph/phones/word_boundary.int").length()>=100 &&
                new File(root,"ivector/final.dubm").length()>=100000 &&
                new File(root,"ivector/final.ie").length()>=1000000 &&
                new File(root,"ivector/final.mat").length()>=10000 &&
                new File(root,"ivector/global_cmvn.stats").length()>=100 &&
                new File(root,"ivector/online_cmvn.conf").length()>=20 &&
                new File(root,"ivector/splice.conf").length()>=10 &&
                new File(root,"uuid").isFile();
    }
    private File modelPath() throws IOException {
        // Only copies the bundled model to private, non-backed-up app storage.
        File root=context.getNoBackupFilesDir();
        File dest=new File(root,MODEL_DIR),temp=new File(root,MODEL_DIR+"-installing");
        if(complete(dest))return dest;
        deleteTree(temp);
        try {
            copyAsset(context.getAssets(),ASSETS,temp);
            if(!complete(temp))throw new IOException("embedded model incomplete");
            deleteTree(dest);
            if(!temp.renameTo(dest))throw new IOException("model install failed");
            return dest;
        } finally { if(temp.exists())deleteTree(temp); }
    }
    private AudioRecord recorder(int source,int bytes){
        AudioRecord record=new AudioRecord(source,RATE,AudioFormat.CHANNEL_IN_MONO,
                AudioFormat.ENCODING_PCM_16BIT,bytes);
        if(record.getState()!=AudioRecord.STATE_INITIALIZED){record.release();return null;}
        return record;
    }
    private String phrase(String result,int voicedSamples,boolean reading) throws Exception {
        JSONObject obj=new JSONObject(result);
        String text=obj.optString("text","");
        JSONArray entries=obj.optJSONArray("result");
        if(entries==null)return null;
        String[] words=new String[entries.length()];double[] conf=new double[entries.length()];
        for(int i=0;i<entries.length();i++){JSONObject w=entries.getJSONObject(i);words[i]=w.optString("word","");conf[i]=w.optDouble("conf",0);}
        return reading ? WordSpeechPolicy.accept(text,words,conf,voicedSamples) : DogCommandPolicy.accept(text,words,conf,voicedSamples);
    }
    private void recognize(Ticket t){
        AudioRecord record=null;
        Recognizer recognizer=null;
        String accepted=null,problem=null;
        try {
            if(!live(t))return;
            if(model==null){
                File directory=modelPath();
                if(!live(t))return;
                model=new Model(directory.getAbsolutePath());
            }
            if(!live(t))return;
            recognizer=new Recognizer(model,(float)RATE,t.grammar);
            recognizer.setWords(true);
            int minimum=AudioRecord.getMinBufferSize(RATE,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT);
            if(minimum<=0)throw new IOException("audio format not supported");
            int bytes=Math.max(minimum*2,8192);
            try{record=recorder(MediaRecorder.AudioSource.VOICE_RECOGNITION,bytes);}catch(IllegalArgumentException ignored){}
            if(record==null)record=recorder(MediaRecorder.AudioSource.MIC,bytes);
            if(record==null)throw new IOException("microphone not ready");
            if(!live(t))return;
            record.startRecording();
            if(record.getRecordingState()!=AudioRecord.RECORDSTATE_RECORDING)throw new IOException("microphone refused");
            status(t,"listening",t.reading?"正在聆听（离线），请读出单词。":"正在聆听（离线），请说出一句英文口令。",null,false);
            short[] pcm=new short[1600];
            int voicedSamples=0;
            long deadline=SystemClock.elapsedRealtime()+LISTEN_MS;
            while(live(t)&&SystemClock.elapsedRealtime()<deadline){
                int count=record.read(pcm,0,pcm.length,AudioRecord.READ_NON_BLOCKING);
                if(count<0)throw new IOException("microphone read failed");
                if(count==0){Thread.sleep(12);continue;}
                double squares=0;
                for(int i=0;i<count;i++)squares+=(double)pcm[i]*pcm[i];
                if(Math.sqrt(squares/count)>=100)voicedSamples+=count;
                if(recognizer.acceptWaveForm(pcm,count)){
                    String result=recognizer.getResult();
                    String raw=new JSONObject(result).optString("text","").trim();
                    if(!raw.isEmpty()){
                        accepted=phrase(result,voicedSamples,t.reading);
                        if(accepted==null)problem="没有听清，请慢一点再读一次。";
                        break;
                    }
                    voicedSamples=0;
                }
            }
            if(live(t)&&accepted==null&&problem==null){
                accepted=phrase(recognizer.getFinalResult(),voicedSamples,t.reading);
                if(accepted==null)problem="没有听清，请在安静环境下再试一次。";
            }
        }catch(SecurityException e){problem="请在手机设置中允许麦克风权限。";}
        catch(InterruptedException e){Thread.currentThread().interrupt();problem="识别已停止。";}
        catch(LinkageError e){problem="内置识别引擎与当前设备不兼容。";}
        catch(Exception e){problem="内置模型或麦克风初始化失败，请重试；若仍失败，请重新编译含模型的APK。";}
        finally{
            // PCM is used only in RAM; no audio file is created. Always release recorder
            // before notifying the WebView that the recognition session has finished.
            if(record!=null){try{if(record.getRecordingState()==AudioRecord.RECORDSTATE_RECORDING)record.stop();}catch(Exception ignored){}try{record.release();}catch(Exception ignored){}}
            if(recognizer!=null){try{recognizer.close();}catch(Exception ignored){}}
        }
        if(!live(t))return;
        if(accepted!=null)status(t,"result","识别完成",accepted,true);
        else status(t,"error",problem==null?"没有听清，请再试一次。":problem,null,true);
    }
}
