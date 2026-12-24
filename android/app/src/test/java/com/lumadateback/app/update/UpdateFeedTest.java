package com.lumadateback.app.update;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

import java.util.ArrayList;
import java.util.List;

public class UpdateFeedTest {
    private static final String REPO = "pi0trdotsys/Demo-App";
    private static final String SHA = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    private static JSONObject release(String tag, String body, String... files) throws Exception {
        JSONArray assets = new JSONArray();
        for (String f : files) {
            assets.put(new JSONObject().put("name", f).put("size", 1234).put("digest", "sha256:" + SHA)
                .put("browser_download_url", "https://github.com/pi0trdotsys/demo-app/releases/download/" + tag + "/" + f));
        }
        return new JSONObject().put("tag_name", tag).put("body", body).put("published_at", "2026-12-24T10:00:00Z").put("assets", assets);
    }

    private static List<UpdateFeed.Release> parse(JSONObject... releases) {
        JSONArray all = new JSONArray();
        for (JSONObject r : releases) all.put(r);
        return UpdateFeed.parse(all, REPO, false);
    }

    private static List<String> versions(List<UpdateFeed.Release> releases) {
        List<String> out = new ArrayList<>();
        for (UpdateFeed.Release r : releases) out.add(r.version);
        return out;
    }

    private static String text(String markdown) {
        StringBuilder out = new StringBuilder();
        for (UpdateFeed.Line l : UpdateFeed.lines(markdown, "1.4.0")) out.append(l).append('\n');
        return out.toString().trim();
    }

    @Test public void comparesVersionsAsNumbers() {
        assertEquals(1, UpdateFeed.compare("1.10.0", "1.9.3"));
        assertEquals(0, UpdateFeed.compare("v1.0", "1.0.0"));
        assertEquals(-1, UpdateFeed.compare("0.1.0-beta", "0.1.0"));
        assertEquals(-1, UpdateFeed.compare("0.5.0-beta.2", "0.5.0-beta.10"));
        assertEquals(-1, UpdateFeed.compare("nightly", "0.0.1"));
        assertEquals(1, UpdateFeed.compare("1.0.0", ""));
    }

    @Test public void offersTheNewestVersionWithEverythingThatChangedSinceTheInstalledOne() throws Exception {
        List<UpdateFeed.Release> all = parse(
            release("v1.2.0", "- b", "app.apk"), release("v1.4.0", "- d", "app.apk"),
            release("v1.3.0", "- c"), release("v1.1.0", "- a", "app.apk"));
        assertEquals("1.4.0", UpdateFeed.newest(all, "1.1.0").version);
        assertEquals("[1.4.0, 1.3.0, 1.2.0]", versions(UpdateFeed.between(all, "1.1.0", "1.4.0")).toString());
        assertNull(UpdateFeed.newest(all, "1.4.0"));
    }

    @Test public void aReleaseWithoutAnApkIsNotOfferedOnItsOwn() throws Exception {
        List<UpdateFeed.Release> all = parse(release("v1.4.0", "- d"), release("v1.3.0", "- c", "app.apk"));
        assertEquals("1.3.0", UpdateFeed.newest(all, "1.2.0").version);
        assertNull(UpdateFeed.newest(all, "1.3.0"));
    }

    @Test public void skipsDraftsPreReleasesAndOddTags() throws Exception {
        assertTrue(parse(release("v2.0.0", "", "a.apk").put("draft", true), release("v2.1.0", "", "a.apk").put("prerelease", true),
            release("nightly", "", "a.apk")).isEmpty());
    }

