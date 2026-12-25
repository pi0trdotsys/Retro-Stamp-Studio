package com.lumadateback.app.update;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.Test;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

public class UpdateWatchTest {
    private static final String REPO = "pi0trdotsys/Demo-App";

    /** A phone with version 1.0.0 whose owner wants the notifications; each test changes one thing. */
    private static final class FakePhone implements UpdateWatch.Phone {
        boolean wanted = true;
        boolean allowed = true;
        boolean inUse;
        boolean busy;
        boolean shows = true;
        Exception github;
        String installed = "1.0.0";
        String said = "";
        JSONArray releases = new JSONArray();
        int asked;
        int cleared;
        final List<String> notices = new ArrayList<>();

        FakePhone release(String tag, String body) throws Exception {
            releases.put(new JSONObject().put("tag_name", tag).put("body", body).put("assets", new JSONArray().put(new JSONObject()
                .put("name", "app.apk").put("browser_download_url", "https://github.com/" + REPO + "/releases/download/" + tag + "/app.apk"))));
            return this;
        }

        @Override public boolean wanted() { return wanted; }
        @Override public boolean allowed() { return allowed; }
        @Override public boolean inUse() { return inUse; }
        @Override public boolean busy() { return busy; }
        @Override public void refresh() throws IOException, JSONException {
            asked++;
            if (github instanceof IOException) throw (IOException) github;
            if (github instanceof JSONException) throw (JSONException) github;
        }
        @Override public List<UpdateFeed.Release> releases() { return UpdateFeed.parse(releases, REPO, false); }
        @Override public String installed() { return installed; }
        @Override public String said() { return said; }
        @Override public boolean say(UpdateFeed.Release next, List<UpdateFeed.Release> changes) {
            if (shows) notices.add(next.version + "\n" + UpdateWatch.summary(changes, new UpdateTexts(false), 1000));
            return shows;
        }
        @Override public void remember(String version) { said = version; }
        @Override public void clear() { cleared++; }
    }

    @Test public void tellsAboutANewVersionWithEverythingThatChanged() throws Exception {
        FakePhone phone = new FakePhone().release("v1.2.0", "- b").release("v1.1.0", "- a").release("v1.0.0", "- old");
        assertEquals(UpdateWatch.Result.SAID, UpdateWatch.check(phone));
        assertEquals("[1.2.0\nVersion 1.2.0\n• b\nVersion 1.1.0\n• a]", phone.notices.toString());
    }

    @Test public void tellsAboutEachVersionOnlyOnce() throws Exception {
        FakePhone phone = new FakePhone().release("v1.1.0", "- a");
        UpdateWatch.check(phone);
        assertEquals(UpdateWatch.Result.ALREADY_SAID, UpdateWatch.check(phone));
        assertEquals(1, phone.notices.size());
        phone.release("v1.2.0", "- b");
        assertEquals(UpdateWatch.Result.SAID, UpdateWatch.check(phone));
        assertEquals(2, phone.notices.size());
    }

    @Test public void takesTheNotificationAwayWhenThereIsNothingNewer() throws Exception {
        FakePhone phone = new FakePhone().release("v1.1.0", "- a");
        UpdateWatch.check(phone);
        phone.installed = "1.1.0";
        assertEquals(UpdateWatch.Result.UP_TO_DATE, UpdateWatch.check(phone));
        assertEquals(1, phone.cleared);
    }

    @Test public void staysSilentAndTriesAgainSoonWithoutInternetOrOverTheLimit() throws Exception {
        for (Exception problem : new Exception[]{new IOException("offline"), new IOException("LIMIT"), new JSONException("not a list")}) {
            FakePhone phone = new FakePhone().release("v1.1.0", "- a");
            phone.github = problem;
            UpdateWatch.Result result = UpdateWatch.check(phone);
            assertEquals(UpdateWatch.Result.FAILED, result);
            assertTrue(UpdateWatch.soon(result));
            assertEquals("", phone.said);
            phone.github = null;
            assertEquals(UpdateWatch.Result.SAID, UpdateWatch.check(phone));
        }
    }

    @Test public void withoutConsentAsksNobodyAndTellsOnceItIsGiven() throws Exception {
        FakePhone phone = new FakePhone().release("v1.1.0", "- a");
        phone.allowed = false;
        assertEquals(UpdateWatch.Result.BLOCKED, UpdateWatch.check(phone));
        assertEquals(0, phone.asked);
        phone.allowed = true;
        phone.shows = false;
        assertEquals(UpdateWatch.Result.BLOCKED, UpdateWatch.check(phone));
        phone.shows = true;
        assertEquals(UpdateWatch.Result.SAID, UpdateWatch.check(phone));
    }

