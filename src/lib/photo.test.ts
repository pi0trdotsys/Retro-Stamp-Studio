import { beforeAll, describe, expect, it } from "vitest";
import { showLanguage } from "./language";
import {
  MAX_CANVAS_SIDE,
  MAX_EXPORT_PIXELS,
  MAX_PHOTO_BYTES,
  computeExportSize,
  decodeErrorMessage,
  isHeic,
  validatePhotoFile,
} from "./photo";

beforeAll(() => showLanguage("pl"));

const file = (name: string, type: string, size = 1024) => ({ name, type, size });

describe("validatePhotoFile", () => {
  it("accepts ordinary photos", () => {
    expect(validatePhotoFile(file("a.jpg", "image/jpeg"))).toEqual({ ok: true });
    expect(validatePhotoFile(file("a.png", "image/png"))).toEqual({ ok: true });
  });

  it("accepts HEIC even when the platform leaves the MIME type empty", () => {
    expect(validatePhotoFile(file("IMG_0001.HEIC", ""))).toEqual({ ok: true });
  });

  it("rejects non-images, empty files and oversized files with a readable message", () => {
    const pdf = validatePhotoFile(file("doc.pdf", "application/pdf"));
    expect(pdf.ok).toBe(false);

    const empty = validatePhotoFile(file("a.jpg", "image/jpeg", 0));
    expect(empty.ok).toBe(false);

    const huge = validatePhotoFile(file("a.jpg", "image/jpeg", MAX_PHOTO_BYTES + 1));
    expect(huge.ok).toBe(false);
    if (!huge.ok) expect(huge.message).toContain("50 MB");

    expect(validatePhotoFile(file("a.jpg", "image/jpeg", MAX_PHOTO_BYTES)).ok).toBe(true);
  });
});

describe("HEIC handling", () => {
  it("detects HEIC/HEIF by MIME type or extension", () => {
    expect(isHeic(file("a.jpg", "image/heic"))).toBe(true);
    expect(isHeic(file("a.heif", ""))).toBe(true);
    expect(isHeic(file("a.jpg", "image/jpeg"))).toBe(false);
  });

  it("gives an actionable message for HEIC and a generic one otherwise", () => {
    expect(decodeErrorMessage(file("a.heic", "image/heic"))).toContain("JPEG");
    expect(decodeErrorMessage(file("a.jpg", "image/jpeg"))).toContain("uszkodzony");
  });
});

describe("computeExportSize", () => {
  it("keeps native resolution for ordinary phone photos", () => {
    expect(computeExportSize(4000, 3000)).toEqual({ width: 4000, height: 3000, scaled: false });
    expect(computeExportSize(1080, 1350).scaled).toBe(false);
  });

  it("keeps a photo exactly at the pixel limit", () => {
    expect(computeExportSize(6000, 4000).scaled).toBe(false); // 24 MP
  });

  it("scales oversized photos down, preserving aspect ratio and staying under the limit", () => {
    const out = computeExportSize(8000, 6000); // 48 MP
    expect(out.scaled).toBe(true);
    expect(out.width * out.height).toBeLessThanOrEqual(MAX_EXPORT_PIXELS);
    expect(out.width * out.height).toBeGreaterThan(MAX_EXPORT_PIXELS * 0.99);
    expect(out.width / out.height).toBeCloseTo(8000 / 6000, 2);
  });

  it("caps the longest side for panoramas even when the pixel count is fine", () => {
    const out = computeExportSize(30000, 600); // 18 MP, ale 30000 px na bok
    expect(out.scaled).toBe(true);
    expect(Math.max(out.width, out.height)).toBeLessThanOrEqual(MAX_CANVAS_SIDE);
    expect(out.width / out.height).toBeCloseTo(50, 0);
  });

  it("honours custom limits", () => {
    expect(computeExportSize(2000, 1000, { maxPixels: 500_000 })).toEqual({
      width: 1000,
      height: 500,
      scaled: true,
    });
  });

  it("rejects nonsense dimensions", () => {
    expect(() => computeExportSize(0, 100)).toThrow(RangeError);
    expect(() => computeExportSize(100, NaN)).toThrow(RangeError);
  });
});
