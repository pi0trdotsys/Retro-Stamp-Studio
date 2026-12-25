package com.lumadateback.app.update;

import org.json.JSONException;

import java.io.IOException;
import java.util.List;

/**
 * The daily look for a new version while nobody has the app open: when to ask GitHub and when to tell the user.
 * No Android classes, so ordinary unit tests cover it; {@link UpdateNotice} is the phone it runs on.
 */
final class UpdateWatch {
    private UpdateWatch() {}

    enum Result { SWITCHED_OFF, BLOCKED, FAILED, UP_TO_DATE, IN_APP, ALREADY_SAID, BUSY, SAID }

    interface Phone {
        /** The switch in the settings of the app. */
        boolean wanted();
        /** False without the user's consent, or when they turned the notifications off in Android. */
        boolean allowed();
        /** The app is on the screen, so the user sees the new version there. */
        boolean inUse();
        /** An alarm or a recording is running. */
        boolean busy();
        /** Asks GitHub, unless the app did it a moment ago. */
        void refresh() throws IOException, JSONException;
        List<UpdateFeed.Release> releases();
        String installed();
        /** The version the user already knows about, or "". */
        String said();
        /** False when Android refused to show it. */
        boolean say(UpdateFeed.Release next, List<UpdateFeed.Release> changes);
        void remember(String version);
        /** Removes the notification: there is nothing newer any more. */
        void clear();
    }

    static Result check(Phone phone) {
        if (!phone.wanted()) return Result.SWITCHED_OFF;
        if (!phone.allowed()) return Result.BLOCKED;
        try {
            phone.refresh();
        } catch (IOException | JSONException e) {
            return Result.FAILED;
        }
        List<UpdateFeed.Release> all = phone.releases();
        String installed = phone.installed();
        UpdateFeed.Release next = UpdateFeed.newest(all, installed);
        if (next == null) {
            phone.clear();
            return Result.UP_TO_DATE;
        }
        if (phone.inUse()) return Result.IN_APP;
        if (next.version.equals(phone.said())) return Result.ALREADY_SAID;
        if (phone.busy()) return Result.BUSY;
        if (!phone.say(next, UpdateFeed.between(all, installed, next.version))) return Result.BLOCKED;
        phone.remember(next.version);
        return Result.SAID;
    }

    /** Whether to try again in an hour or so instead of tomorrow. */
    static boolean soon(Result r) {
        return r == Result.FAILED || r == Result.BUSY;
    }

    /** From 22 to 8 the notification comes without a sound. */
    static boolean quietHour(int hour) {
        return hour >= 22 || hour < 8;
    }

    /**
     * The changes for an expanded notification, at most [max] characters because Android cuts longer ones off in the
     * middle of a word. What does not fit is counted in the last line; the app itself always shows everything.
     */
    static String summary(List<UpdateFeed.Release> changes, UpdateTexts texts, int max) {
        StringBuilder out = new StringBuilder();
        int left = 0;
        for (UpdateFeed.Release r : changes) for (UpdateFeed.Line l : texts.changes(r)) if (l.kind != UpdateFeed.Kind.HEADING) left++;
        if (left == 0) return texts.noChanges();
        int room = max - texts.more(left).length() - 1;
        for (UpdateFeed.Release r : changes) {
            String title = changes.size() > 1 ? texts.version(r.version, "") : "";
            for (UpdateFeed.Line l : texts.changes(r)) {
                if (l.kind == UpdateFeed.Kind.HEADING) continue;
                String line = (title.isEmpty() ? "" : title + "\n") + (l.kind == UpdateFeed.Kind.ITEM ? "• " : "") + l.text;
                title = "";
                if (out.length() + line.length() + 1 > room) {
                    if (out.length() > 0) return out.append('\n').append(texts.more(left)).toString();
                    return line.substring(0, Math.max(0, Math.min(line.length(), max - 1))) + "…";
                }
                if (out.length() > 0) out.append('\n');
                out.append(line);
                left--;
            }
        }
        return out.toString();
    }
}
