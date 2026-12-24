package com.lumadateback.app.update;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.List;
import java.util.Locale;

/** Bridge between the update screen in the web part (app-update.ts) and {@link AppUpdater}. */
@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin implements AppUpdater.Listener {
    private UpdateTexts texts = UpdateTexts.auto();

    @Override
    public void load() {
        AppUpdater.start(getActivity().getApplication());
        AppUpdater.listen(this);
    }

    @Override
    protected void handleOnDestroy() {
        AppUpdater.unlisten(this);
    }

    @Override
    public void onUpdateState(AppUpdater.State s) {
        notifyListeners("state", brief(s));
    }

    /** Everything the screen needs. `polish` chooses the language of the messages. */
    @PluginMethod
    public void get(PluginCall call) {
        onMain(() -> {
            Boolean polish = call.getBoolean("polish");
            if (polish != null) texts = new UpdateTexts(polish);
            AppUpdater.State s = AppUpdater.state();
            JSObject out = brief(s);
            out.put("installed", AppUpdater.installedVersion(getContext()));
            out.put("offer", AppUpdater.offerDue(getContext()));
            out.put("hint", AppUpdater.allowed(getContext()) ? "" : texts.firstTime());
            out.put("changes", releases(s.changes));
            out.put("news", releases(AppUpdater.whatsNew(getContext())));
            out.put("history", releases(AppUpdater.history(getContext())));
            call.resolve(out);
        });
    }

    @PluginMethod
    public void check(PluginCall call) {
        run(call, () -> AppUpdater.check(getContext()));
    }

    @PluginMethod
    public void update(PluginCall call) {
        run(call, () -> AppUpdater.update(getContext()));
    }

    @PluginMethod
    public void later(PluginCall call) {
        run(call, () -> AppUpdater.later(getContext()));
    }

    @PluginMethod
    public void newsSeen(PluginCall call) {
        run(call, () -> AppUpdater.whatsNewSeen(getContext()));
    }

    private void run(PluginCall call, Runnable action) {
        onMain(() -> {
            action.run();
            call.resolve();
        });
    }

    private void onMain(Runnable action) {
        getActivity().runOnUiThread(action);
    }

    /** Sent on every change, also for each percent of the download, so without the lists. */
    private JSObject brief(AppUpdater.State s) {
        JSObject out = new JSObject();
        out.put("phase", s.phase.name().toLowerCase(Locale.ROOT));
        out.put("version", s.release == null ? "" : s.release.version);
        out.put("percent", s.percent);
        out.put("message", texts.status(s));
        return out;
    }

    private JSArray releases(List<UpdateFeed.Release> releases) {
        JSArray out = new JSArray();
        for (UpdateFeed.Release r : releases) {
            JSArray lines = new JSArray();
            for (UpdateFeed.Line l : r.changes) {
                JSObject line = new JSObject();
                line.put("kind", l.kind.name().toLowerCase(Locale.ROOT));
                line.put("text", l.text);
                lines.put(line);
            }
            JSObject release = new JSObject();
            release.put("title", texts.version(r.version, r.date));
            release.put("version", r.version);
            release.put("lines", lines);
            out.put(release);
        }
        return out;
    }
}
