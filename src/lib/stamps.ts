/**
 * LUMA dateback — definicje stylów stempli.
 *
 * Ten plik jest „specyfikacją wykonywalną": każdy preset opisuje,
 * jak timestamp ma wyglądać na podglądzie (DOM) i na eksporcie (canvas).
 * Szczegóły implementacji logiki: docs/IMPLEMENTATION.md.
 */

export type StampStyleId =
  | "quartz"
  | "vhs"
  | "film"
  | "polaroid"
  | "exif"
  | "digicam"
  | "typewriter"
  | "gameboy"
  | "receipt"
  | "newsprint"
  | "callerid"
  | "boarding"
  | "arcade"
  | "telegram";

export type StampPosition = "TL" | "TR" | "BL" | "BR" | "CT" | "CB";

export type StampColor = "amber" | "phosphor" | "cream";

export interface StampConfig {
  style: StampStyleId;
  position: StampPosition;
  /** Mnożnik skali względem bazowej wielkości (1.0 = ~3.5% wysokości klatki) */
  scale: number;
  color: StampColor;
  /** Data i czas do wypalenia na zdjęciu */
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
}

export const STAMP_COLORS: Record<StampColor, string> = {
  amber: "#ff9e3d",
  phosphor: "#bde39a",
  cream: "#f2e6cf",
};

export type StampFontFamily = "VT323" | "IBM Plex Mono" | "Space Mono" | "Caveat";

/** Fonty stempli: nazwa dla canvasa (`ctx.font`) i token CSS dla podglądu (src/styles.css). */
export const STAMP_FONT_FAMILIES: Record<StampFontFamily, { canvas: string; css: string }> = {
  VT323: { canvas: "VT323, monospace", css: "var(--font-pixel)" },
  "IBM Plex Mono": { canvas: '"IBM Plex Mono", monospace', css: "var(--font-mono)" },
  "Space Mono": { canvas: '"Space Mono", monospace', css: "var(--font-display)" },
  Caveat: { canvas: "Caveat, cursive", css: "var(--font-hand)" },
};

export interface StampPreset {
  id: StampStyleId;
  label: string;
  sublabel: string;
  /** Formatowanie tekstu stempla na podstawie daty/czasu */
  format: (date: string, time: string) => string[];
  /**
   * Typografia — jedno źródło prawdy dla podglądu (DOM) i eksportu (canvas).
   * `size` to mnożnik względem bazowej wielkości stempla (patrz computeStampLayout).
   */
  font: { family: StampFontFamily; weight: number; size: number };
  /** Odstęp między literami w em (DOM `letter-spacing` i canvas `letterSpacing`). */
  letterSpacing: number;
  /** Czy zamienić cały tekst na wielkie litery (robimy to w danych, nie w CSS, żeby DOM = canvas). */
  uppercase: boolean;
  /** Czy stosować efekt „glow" (shadowBlur) na canvasie */
  glow: boolean;
}

function parseDate(date: string): { y: string; yy: string; m: string; d: string } {
  const [y = "1996", m = "12", d = "04"] = date.split("-");
  return { y, yy: y.slice(-2), m, d };
}

const MONTHS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Trzyliterowy skrót miesiąca ("Dec") z "MM". Dla śmieciowego wejścia: "Jan" zamiast wyjątku. */
function monthAbbr(m: string): string {
  const index = Number(m) - 1;
  return MONTHS_EN[Number.isInteger(index) && index >= 0 && index < 12 ? index : 0]!;
}

/** "HH:MM" (24h) → zegar 12-godzinny z AM/PM, np. "6:52 PM". */
function to12h(time: string): { h12: string; mm: string; period: "AM" | "PM" } {
  const [hStr = "0", mm = "00"] = time.split(":");
  const h = Number(hStr);
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return { h12: String(h12), mm, period };
}

