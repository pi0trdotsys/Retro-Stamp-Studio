<div align="center">

<img src="android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png" width="96" alt="">

# Retro Stamp Studio

**Nanosi na zdjęcia datę w stylu retro, jakby wydrukował ją aparat na film, kamera VHS albo Game Boy.**

[🇬🇧 English](README.md) · 🇵🇱 Polski

[![CI](https://github.com/pi0trdotsys/Retro-Stamp-Studio/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/Retro-Stamp-Studio/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/pi0trdotsys/Retro-Stamp-Studio)](https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/latest)
![Android 7+](https://img.shields.io/badge/Android-7%2B-3DDC84?logo=android&logoColor=white)
[![License](https://img.shields.io/github/license/pi0trdotsys/Retro-Stamp-Studio)](LICENSE)
[![OpenSSF Scorecard](https://img.shields.io/ossf-scorecard/github.com/pi0trdotsys/Retro-Stamp-Studio?label=scorecard)](https://scorecard.dev/viewer/?uri=github.com/pi0trdotsys/Retro-Stamp-Studio)

[**Pobierz**](https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/latest) · [Lista zmian](CHANGELOG.md) · [Zgłoś problem](https://github.com/pi0trdotsys/Retro-Stamp-Studio/issues)

</div>

Wybierz zdjęcie i jeden z czternastu stylów, a potem zapisz obraz z datą, która wygląda jak z kompaktu z 1996 roku, z kasety VHS albo
z karty pokładowej. Aplikacja sama odczytuje, kiedy zrobiono zdjęcie, i wpisuje tę datę. Wszystko dzieje się na Twoim urządzeniu: bez konta,
bez serwera i bez znaku wodnego.

Sama aplikacja nazywa się **LUMA dateback**. To jeden ekran, który z tego samego kodu działa jako aplikacja na Androida i jako strona.

## Zrzuty ekranu

| Wybór stylu | Położenie, rozmiar, kolor i zapis |
|:---:|:---:|
| <img src="docs/screenshots/pl/interface.png" width="300" alt="Góra ekranu: zdjęcie mokrej ulicy o zmierzchu z datą '96 12 04 18:52 w pomarańczowych cyfrach, a pod nim lista stylów z zaznaczonym Orange Quartz"> | <img src="docs/screenshots/pl/controls.png" width="300" alt="Reszta ekranu: przyciski położenia, suwak rozmiaru, trzy kolory, własna data i godzina, zdjęcie przed i po, przyciski Zapisz w galerii i Udostępnij oraz wybór języka"> |

<div align="center">

<img src="docs/screenshots/stamp-gallery.png" width="720" alt="To samo zdjęcie w sześciu stylach: w górnym rzędzie Orange Quartz, VHS i Pixel LCD, w dolnym Polaroid, Film Edge i Terminal">

To samo zdjęcie w sześciu z czternastu stylów

</div>

## Funkcje

- **Czternaście stylów**: od pomarańczowych cyfr z aparatu na film po paragon, telegram i ekran rekordów z automatu do gier. Wszystkie są
  w sekcji [Style](#style).
- **Od razu właściwa data**: pochodzi z samego zdjęcia (EXIF), a gdy jej tam nie ma, z daty pliku. Możesz też wpisać dowolną inną datę
  i godzinę.
- **Ułożenie po swojemu**: sześć położeń, rozmiar od ×0,6 do ×3 i trzy kolory: bursztynowy, zieleń fosforu i kremowy.
- **Zapisujesz to, co widzisz**: podgląd i zapisany plik korzystają z tego samego kodu, który układa napis.
- **Pełna rozdzielczość, bez znaku wodnego**: dostajesz PNG w rozmiarze oryginalnego zdjęcia.
- **Duże zdjęcia**: przyjmuje pliki do 50 MB. Zdjęcie powyżej 24 MP lub 16 384 px na bok nie zmieściłoby się w pamięci telefonu, więc
  aplikacja je zmniejsza i o tym informuje.
- **Prosto do galerii**: na Androidzie „Zapisz w galerii” zapisuje do `Pictures/LUMA dateback`, a „Udostępnij” otwiera systemowe udostępnianie.
- **Działa bez internetu**: czcionki napisów są częścią aplikacji.
- **Po polsku i po angielsku**: aplikacja mówi językiem telefonu albo przeglądarki, a na dole ekranu możesz wybrać drugi.
- **Aktualizacje z wnętrza aplikacji**: sama znajduje nową wersję i instaluje ją za Twoją zgodą, zobacz [Aktualizacja](#aktualizacja).

## Jak zacząć

### Instalacja

Potrzebny jest Android 7.0 lub nowszy.

1. Otwórz na telefonie [najnowsze wydanie](https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/latest) i pobierz plik APK. Jeśli
   plików jest kilka, wybierz `.apk` bez słowa `debug` w nazwie.
2. Otwórz plik. Jeśli Android o to zapyta, pozwól przeglądarce instalować aplikacje.

Aby używać aplikacji w przeglądarce, uruchom ją [ze źródeł](#budowanie-ze-źródeł).

### Aktualizacja

Od wersji 1.3.0 aplikacja aktualizuje się sama. Po otwarciu, najwyżej co 6 godzin, pyta GitHuba o nowe wersje, pokazuje wszystko, co
zmieniło się od Twojej, i instaluje aktualizację, gdy dotkniesz **Zaktualizuj**. Przyjmuje tylko plik, który pochodzi z tego repozytorium,
zgadza się z sumą SHA-256 podaną przez GitHuba i ma ten sam podpis co zainstalowana aplikacja.

Raz na dobę sprawdza też w tle, także gdy nikt jej nie otwiera, i wysyła jedno powiadomienie na wersję: z listą zmian i przyciskiem
**Zaktualizuj**. Powiadomienia wyłączysz przełącznikiem w tej samej karcie.

Karta **Aktualizacje** na dole ekranu pokazuje Twoją wersję, sprawdza na żądanie, czy jest nowa, i otwiera historię zmian. Wersje do 1.2.0
nie umieją się aktualizować, więc 1.3.0 trzeba raz zainstalować ręcznie.

### Budowanie ze źródeł

Potrzebne są [Bun](https://bun.sh) i Node.js, a do aplikacji na Androida także JDK 21 i Android SDK.

```bash
git clone https://github.com/pi0trdotsys/Retro-Stamp-Studio.git
cd Retro-Stamp-Studio
bun install
bun run dev         # strona pod adresem http://localhost:8080
bun run build:apk   # część webowa, synchronizacja Capacitora i testowy plik APK
```

Plik APK trafia do `android/app/build/outputs/apk/debug/`.

## Style

| Styl | Jak wygląda | Styl | Jak wygląda |
|---|---|---|---|
| **Orange Quartz** | siedmiosegmentowe cyfry z aparatu na film | **Pixel LCD** | ekran Game Boya |
| **VHS** | napis PLAY z magnetowidu | **Receipt** | wydruk termiczny |
| **Film Edge** | nadruk na brzegu filmu Kodaka | **Newsprint** | podpis pod zdjęciem agencyjnym |
| **Polaroid** | odręczna notatka | **Caller ID** | cyfrowy wyświetlacz LED |
| **Terminal** | odczyt danych EXIF | **Boarding Pass** | odcinek biletu |
| **Digicam** | sam rok, miesiąc i dzień | **Arcade** | tablica rekordów z automatu |
| **Typewriter** | dziennik z zegarem 12-godzinnym | **Telegram** | słowa rozdzielone STOP |

Wszystkie style, położenia, rozmiary, kolory i formaty dat są w jednym pliku: [`src/lib/stamps.ts`](src/lib/stamps.ts).

## Jak to działa

```
zdjęcie           przeciągnięcie pliku albo okno wyboru; data z pola EXIF DateTimeOriginal
podgląd i zapis   ten sam układ; plik powstaje na elemencie canvas w rozdzielczości zdjęcia
zapis (strona)    zwykłe pobranie pliku PNG
zapis (Android)   „Zapisz w galerii” przez MediaStore (Android 10+), „Udostępnij” przez systemowe udostępnianie
```

Na Androidzie 7, 8 i 9 „Zapisz w galerii” też otwiera udostępnianie, bo te wersje nie mają takiego sposobu zapisu.

## Prywatność

Zdjęcia nie opuszczają urządzenia. Aplikacja nie ma kont, serwera ani analityki.

Aplikacja na Androida łączy się z internetem tylko po to, żeby szukać własnych aktualizacji: pyta GitHuba o listę opublikowanych wersji,
a nową pobiera dopiero za Twoją zgodą. GitHub widzi wtedy Twój adres IP, jak przy każdej wizycie na stronie, ale nie dostaje żadnych danych
o Tobie ani o zdjęciach. Przy instalacji aktualizacji Android prosi o zgodę na instalowanie aplikacji z LUMA dateback.

## Technologie

- **Część webowa:** React 19, TypeScript, Vite 8, Tailwind CSS 4, TanStack Start
- **Napisy na zdjęciach:** Canvas 2D, exifr do odczytu daty, czcionki VT323, IBM Plex Mono, Space Mono i Caveat
- **Aplikacja na Androida:** Capacitor 8 (Filesystem i Share), Java do zapisu w galerii i aktualizacji, Gradle
- **Automatyzacja:** GitHub Actions do testów, budowania i wydań

## Dla deweloperów

```bash
bun run test    # testy jednostkowe (Vitest)
bun run lint
bun run build
```

```
src/lib/stamps.ts        style, formaty dat, kolory i układ napisu
src/lib/render-stamp.ts  zdjęcie z napisem rysowane na canvasie i zapisane jako PNG
src/lib/exif-date.ts     data zrobienia zdjęcia
src/lib/photo.ts         sprawdzanie plików i limity rozmiaru
src/lib/i18n.ts          wszystkie teksty po polsku i angielsku; test pilnuje, żeby żadnego nie brakowało
src/lib/app-update.ts    aktualizacje, tylko Android (część natywna: android/…/update/)
src/routes/index.tsx     cały interfejs
apk/                     osobna wersja bez serwera, dla aplikacji na Androida
android/                 natywny projekt Androida
docs/IMPLEMENTATION.md   pierwsze notatki projektowe, częściowo nieaktualne
```

**Wydania.** Podnieś `versionName` i `versionCode`, dopisz wersję do [`CHANGELOG.md`](CHANGELOG.md) i uruchom workflow
[Release](.github/workflows/release.yml). Potrzebuje on klucza podpisu w sekretach Actions, a zatrzymuje się, gdy wersja nie ma listy zmian
albo klucz jest inny niż w poprzednim wydaniu. Aby podpisać wersję na własnym komputerze, utwórz ignorowany przez Git plik
`android/keystore.properties` (zobacz [`android/app/build.gradle`](android/app/build.gradle)); bez niego APK zostaje niepodpisany.

Projekt powstał w [Lovable](https://lovable.dev/projects/5fe479f0-9170-49b5-aa1c-48c6a0394dfc). Zmiany wypchnięte na `main` synchronizują się
z jego edytorem, więc nie przepisuj opublikowanej historii.

## Status projektu

Rozwijany. Znane ograniczenia:

- Zdjęcia HEIC otwierają się tylko na urządzeniach, które obsługują ten format; na innych aplikacja prosi o zapisanie zdjęcia jako JPEG.
- Opisy zmian, które aplikacja pokazuje przy aktualizacji, do wersji 1.2.0 są tylko po polsku.

## Licencja

MIT, zobacz [LICENSE](LICENSE). Dołączone czcionki są na licencji SIL Open Font License.
