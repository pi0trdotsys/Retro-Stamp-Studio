/**
 * Most do natywnej wtyczki `GallerySave` (android/.../GallerySavePlugin.java).
 *
 * Zapisuje PNG z cache aplikacji do galerii (Pictures/LUMA dateback) przez
 * MediaStore. Importowany dynamicznie z routes/index.tsx, tak jak reszta
 * Capacitora, żeby nie ruszać SSR strony webowej.
 */
import { registerPlugin } from "@capacitor/core";

export interface GallerySavePlugin {
  savePng(options: {
    /** `file://` URI albo ścieżka pliku z cache aplikacji. */
    path: string;
    fileName: string;
    album?: string;
  }): Promise<{ uri: string; album: string }>;
}

export const GallerySave = registerPlugin<GallerySavePlugin>("GallerySave");

/** Kod błędu wtyczki, gdy system jest za stary na zapis przez MediaStore (Android < 10). */
export const GALLERY_UNSUPPORTED = "UNSUPPORTED";