export const STAMP_PRESETS: StampPreset[] = [
  {
    id: "quartz",
    label: "Orange",
    sublabel: "Quartz",
    format: (date, time) => {
      const { yy, m, d } = parseDate(date);
      return [`'${yy} ${m} ${d} ${time}`];
    },
    font: { family: "VT323", weight: 400, size: 1 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: true,
  },
  {
    id: "vhs",
    label: "VHS",
    sublabel: "PLAY OSD",
    format: (date, time) => {
      const { yy, m, d } = parseDate(date);
      return ["▶ PLAY   SP 0:00:00", `${m}/${d}/${yy}  ${time}`];
    },
    font: { family: "IBM Plex Mono", weight: 700, size: 0.62 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: false,
  },
  {
    id: "film",
    label: "Film",
    sublabel: "Edge",
    format: (date, time) => {
      const { y, m, d } = parseDate(date);
      return [`KODAK 400TX · ${y}-${m}-${d} ${time}`];
    },
    font: { family: "IBM Plex Mono", weight: 500, size: 0.55 },
    letterSpacing: 0.15,
    uppercase: true,
    glow: false,
  },
  {
    id: "polaroid",
    label: "Polaroid",
    sublabel: "Hand",
    format: (date, time) => {
      const { yy, m, d } = parseDate(date);
      return [`${d}.${m}.${yy} — ${time}`];
    },
    font: { family: "Caveat", weight: 700, size: 1 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: false,
  },
  {
    id: "exif",
    label: "Terminal",
    sublabel: "EXIF",
    format: (date, time) => {
      const { y, m, d } = parseDate(date);
      return ["f/2.8  1/125  ISO 1600", `${y}-${m}-${d} ${time}`];
    },
    font: { family: "IBM Plex Mono", weight: 400, size: 0.5 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: true,
  },
  {
    id: "digicam",
    label: "Digicam",
    sublabel: "Y.M.D",
    format: (date, time) => {
      const { y, m, d } = parseDate(date);
      return [`${y}.${m}.${d}  ${time}`];
    },
    font: { family: "IBM Plex Mono", weight: 400, size: 0.5 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: false,
  },
  {
    id: "typewriter",
    label: "Typewriter",
    sublabel: "Journal",
    format: (date, time) => {
      const { y, m, d } = parseDate(date);
      const month = monthAbbr(m);
      const { h12, mm, period } = to12h(time);
      return [`${month}. ${Number(d)}, ${y} — ${h12}:${mm} ${period}`];
    },
    font: { family: "Space Mono", weight: 400, size: 0.6 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: false,
  },
  {
    id: "gameboy",
    label: "Pixel LCD",
    sublabel: "Handheld",
    format: (date, time) => {
      const { yy, m, d } = parseDate(date);
      return [`${d}/${m}/${yy}`, time];
    },
    font: { family: "VT323", weight: 400, size: 1.05 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: true,
  },
  {
    id: "receipt",
    label: "Receipt",
    sublabel: "Thermal",
    format: (date, time) => {
      const { y, m, d } = parseDate(date);
      return [`* * ${y}-${m}-${d} ${time} * *`];
    },
    font: { family: "IBM Plex Mono", weight: 400, size: 0.55 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: false,
  },
  {
    id: "newsprint",
    label: "Newsprint",
    sublabel: "Wire Photo",
    format: (date, time) => {
      const { yy, m, d } = parseDate(date);
      const month = monthAbbr(m).toUpperCase();
      return ["WIREPHOTO", `${d} ${month} '${yy} · ${time}`];
    },
    font: { family: "IBM Plex Mono", weight: 700, size: 0.5 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: false,
  },
  {
    id: "callerid",
    label: "Caller ID",
    sublabel: "Digital",
    format: (date, time) => {
      const { m, d } = parseDate(date);
      const { h12, mm, period } = to12h(time);
      return [`CALL  ${m}-${d}  ${h12}:${mm}${period[0]!.toLowerCase()}`];
    },
    font: { family: "VT323", weight: 400, size: 1 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: true,
  },
  {
    id: "boarding",
    label: "Boarding",
    sublabel: "Pass",
    format: (date, time) => {
      const { yy, m, d } = parseDate(date);
      const month = monthAbbr(m).toUpperCase();
      return ["BOARDING PASS", `GATE 04 · ${d}${month}${yy} · ${time}`];
    },
    font: { family: "IBM Plex Mono", weight: 600, size: 0.48 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: false,
  },
  {
    id: "arcade",
    label: "Arcade",
    sublabel: "Hi-Score",
    format: (date, time) => {
      const { yy, m, d } = parseDate(date);
      return ["1UP   HI-SCORE", `${d}.${m}.${yy}  ${time}`];
    },
    font: { family: "VT323", weight: 400, size: 0.85 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: true,
  },
  {
    id: "telegram",
    label: "Telegram",
    sublabel: "STOP",
    format: (date, time) => {
      const { y, m, d } = parseDate(date);
      const month = monthAbbr(m).toUpperCase();
      return [`${month} ${d} STOP`, `${y} STOP ${time}H`];
    },
    font: { family: "Space Mono", weight: 400, size: 0.5 },
    letterSpacing: 0.04,
    uppercase: false,
    glow: false,
  },
];

export function getPreset(id: StampStyleId): StampPreset {
  return STAMP_PRESETS.find((p) => p.id === id) ?? STAMP_PRESETS[0]!;
}

/** Domyślna konfiguracja zgodna z makietą */
export const DEFAULT_STAMP: StampConfig = {
  style: "quartz",
  position: "BL",
  scale: 1.4,
  color: "amber",
  date: "1996-12-04",
  time: "18:52",
};

/** Bazowa wielkość stempla jako ułamek wysokości klatki (przy `scale` = 1). */
export const STAMP_FONT_HEIGHT_RATIO = 0.028;
/** Margines od krawędzi jako ułamek wysokości klatki. */
export const STAMP_MARGIN_RATIO = 0.02;
/** Interlinia jako wielokrotność rozmiaru fontu. */
export const STAMP_LINE_HEIGHT = 1.15;

/** Wartość `ctx.font` / `document.fonts.load()` dla presetu przy rzeczywistym rozmiarze fontu w px. */
export function canvasFontFor(preset: StampPreset, fontPx: number): string {
  const { family, weight } = preset.font;
  return `${weight} ${fontPx.toFixed(2)}px ${STAMP_FONT_FAMILIES[family].canvas}`;
}

export interface StampLayout {
  /** Linie tekstu po formatowaniu i ewentualnym zamienieniu na wielkie litery. */
  lines: string[];
  /** Rzeczywisty rozmiar fontu w px (z uwzględnieniem mnożnika presetu). */
  fontPx: number;
  lineHeightPx: number;
  letterSpacingPx: number;
  margin: number;
  blockHeight: number;
  align: "left" | "center" | "right";
  /** Punkt zaczepienia w poziomie dla `textAlign` (x dla canvasa). */
  anchorX: number;
  /** Górna krawędź bloku tekstu. */
  top: number;
}

/**
 * Jedyne miejsce, które wylicza, GDZIE i JAK DUŻO tekstu ląduje na klatce.
 * Korzysta z niego zarówno podgląd DOM (width/height = rozmiar ramki na ekranie),
 * jak i eksport canvas (width/height = rozmiar zdjęcia) — wszystko jest
 * proporcjonalne do wysokości, więc oba wyglądają tak samo.
 */
export function computeStampLayout(
  width: number,
  height: number,
  config: StampConfig,
): StampLayout {
  const preset = getPreset(config.style);
  const lines = preset
    .format(config.date, config.time)
    .map((line) => (preset.uppercase ? line.toUpperCase() : line));

  const fontPx = height * STAMP_FONT_HEIGHT_RATIO * config.scale * preset.font.size;
  const lineHeightPx = fontPx * STAMP_LINE_HEIGHT;
  const margin = height * STAMP_MARGIN_RATIO;
  const blockHeight = lineHeightPx * lines.length;

  const isLeft = config.position === "TL" || config.position === "BL";
  const isRight = config.position === "TR" || config.position === "BR";
  const isTop = config.position === "TL" || config.position === "TR" || config.position === "CT";

  return {
    lines,
    fontPx,
    lineHeightPx,
    letterSpacingPx: preset.letterSpacing * fontPx,
    margin,
    blockHeight,
    align: isLeft ? "left" : isRight ? "right" : "center",
    anchorX: isLeft ? margin : isRight ? width - margin : width / 2,
    top: isTop ? margin : height - margin - blockHeight,
  };
}
