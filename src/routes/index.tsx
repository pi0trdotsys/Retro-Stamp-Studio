import { createFileRoute } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { toast } from "sonner";
import {
  DEFAULT_STAMP,
  STAMP_COLORS,
  STAMP_FONT_FAMILIES,
  STAMP_PRESETS,
  computeStampLayout,
  getPreset,
  type StampColor,
  type StampConfig,
  type StampPosition,
  type StampStyleId,
} from "@/lib/stamps";
import type { TextKey } from "@/lib/i18n";
import { StampRenderError, renderStamp } from "@/lib/render-stamp";
import { readCaptureDate, toDateInputValue, toTimeInputValue } from "@/lib/exif-date";
import { computeExportSize, decodeErrorMessage, validatePhotoFile } from "@/lib/photo";
import { tr, useLanguage } from "@/lib/language";
import { LanguageSwitch } from "@/components/language-switch";
import { useElementSize } from "@/hooks/use-element-size";
import heroPhoto from "@/assets/hero-photo.jpg";

export const Route = createFileRoute("/")({
  component: Index,
});

const POSITIONS: StampPosition[] = ["TL", "TR", "BL", "BR", "CT", "CB"];

const COLOR_NAMES = {
  amber: "colorAmber",
  phosphor: "colorPhosphor",
  cream: "colorCream",
} as const satisfies Record<StampColor, TextKey>;

/** Kolor swatcha w kafelku presetu (b) — zawsze ten sam, niezależnie od aktualnie wybranego koloru stempla. */
const PRESET_SWATCH_COLOR: Record<StampStyleId, string> = {
  quartz: STAMP_COLORS.amber,
  film: STAMP_COLORS.amber,
  callerid: STAMP_COLORS.amber,
  vhs: STAMP_COLORS.phosphor,
  exif: STAMP_COLORS.phosphor,
  gameboy: STAMP_COLORS.phosphor,
  arcade: STAMP_COLORS.phosphor,
  digicam: STAMP_COLORS.cream,
  typewriter: STAMP_COLORS.cream,
  receipt: STAMP_COLORS.cream,
  newsprint: STAMP_COLORS.cream,
  boarding: STAMP_COLORS.cream,
  telegram: STAMP_COLORS.cream,
  polaroid: "#2a2318",
};

/**
 * Stempel na podglądzie. Rozmiar, położenie, font i odstępy liczy ta sama
 * funkcja co przy eksporcie (computeStampLayout), tylko z rozmiarem ramki na
 * ekranie zamiast rozmiaru zdjęcia — wszystko skaluje się z wysokością, więc
 * podgląd i plik wyglądają tak samo.
 */
