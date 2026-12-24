package com.lumadateback.app.update;

import java.util.Locale;

/** Words of the update screens, in Polish or English. */
public final class UpdateTexts {
    private final boolean pl;

    public UpdateTexts(boolean polish) {
        pl = polish;
    }

    /** Follows the language of the phone. */
    public static UpdateTexts auto() {
        return new UpdateTexts("pl".equals(Locale.getDefault().getLanguage()));
    }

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
            case OTHER_KEY: return pl ? "Nowa wersja ma inny podpis, więc Android jej nie przyjmie. Trzeba raz odinstalować aplikację i zainstalować ją od nowa."
                : "The new version is signed with a different key, so Android will not accept it. Uninstall the app once and install it again.";
            case NO_SPACE: return pl ? "Za mało miejsca na telefonie." : "Not enough space on the phone.";
            case CANCELLED: return pl ? "Aktualizacja przerwana. Możesz ją dokończyć w każdej chwili." : "Update cancelled. You can finish it at any time.";
            default: return pl ? "Android odrzucił aktualizację. Spróbuj ponownie." : "Android refused the update. Try again.";
        }
    }

    private String day(String iso) {
        return pl && iso.length() == 10 ? iso.substring(8) + "." + iso.substring(5, 7) + "." + iso.substring(0, 4) : iso;
    }
}
