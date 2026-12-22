import { describe, expect, it } from "vitest";
import {
  DEFAULT_STAMP,
  STAMP_FONT_FAMILIES,
  STAMP_PRESETS,
  canvasFontFor,
  computeStampLayout,
  getPreset,
  type StampConfig,
  type StampPosition,
  type StampStyleId,
} from "./stamps";

const cfg = (over: Partial<StampConfig> = {}): StampConfig => ({
  ...DEFAULT_STAMP,
  style: "quartz",
  scale: 1,
  date: "1996-12-04",
  time: "18:52",
  ...over,
});

describe("preset formatting (1996-12-04 18:52)", () => {
  const expected: Record<StampStyleId, string[]> = {
    quartz: ["'96 12 04 18:52"],
    vhs: ["▶ PLAY   SP 0:00:00", "12/04/96  18:52"],
    film: ["KODAK 400TX · 1996-12-04 18:52"],
    polaroid: ["04.12.96 — 18:52"],
    exif: ["f/2.8  1/125  ISO 1600", "1996-12-04 18:52"],
    digicam: ["1996.12.04  18:52"],
    typewriter: ["Dec. 4, 1996 — 6:52 PM"],
    gameboy: ["04/12/96", "18:52"],
    receipt: ["* * 1996-12-04 18:52 * *"],
    newsprint: ["WIREPHOTO", "04 DEC '96 · 18:52"],
    callerid: ["CALL  12-04  6:52p"],
    boarding: ["BOARDING PASS", "GATE 04 · 04DEC96 · 18:52"],
    arcade: ["1UP   HI-SCORE", "04.12.96  18:52"],
    telegram: ["DEC 04 STOP", "1996 STOP 18:52H"],
  };

  it("covers every preset", () => {
    expect(STAMP_PRESETS.map((p) => p.id).sort()).toEqual(Object.keys(expected).sort());
  });

  it.each(Object.entries(expected))("%s", (id, lines) => {
    expect(getPreset(id as StampStyleId).format("1996-12-04", "18:52")).toEqual(lines);
  });
});

describe("12-hour clock edge cases", () => {
  const typewriter = (time: string) => getPreset("typewriter").format("2024-02-29", time)[0];
  const callerId = (time: string) => getPreset("callerid").format("2024-02-29", time)[0];

  it("midnight is 12 AM, noon is 12 PM", () => {
    expect(typewriter("00:05")).toBe("Feb. 29, 2024 — 12:05 AM");
    expect(typewriter("12:00")).toBe("Feb. 29, 2024 — 12:00 PM");
    expect(callerId("00:05")).toBe("CALL  02-29  12:05a");
    expect(callerId("23:59")).toBe("CALL  02-29  11:59p");
  });
});

describe("robustness against bad input", () => {
  // <input type="date"> zwraca "" po wyczyszczeniu pola — to realny przypadek.
  it.each(["", "not-a-date", "2024-13-45"])("never throws for date %j", (date) => {
    for (const preset of STAMP_PRESETS) {
      expect(() => preset.format(date, "")).not.toThrow();
      expect(() => preset.format(date, "ab:cd")).not.toThrow();
      expect(preset.format(date, "18:52").length).toBeGreaterThan(0);
    }
  });
});

describe("preset typography spec", () => {
  it.each(STAMP_PRESETS.map((p) => [p.id, p] as const))("%s has a usable font spec", (_id, p) => {
    expect(STAMP_FONT_FAMILIES[p.font.family]).toBeDefined();
    expect(p.font.size).toBeGreaterThan(0);
    expect(p.font.weight).toBeGreaterThanOrEqual(100);
    expect(p.letterSpacing).toBeGreaterThanOrEqual(0);
  });

  it("builds a canvas font string with the real pixel size", () => {
    expect(canvasFontFor(getPreset("vhs"), 20)).toBe('700 20.00px "IBM Plex Mono", monospace');
    expect(canvasFontFor(getPreset("polaroid"), 12.345)).toBe("700 12.35px Caveat, cursive");
  });
});