function StampOverlay({
  config,
  width,
  height,
}: {
  config: StampConfig;
  width: number;
  height: number;
}) {
  if (width <= 0 || height <= 0) return null;

  const preset = getPreset(config.style);
  const layout = computeStampLayout(width, height, config);
  const color = STAMP_COLORS[config.color];
  const horizontal: CSSProperties =
    layout.align === "left"
      ? { left: layout.margin }
      : layout.align === "right"
        ? { right: layout.margin }
        : { left: 0, right: 0 };

  return (
    <div
      className={`pointer-events-none absolute ${preset.glow ? "animate-stampglow" : ""}`}
      style={
        {
          ...horizontal,
          top: layout.top,
          color,
          fontFamily: STAMP_FONT_FAMILIES[preset.font.family].css,
          fontWeight: preset.font.weight,
          fontSize: layout.fontPx,
          lineHeight: `${layout.lineHeightPx}px`,
          letterSpacing: `${layout.letterSpacingPx}px`,
          textAlign: layout.align,
          whiteSpace: "pre",
          "--stamp-glow": color,
        } as CSSProperties
      }
    >
      {layout.lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </div>
  );
}

/** Zdjęcie w ramce o proporcjach oryginału (bez kadrowania) + opcjonalny stempel. */
function StampedFrame({
  src,
  alt,
  ratio,
  config,
  stamp = true,
  decorate = false,
  imageRef,
  crossOrigin,
}: {
  src: string;
  alt: string;
  ratio: number;
  config: StampConfig;
  stamp?: boolean;
  decorate?: boolean;
  imageRef?: RefObject<HTMLImageElement | null>;
  crossOrigin?: "anonymous" | undefined;
}) {
  const [frameRef, size] = useElementSize<HTMLDivElement>();
  return (
    <div ref={frameRef} className="relative overflow-hidden" style={{ aspectRatio: ratio }}>
      <img
        ref={imageRef}
        src={src}
        alt={alt}
        crossOrigin={crossOrigin}
        className="absolute inset-0 size-full object-cover"
      />
      {decorate && (
        <>
          <div className="absolute inset-0 bg-scan pointer-events-none" />
          <div className="absolute inset-0 bg-black/10 pointer-events-none animate-flicker" />
        </>
      )}
      {stamp && <StampOverlay config={config} width={size.width} height={size.height} />}
    </div>
  );
}

/** Własne błędy mają treść w języku aplikacji; cudze (Capacitor, przeglądarka) są po angielsku, więc idą w nawiasie. */
function describeError(error: unknown): string {
  if (error instanceof StampRenderError || error instanceof RangeError) return error.message;
  const details = error instanceof Error && error.message ? ` (${error.message})` : "";
  return tr("tryAgainNow") + details;
}

type ExportAction = "download" | "save" | "share";

// Exported (not just used as the route's `component`) so the standalone
// Capacitor/APK entry (apk/main.tsx) can render the exact same screen
// client-side, with no TanStack Router/Start involved.
export function Index() {
  // Komunikaty powstają poza renderem, więc biorą język z chwili pokazania (importowane `tr`).
  const { language, tr: text } = useLanguage();
  const [config, setConfig] = useState<StampConfig>(DEFAULT_STAMP);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState("IMG_0014.jpg");
  const [photoSize, setPhotoSize] = useState({ width: 1080, height: 1350 });
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState<ExportAction | null>(null);
  const [isNative, setIsNative] = useState(false);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Capacitor ładujemy dynamicznie — strona webowa (SSR) nigdy go nie importuje.
  useEffect(() => {
    void import("@capacitor/core").then(({ Capacitor }) =>
      setIsNative(Capacitor.isNativePlatform()),
    );
  }, []);

  const ratio = photoSize.width / photoSize.height;
  const exportSize = computeExportSize(photoSize.width, photoSize.height);

  const loadFile = useCallback((file: File) => {
    const check = validatePhotoFile(file);
    if (!check.ok) {
      toast.error(tr("cannotLoadFile"), { description: check.message });
      return;
    }

    // Najpierw dekodujemy w tle i dopiero po sukcesie podmieniamy zdjęcie —
    // zły/nieobsługiwany plik (np. HEIC) nie zostawia pustej ramki.
    const url = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => {
      if (!probe.naturalWidth || !probe.naturalHeight) {
        URL.revokeObjectURL(url);
        toast.error(tr("photoNotLoaded"), { description: decodeErrorMessage(file) });
        return;
      }
      setPhotoUrl(url);
      setPhotoName(file.name);
      setPhotoSize({ width: probe.naturalWidth, height: probe.naturalHeight });

      const out = computeExportSize(probe.naturalWidth, probe.naturalHeight);
      if (out.scaled) {
        toast.info(tr("bigPhoto"), {
          description: tr("bigPhotoDetails", { size: `${out.width}×${out.height}` }),
        });
      }

      // Best-effort: zaproponuj datę/godzinę zrobienia zdjęcia (EXIF
      // DateTimeOriginal, fallback = data modyfikacji pliku) zamiast trzymać
      // sztywną datę makiety — użytkownik wciąż może ją nadpisać ręcznie.
      void readCaptureDate(file).then((captured) => {
        if (!captured) return;
        setConfig((c) => ({
          ...c,
          date: toDateInputValue(captured),
          time: toTimeInputValue(captured),
        }));
      });
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
      toast.error(tr("photoNotLoaded"), { description: decodeErrorMessage(file) });
    };
    probe.src = url;
  }, []);

  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  /**
   * Eksport: renderuje zdjęcie + stempel (src/lib/render-stamp.ts), a potem
   * oddaje wynik zależnie od platformy:
   *  - web ("download"): `<a download>` na Blob URL,
   *  - Android ("save"): zapis do galerii przez MediaStore — nie zależy od
   *    systemowego Share Sheet, który na części telefonów bywa odrzucany,
   *  - Android ("share"): natywny Share Sheet. WebView (w odróżnieniu od
   *    Chrome) nie umie "pobrać" blob:/data: URL-a przez `<a download>`, więc
   *    plik trafia najpierw do cache przez Filesystem.
   */
  const exportStamped = useCallback(
    async (action: ExportAction) => {
      const source = imageRef.current;
      if (!source || busy) return;

      setBusy(action);
      try {
        const { blob, width, height, scaled } = await renderStamp(source, config);
        const fileName = photoName.replace(/\.[^.]+$/, "") + "_stamped.png";
        const detail = `${width}×${height}${scaled ? ` ${tr("scaled")}` : ""}`;

        if (action === "download") {
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.download = fileName;
          link.href = url;
          document.body.appendChild(link);
          link.click();
          link.remove();
          URL.revokeObjectURL(url);
          toast.success(tr("exported"), { description: `${fileName} · ${detail}` });
          return;
        }

        const [{ writeBlobToCache }, { saveToGallery, shareFile }] = await Promise.all([
          import("@/lib/native-file"),
          import("@/lib/native-export"),
        ]);
        const uri = await writeBlobToCache(blob, fileName);

        if (action === "save") {
          const outcome = await saveToGallery(uri, fileName);
          if (outcome === "saved") {
            toast.success(tr("saved"), {
              description: `Pictures/LUMA dateback · ${detail}`,
            });
          } else {
            toast.info(tr("galleryUnsupported"), {
              description: tr("openingShare"),
            });
            await shareFile(uri);
          }
        } else {
          await shareFile(uri);
        }
      } catch (error) {
        console.error(error);
        toast.error(tr("exportFailed"), {
          description: describeError(error),
        });
      } finally {
        setBusy(null);
      }
    },
    [config, photoName, busy],
  );

  const set = <K extends keyof StampConfig>(key: K, value: StampConfig[K]) =>
    setConfig((c) => ({ ...c, [key]: value }));

  return (
    <div className="min-h-screen bg-background text-cam-cream font-mono selection:bg-cam-amber selection:text-cam-bg">
      {/* sticky nav — extra top padding accounts for the status bar / notch when
          running edge-to-edge in the Capacitor Android shell; env() resolves to 0
          in regular browsers (no viewport-fit=cover there), so the website is unaffected */}
      <header
        className="sticky top-0 z-20 border-b border-cam-line bg-background/90"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="mx-auto max-w-md px-4 py-3 flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-cam-amber font-display font-bold tracking-tight text-lg">
              LUMA
            </span>
            <span className="text-cam-dim text-[10px] uppercase tracking-[0.2em]">dateback</span>
          </div>
          <div className="text-[10px] uppercase tracking-[0.15em] text-cam-dim">
            <span className="text-cam-phosphor">REC</span> · 35MM ·{" "}
            <span className="text-cam-amber">CAM_01</span>
          </div>
        </div>
      </header>

      <main
        className="mx-auto max-w-md px-4 pb-10 space-y-4"
        style={{ paddingBottom: "max(2.5rem, env(safe-area-inset-bottom))" }}
      >
        {/* (a) source */}
        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.15em] text-cam-dim pt-3 animate-rise">
          <span>{text("source")}</span>
          <span className="text-cam-phosphor">{text("frame")}</span>
        </div>

        {/* hero canvas */}
        <section className="animate-rise [animation-delay:60ms]">
          {/* Wysokie zdjęcia (np. screenshoty 9:16) nie mogą zająć więcej niż ~75% ekranu. */}
          <div className="mx-auto" style={{ width: `min(100%, ${(ratio * 75).toFixed(2)}vh)` }}>
            <div
              className={`relative rounded-[10px] overflow-hidden ring-1 transition-colors ${
                dragOver ? "ring-cam-amber" : "ring-black/40"
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) loadFile(file);
              }}
            >
              <StampedFrame
                src={photoUrl ?? heroPhoto}
                alt={photoUrl ? text("altUploaded") : text("altSample")}
                ratio={ratio}
                config={config}
                decorate
                imageRef={imageRef}
                crossOrigin={photoUrl ? "anonymous" : undefined}
              />
            </div>
          </div>

          {/* upload state */}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-3 w-full flex items-center gap-3 rounded-[8px] border border-dashed border-cam-line px-3 py-2 text-left cursor-pointer hover:border-cam-amber transition-colors"
          >
            <span className="size-2 rounded-full bg-cam-amber animate-stampglow" />
            <span className="text-[11px] text-cam-dim">
              <span className="text-cam-cream">{photoName}</span> · {photoSize.width}×
              {photoSize.height} · <span className="text-cam-amber">{text("stamped")}</span>
            </span>
            <span className="ml-auto text-[10px] uppercase tracking-[0.15em] text-cam-dim">
              {text("dropOrCapture")}
            </span>
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) loadFile(file);
              // Pozwala wybrać ten sam plik jeszcze raz (inaczej `change` nie odpali).
              e.target.value = "";
            }}
          />
        </section>

        {/* (b) film-strip presets */}
        <div className="flex items-center justify-between pt-2 text-[10px] uppercase tracking-[0.15em] text-cam-dim">
          <span>{text("stampStyle")}</span>
          <span className="text-cam-phosphor">
            {text("stylesLoaded", { n: STAMP_PRESETS.length.toString().padStart(2, "0") })}
          </span>
        </div>
        <section className="flex gap-2 -mx-4 px-4 overflow-x-auto pb-1">
          {STAMP_PRESETS.map((preset, i) => {
            const active = preset.id === config.style;
            const previewLines = preset.format(config.date, config.time);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => set("style", preset.id)}
                className={`shrink-0 w-[112px] rounded-[8px] bg-cam-panel p-2 text-left cursor-pointer animate-rise ${
                  active ? "ring-2 ring-cam-amber" : "ring-1 ring-cam-line"
                }`}
                style={{ animationDelay: `${120 + i * 60}ms` }}
              >
                <div
                  className={`aspect-[4/3] rounded-[5px] grid place-items-center mb-2 px-1 text-center ${
                    preset.id === "polaroid" ? "bg-cam-cream" : "bg-cam-bg"
                  }`}
                >
                  <span
                    className={
                      preset.font.family === "VT323" ? "seg text-lg" : "text-[11px] leading-tight"
                    }
                    style={{
                      fontFamily: preset.id === "polaroid" ? "var(--font-hand)" : undefined,
                      fontSize: preset.id === "polaroid" ? 15 : undefined,
                      color: PRESET_SWATCH_COLOR[preset.id],
                    }}
                  >
                    {previewLines.map((l, j) => (
                      <span key={j} className="block">
                        {l}
                      </span>
                    ))}
                  </span>
                </div>
                <p
                  className={`text-[10px] leading-tight ${
                    active ? "text-cam-cream" : "text-cam-dim"
                  }`}
                >
                  {preset.label}
                  <br />
                  {preset.sublabel}
                </p>
              </button>
            );
          })}
        </section>

        {/* (c) control tray */}
        <div className="flex items-center justify-between pt-2 text-[10px] uppercase tracking-[0.15em] text-cam-dim">
          <span>{text("controls")}</span>
        </div>
        <section className="rounded-[10px] bg-cam-panel ring-1 ring-cam-line p-3 space-y-3 animate-rise [animation-delay:200ms]">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.15em] text-cam-dim mb-1">
                {text("position")}
              </p>
              <div className="grid grid-cols-3 gap-1">
                {POSITIONS.map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    aria-label={text(`position${pos}`)}
                    onClick={() => set("position", pos)}
                    className={`py-1.5 text-[11px] rounded cursor-pointer ${
                      config.position === pos
                        ? "bg-cam-amber text-cam-bg"
                        : "ring-1 ring-cam-line text-cam-dim"
                    }`}
                  >
                    {text(`short${pos}`)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.15em] text-cam-dim mb-1">
                {text("size")}
              </p>
              <input
                type="range"
                aria-label={text("size")}
                min={0.6}
                max={3}
                step={0.1}
                value={config.scale}
                onChange={(e) => set("scale", Number(e.target.value))}
                className="w-full accent-cam-amber h-1 cursor-pointer"
              />
              <p className="text-[10px] text-cam-amber mt-1">
                ×{" "}
                {config.scale.toLocaleString(language, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.15em] text-cam-dim mb-1">
                {text("color")}
              </p>
              <div className="flex gap-1.5">
                {(Object.keys(STAMP_COLORS) as StampColor[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={text(COLOR_NAMES[c])}
                    onClick={() => set("color", c)}
                    className={`size-5 rounded cursor-pointer ${
                      config.color === c ? "ring-2 ring-cam-cream/60" : ""
                    }`}
                    style={{ backgroundColor: STAMP_COLORS[c] }}
                  />
                ))}
              </div>
            </div>
          </div>
          {/* custom date */}
          <div className="pt-1 border-t border-cam-line">
            <p className="text-[10px] uppercase tracking-[0.15em] text-cam-dim mb-1.5">
              {text("customDate")}
            </p>
            <div className="flex gap-2 flex-wrap">
              <input
                type="date"
                aria-label={text("date")}
                value={config.date}
                onChange={(e) => set("date", e.target.value)}
                className="flex-1 min-w-0 bg-background ring-1 ring-cam-line rounded px-2 py-2 text-[12px] text-cam-cream [color-scheme:dark]"
              />
              <input
                type="time"
                aria-label={text("time")}
                value={config.time}
                onChange={(e) => set("time", e.target.value)}
                className="w-24 bg-background ring-1 ring-cam-line rounded px-2 py-2 text-[12px] text-cam-cream [color-scheme:dark]"
              />
            </div>
          </div>
        </section>

        {/* (d) export */}
        <section className="animate-rise [animation-delay:280ms]">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.15em] text-cam-dim mb-1.5">
            <span>{text("exportPreview")}</span>
            <span>
              <span className="text-cam-dim">{text("before")}</span> /{" "}
              <span className="text-cam-amber">{text("after")}</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[8px] overflow-hidden ring-1 ring-cam-line">
              <StampedFrame
                src={photoUrl ?? heroPhoto}
                alt={text("altBefore")}
                ratio={ratio}
                config={config}
                stamp={false}
              />
            </div>
            <div className="rounded-[8px] overflow-hidden ring-1 ring-cam-amber">
              <StampedFrame
                src={photoUrl ?? heroPhoto}
                alt={text("altAfter")}
                ratio={ratio}
                config={config}
              />
            </div>
          </div>

          {isNative ? (
            <>
              <button
                type="button"
                onClick={() => exportStamped("save")}
                disabled={busy !== null}
                className="mt-3 w-full py-3 rounded-[8px] bg-cam-amber text-cam-bg font-display font-bold text-sm uppercase tracking-[0.1em] cursor-pointer hover:brightness-110 transition disabled:cursor-wait disabled:opacity-70"
              >
                {busy === "save" ? text("saving") : text("save")}
              </button>
              <button
                type="button"
                onClick={() => exportStamped("share")}
                disabled={busy !== null}
                className="mt-2 w-full py-2.5 rounded-[8px] ring-1 ring-cam-line text-cam-cream font-display font-bold text-xs uppercase tracking-[0.1em] cursor-pointer hover:ring-cam-amber transition disabled:cursor-wait disabled:opacity-70"
              >
                {busy === "share" ? text("sharing") : text("share")}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => exportStamped("download")}
              disabled={busy !== null}
              className="mt-3 w-full py-3 rounded-[8px] bg-cam-amber text-cam-bg font-display font-bold text-sm uppercase tracking-[0.1em] cursor-pointer hover:brightness-110 transition disabled:cursor-wait disabled:opacity-70"
            >
              {busy === "download" ? text("exporting") : text("export")}
            </button>
          )}
          <p className="mt-2 text-center text-[10px] uppercase tracking-[0.15em] text-cam-dim">
            PNG · {exportSize.width}×{exportSize.height}
            {exportSize.scaled
              ? ` ${text("scaledFrom", { size: `${photoSize.width}×${photoSize.height}` })}`
              : ""}{" "}
            · {text("noWatermark")}
          </p>
        </section>

        {/* (e) language */}
        <section className="space-y-1.5 pt-2">
          <p className="text-[10px] uppercase tracking-[0.15em] text-cam-dim">
            {text("languageSection")}
          </p>
          <LanguageSwitch />
        </section>
      </main>
    </div>
  );
}
