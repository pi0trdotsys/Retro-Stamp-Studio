package com.lumadateback.app.update;

import java.util.List;
import java.util.Locale;

/** Words of the update screens, in Polish or English. */
public final class UpdateTexts {
    private final boolean pl;
    private final boolean auto;

    public UpdateTexts(boolean polish) {
        this(polish, false);
    }

    private UpdateTexts(boolean polish, boolean auto) {
        pl = polish;
        this.auto = auto;
    }

    /** Follows the language of the phone. */
    public static UpdateTexts auto() {
        return new UpdateTexts("pl".equals(Locale.getDefault().getLanguage()), true);
    }

    /** What {@link #language} returned, kept for the notification, which appears when no screen is open. */
    static UpdateTexts of(String language) {
        return "pl".equals(language) || "en".equals(language) ? new UpdateTexts("pl".equals(language)) : auto();
    }

    /** "pl", "en", or "auto" when it follows the phone. */
    String language() {
        return auto ? "auto" : pl ? "pl" : "en";
    }

    /** What changed in this version, in this language when the notes have it. */
    public List<UpdateFeed.Line> changes(UpdateFeed.Release r) { return r.changes(pl); }

    public String title() { return pl ? "Aktualizacje" : "Updates"; }
    public String installed(String version) { return (pl ? "Masz wersję " : "You have version ") + version; }
    public String newVersion(String version) { return (pl ? "Nowa wersja " : "New version ") + version; }
    public String whatsNew(String version) { return (pl ? "Co nowego w wersji " : "What's new in version ") + version; }
    public String version(String version, String date) { return (pl ? "Wersja " : "Version ") + version + (date.isEmpty() ? "" : " · " + day(date)); }
    public String noChanges() { return pl ? "Autor nie opisał zmian w tej wersji." : "This version has no description of changes."; }
    public String history() { return pl ? "Historia zmian" : "Change history"; }
    public String hide() { return pl ? "Ukryj" : "Hide"; }
    public String check() { return pl ? "Sprawdź aktualizacje" : "Check for updates"; }
    public String update() { return pl ? "Zaktualizuj" : "Update"; }
    public String again() { return pl ? "Spróbuj ponownie" : "Try again"; }
    public String later() { return pl ? "Później" : "Later"; }
    public String close() { return "OK"; }

    // The notification and its switch.
    public String noticeTitle(String app, String version) { return (pl ? "Nowa wersja: " : "New version: ") + app + " " + version; }
    public String noticeSwitch() { return pl ? "Powiadamiaj o nowych wersjach" : "Notify me about new versions"; }
    public String noticeBlocked() { return pl ? "Android nie pozwala teraz tej aplikacji na powiadomienia. Włącz przełącznik, żeby to zmienić." : "Android does not let this app show notifications now. Turn the switch on to change that."; }
    public String offerTitle() { return pl ? "Powiadomić o nowej wersji?" : "Notify you about new versions?"; }
    public String offerText() {
        return pl ? "Aplikacja raz na dobę sama sprawdzi, czy jest nowa wersja, i pokaże powiadomienie z listą zmian. Sama niczego nie zainstaluje. Android zapyta teraz o zgodę na powiadomienia."
            : "Once a day the app checks by itself for a new version and shows a notification with the changes. It installs nothing on its own. Android will now ask you to allow notifications.";
    }
    public String offerYes() { return pl ? "Powiadamiaj" : "Notify me"; }
    public String offerNo() { return pl ? "Nie teraz" : "Not now"; }

    /** The last line of a notification that has no room for all changes. */
    public String more(int changes) {
        if (!pl) return "and " + changes + (changes == 1 ? " more change" : " more changes");
        int tens = changes % 100;
        int ones = changes % 10;
        boolean few = ones >= 2 && ones <= 4 && (tens < 12 || tens > 14);
        return "i jeszcze " + changes + (changes == 1 ? " zmiana" : few ? " zmiany" : " zmian");
    }

    /** Shown under the list of changes before the first update. */
    public String firstTime() {
        return pl ? "Przy pierwszej aktualizacji Android zapyta, czy ta aplikacja może instalować swoje nowe wersje. Twoje dane zostają."
            : "On the first update Android asks whether this app may install its new versions. Your data stays.";
    }

    /** One sentence about the current state, or "" when there is nothing to say. */
    public String status(AppUpdater.State s) {
        switch (s.phase) {
            case CHECKING: return pl ? "Sprawdzam…" : "Checking…";
            case UP_TO_DATE: return pl ? "To najnowsza wersja." : "This is the latest version.";
            case DOWNLOADING: return (pl ? "Pobieram" : "Downloading") + (s.percent < 0 ? "…" : " " + s.percent + "%");
            case INSTALLING: return pl ? "Instaluję. Jeśli Android zapyta, potwierdź aktualizację." : "Installing. If Android asks, confirm the update.";
            case FAILED: return problem(s.problem);
            default: return "";
        }
    }

    private String problem(AppUpdater.Problem p) {
        switch (p) {
            case OFFLINE: return pl ? "Brak połączenia z GitHubem. Sprawdź internet i spróbuj ponownie." : "No connection to GitHub. Check the internet and try again.";
            case LIMIT: return pl ? "GitHub chwilowo ogranicza zapytania z tej sieci. Spróbuj za godzinę." : "GitHub is limiting requests from this network. Try again in an hour.";
            case SERVER: return pl ? "GitHub odpowiedział błędem. Spróbuj później." : "GitHub answered with an error. Try again later.";
            case DAMAGED: return pl ? "Pobrany plik jest niekompletny lub uszkodzony. Spróbuj ponownie." : "The downloaded file is incomplete or damaged. Try again.";
            case OTHER_APP: return pl ? "Plik z wydania to inna aplikacja. Nic nie zainstalowano." : "The released file is a different app. Nothing was installed.";
            case NOT_NEWER: return pl ? "Plik z wydania nie jest nowszy od tej aplikacji." : "The released file is not newer than this app.";
            case OTHER_KEY: return pl ? "Nowa wersja ma inny podpis, więc Android jej nie przyjmie. Trzeba raz odinstalować aplikację i zainstalować ją od nowa, a to usuwa jej dane. Najpierw zapisz kopię, jeśli aplikacja to umie."
                : "The new version is signed with a different key, so Android will not accept it. Uninstall the app once and install it again. This deletes its data, so save a backup first if the app offers one.";
            case NO_SPACE: return pl ? "Za mało miejsca na telefonie." : "Not enough space on the phone.";
            case CANCELLED: return pl ? "Aktualizacja przerwana. Możesz ją dokończyć w każdej chwili." : "Update cancelled. You can finish it at any time.";
            case BUSY: return pl ? "Aktualizacja zamyka aplikację, a trwa nagrywanie, budzik albo inna praca, której nie można przerwać. Zaktualizuj, gdy się skończy."
                : "An update closes the app, and a recording, an alarm or other work that must not be interrupted is going on. Update when it has finished.";
            default: return pl ? "Android odrzucił aktualizację. Spróbuj ponownie." : "Android refused the update. Try again.";
        }
    }

    private String day(String iso) {
        return pl && iso.length() == 10 ? iso.substring(8) + "." + iso.substring(5, 7) + "." + iso.substring(0, 4) : iso;
    }
}
