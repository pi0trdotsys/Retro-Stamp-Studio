package com.lumadateback.app.update;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The pure half of the in-app updates: reads GitHub's list of releases, compares versions and turns
 * release notes into plain lines for the screen. No Android classes, so ordinary unit tests cover it.
 */
public final class UpdateFeed {
    private UpdateFeed() {}

    public enum Kind { HEADING, ITEM, TEXT }

    /** One line of the list of changes, without any Markdown. */
    public static final class Line {
        public final Kind kind;
        public final String text;

        public Line(Kind kind, String text) {
            this.kind = kind;
            this.text = text;
        }

        @Override public boolean equals(Object o) {
            return o instanceof Line && ((Line) o).kind == kind && ((Line) o).text.equals(text);
        }

        @Override public int hashCode() {
            return 31 * kind.hashCode() + text.hashCode();
        }

        @Override public String toString() {
            return kind + ":" + text;
        }
    }

    public static final class Release {
        /** "1.4.0": the tag without the leading "v". */
        public final String version;
        /** "2026-12-24", or "" when GitHub gives no date. */
        public final String date;
        /** What changed. Never null; empty when the release has no description. */
        public final List<Line> changes;
        /** Empty when the release has no APK of this project. */
        public final String apkUrl;
        public final long apkSize;
        /** Lower-case hex published by GitHub, or "" for old files that have none. */
        public final String sha256;

        Release(String version, String date, List<Line> changes, String apkUrl, long apkSize, String sha256) {
            this.version = version;
            this.date = date;
            this.changes = Collections.unmodifiableList(changes);
            this.apkUrl = apkUrl;
            this.apkSize = apkSize;
            this.sha256 = sha256;
        }

        /**
         * The changes in one language. Notes may be written twice: in Polish, then the same under a heading "English".
         * Without that heading, or when the wanted part is empty, these are all the changes.
         */
        List<Line> changes(boolean polish) {
            for (int i = 0; i < changes.size(); i++) {
                Line l = changes.get(i);
                if (l.kind != Kind.HEADING || !l.text.equalsIgnoreCase("English")) continue;
                List<Line> part = polish ? changes.subList(0, i) : changes.subList(i + 1, changes.size());
                return part.isEmpty() ? changes : part;
            }
            return changes;
        }

        public boolean installable() {
            return !apkUrl.isEmpty();
        }
    }

    // ---- versions ----------------------------------------------------------------------------

    private static final Pattern VERSION = Pattern.compile("[vV]?(\\d{1,9}(?:\\.\\d{1,9}){0,3})(?:-([0-9A-Za-z.-]+))?(?:\\+[0-9A-Za-z.-]+)?");

    public static boolean validVersion(String v) {
        return v != null && VERSION.matcher(v.trim()).matches();
    }

    /**
     * -1 / 0 / 1. Numbers are compared as numbers ("1.10" is newer than "1.9"), missing parts count as 0 and
     * a pre-release comes before its final version ("0.1.0-beta" before "0.1.0"). An unreadable version is the oldest.
     */
    public static int compare(String a, String b) {
        Matcher ma = VERSION.matcher(a == null ? "" : a.trim());
        Matcher mb = VERSION.matcher(b == null ? "" : b.trim());
        boolean oa = ma.matches();
        boolean ob = mb.matches();
        if (!oa || !ob) return oa == ob ? 0 : oa ? 1 : -1;
        int numbers = compareParts(ma.group(1), mb.group(1));
        if (numbers != 0) return numbers;
        String pa = ma.group(2);
        String pb = mb.group(2);
        if (pa == null || pb == null) return pa == pb ? 0 : pa == null ? 1 : -1;
        return compareParts(pa, pb);
    }

    private static int compareParts(String a, String b) {
        String[] pa = a.split("\\.");
        String[] pb = b.split("\\.");
        for (int i = 0; i < Math.max(pa.length, pb.length); i++) {
            String x = i < pa.length ? pa[i] : "0";
            String y = i < pb.length ? pb[i] : "0";
            boolean numeric = x.matches("\\d{1,9}") && y.matches("\\d{1,9}");
            int d = numeric ? Integer.compare(Integer.parseInt(x), Integer.parseInt(y)) : x.compareToIgnoreCase(y);
            if (d != 0) return d > 0 ? 1 : -1;
        }
        return 0;
    }

    // ---- the list of releases ----------------------------------------------------------------

