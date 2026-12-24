/**
 * Zapis Blob do cache aplikacji przez Capacitor Filesystem.
 *
 * Plik idzie kawałkami (writeFile + appendFile), bo most Capacitora przesyła
 * dane jako string base64: jednorazowo 50–80 MB base64 (PNG z ~24 MP) to
 * proszenie się o OOM w WebView. Rozmiar kawałka musi być wielokrotnością 3
 * bajtów — wtedy każdy kawałek koduje się do base64 bez paddingu i da się je
 * po prostu skleić.
 */
import { tr } from "./language";
import { StampRenderError, blobToBase64 } from "./render-stamp";

export const CHUNK_BYTES = 3 * 1024 * 1024;

/** Zwraca `file://` URI zapisanego pliku. */
export async function writeBlobToCache(blob: Blob, fileName: string): Promise<string> {
  const { Filesystem, Directory } = await import("@capacitor/filesystem");

  let uri = "";
  for (let offset = 0; offset < blob.size; offset += CHUNK_BYTES) {
    const data = await blobToBase64(blob.slice(offset, offset + CHUNK_BYTES));
    if (offset === 0) {
      const written = await Filesystem.writeFile({
        path: fileName,
        data,
        directory: Directory.Cache,
      });
      uri = written.uri;
    } else {
      await Filesystem.appendFile({ path: fileName, data, directory: Directory.Cache });
    }
  }
  if (!uri) throw new StampRenderError(tr("exportEmpty"));
  return uri;
}
