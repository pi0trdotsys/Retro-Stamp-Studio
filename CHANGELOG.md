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