    /** Every published release with a readable version, newest version first. */
    public static List<Release> parse(JSONArray releases, String repo, boolean prereleases) {
        List<Release> out = new ArrayList<>();
        for (int i = 0; i < releases.length(); i++) {
            JSONObject r = releases.optJSONObject(i);
            if (r == null || r.optBoolean("draft") || (r.optBoolean("prerelease") && !prereleases)) continue;
            String tag = r.optString("tag_name").trim();
            if (!validVersion(tag)) continue;
            String version = tag.replaceFirst("^[vV]", "");
            JSONObject apk = apk(r.optJSONArray("assets"), repo);
            String published = r.isNull("published_at") ? "" : r.optString("published_at");
            out.add(new Release(
                version,
                published.length() >= 10 ? published.substring(0, 10) : "",
                lines(r.isNull("body") ? "" : r.optString("body"), version),
                apk == null ? "" : apk.optString("browser_download_url"),
                apk == null ? 0 : apk.optLong("size"),
                apk == null || apk.isNull("digest") ? "" : sha256(apk.optString("digest"))));
        }
        Collections.sort(out, (x, y) -> compare(y.version, x.version));
        return out;
    }

    /** The APK to install: one of this repository's own files, preferably not the debug build. */
    private static JSONObject apk(JSONArray assets, String repo) {
        JSONObject found = null;
        for (int i = 0; assets != null && i < assets.length(); i++) {
            JSONObject a = assets.optJSONObject(i);
            if (a == null || !trusted(a.optString("browser_download_url"), repo)) continue;
            boolean debug = a.optString("name").toLowerCase(Locale.ROOT).contains("debug");
            if (!debug) return a;
            if (found == null) found = a;
        }
        return found;
    }

    /** Only APK files from the release downloads of this repository. GitHub does not keep the case of the name. */
    public static boolean trusted(String url, String repo) {
        if (url == null || url.contains("..") || url.contains("?") || url.contains("#")) return false;
        String u = url.toLowerCase(Locale.ROOT);
        return u.startsWith("https://github.com/" + repo.toLowerCase(Locale.ROOT) + "/releases/download/") && u.endsWith(".apk");
    }

    private static String sha256(String digest) {
        String d = digest.trim().toLowerCase(Locale.ROOT);
        if (d.startsWith("sha256:")) d = d.substring(7);
        return d.matches("[0-9a-f]{64}") ? d : "";
    }

    /** The newest version that can be installed over [installed], or null when there is none. */
    public static Release newest(List<Release> releases, String installed) {
        for (Release r : releases) {
            if (compare(r.version, installed) <= 0) return null;
            if (r.installable()) return r;
        }
        return null;
    }

    /** Versions newer than [after], up to and including [upTo], newest first: all changes the user has not seen. */
    public static List<Release> between(List<Release> releases, String after, String upTo) {
        List<Release> out = new ArrayList<>();
        for (Release r : releases) {
            if (compare(r.version, after) > 0 && compare(r.version, upTo) <= 0) out.add(r);
        }
        return out;
    }

    /** The same list with only the fields used here, to keep on the phone between checks. */
    public static JSONArray compact(JSONArray releases) throws JSONException {
        JSONArray out = new JSONArray();
        for (int i = 0; i < releases.length(); i++) {
            JSONObject r = releases.optJSONObject(i);
            if (r == null || r.optBoolean("draft")) continue;
            JSONArray files = new JSONArray();
            JSONArray assets = r.optJSONArray("assets");
            for (int j = 0; assets != null && j < assets.length(); j++) {
                JSONObject a = assets.optJSONObject(j);
                if (a != null) files.put(pick(a, "name", "browser_download_url", "size", "digest"));
            }
            out.put(pick(r, "tag_name", "prerelease", "published_at", "body").put("assets", files));
        }
        return out;
    }

    private static JSONObject pick(JSONObject from, String... keys) throws JSONException {
        JSONObject out = new JSONObject();
        for (String k : keys) if (!from.isNull(k)) out.put(k, from.get(k));
        return out;
    }

    // ---- release notes -----------------------------------------------------------------------

    private static final Pattern COMMENT = Pattern.compile("<!--.*?-->", Pattern.DOTALL);
    private static final Pattern HEADING = Pattern.compile("(#{1,6})\\s+(.*?)\\s*#*");
    private static final Pattern BOLD_LINE = Pattern.compile("\\*\\*([^*]+)\\*\\*:?");
    private static final Pattern ITEM = Pattern.compile("(?:[-*+•]|\\d{1,3}[.)])\\s+(?:\\[[ xX]\\]\\s+)?(.*)");
    private static final Pattern RULE = Pattern.compile("([-*_])(?:\\s*\\1){2,}");
    private static final Pattern TABLE_RULE = Pattern.compile("[|:\\-\\s]*-{3}[|:\\-\\s]*");
    private static final Pattern IMAGE = Pattern.compile("!\\[[^\\]]*\\]\\([^)]*\\)");
    private static final Pattern REFERENCE = Pattern.compile(",?\\s*(?:closes\\s+)?\\(?\\[(?:#\\d+|[0-9a-f]{7,40})\\]\\([^)]*\\)\\)?");
    private static final Pattern LINK = Pattern.compile("\\[([^\\]]+)\\]\\([^)]*\\)");
    private static final Pattern CREDIT = Pattern.compile("\\s+by @[\\w-]+(?:\\[bot\\])?(?: in \\S+)?$");
    private static final Pattern TAG = Pattern.compile("</?(?:a|b|br|details|div|em|h[1-6]|i|img|kbd|li|ol|p|strong|sub|summary|sup|ul)\\b[^>]*>", Pattern.CASE_INSENSITIVE);
    /** Sections about getting the file. They are of no use inside the app, which installs the update by itself. */
    private static final Pattern NOT_CHANGES = Pattern.compile(
        "instalacja|jak zainstalować|pobieranie i instalacja|install|installation|how to install|sha-?256.*|sum[ay] kontroln.*|checksums?|new contributors");

