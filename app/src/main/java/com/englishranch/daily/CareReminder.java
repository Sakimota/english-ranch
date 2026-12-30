package com.englishranch.daily;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public class CareReminder extends BroadcastReceiver {
    static final String PREFS="ranch_reminders_v1";
    private static final String ALARM="com.englishranch.daily.dragon.CARE";
    private static final String CHANNEL="ranch_care";
    static void schedule(Context context){
        SharedPreferences p=context.getSharedPreferences(PREFS,Context.MODE_PRIVATE);
        AlarmManager am=(AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        Intent intent=new Intent(context,CareReminder.class).setAction(ALARM);
        PendingIntent pi=PendingIntent.getBroadcast(context,11,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        if(am==null)return;am.cancel(pi);
        if(!p.getBoolean("enabled",false))return;
        String t=p.getString("time","19:00");
        int hour=19,minute=0;
        try{hour=Integer.parseInt(t.substring(0,2));minute=Integer.parseInt(t.substring(3,5));}catch(Exception ignored){}
        Calendar next=Calendar.getInstance();next.set(Calendar.HOUR_OF_DAY,hour);next.set(Calendar.MINUTE,minute);next.set(Calendar.SECOND,0);next.set(Calendar.MILLISECOND,0);
        if(next.getTimeInMillis()<=System.currentTimeMillis())next.add(Calendar.DAY_OF_YEAR,1);
        // Inexact alarm preserves battery and does not require exact-alarm permission.
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),pi);
    }
    @Override public void onReceive(Context context,Intent intent){
        if(!ALARM.equals(intent.getAction())){schedule(context);return;}
        SharedPreferences p=context.getSharedPreferences(PREFS,Context.MODE_PRIVATE);
        if(p.getBoolean("enabled",false)){
            String today=new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date());
            boolean current=today.equals(p.getString("date",""));
            int pending=current?p.getInt("pending",0):p.getInt("active",1);
            int ready=p.getInt("ready",0);
            if(pending>0||ready>0)notifyCare(context,current,pending,ready);
        }
        schedule(context);
    }
    private static void notifyCare(Context c,boolean current,int pending,int ready){
        if(Build.VERSION.SDK_INT>=33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return;
        NotificationManager manager=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);if(manager==null)return;
        if(Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(new NotificationChannel(CHANNEL,"牧场照料提醒",NotificationManager.IMPORTANCE_DEFAULT));
        Intent launch=new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent open=PendingIntent.getActivity(c,12,launch,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        String body=current?(pending>0?"还有 "+pending+" 项待浇水或喂食":"今天的照料都完成啦")+(ready>0?"，还有可收获的农产品。":"，快来看看牧场吧！"):"今天的小牧场在等你，打开 App 检查浇水、喂食和收获。";
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,CHANNEL):new Notification.Builder(c);
        b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("英语牧场·龙龙版 🐲").setContentText(body)
            .setStyle(new Notification.BigTextStyle().bigText(body)).setContentIntent(open).setAutoCancel(true);
        try{manager.notify(23,b.build());}catch(SecurityException ignored){}
    }
}