    @Test public void doesNothingWhenSwitchedOff() throws Exception {
        FakePhone phone = new FakePhone().release("v1.1.0", "- a");
        phone.wanted = false;
        assertEquals(UpdateWatch.Result.SWITCHED_OFF, UpdateWatch.check(phone));
        assertEquals(0, phone.asked);
        assertTrue(phone.notices.isEmpty());
    }

    @Test public void leavesItToTheScreenWhileTheAppIsOpen() throws Exception {
        FakePhone phone = new FakePhone().release("v1.1.0", "- a");
        phone.inUse = true;
        assertEquals(UpdateWatch.Result.IN_APP, UpdateWatch.check(phone));
        assertTrue(phone.notices.isEmpty());
        assertEquals("", phone.said);
    }

    @Test public void waitsForTheEndOfAnAlarmOrARecording() throws Exception {
        FakePhone phone = new FakePhone().release("v1.1.0", "- a");
        phone.busy = true;
        assertTrue(UpdateWatch.soon(UpdateWatch.check(phone)));
        assertTrue(phone.notices.isEmpty());
        phone.busy = false;
        assertEquals(UpdateWatch.Result.SAID, UpdateWatch.check(phone));
    }

    @Test public void aLongListEndsWithTheNumberOfTheRest() throws Exception {
        StringBuilder body = new StringBuilder();
        for (int i = 0; i < 30; i++) body.append("- zmiana numer ").append(i).append('\n');
        List<UpdateFeed.Release> changes = new FakePhone().release("v1.1.0", body.toString()).releases();
        String text = UpdateWatch.summary(changes, new UpdateTexts(true), 200);
        assertTrue(text, text.length() <= 200);
        String[] lines = text.split("\n");
        assertEquals("i jeszcze " + (30 - (lines.length - 1)) + " zmian", lines[lines.length - 1]);
        assertEquals(30, UpdateWatch.summary(changes, new UpdateTexts(true), 5000).split("\n").length);
    }

    @Test public void oneVeryLongChangeIsCutAndNoDescriptionIsSaid() throws Exception {
        String text = UpdateWatch.summary(new FakePhone().release("v1.1.0", "- " + new String(new char[500]).replace('\0', 'x')).releases(), new UpdateTexts(false), 100);
        assertEquals(100, text.length());
        assertTrue(text.endsWith("…"));
        assertEquals(new UpdateTexts(true).noChanges(), UpdateWatch.summary(new FakePhone().release("v1.1.0", "").releases(), new UpdateTexts(true), 100));
    }

    @Test public void notesWrittenInTwoLanguagesAreShownInOne() throws Exception {
        List<UpdateFeed.Release> both = new FakePhone().release("v1.1.0", "### Nowe\n\n- Zmiana\n\n### English\n\n- Change\n- Another").releases();
        assertEquals("• Zmiana", UpdateWatch.summary(both, new UpdateTexts(true), 1000));
        assertEquals("• Change\n• Another", UpdateWatch.summary(both, new UpdateTexts(false), 1000));
        List<UpdateFeed.Release> one = new FakePhone().release("v1.1.0", "- Zmiana").releases();
        assertEquals("• Zmiana", UpdateWatch.summary(one, new UpdateTexts(false), 1000));
        List<UpdateFeed.Release> onlyEnglish = new FakePhone().release("v1.1.0", "### English\n- Change").releases();
        assertEquals("• Change", UpdateWatch.summary(onlyEnglish, new UpdateTexts(true), 1000));
    }

    @Test public void countsInPolishAndKeepsQuietAtNight() {
        UpdateTexts pl = new UpdateTexts(true);
        assertEquals("i jeszcze 1 zmiana", pl.more(1));
        assertEquals("i jeszcze 3 zmiany", pl.more(3));
        assertEquals("i jeszcze 12 zmian", pl.more(12));
        assertEquals("i jeszcze 22 zmiany", pl.more(22));
        assertTrue(UpdateWatch.quietHour(23) && UpdateWatch.quietHour(3));
        assertFalse(UpdateWatch.quietHour(8) || UpdateWatch.quietHour(21));
    }

    @Test public void rememberedLanguageOrThePhones() {
        assertEquals("pl", UpdateTexts.of(new UpdateTexts(true).language()).language());
        assertEquals("en", UpdateTexts.of(new UpdateTexts(false).language()).language());
        assertEquals("auto", UpdateTexts.of(UpdateTexts.auto().language()).language());
        assertEquals("auto", UpdateTexts.of("").language());
    }
}