    @Test public void takesOnlyApksOfThisRepositoryAndPrefersTheReleaseBuild() throws Exception {
        assertTrue(UpdateFeed.trusted("https://github.com/PI0TRdotsys/demo-app/releases/download/v1/app.apk", REPO));
        assertFalse(UpdateFeed.trusted("http://github.com/pi0trdotsys/Demo-App/releases/download/v1/app.apk", REPO));
        assertFalse(UpdateFeed.trusted("https://github.com/someone/Demo-App/releases/download/v1/app.apk", REPO));
        assertFalse(UpdateFeed.trusted("https://github.com/pi0trdotsys/Demo-App/releases/download/../../x/app.apk", REPO));
        assertFalse(UpdateFeed.trusted("https://github.com/pi0trdotsys/Demo-App/releases/download/v1/app.aab", REPO));
        UpdateFeed.Release r = parse(release("v1", "", "app-debug.apk", "app-release.apk", "notes.txt")).get(0);
        assertTrue(r.apkUrl.endsWith("/app-release.apk"));
        assertEquals(SHA, r.sha256);
        assertTrue(parse(release("v1", "", "app-debug.apk")).get(0).installable());
    }

    @Test public void theCopyKeptOnThePhoneGivesTheSameAnswer() throws Exception {
        JSONArray all = new JSONArray().put(release("v1.4.0", "- d", "app.apk").put("author", new JSONObject().put("login", "x"))).put(release("v1.3.0", null));
        JSONArray kept = new JSONArray(UpdateFeed.compact(all).toString());
        assertFalse(kept.toString().contains("author"));
        assertEquals(versions(UpdateFeed.parse(all, REPO, false)), versions(UpdateFeed.parse(kept, REPO, false)));
        assertEquals(SHA, UpdateFeed.parse(kept, REPO, false).get(0).sha256);
        assertTrue(UpdateFeed.parse(kept, REPO, false).get(1).changes.isEmpty());
    }

    @Test public void keepsEveryChangeAndDropsOnlyMarkup() {
        assertEquals("HEADING:🐛 Poprawki\nITEM:Pierwsza zmiana, z zawiniętym wierszem.\nITEM:Druga: kod\nITEM:Trzecia",
            text("## 1.4.0 (2026-12-24)\n\n### 🐛 Poprawki\n\n- **Pierwsza** zmiana,\n  z [zawiniętym](https://x.y) wierszem.\n* Druga: `kod`\r\n1. Trzecia\n"));
    }

    @Test public void dropsCommitNumbersAndCredits() {
        assertEquals("ITEM:widget: nowy rozmiar\nITEM:Nowy ekran",
            text("* **widget:** nowy rozmiar ([#12](https://x/12)) ([abc1234](https://x/abc1234)), closes [#9](https://x/9)\n"
                + "* Nowy ekran by @pi0trdotsys in https://github.com/x/y/pull/3\n\n**Full Changelog**: https://github.com/x/y/compare/a...b"));
    }

    @Test public void dropsInstallInstructionsButNotTheChangesAroundThem() {
        assertEquals("TEXT:Wstęp.\nHEADING:Naprawione\nITEM:a",
            text("Wstęp.\n\n## 📦 Instalacja\n```bash\nadb install x.apk\n```\nZachowuje dane.\n### Krok 1\n- pobierz\n\n## Naprawione\n- a\n\n### SHA-256\nabc"));
    }

    @Test public void aHeadingThatOnlyIntroducesOthersIsNotShown() {
        assertEquals("HEADING:Dodane\nITEM:a\nHEADING:Szybszy start", text("## Co nowego\n### Dodane\n- a\n### Szybszy start\n"));
        assertEquals("", text("## Co nowego w 1.4.0\n"));
    }

    @Test public void readsBoldLinesQuotesTablesAndTaskLists() {
        assertEquals("HEADING:Nowości v1.5.0:\nITEM:gotowe\nTEXT:Uwaga: ważne\nTEXT:A – B",
            text("**Nowości v1.5.0:**\n- [x] gotowe\n\n> Uwaga: ważne\n\n---\n\n| A | B |\n|---|---|\n"));
    }

    @Test public void anEmptyDescriptionGivesAnEmptyList() {
        assertTrue(UpdateFeed.lines("", "1.0").isEmpty());
        assertTrue(UpdateFeed.lines("<!-- szablon -->\n\n![](x.png)", "1.0").isEmpty());
    }
}
