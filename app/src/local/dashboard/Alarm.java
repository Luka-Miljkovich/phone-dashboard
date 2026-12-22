package local.dashboard;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.time.LocalTime;
import java.time.ZonedDateTime;

/** One daily alarm. Stored as minutes since midnight, -1 when off. */
class Alarm {
    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("alarm", Context.MODE_PRIVATE);
    }

    static int minutes(Context c) {
        return prefs(c).getInt("minutes", -1);
    }

    static void set(Context c, int minutes) {
        prefs(c).edit().putInt("minutes", minutes).commit();
        schedule(c);
    }

    static void schedule(Context c) {
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent ring = PendingIntent.getForegroundService(c, 0,
                new Intent(c, RingService.class).setAction("ring"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        int m = minutes(c);
        if (m < 0) { alarms.cancel(ring); return; }
        ZonedDateTime now = ZonedDateTime.now();
        LocalTime at = LocalTime.of(m / 60, m % 60);
        ZonedDateTime next = now.with(at);
        if (!next.isAfter(now)) next = now.plusDays(1).with(at);
        PendingIntent show = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        alarms.setAlarmClock(new AlarmManager.AlarmClockInfo(next.toInstant().toEpochMilli(), show), ring);
    }
}
