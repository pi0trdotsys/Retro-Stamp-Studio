package com.lumadateback.app.update;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.ContextWrapper;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import org.json.JSONException;

import java.io.IOException;
import java.util.Calendar;
import java.util.List;

/**
 * The notification about a new version, for a user who does not open the app. Android runs {@link UpdateJob} about once
 * a day when there is internet, also after the phone restarts; nothing runs all the time and nothing wakes the phone.
 *
 * <p>It only tells. Downloading starts when the user presses "Update", with the same checks as always.
 */
public final class UpdateNotice {
    static final int JOB = 710_617_352;
    private static final int NOTIFICATION = 710_617_352;
    private static final String CHANNEL = "app_updates";
    private static final long EVERY_MS = 24 * 60 * 60 * 1000L;
    private static final long RETRY_MS = 60 * 60 * 1000L;
    private static final long FRESH_MS = 6 * 60 * 60 * 1000L;
    /** Android keeps 1024 characters of a text in a notification. */
    private static final int MAX_TEXT = 1000;
    private static final String PERMISSION = "android.permission.POST_NOTIFICATIONS";

    private static final String KEY_OFF = "notice_off";
    private static final String KEY_SAID = "notice_version";
    private static final String KEY_OFFERED = "notice_offered";
    private static final String KEY_ASKED = "notice_asked";
    private static final String KEY_OPENS = "notice_opens";
    private static final String KEY_LANGUAGE = "notice_language";

    public enum Status { ON, OFF, BLOCKED }

    private UpdateNotice() {}

    // ---- for the screen ----------------------------------------------------------------------

    /** BLOCKED: the switch is on, but Android does not let this app show notifications (yet). */
    public static Status status(Context c) {
        return !wanted(c) ? Status.OFF : allowed(c) ? Status.ON : Status.BLOCKED;
    }

    /** The switch in the settings. Turning it on asks Android for its consent when that is what is missing. */
    public static void turn(Context c, boolean on) {
        prefs(c).edit().putBoolean(KEY_OFF, !on).apply();
        if (on) {
            schedule(c);
            if (!allowed(c)) ask(c);
        } else {
            JobScheduler jobs = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (jobs != null) jobs.cancel(JOB);
            clear(c);
        }
        AppUpdater.refresh();
    }

    /**
     * Whether to explain now what the notifications are for and ask for them. Once, and not on the very first start,
     * when the user does not know the app yet. Never when they have already refused notifications from this app.
     */
    public static boolean offerDue(Context c) {
        if (Build.VERSION.SDK_INT < 33 || status(c) != Status.BLOCKED || AppUpdater.busy()) return false;
        SharedPreferences p = prefs(c);
        if (p.getBoolean(KEY_OFFERED, false) || (p.getInt(KEY_OPENS, 0) < 2 && !AppUpdater.wasUpdated(c))) return false;
        Activity activity = activity(c);
        return activity != null && c.checkSelfPermission(PERMISSION) != PackageManager.PERMISSION_GRANTED
            && !activity.shouldShowRequestPermissionRationale(PERMISSION);
    }

    /** The user has answered the explanation; [yes] shows Android's own question. */
    public static void offerAnswered(Context c, boolean yes) {
        prefs(c).edit().putBoolean(KEY_OFFERED, true).apply();
        if (yes) ask(c);
    }

    /** The language of the notification: the one the update screen uses. */
    public static void language(Context c, UpdateTexts texts) {
        if (!texts.language().equals(prefs(c).getString(KEY_LANGUAGE, ""))) prefs(c).edit().putString(KEY_LANGUAGE, texts.language()).apply();
    }

