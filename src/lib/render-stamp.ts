/**
 * LUMA dateback — renderer eksportu (canvas → PNG).
 *
 * Wydzielone z routes/index.tsx zgodnie z docs/IMPLEMENTATION.md §6.1:
 * czysta funkcja, `canvas.toBlob()` zamiast `toDataURL()` (mniejsze zużycie
 * pamięci przy dużych zdjęciach, i to właśnie Blob jest tym, co potem trafia
 * albo do `<a download>` (web), albo do Filesystem+Share (Capacitor/native).
 */
import { computeExportSize } from "./photo";
import {
  canvasFontFor,
  computeStampLayout,
  getPreset,
  STAMP_COLORS,
  type StampConfig,
} from "./stamps";

export class StampRenderError extends Error {}

export interface RenderedStamp {
  blob: Blob;
  /** Rzeczywisty rozmiar wyeksportowanego PNG-a. */
  width: number;
  height: number;
  /** Czy zdjęcie zostało pomniejszone względem oryginału (za duże dla canvasa). */
  scaled: boolean;
}

/**
 * Rysuje źródłowe zdjęcie + stempel na canvasie i zwraca wynik jako PNG Blob.
 * Rozdzielczość jest natywna (nigdy CSS-owa), chyba że zdjęcie przekracza limit
 * z `computeExportSize` — wtedy jest proporcjonalnie pomniejszane.
 *
 * Położenie i wielkość tekstu liczy `computeStampLayout` — ta sama funkcja,
 * z której korzysta podgląd, więc to, co widać na ekranie, jest tym, co trafia
 * do pliku.
 *
 * Wymaga, żeby `source` był już w pełni załadowany (`complete` / `onload`
 * odpalone) — inaczej `naturalWidth/Height` będą zerowe.
 */
export async function renderStamp(
  source: HTMLImageElement,
  config: StampConfig,
): Promise<RenderedStamp> {
  if (!source.naturalWidth || !source.naturalHeight) {
    throw new StampRenderError("Zdjęcie źródłowe nie jest jeszcze załadowane.");
  }

  const { width, height, scaled } = computeExportSize(source.naturalWidth, source.naturalHeight);
  const layout = computeStampLayout(width, height, config);
  const preset = getPreset(config.style);
  const font = canvasFontFor(preset, layout.fontPx);

  // @font-face ładuje się leniwie (dopiero gdy ktoś użyje fontu), a canvas sam
  // na nic nie czeka i po cichu rysuje fallbackiem. Wymuszamy więc załadowanie
  // dokładnie tego fontu i znaków, które narysujemy.
  try {
    await document.fonts.load(font, layout.lines.join(""));
  } catch {
    // Font się nie załadował — rysujemy tym, co jest (fallback monospace).
  }
  await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new StampRenderError("Canvas 2D nie jest dostępny w tej przeglądarce.");

  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);

  const color = STAMP_COLORS[config.color];
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = layout.align;
  // "middle" odpowiada temu, jak CSS centruje tekst w pudełku linii (podgląd).
  ctx.textBaseline = "middle";
  ctx.letterSpacing = `${layout.letterSpacingPx.toFixed(2)}px`;
  if (preset.glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = layout.fontPx * 0.35;
  }

  layout.lines.forEach((line, i) => {
    ctx.fillText(line, layout.anchorX, layout.top + (i + 0.5) * layout.lineHeightPx);
  });

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) {
    throw new StampRenderError(
      "Nie udało się wyeksportować obrazu (canvas.toBlob zwrócił null) — zdjęcie może być za duże.",
    );
  }
  return { blob, width, height, scaled };
}

/** Blob → czysty base64 (bez prefiksu `data:...;base64,`), do zapisu przez Capacitor Filesystem. */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new StampRenderError("Nie udało się odczytać wyeksportowanego obrazu."));
        return;
      }
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () =>
      reject(reader.error ?? new StampRenderError("Odczyt Blob nie powiódł się."));
    reader.readAsDataURL(blob);
  });
}
