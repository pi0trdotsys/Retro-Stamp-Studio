/**
 * LUMA dateback — walidacja wgrywanego zdjęcia i limity eksportu.
 *
 * Czyste funkcje (bez DOM), żeby dało się je testować w Node. Realne limity
 * pochodzą z docs/IMPLEMENTATION.md §6.3: rozmiar pliku, HEIC bez wsparcia,
 * oraz górny limit canvasa (Safari ~16384 px na bok; WebView na Androidzie
 * wywala się raczej na pamięci niż na wymiarze).
 */

/** Twardy limit rozmiaru pliku wejściowego. */
export const MAX_PHOTO_BYTES = 50 * 1024 * 1024;
/**
 * Powyżej tylu pikseli eksport jest pomniejszany. 24 MP to ~6000×4000 —
 * 50-megapikselowe zdjęcie z telefonu da po stemplowaniu PNG-a ważącego
 * dziesiątki MB i ryzykuje OOM canvasa w WebView.
 */
export const MAX_EXPORT_PIXELS = 24_000_000;
/** Maks. długość boku canvasa (limit Safari/iOS; bezpieczny wszędzie). */
export const MAX_CANVAS_SIDE = 16_384;

const IMAGE_EXTENSIONS = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;
const HEIC_EXTENSIONS = /\.(heic|heif)$/i;

export function isHeic(file: Pick<File, "name" | "type">): boolean {
  return /^image\/hei[cf]/i.test(file.type) || HEIC_EXTENSIONS.test(file.name);
}

export type PhotoValidation = { ok: true } | { ok: false; message: string };

/**
 * Szybka walidacja przed próbą dekodowania. Nie wiemy tu jeszcze, czy
 * przeglądarka umie zdekodować format (np. HEIC) — to wychodzi dopiero przy
 * `Image.onerror`, patrz `decodeErrorMessage`.
 */
export function validatePhotoFile(file: Pick<File, "name" | "type" | "size">): PhotoValidation {
  // Niektóre platformy (Android) zostawiają `type` puste dla HEIC/AVIF, więc
  // sama deklaracja MIME nie wystarcza — patrzymy też na rozszerzenie.
  const looksLikeImage = file.type.startsWith("image/") || IMAGE_EXTENSIONS.test(file.name);
  if (!looksLikeImage) {
    return { ok: false, message: "To nie wygląda na zdjęcie. Wybierz plik JPG, PNG lub WebP." };
  }
  if (file.size <= 0) {
    return { ok: false, message: "Plik jest pusty." };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    const mb = Math.round(file.size / 1024 / 1024);
    return {
      ok: false,
      message: `Plik ma ${mb} MB — maksimum to ${MAX_PHOTO_BYTES / 1024 / 1024} MB.`,
    };
  }
  return { ok: true };
}

/** Komunikat, gdy przeglądarka nie potrafi zdekodować wybranego pliku. */
export function decodeErrorMessage(file: Pick<File, "name" | "type">): string {
  if (isHeic(file)) {
    return "Format HEIC nie jest obsługiwany na tym urządzeniu. Zapisz zdjęcie jako JPEG i spróbuj ponownie.";
  }
  return "Nie udało się odczytać tego zdjęcia — plik może być uszkodzony lub w nieobsługiwanym formacie.";
}

export interface ExportSize {
  width: number;
  height: number;
  /** Czy rozmiar jest mniejszy niż oryginał. */
  scaled: boolean;
}

/**
 * Rozmiar canvasa eksportu: natywna rozdzielczość zdjęcia, chyba że przekracza
 * limit pikseli lub długości boku — wtedy proporcjonalnie pomniejszamy.
 */
export function computeExportSize(
  width: number,
  height: number,
  limits: { maxPixels?: number; maxSide?: number } = {},
): ExportSize {
  if (!(width > 0) || !(height > 0)) {
    throw new RangeError("Zdjęcie ma nieprawidłowe wymiary.");
  }
  const maxPixels = limits.maxPixels ?? MAX_EXPORT_PIXELS;
  const maxSide = limits.maxSide ?? MAX_CANVAS_SIDE;

  const byPixels = Math.sqrt(maxPixels / (width * height));
  const bySide = maxSide / Math.max(width, height);
  const factor = Math.min(1, byPixels, bySide);

  if (factor >= 1) return { width, height, scaled: false };
  return {
    width: Math.max(1, Math.floor(width * factor)),
    height: Math.max(1, Math.floor(height * factor)),
    scaled: true,
  };
}