describe("computeStampLayout", () => {
  const W = 1000;
  const H = 2000;

  it("sizes text from the frame height, and the margin is 2% of it", () => {
    const l = computeStampLayout(W, H, cfg());
    expect(l.fontPx).toBeCloseTo(56); // 2000 * 0.028 * scale 1 * quartz size 1
    expect(l.margin).toBeCloseTo(40);
    expect(l.lineHeightPx).toBeCloseTo(56 * 1.15);
  });

  it("applies the user scale and the preset's own size factor", () => {
    expect(computeStampLayout(W, H, cfg({ scale: 2 })).fontPx).toBeCloseTo(112);
    expect(computeStampLayout(W, H, cfg({ style: "vhs" })).fontPx).toBeCloseTo(56 * 0.62);
  });

  const anchors: [StampPosition, "left" | "center" | "right", number, "top" | "bottom"][] = [
    ["TL", "left", 40, "top"],
    ["TR", "right", 960, "top"],
    ["CT", "center", 500, "top"],
    ["BL", "left", 40, "bottom"],
    ["BR", "right", 960, "bottom"],
    ["CB", "center", 500, "bottom"],
  ];
  it.each(anchors)("position %s → %s aligned at x=%d, anchored to the %s", (pos, align, x, v) => {
    const l = computeStampLayout(W, H, cfg({ position: pos }));
    expect(l.align).toBe(align);
    expect(l.anchorX).toBeCloseTo(x);
    expect(l.top).toBeCloseTo(v === "top" ? 40 : H - 40 - l.blockHeight);
  });

  it("grows the block upward for bottom positions when there are more lines", () => {
    const one = computeStampLayout(W, H, cfg({ style: "quartz", position: "BL" }));
    const two = computeStampLayout(W, H, cfg({ style: "gameboy", position: "BL" }));
    expect(two.lines).toHaveLength(2);
    expect(two.top + two.blockHeight).toBeCloseTo(one.top + one.blockHeight); // ten sam dolny brzeg
    expect(two.top).toBeLessThan(one.top);
  });

  it("upper-cases text and keeps letter-spacing in em for styles that ask for it", () => {
    const film = computeStampLayout(W, H, cfg({ style: "film" }));
    expect(film.lines[0]).toBe("KODAK 400TX · 1996-12-04 18:52");
    expect(film.letterSpacingPx).toBeCloseTo(0.15 * film.fontPx);

    const typewriter = computeStampLayout(W, H, cfg({ style: "typewriter" }));
    expect(typewriter.lines[0]).toBe("Dec. 4, 1996 — 6:52 PM"); // bez zmiany wielkości liter
  });

  // To jest sedno WYSIWYG: podgląd (ramka na ekranie) i eksport (zdjęcie w pełnej
  // rozdzielczości) to ta sama funkcja z innymi wymiarami — wszystko ma się
  // skalować proporcjonalnie, w każdej konfiguracji.
  it.each(
    STAMP_PRESETS.flatMap((p) => (["TL", "CB", "BR"] as const).map((pos) => [p.id, pos] as const)),
  )("preview and export layouts are proportional (%s, %s)", (style, position) => {
    const config = cfg({ style, position, scale: 1.7 });
    const k = 0.125; // np. 8000 px → 1000 px
    const big = computeStampLayout(8000, 6000, config);
    const small = computeStampLayout(8000 * k, 6000 * k, config);

    expect(small.lines).toEqual(big.lines);
    expect(small.align).toBe(big.align);
    expect(small.fontPx).toBeCloseTo(big.fontPx * k, 6);
    expect(small.margin).toBeCloseTo(big.margin * k, 6);
    expect(small.top).toBeCloseTo(big.top * k, 6);
    expect(small.anchorX).toBeCloseTo(big.anchorX * k, 6);
    expect(small.letterSpacingPx).toBeCloseTo(big.letterSpacingPx * k, 6);
  });
});
