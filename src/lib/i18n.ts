/**
 * All texts of the app in Polish and English, except the update screens (app-update.tsx), which have their own.
 * Names of the stamp styles and the words burned into the photo stay the same in both.
 */

export const LANGUAGES = ["pl", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

const en = {
  // Page
  siteTitle: "LUMA dateback — retro timestamps on photos",
  siteDescription:
    "Burn retro date stamps into your photos: orange quartz, VHS PLAY OSD, film edge, Polaroid hand, terminal EXIF. PNG export in full resolution.",
  source: "(a) SOURCE",
  frame: "FRAME 001",
  stamped: "STAMPED",
  dropOrCapture: "drop / capture",
  stampStyle: "(b) STAMP STYLE",
  stylesLoaded: "{n} LOADED",
  controls: "(c) CONTROLS",
  position: "Position",
  size: "Size",
  color: "Color",
  customDate: "Custom date / time",
  date: "Date",
  time: "Time",
  exportPreview: "(d) EXPORT PREVIEW",
  before: "BEFORE",
  after: "AFTER",
  save: "Save to gallery",
  saving: "Saving…",
  share: "Share",
  sharing: "Sharing…",
  export: "Export stamped photo",
  exporting: "Exporting…",
  scaledFrom: "(scaled from {size})",
  noWatermark: "no watermark",
  languageSection: "(e) LANGUAGE",
  language: "Language",
  languageAuto: "System default",
  messages: "Messages",
  close: "Close",

  // Stamp
  shortTL: "TL",
  shortTR: "TR",
  shortBL: "BL",
  shortBR: "BR",
  shortCT: "CT",
  shortCB: "CB",
  positionTL: "Top left",
  positionTR: "Top right",
  positionBL: "Bottom left",
  positionBR: "Bottom right",
  positionCT: "Top center",
  positionCB: "Bottom center",
  colorAmber: "Color: amber",
  colorPhosphor: "Color: phosphor",
  colorCream: "Color: cream",

  // Photos for screen readers
  altUploaded: "Your photo with the stamp",
  altSample: "Sample photo of a street in the rain with a retro date stamp",
  altBefore: "The photo before stamping",
  altAfter: "The photo after stamping",

  // Messages
  cannotLoadFile: "This file cannot be loaded",
  photoNotLoaded: "The photo could not be loaded",
  bigPhoto: "Large photo",
  bigPhotoDetails: "The export will be scaled down to {size} to fit in memory.",
  scaled: "(scaled down)",
  exported: "Photo exported",
  saved: "Saved to the gallery",
  galleryUnsupported: "This Android cannot save to the gallery",
  openingShare: "Opening the share sheet.",
  exportFailed: "Export failed",
  tryAgainNow: "Please try again.",
  shareTitle: "Save the stamped photo",
  shareDialog: "Save or share the photo",
  notAPhoto: "This does not look like a photo. Choose a JPG, PNG or WebP file.",
  emptyFile: "The file is empty.",
  fileTooBig: "The file is {size} MB; the maximum is {max} MB.",
  heicUnsupported: "This device does not support HEIC. Save the photo as JPEG and try again.",
  photoUnreadable:
    "This photo could not be read. The file may be damaged or in an unsupported format.",
  badDimensions: "The photo has invalid dimensions.",
  exportEmpty: "The exported file is empty.",
  sourceNotLoaded: "The source photo has not loaded yet.",
  noCanvas: "Canvas 2D is not available in this browser.",
  canvasFailed:
    "The image could not be exported (canvas.toBlob returned null). The photo may be too large.",
  exportUnreadable: "The exported image could not be read.",
  blobFailed: "Reading the Blob failed.",

  // Error pages
  notFound: "Page not found",
  notFoundDetails: "The page you're looking for doesn't exist or has been moved.",
  loadFailed: "This page didn't load",
  loadFailedDetails: "Something went wrong on our end. You can try refreshing or head back home.",
  tryAgain: "Try again",
  goHome: "Go home",
};

export type TextKey = keyof typeof en;

const pl: Record<TextKey, string> = {
  // Page
  siteTitle: "LUMA dateback — retro timestampy na zdjęciach",
  siteDescription:
    "Wypal retro stemple daty na zdjęciach: orange quartz, VHS PLAY OSD, film edge, Polaroid hand, terminal EXIF. Eksport PNG w pełnej rozdzielczości.",
  source: "(a) ŹRÓDŁO",
  frame: "KLATKA 001",
  stamped: "ZE STEMPLEM",
  dropOrCapture: "upuść / zrób",
  stampStyle: "(b) STYL STEMPLA",
  stylesLoaded: "WCZYTANO {n}",
  controls: "(c) USTAWIENIA",
  position: "Położenie",
  size: "Rozmiar",
  color: "Kolor",
  customDate: "Własna data i godzina",
  date: "Data",
  time: "Godzina",
  exportPreview: "(d) PODGLĄD EKSPORTU",
  before: "PRZED",
  after: "PO",
  save: "Zapisz w galerii",
  saving: "Zapisuję…",
  share: "Udostępnij",
  sharing: "Udostępniam…",
  export: "Eksportuj zdjęcie",
  exporting: "Eksportuję…",
  scaledFrom: "(zmniejszone z {size})",
  noWatermark: "bez znaku wodnego",
  languageSection: "(e) JĘZYK",
  language: "Język",
  languageAuto: "Jak w systemie",
  messages: "Komunikaty",
  close: "Zamknij",

  // Stamp
  shortTL: "LG",
  shortTR: "PG",
  shortBL: "LD",
  shortBR: "PD",
  shortCT: "G",
  shortCB: "D",
  positionTL: "Lewy górny róg",
  positionTR: "Prawy górny róg",
  positionBL: "Lewy dolny róg",
  positionBR: "Prawy dolny róg",
  positionCT: "U góry na środku",
  positionCB: "Na dole na środku",
  colorAmber: "Kolor: bursztynowy",
  colorPhosphor: "Kolor: zieleń fosforu",
  colorCream: "Kolor: kremowy",

  // Photos for screen readers
  altUploaded: "Wgrane zdjęcie z nałożonym stemplem",
  altSample: "Przykładowe zdjęcie ulicy w deszczu z nałożonym retro stemplem daty",
  altBefore: "Zdjęcie przed nałożeniem stempla",
  altAfter: "Zdjęcie po nałożeniu stempla",

  // Messages
  cannotLoadFile: "Nie można wczytać pliku",
  photoNotLoaded: "Nie udało się wczytać zdjęcia",
  bigPhoto: "Duże zdjęcie",
  bigPhotoDetails: "Eksport zostanie pomniejszony do {size}, żeby zmieścił się w pamięci.",
  scaled: "(pomniejszone)",
  exported: "Zdjęcie wyeksportowane",
  saved: "Zapisano w galerii",
  galleryUnsupported: "Ten Android nie pozwala zapisać do galerii",
  openingShare: "Otwieram udostępnianie.",
  exportFailed: "Eksport się nie powiódł",
  tryAgainNow: "Spróbuj ponownie.",
  shareTitle: "Zapisz stemplowane zdjęcie",
  shareDialog: "Zapisz lub udostępnij zdjęcie",
  notAPhoto: "To nie wygląda na zdjęcie. Wybierz plik JPG, PNG lub WebP.",
  emptyFile: "Plik jest pusty.",
  fileTooBig: "Plik ma {size} MB — maksimum to {max} MB.",
  heicUnsupported:
    "Format HEIC nie jest obsługiwany na tym urządzeniu. Zapisz zdjęcie jako JPEG i spróbuj ponownie.",
  photoUnreadable:
    "Nie udało się odczytać tego zdjęcia — plik może być uszkodzony lub w nieobsługiwanym formacie.",
  badDimensions: "Zdjęcie ma nieprawidłowe wymiary.",
  exportEmpty: "Wyeksportowany plik jest pusty.",
  sourceNotLoaded: "Zdjęcie źródłowe nie jest jeszcze załadowane.",
  noCanvas: "Canvas 2D nie jest dostępny w tej przeglądarce.",
  canvasFailed:
    "Nie udało się wyeksportować obrazu (canvas.toBlob zwrócił null) — zdjęcie może być za duże.",
  exportUnreadable: "Nie udało się odczytać wyeksportowanego obrazu.",
  blobFailed: "Odczyt Blob nie powiódł się.",

  // Error pages
  notFound: "Nie ma takiej strony",
  notFoundDetails: "Strona, której szukasz, nie istnieje albo została przeniesiona.",
  loadFailed: "Strona się nie wczytała",
  loadFailedDetails: "Coś poszło nie tak po naszej stronie. Odśwież stronę albo wróć na początek.",
  tryAgain: "Spróbuj ponownie",
  goHome: "Strona główna",
};

export const TEXTS: Record<Language, Record<TextKey, string>> = { pl, en };

/** Values for the places marked `{name}` in a text. */
export type TextValues = Record<string, string | number>;

export function translate(language: Language, key: TextKey, values: TextValues = {}): string {
  return TEXTS[language][key].replace(/\{(\w+)\}/g, (place, name: string) =>
    String(values[name] ?? place),
  );
}

export const LANGUAGE_COOKIE = "luma-dateback-lang";

export function knownLanguage(value: string | null | undefined): Language | null {
  return LANGUAGES.find((language) => language === value) ?? null;
}

/** The language picked by the visitor, or null when the page should follow the system. */
export function chosenLanguage(cookies: string | null | undefined): Language | null {
  return knownLanguage(new RegExp(`(?:^|;\\s*)${LANGUAGE_COOKIE}=(\\w+)`).exec(cookies ?? "")?.[1]);
}

/** Polish for Polish, English for any other language. Takes `Accept-Language` or a single tag. */
export function systemLanguage(preferred: string | null | undefined): Language {
  return /^\s*pl\b/i.test(preferred ?? "") ? "pl" : "en";
}

export function requestLanguage(request: Request): Language {
  return (
    chosenLanguage(request.headers.get("cookie")) ??
    systemLanguage(request.headers.get("accept-language"))
  );
}