    private static final Pattern GENERIC = Pattern.compile("(?:co nowego|nowości|zmiany|changes|changelog|what s (?:new|changed)|what s in this release).{0,20}");

    /** Release notes (Markdown) as plain lines. Nothing is shortened; only markup, links and commit numbers go. */
    public static List<Line> lines(String markdown, String version) {
        List<Line> out = new ArrayList<>();
        StringBuilder text = new StringBuilder();
        Kind kind = null;
        boolean fence = false;
        int skipLevel = 0;
        int headingLevel = 0;
        String source = COMMENT.matcher(markdown.replace("\r\n", "\n")).replaceAll("");
        for (String raw : (source + "\n").split("\n", -1)) {
            String t = raw.trim();
            while (t.startsWith(">")) t = t.substring(1).trim();
            if (t.startsWith("```") || t.startsWith("~~~")) {
                fence = !fence;
                t = "";
            }
            Matcher heading = HEADING.matcher(t);
            Matcher bold = BOLD_LINE.matcher(t);
            Matcher item = ITEM.matcher(t);
            boolean isHeading = !fence && (heading.matches() || bold.matches());
            boolean isRule = RULE.matcher(t).matches() || (t.contains("|") && TABLE_RULE.matcher(t).matches());
            boolean isItem = !isHeading && !isRule && item.matches();
            if (fence || t.isEmpty() || isHeading || isRule || isItem) {
                add(out, kind, text, version);
                kind = null;
            }
            if (fence || t.isEmpty() || isRule) continue;
            if (isHeading) {
                int level = heading.matches() ? heading.group(1).length() : 7;
                String title = clean(heading.matches() ? heading.group(2) : bold.group(1));
                if (skipLevel > 0 && level > skipLevel) continue;
                skipLevel = NOT_CHANGES.matcher(words(title)).matches() ? level : 0;
                if (skipLevel > 0) continue;
                dropEmptyHeading(out, level > headingLevel);
                add(out, Kind.HEADING, new StringBuilder(title), version);
                headingLevel = level;
                continue;
            }
            if (skipLevel > 0) continue;
            if (isItem) {
                kind = Kind.ITEM;
                t = item.group(1);
            } else if (kind == null) {
                kind = Kind.TEXT;
            }
            if (t.startsWith("|")) t = t.replaceAll("^\\|\\s*|\\s*\\|$", "").replaceAll("\\s*\\|\\s*", " – ");
            if (text.length() > 0) text.append(' ');
            text.append(t);
        }
        dropEmptyHeading(out, false);
        return out;
    }

    /** Removes a heading that has nothing under it, if it only introduced a deeper one or says no more than "What's new". */
    private static void dropEmptyHeading(List<Line> out, boolean introduced) {
        int last = out.size() - 1;
        if (last < 0 || out.get(last).kind != Kind.HEADING) return;
        if (introduced || GENERIC.matcher(words(out.get(last).text)).matches()) out.remove(last);
    }

    private static void add(List<Line> out, Kind kind, StringBuilder text, String version) {
        String t = clean(text.toString());
        text.setLength(0);
        if (kind == null || t.isEmpty() || t.toLowerCase(Locale.ROOT).startsWith("full changelog")) return;
        if (kind == Kind.HEADING && t.length() < 40 && words(t).startsWith(words(version))) return; // repeats the version
        out.add(new Line(kind, t));
    }

    private static String clean(String s) {
        s = IMAGE.matcher(s).replaceAll("");
        s = REFERENCE.matcher(s).replaceAll("");
        s = LINK.matcher(s).replaceAll("$1");
        s = CREDIT.matcher(s).replaceAll("");
        s = TAG.matcher(s).replaceAll("");
        s = s.replace("**", "").replace("__", "").replace("~~", "").replace("`", "");
        s = s.replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"").replace("&amp;", "&");
        return s.replaceAll("\\s+", " ").trim();
    }

    /** Lower-case letters, digits, dots and dashes only: compares headings without emoji and punctuation. */
    private static String words(String s) {
        return s.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{N}.\\-]+", " ").trim().replaceFirst("^v(?=\\d)", "");
    }
}
