/**
 * Natywne ścieżki wyjścia po wyrenderowaniu PNG-a (Android/iOS przez Capacitor):
 * zapis do galerii oraz systemowy Share Sheet. Wszystko ładowane dynamicznie —
 * strona webowa (SSR) nigdy nie dotyka Capacitora.
 */

import { tr } from "./language";

export type SaveOutcome = "saved" | "unsupported";
export type ShareOutcome = "shared" | "dismissed";

/** Natychmiastowe "Share canceled" szybsze niż to nie pochodzi od człowieka. */
const SPURIOUS_CANCEL_MS = 800;

function errorCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error
    ? String((error as { code: unknown }).code)
    : undefined;
}

function isCancel(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /cancel/i.test(message);
}

/** Zapisuje PNG z cache do Pictures/LUMA dateback. "unsupported" = Android < 10. */
export async function saveToGallery(uri: string, fileName: string): Promise<SaveOutcome> {
  const { GallerySave, GALLERY_UNSUPPORTED } = await import("./gallery-save");
  try {
    await GallerySave.savePng({ path: uri, fileName });
    return "saved";
  } catch (error) {
    if (errorCode(error) === GALLERY_UNSUPPORTED) return "unsupported";
    throw error;
  }
}

/**
 * Otwiera systemowy Share Sheet.
 *
 * Android czasem odrzuca go natychmiast z "Share canceled", choć nikt niczego
 * nie anulował (obserwowane na MIUI/HyperOS — najpewniej ograniczenia na
 * uruchamianie Activity, gdy od gestu minęło kilka awaitów). Taki natychmiastowy
 * reject ponawiamy raz. Anulowanie po dłuższej chwili to użytkownik zamykający
 * arkusz — wtedy nic nie robimy, w szczególności nie otwieramy go ponownie.
 */
export async function shareFile(uri: string): Promise<ShareOutcome> {
  const { Share } = await import("@capacitor/share");
  const options = {
    title: tr("shareTitle"),
    dialogTitle: tr("shareDialog"),
    files: [uri],
  };

  const startedAt = Date.now();
  try {
    await Share.share(options);
    return "shared";
  } catch (error) {
    if (!isCancel(error)) throw error;
    if (Date.now() - startedAt > SPURIOUS_CANCEL_MS) return "dismissed";
  }

  await new Promise((resolve) => setTimeout(resolve, 300));
  try {
    await Share.share(options);
    return "shared";
  } catch (error) {
    if (isCancel(error)) return "dismissed";
    throw error;
  }
}
