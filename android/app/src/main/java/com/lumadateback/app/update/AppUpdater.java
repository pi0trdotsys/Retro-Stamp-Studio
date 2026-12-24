package com.lumadateback.app.update;

import android.app.Activity;
import android.app.Application;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArraySet;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Updates from inside the app. Finds a newer release of this project on GitHub, shows everything that changed since
 * the installed version, downloads the APK, checks it and hands it to Android's installer.
 *
 * <p>Privacy: the only request is the public list of this repository's releases, without an account or identifiers.
 *
 * <p>Safety: the file has to come from this repository's releases, match the SHA-256 published by GitHub, be this very
 * app in a newer version and be signed with the same key as the installed one (Android checks the key again).
 *
 * <p>Use: {@link #start} once from onCreate; the screen follows {@link #listen} and calls {@link #check},
 * {@link #update} and {@link #later}. All public methods are for the main thread. {@link UpdateNotice} looks for new
 * versions while nobody has the app open.
 */
public final class AppUpdater {
    public static final String REPO = "pi0trdotsys/Retro-Stamp-Studio";
    private static final boolean PRERELEASES = false;

    private static final long CHECK_EVERY_MS = 6 * 60 * 60 * 1000L;
    private static final long LATER_MS = 24 * 60 * 60 * 1000L;
    private static final int PAGE = 30;
    private static final int MAX_PAGES = 5;
    private static final int MAX_LIST_BYTES = 4 * 1024 * 1024;
    private static final long MAX_APK_BYTES = 300L * 1024 * 1024;

    private static final String KEY_FEED = "feed";
    private static final String KEY_CHECKED = "checked_at";
    private static final String KEY_LATER = "later_version";
    private static final String KEY_LATER_AT = "later_at";
    private static final String KEY_SEEN = "seen_version";

    public enum Phase { IDLE, CHECKING, UP_TO_DATE, AVAILABLE, DOWNLOADING, INSTALLING, FAILED }

    public enum Problem { OFFLINE, LIMIT, SERVER, DAMAGED, OTHER_APP, NOT_NEWER, OTHER_KEY, NO_SPACE, CANCELLED, BUSY, REFUSED }

    /** What the update screen shows. */
    public static final class State {
        public final Phase phase;
        /** The version on offer; null when there is nothing newer. */
        public final UpdateFeed.Release release;
        /** Every version the user does not have yet, newest first, each with all its changes. */
        public final List<UpdateFeed.Release> changes;
        /** 0 to 100 while downloading, -1 when the size is unknown. */
        public final int percent;
        /** Why the last step failed; null unless the phase is FAILED. */
        public final Problem problem;

        State(Phase phase, UpdateFeed.Release release, List<UpdateFeed.Release> changes, int percent, Problem problem) {
            this.phase = phase;
            this.release = release;
            this.changes = changes;
            this.percent = percent;
            this.problem = problem;
        }

        State with(Phase next, int nextPercent) {
            return new State(next, release, changes, nextPercent, null);
        }

        public boolean working() {
            return phase == Phase.CHECKING || phase == Phase.DOWNLOADING || phase == Phase.INSTALLING;
        }
    }

    public interface Listener {
        void onUpdateState(State state);
    }

    private static final class Refused extends IOException {
        final Problem problem;

        Refused(Problem problem) {
            super(problem.name());
            this.problem = problem;
        }
    }

    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final ExecutorService WORKER = Executors.newSingleThreadExecutor();
    private static final Set<Listener> LISTENERS = new CopyOnWriteArraySet<>();

    private static State state = new State(Phase.IDLE, null, Collections.<UpdateFeed.Release>emptyList(), -1, null);
    private static boolean started;
    private static volatile boolean busy;
    private static volatile int visible;
    /** The user has come from the notification and the update screen has not opened yet. */
    private static boolean openAsked;
    /** Android's confirmation window, kept so that the button can open it again. */
    private static Intent confirmation;

    private AppUpdater() {}

    // ---- for the screen ----------------------------------------------------------------------

    /** From now on the app looks for a new version by itself: when it opens or returns, at most every 6 hours. */
    public static void start(Application app) {
        if (started) return;
        started = true;
        WORKER.execute(() -> {
            UpdateNotice.schedule(app);
            if (fromCache(app).release == null) UpdateNotice.clear(app);
        });
        app.registerActivityLifecycleCallbacks(new Application.ActivityLifecycleCallbacks() {
            @Override public void onActivityStarted(Activity a) {
                if (a instanceof UpdateOpenActivity) return;
                visible = visible + 1;
                if (visible == 1) onForeground(app);
            }

            @Override public void onActivityStopped(Activity a) {
                if (visible > 0 && !(a instanceof UpdateOpenActivity)) visible = visible - 1;
            }

            @Override public void onActivityResumed(Activity a) {
                refresh(); // back from Android's question or settings, where the notifications may have been allowed
            }

            @Override public void onActivityCreated(Activity a, Bundle b) {}
            @Override public void onActivityPaused(Activity a) {}
            @Override public void onActivitySaveInstanceState(Activity a, Bundle b) {}
            @Override public void onActivityDestroyed(Activity a) {}
        });
    }

    public static State state() {
        return state;
    }

    /** Calls back on the main thread, at once with the current state and then on every change. */
    public static void listen(Listener listener) {
        LISTENERS.add(listener);
        listener.onUpdateState(state);
    }

    public static void unlisten(Listener listener) {
        LISTENERS.remove(listener);
    }

    /** Set while something must not be interrupted (an alarm, a recording): the app then offers and installs nothing. */
    public static void setBusy(boolean value) {
        busy = value;
        State s = state;
        set(!value && s.problem == Problem.BUSY ? s.with(Phase.AVAILABLE, -1) : s);
    }

    static boolean busy() {
        return busy;
    }

    /** Whether the app is on the screen now. */
    static boolean inUse() {
        return visible > 0;
    }

    /** True after the user pressed the notification: open the update screen, then call {@link #openDone}. */
    public static boolean openAsked() {
        return openAsked;
    }

    public static void openDone() {
        if (!openAsked) return;
        openAsked = false;
        refresh();
    }

    /** From the notification: the update screen opens and, after "Update", the download starts at once. */
    static void openFromNotice(Context c, boolean install) {
        openAsked = true;
        if (!state.working()) set(fromCache(c.getApplicationContext()));
        else refresh();
        if (state.release == null) check(c);
        else if (install) update(c);
    }

    /** The "check for updates" button. */
    public static void check(Context c) {
        Context app = c.getApplicationContext();
        if (state.working()) return;
        set(state.with(Phase.CHECKING, -1));
        WORKER.execute(() -> {
            try {
                fetch(app);
                post(fromCache(app));
            } catch (IOException | JSONException e) {
                fail(app, problemOf(e));
            }
        });
    }

    /** Downloads, checks and installs the version on offer. A second call opens Android's confirmation again. */
    public static void update(Context c) {
        Context app = c.getApplicationContext();
        State s = state;
        if (s.phase == Phase.INSTALLING && confirmation != null) openConfirmation(app);
        if (s.release == null || s.working()) return;
        UpdateNotice.remember(app, s.release.version);
        if (busy) {
            set(new State(Phase.FAILED, s.release, s.changes, -1, Problem.BUSY));
            return;
        }
        set(s.with(Phase.DOWNLOADING, 0));
        WORKER.execute(() -> {
            File apk = new File(app.getCacheDir(), "app-update.apk");
            try {
                download(app, s, apk);
                Problem problem = verify(app, apk);
                if (problem != null) throw new Refused(problem);
                if (busy) throw new Refused(Problem.BUSY); // it has started while the file was coming down
                post(s.with(Phase.INSTALLING, -1));
                install(app, apk);
            } catch (IOException e) {
                fail(app, problemOf(e));
            } catch (PackageManager.NameNotFoundException | RuntimeException e) {
                fail(app, Problem.REFUSED);
            } finally {
                apk.delete();
            }
        });
    }

    /** "Later": the app does not offer this version by itself again for a day. */
    public static void later(Context c) {
        if (state.release == null) return;
        prefs(c).edit().putString(KEY_LATER, state.release.version).putLong(KEY_LATER_AT, System.currentTimeMillis()).apply();
        UpdateNotice.remember(c, state.release.version);
        UpdateNotice.clear(c);
    }

    /** Whether the app should show the new version by itself now. */
    public static boolean offerDue(Context c) {
        State s = state;
        if (s.phase != Phase.AVAILABLE || busy) return false;
        SharedPreferences p = prefs(c);
        long ago = System.currentTimeMillis() - p.getLong(KEY_LATER_AT, 0);
        return !s.release.version.equals(p.getString(KEY_LATER, "")) || ago < 0 || ago >= LATER_MS;
    }

    /** Changes to show once after an update: everything between the version last used and this one. */
    public static List<UpdateFeed.Release> whatsNew(Context c) {
        String installed = installedVersion(c);
        String seen = prefs(c).getString(KEY_SEEN, "");
        if (seen.isEmpty() && !wasUpdated(c)) {
            whatsNewSeen(c);
            return Collections.emptyList();
        }
        List<UpdateFeed.Release> all = cached(c);
        if (!seen.isEmpty()) return UpdateFeed.between(all, seen, installed);
        // Updated from a version that had no updater yet, so it is not known which one that was.
        for (UpdateFeed.Release r : all) {
            if (UpdateFeed.compare(r.version, installed) == 0) return Collections.singletonList(r);
        }
        return Collections.emptyList();
    }

    public static void whatsNewSeen(Context c) {
        prefs(c).edit().putString(KEY_SEEN, installedVersion(c)).apply();
    }

    /** Changes of the installed version and the earlier ones, newest first, as far as they are known. */
    public static List<UpdateFeed.Release> history(Context c) {
        return UpdateFeed.between(cached(c), "0", installedVersion(c));
    }

    public static String installedVersion(Context c) {
        try {
            String name = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName;
            return name == null ? "" : name;
        } catch (PackageManager.NameNotFoundException e) {
            return "";
        }
    }

    static boolean wasUpdated(Context c) {
        try {
            PackageInfo p = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return p.lastUpdateTime > p.firstInstallTime;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    /** False until the user has allowed this app to install updates; Android asks for it on the first one. */
    public static boolean allowed(Context c) {
        return Build.VERSION.SDK_INT < 26 || c.getPackageManager().canRequestPackageInstalls();
    }

    // ---- looking for a new version -----------------------------------------------------------

    private static void onForeground(Context app) {
        UpdateNotice.opened(app);
        if (state.phase == Phase.INSTALLING && !installPending(app)) set(fromCache(app));
        if (state.working()) return;
        WORKER.execute(() -> {
            postUnlessWorking(fromCache(app));
            try {
                if (fetchUnlessFresh(app, CHECK_EVERY_MS)) postUnlessWorking(fromCache(app));
            } catch (IOException | JSONException e) {
                // Nobody asked for this check, so a missing network stays silent; the next return to the app tries again.
            }
        });
    }

    /** False when the list on the phone is younger than [age], so GitHub was not asked. */
    static boolean fetchUnlessFresh(Context app, long age) throws IOException, JSONException {
        long ago = System.currentTimeMillis() - prefs(app).getLong(KEY_CHECKED, 0);
        if (ago >= 0 && ago < age) return false;
        fetch(app);
        return true;
    }

    /** Runs after the check or download that may be going on. */
    static void background(Runnable work) {
        WORKER.execute(work);
    }

    /** Shows on the screen what a check in the background has found. */
    static void showCached(Context app) {
        postUnlessWorking(fromCache(app));
    }

    /** Reads the releases page by page until it reaches the installed version, so that no change is left out. */
    private static void fetch(Context app) throws IOException, JSONException {
        String installed = installedVersion(app);
        JSONArray all = new JSONArray();
        boolean reached = false;
        for (int page = 1; page <= MAX_PAGES && !reached; page++) {
            JSONArray part;
            try (Source source = open(app, "https://api.github.com/repos/" + REPO + "/releases?per_page=" + PAGE + "&page=" + page)) {
                part = new JSONArray(source.text());
            }
            reached = part.length() < PAGE;
            for (int i = 0; i < part.length(); i++) {
                JSONObject r = part.getJSONObject(i);
                all.put(r);
                String tag = r.optString("tag_name");
                if (UpdateFeed.validVersion(tag) && UpdateFeed.compare(tag, installed) <= 0) reached = true;
            }
        }
        prefs(app).edit().putString(KEY_FEED, UpdateFeed.compact(all).toString()).putLong(KEY_CHECKED, System.currentTimeMillis()).apply();
    }

    static List<UpdateFeed.Release> cached(Context c) {
        try {
            return UpdateFeed.parse(new JSONArray(prefs(c).getString(KEY_FEED, "[]")), REPO, PRERELEASES);
        } catch (JSONException e) {
            return Collections.emptyList();
        }
    }

    private static State fromCache(Context c) {
        List<UpdateFeed.Release> all = cached(c);
        String installed = installedVersion(c);
        UpdateFeed.Release next = UpdateFeed.newest(all, installed);
        if (next != null) return new State(Phase.AVAILABLE, next, UpdateFeed.between(all, installed, next.version), -1, null);
        Phase phase = prefs(c).contains(KEY_CHECKED) ? Phase.UP_TO_DATE : Phase.IDLE;
        return new State(phase, null, Collections.<UpdateFeed.Release>emptyList(), -1, null);
    }

    // ---- download and checks -----------------------------------------------------------------

    /** An answer from GitHub (or, in a debug build only, a file from the "update-test" folder). */
    private static final class Source implements Closeable {
        final InputStream in;
        final long length;
        private final HttpURLConnection connection;

        Source(InputStream in, long length, HttpURLConnection connection) {
            this.in = in;
            this.length = length;
            this.connection = connection;
        }

        String text() throws IOException {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[16 * 1024];
            for (int n = in.read(buffer); n >= 0; n = in.read(buffer)) {
                out.write(buffer, 0, n);
                if (out.size() > MAX_LIST_BYTES) throw new Refused(Problem.SERVER);
            }
            return out.toString("UTF-8");
        }

        @Override public void close() throws IOException {
            in.close();
            if (connection != null) connection.disconnect();
        }
    }

    private static Source open(Context app, String address) throws IOException {
        File test = new File(app.getFilesDir(), "update-test");
        if ((app.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0 && test.isDirectory()) {
            File file = new File(test, address.contains("/releases?") ? "releases.json" : address.substring(address.lastIndexOf('/') + 1));
            return new Source(new FileInputStream(file), file.length(), null);
        }
        HttpURLConnection connection = (HttpURLConnection) new URL(address).openConnection();
        connection.setConnectTimeout(15_000);
        connection.setReadTimeout(30_000);
        connection.setRequestProperty("User-Agent", REPO.substring(REPO.indexOf('/') + 1) + "-update-check");
        int code = connection.getResponseCode();
        if (code == 200) return new Source(connection.getInputStream(), Build.VERSION.SDK_INT >= 24 ? connection.getContentLengthLong() : connection.getContentLength(), connection);
        connection.disconnect();
        throw new Refused(code == 403 || code == 429 ? Problem.LIMIT : Problem.SERVER);
    }

    private static void download(Context app, State s, File apk) throws IOException {
        UpdateFeed.Release r = s.release;
        if (!UpdateFeed.trusted(r.apkUrl, REPO)) throw new Refused(Problem.OTHER_APP);
        MessageDigest digest = newSha256();
        long done = 0;
        int shown = 0;
        try (Source source = open(app, r.apkUrl); OutputStream out = new FileOutputStream(apk)) {
            long total = r.apkSize > 0 ? r.apkSize : source.length;
            byte[] buffer = new byte[64 * 1024];
            for (int n = source.in.read(buffer); n >= 0; n = source.in.read(buffer)) {
                out.write(buffer, 0, n);
                digest.update(buffer, 0, n);
                done += n;
                if (done > MAX_APK_BYTES) throw new Refused(Problem.DAMAGED);
                int percent = total > 0 ? (int) Math.min(100, done * 100 / total) : -1;
                if (percent != shown) {
                    shown = percent;
                    post(s.with(Phase.DOWNLOADING, percent));
                }
            }
        }
        if (r.apkSize > 0 && done != r.apkSize) throw new Refused(Problem.DAMAGED);
        if (!r.sha256.isEmpty() && !r.sha256.equals(hex(digest.digest()))) throw new Refused(Problem.DAMAGED);
    }

    /** Null when the file may be installed over this app. */
    @SuppressWarnings("deprecation") // GET_SIGNATURES: Android 9 fills in nothing else for a file
    private static Problem verify(Context app, File apk) throws PackageManager.NameNotFoundException {
        PackageManager pm = app.getPackageManager();
        int flags = PackageManager.GET_SIGNATURES | (Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : 0);
        PackageInfo mine = pm.getPackageInfo(app.getPackageName(), flags);
        PackageInfo offered = pm.getPackageArchiveInfo(apk.getPath(), flags);
        if (offered == null) return Problem.DAMAGED;
        if (!app.getPackageName().equals(offered.packageName)) return Problem.OTHER_APP;
        if (versionCode(offered) <= versionCode(mine)) return Problem.NOT_NEWER;
        Set<String> own = signers(mine, false);
        return own.isEmpty() || !signers(offered, true).containsAll(own) ? Problem.OTHER_KEY : null;
    }

    @SuppressWarnings("deprecation")
    private static long versionCode(PackageInfo p) {
        return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode;
    }

    /** Fingerprints of the signing certificates; with [history] also the earlier ones, if the key was ever rotated. */
    @SuppressWarnings("deprecation")
    private static Set<String> signers(PackageInfo p, boolean history) {
        Signature[] found = null;
        if (Build.VERSION.SDK_INT >= 28 && p.signingInfo != null) {
            found = history && !p.signingInfo.hasMultipleSigners()
                ? p.signingInfo.getSigningCertificateHistory() : p.signingInfo.getApkContentsSigners();
        }
        if (found == null || found.length == 0) found = p.signatures;
        Set<String> out = new HashSet<>();
        if (found != null) for (Signature s : found) out.add(hex(newSha256().digest(s.toByteArray())));
        return out;
    }

    private static MessageDigest newSha256() {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e); // every Android has it
        }
    }

    private static String hex(byte[] bytes) {
        StringBuilder out = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) out.append(String.format(Locale.ROOT, "%02x", b));
        return out.toString();
    }

    // ---- installing --------------------------------------------------------------------------

    private static void install(Context app, File apk) throws IOException {
        PackageInstaller installer = app.getPackageManager().getPackageInstaller();
        for (PackageInstaller.SessionInfo old : installer.getMySessions()) {
            try {
                installer.abandonSession(old.getSessionId());
            } catch (RuntimeException e) {
                // It has just finished on its own.
            }
        }
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(app.getPackageName());
        params.setSize(apk.length());
        // From Android 12 the system may skip its question when an app updates itself.
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = installer.createSession(params);
        try (PackageInstaller.Session session = installer.openSession(id)) {
            try (InputStream in = new FileInputStream(apk); OutputStream out = session.openWrite("app.apk", 0, apk.length())) {
                byte[] buffer = new byte[64 * 1024];
                for (int n = in.read(buffer); n >= 0; n = in.read(buffer)) out.write(buffer, 0, n);
                session.fsync(out);
            }
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            session.commit(PendingIntent.getBroadcast(app, id, new Intent(app, AppUpdateReceiver.class), flags).getIntentSender());
        }
    }

    static void onInstallStatus(Context app, int status, Intent confirm) {
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION && confirm != null) {
            confirmation = confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            openConfirmation(app);
            return;
        }
        confirmation = null;
        if (status == PackageInstaller.STATUS_SUCCESS) set(fromCache(app));
        else if (status == PackageInstaller.STATUS_FAILURE_ABORTED) fail(app, Problem.CANCELLED);
        else if (status == PackageInstaller.STATUS_FAILURE_CONFLICT) fail(app, Problem.OTHER_KEY);
        else if (status == PackageInstaller.STATUS_FAILURE_STORAGE) fail(app, Problem.NO_SPACE);
        else fail(app, Problem.REFUSED);
    }

    private static void openConfirmation(Context app) {
        try {
            app.startActivity(confirmation);
        } catch (ActivityNotFoundException | SecurityException e) {
            fail(app, Problem.REFUSED);
        }
    }

    private static boolean installPending(Context app) {
        return !app.getPackageManager().getPackageInstaller().getMySessions().isEmpty();
    }

    // ---- state -------------------------------------------------------------------------------

    private static void fail(Context app, Problem problem) {
        State s = fromCache(app);
        post(new State(Phase.FAILED, s.release, s.changes, -1, problem));
    }

    private static Problem problemOf(Exception e) {
        if (e instanceof Refused) return ((Refused) e).problem;
        if (e instanceof JSONException) return Problem.SERVER;
        String message = String.valueOf(e.getMessage());
        return message.contains("ENOSPC") ? Problem.NO_SPACE : Problem.OFFLINE;
    }

    private static void post(State next) {
        if (Looper.myLooper() == Looper.getMainLooper()) set(next);
        else MAIN.post(() -> set(next));
    }

    /** For checks nobody asked for: they must not hide a download that has started meanwhile. */
    private static void postUnlessWorking(State next) {
        MAIN.post(() -> {
            if (!state.working()) set(next);
        });
    }

    /** Tells the screens to look again, although the update itself has not moved on. */
    static void refresh() {
        State s = state;
        set(new State(s.phase, s.release, s.changes, s.percent, s.problem));
    }

    private static void set(State next) {
        state = next;
        for (Listener l : LISTENERS) l.onUpdateState(next);
    }

    static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences("app_update", Context.MODE_PRIVATE);
    }
}
