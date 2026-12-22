package local.dashboard;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.ZonedDateTime;

/** One alarm, Monday to Friday. Stored as minutes since midnight, -1 when off. */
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

    static ZonedDateTime next(ZonedDateTime now, int minutes) {
        LocalTime at = LocalTime.of(minutes / 60, minutes % 60);
        ZonedDateTime next = now.with(at);
        while (!next.isAfter(now) || next.getDayOfWeek().compareTo(DayOfWeek.FRIDAY) > 0) next = next.plusDays(1).with(at);
        return next;
    }

    static void schedule(Context c) {
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent ring = PendingIntent.getForegroundService(c, 0,
                new Intent(c, RingService.class).setAction("ring"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        int m = minutes(c);
        if (m < 0) { alarms.cancel(ring); return; }
        ZonedDateTime next = next(ZonedDateTime.now(), m);
        PendingIntent show = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        alarms.setAlarmClock(new AlarmManager.AlarmClockInfo(next.toInstant().toEpochMilli(), show), ring);
    }
}
