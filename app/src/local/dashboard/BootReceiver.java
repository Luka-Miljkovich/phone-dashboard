package local.dashboard;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        boolean boot = Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction());
        // Powering off is the way out of a ringing alarm, so do not resume it.
        if (boot) Alarm.prefs(context).edit().putBoolean("ringing", false).commit();
        Alarm.schedule(context);
        if (boot) context.startActivity(new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
}
