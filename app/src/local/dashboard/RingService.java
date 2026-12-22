package local.dashboard;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.os.IBinder;
import android.util.Log;

/** Rings until MainActivity stops it. A service, so leaving the dashboard does not silence it. */
public class RingService extends Service {
    private static final int RATE = 22050;
    private AudioTrack sound;

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        // A null intent means Android restarted us after a crash: only carry on if we were ringing.
        boolean alarm = intent != null && "ring".equals(intent.getAction());
        getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel("alarm", "Alarm", NotificationManager.IMPORTANCE_HIGH));
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent tap = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE);
        startForeground(1, new Notification.Builder(this, "alarm").setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle("Alarm").setContentText("Raise both arms 5 times to stop it").setContentIntent(tap)
                .setCategory(Notification.CATEGORY_ALARM).setOngoing(true).build(),
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        if (alarm) {
            Alarm.prefs(this).edit().putBoolean("ringing", true).commit();
            Alarm.schedule(this);
        } else if (!Alarm.prefs(this).getBoolean("ringing", false)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (sound == null) play();
        startActivity(open);
        return START_STICKY;
    }

    private void play() {
        // Generated, not a ringtone file, so a missing sound can never mean a silent alarm.
        short[] wave = new short[RATE];
        for (int i = 0; i < wave.length; i++) {
            int step = i / (RATE / 8);
            double hz = step % 2 == 0 ? 880 : 1175;
            if (step < 4) wave[i] = (short) (26000 * Math.sin(2 * Math.PI * hz * i / RATE));
        }
        sound = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(wave.length * 2).build();
        sound.write(wave, 0, wave.length);
        sound.setLoopPoints(0, wave.length, -1);
        sound.play();
        try {
            AudioManager audio = getSystemService(AudioManager.class);
            int loud = (int) Math.ceil(audio.getStreamMaxVolume(AudioManager.STREAM_ALARM) * .8);
            if (audio.getStreamVolume(AudioManager.STREAM_ALARM) < loud) audio.setStreamVolume(AudioManager.STREAM_ALARM, loud, 0);
        } catch (SecurityException e) {
            Log.w("Dashboard", "Could not raise alarm volume", e);
        }
    }

    @Override public void onDestroy() {
        if (sound != null) sound.release();
        super.onDestroy();
    }
}