    /** Android asks only twice; after that the consent is given in its settings. */
    private static void ask(Context c) {
        Activity activity = activity(c);
        if (activity == null) return;
        channel(c); // for apps made for Android 12 and older, Android asks by itself when it sees the first channel
        SharedPreferences p = prefs(c);
        boolean canAsk = Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(PERMISSION) != PackageManager.PERMISSION_GRANTED
            && (!p.getBoolean(KEY_ASKED, false) || activity.shouldShowRequestPermissionRationale(PERMISSION));
        if (canAsk) {
            p.edit().putBoolean(KEY_ASKED, true).putBoolean(KEY_OFFERED, true).apply();
            activity.requestPermissions(new String[]{PERMISSION}, 7106);
            return;
        }
        Intent settings = Build.VERSION.SDK_INT >= 26
            ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName())
            : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", c.getPackageName(), null));
        try {
            activity.startActivity(settings);
        } catch (ActivityNotFoundException e) {
            // A phone without this screen: the switch keeps saying that Android blocks the notifications.
        }
    }

    private static Activity activity(Context c) {
        while (c instanceof ContextWrapper) {
            if (c instanceof Activity) return (Activity) c;
            c = ((ContextWrapper) c).getBaseContext();
        }
        return null;
    }

    // ---- in the background -------------------------------------------------------------------

    static void opened(Context c) {
        int opens = prefs(c).getInt(KEY_OPENS, 0);
        if (opens < 2) prefs(c).edit().putInt(KEY_OPENS, opens + 1).apply();
    }

    /** Puts the daily check in Android's plan, unless it is there already. The plan survives a restart of the phone. */
    static void schedule(Context c) {
        JobScheduler jobs = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        // Android 7.0 and older does not trust the server with the files, so a notification would lead to a failed download.
        if (jobs == null || !wanted(c) || Build.VERSION.SDK_INT < 25) return;
        for (JobInfo job : jobs.getAllPendingJobs()) {
            if (job.getId() == JOB && job.getIntervalMillis() == EVERY_MS) return;
        }
        try {
            jobs.schedule(new JobInfo.Builder(JOB, new ComponentName(c, UpdateJob.class))
                .setPeriodic(EVERY_MS)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .setBackoffCriteria(RETRY_MS, JobInfo.BACKOFF_POLICY_EXPONENTIAL)
                .build());
        } catch (RuntimeException e) {
            // A phone that refuses the plan (a missing permission, too many jobs): the app still checks when it opens.
            Log.w("UpdateNotice", "no daily check for updates", e);
        }
    }

    /** One look at GitHub, off the main thread. */
    static UpdateWatch.Result check(Context c) {
        UpdateWatch.Result result = UpdateWatch.check(new UpdateWatch.Phone() {
            @Override public boolean wanted() { return UpdateNotice.wanted(c); }
            @Override public boolean allowed() { return UpdateNotice.allowed(c); }
            @Override public boolean inUse() { return AppUpdater.inUse(); }
            @Override public boolean busy() { return AppUpdater.busy(); }
            @Override public void refresh() throws IOException, JSONException { AppUpdater.fetchUnlessFresh(c, FRESH_MS); }
            @Override public List<UpdateFeed.Release> releases() { return AppUpdater.cached(c); }
            @Override public String installed() { return AppUpdater.installedVersion(c); }
            @Override public String said() { return prefs(c).getString(KEY_SAID, ""); }
            @Override public boolean say(UpdateFeed.Release next, List<UpdateFeed.Release> changes) { return UpdateNotice.show(c, next, changes); }
            @Override public void remember(String version) { UpdateNotice.remember(c, version); }
            @Override public void clear() { UpdateNotice.clear(c); }
        });
        if (result == UpdateWatch.Result.IN_APP) AppUpdater.showCached(c);
        return result;
    }

    /** The user knows about this version, so no notification about it any more. */
    static void remember(Context c, String version) {
        prefs(c).edit().putString(KEY_SAID, version).apply();
    }

    static void clear(Context c) {
        NotificationManager notifications = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (notifications != null) notifications.cancel(NOTIFICATION);
    }

    private static boolean wanted(Context c) {
        return !prefs(c).getBoolean(KEY_OFF, false);
    }

    private static boolean allowed(Context c) {
        NotificationManager notifications = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (notifications == null || (Build.VERSION.SDK_INT >= 24 && !notifications.areNotificationsEnabled())) return false;
        NotificationChannel channel = Build.VERSION.SDK_INT >= 26 ? notifications.getNotificationChannel(CHANNEL) : null;
        return channel == null || Build.VERSION.SDK_INT < 26 || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    private static UpdateTexts texts(Context c) {
        return UpdateTexts.of(prefs(c).getString(KEY_LANGUAGE, ""));
    }

    private static void channel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        UpdateTexts texts = texts(c);
        NotificationChannel channel = new NotificationChannel(CHANNEL, texts.title(), NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription(texts.noticeSwitch());
        channel.setShowBadge(false);
        c.getSystemService(NotificationManager.class).createNotificationChannel(channel); // an existing one only gets the name
    }

    @SuppressLint("MissingPermission") // allowed() has just checked it
    @SuppressWarnings("deprecation") // the constructor without a channel is for Android 7 and older
    private static boolean show(Context c, UpdateFeed.Release next, List<UpdateFeed.Release> changes) {
        UpdateTexts texts = texts(c);
        channel(c);
        String summary = UpdateWatch.summary(changes, texts, MAX_TEXT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CHANNEL) : new Notification.Builder(c);
        b.setSmallIcon(android.R.drawable.stat_sys_download_done)
            .setContentTitle(texts.noticeTitle(String.valueOf(c.getApplicationInfo().loadLabel(c.getPackageManager())), next.version))
            .setContentText(summary.replace('\n', ' '))
            .setStyle(new Notification.BigTextStyle().bigText(summary))
            .setContentIntent(open(c, false))
            .addAction(new Notification.Action.Builder(0, texts.update(), open(c, true)).build())
            .setAutoCancel(true)
            .setOnlyAlertOnce(true)
            .setCategory(Notification.CATEGORY_RECOMMENDATION);
        // Android does such work at night too, when the phone is charging.
        if (Build.VERSION.SDK_INT >= 26 && UpdateWatch.quietHour(Calendar.getInstance().get(Calendar.HOUR_OF_DAY))) {
            b.setGroup(CHANNEL).setGroupAlertBehavior(Notification.GROUP_ALERT_SUMMARY);
        }
        NotificationManager notifications = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (notifications == null) return false;
        try {
            notifications.notify(NOTIFICATION, b.build());
            return true;
        } catch (SecurityException e) {
            return false;
        }
    }

    private static PendingIntent open(Context c, boolean install) {
        Intent intent = new Intent(c, UpdateOpenActivity.class).putExtra(UpdateOpenActivity.INSTALL, install)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getActivity(c, install ? 1 : 0, intent, flags);
    }

    private static SharedPreferences prefs(Context c) {
        return AppUpdater.prefs(c);
    }
}
