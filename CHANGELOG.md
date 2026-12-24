# Zmiany

Zmiany w aplikacji LUMA dateback na Androida. Najnowsza wersja jest na górze.

## [1.3.0] - niewydana

- **Po polsku i po angielsku.** Cała aplikacja, z komunikatami i powiadomieniami, jest w obu językach. Język jest taki jak w telefonie, a na dole ekranu możesz wybrać inny. Napisy na zdjęciach zostają bez zmian.
- **Aktualizacje z wnętrza aplikacji.** LUMA sama sprawdza, czy jest nowa wersja (przy otwarciu, najwyżej co 6 godzin), wypisuje wszystkie zmiany od Twojej wersji i instaluje ją jednym przyciskiem.
- **Powiadomienie o nowej wersji.** Raz na dobę LUMA sprawdza w tle, czy jest nowa wersja, i wysyła powiadomienie z listą zmian i przyciskiem „Zaktualizuj”. Przełącznik jest w sekcji „Aktualizacje”.
- **„Co nowego” po aktualizacji.** Ta sama lista jest zawsze dostępna na dole ekranu, przy numerze wersji.
- **Podgląd zgodny z eksportem.** Położenie, wielkość i krój stempla na ekranie są takie same jak w zapisanym pliku, a podgląd nie przycina już zdjęcia.
- **Zapis do galerii.** „Zapisz w galerii” zapisuje zdjęcie od razu w `Pictures/LUMA dateback`. „Udostępnij” został jako drugi przycisk. Na Androidzie 9 i starszym zapis otwiera okno udostępniania.
- **Duże zdjęcia.** Eksport powyżej 24 MP albo 16 384 px na bok jest pomniejszany, żeby zmieścił się w pamięci. Aplikacja o tym informuje.
- **Nowy ekran startowy:** ostrość, migawka i data wypalona na zdjęciu. Na dole jest znak NullPointer Studio.
- **Czytelne komunikaty** przy plikach HEIC, większych niż 50 MB i takich, które nie są zdjęciami.
- **Stemple bez internetu.** Kroje pisma są częścią aplikacji, więc wyglądają tak samo bez sieci.
- Poprawka: zamknięte okno udostępniania nie otwiera się ponownie.
- Poprawka: gdy telefon jest w jasnym trybie, zegar i ikony na górze są białe, więc widać je na ciemnym tle aplikacji.
- Poprawka: style Newsprint i Telegram nie zamykają aplikacji przy niepoprawnym miesiącu.

### English

- **In Polish and English.** The whole app, messages and notifications included, is in both languages. The language follows the phone, and you can pick another one at the bottom of the screen. The stamps on photos stay as they were.
- **Updates from inside the app.** LUMA checks for a new version by itself (when you open it, at most every 6 hours), lists all the changes since your version and installs it with one button.
- **A notification about a new version.** Once a day LUMA checks in the background for a new version and sends a notification with the list of changes and an “Update” button. The switch is in the “Updates” section.
- **“What's new” after an update.** The same list is always available at the bottom of the screen, next to the version number.
- **The preview matches the export.** The place, size and typeface of the stamp on the screen are the same as in the saved file, and the preview no longer crops the photo.
- **Saving to the gallery.** “Save to gallery” saves the photo straight to `Pictures/LUMA dateback`. “Share” stays as the second button. On Android 9 and older, saving opens the share window.
- **Large photos.** An export above 24 MP or 16,384 px on one side is scaled down to fit in memory. The app tells you about it.
- **New start screen:** focus, shutter and a date burned into a photo. The NullPointer Studio mark is at the bottom.
- **Clear messages** for HEIC files, files over 50 MB and files that are not photos.
- **Stamps without internet.** The typefaces are part of the app, so they look the same offline.
- Fix: a share window you closed does not open again.
- Fix: when the phone is in light mode, the clock and the icons at the top are white, so you can see them on the dark background of the app.
- Fix: the Newsprint and Telegram styles do not close the app when the month is wrong.

## [1.2.0] - 2026-08-30

- **Nowa ikona aplikacji:** przysłona aparatu i narożniki celownika na ciemnym tle.
- **5 nowych stylów stempla** (razem 14): Newsprint, Caller ID, Boarding Pass, Arcade i Telegram.
- Poprawka: aplikacja nie gubi już pojedynczych stuknięć.
- Poprawka: gdy system sam od razu odrzuci udostępnianie, aplikacja ponawia je raz.

## [1.1.0] - 2026-08-29

- **Naprawiony eksport zdjęć.** Przycisk eksportu wcześniej nic nie robił na Androidzie. Teraz zapisuje plik i otwiera okno udostępniania.
- **4 nowe style stempla** (razem 9): Digicam, Typewriter, Pixel LCD i Receipt.
- **Data i godzina ze zdjęcia.** Stempel dostaje datę zrobienia zdjęcia (EXIF), a gdy jej nie ma, datę zmiany pliku. Można ją zmienić ręcznie.

## [1.0.0] - 2026-08-29

- Pierwsza wersja LUMA dateback jako aplikacja na Androida.

[1.3.0]: https://github.com/pi0trdotsys/Retro-Stamp-Studio/compare/v1.2.0...main
[1.2.0]: https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/tag/v1.2.0
[1.1.0]: https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/tag/v1.1.0
[1.0.0]: https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/tag/v1.0.0
