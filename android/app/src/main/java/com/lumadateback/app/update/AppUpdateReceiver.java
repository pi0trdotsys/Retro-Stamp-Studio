package com.lumadateback.app.update;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

/**
 * Android's answers about the update: it wants the user's confirmation, or it says how the install ended. Also the
 * first moment of the new version: the notification about it goes away and the daily check stays planned.
 */
public final class AppUpdateReceiver extends BroadcastReceiver {
    @SuppressWarnings("deprecation") // the typed getParcelableExtra needs API 33
    @Override
    public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
            UpdateNotice.clear(context);
            UpdateNotice.schedule(context.getApplicationContext());
            return;
        }
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        Intent confirm = status == PackageInstaller.STATUS_PENDING_USER_ACTION ? (Intent) intent.getParcelableExtra(Intent.EXTRA_INTENT) : null;
        AppUpdater.onInstallStatus(context.getApplicationContext(), status, confirm);
    }
}
