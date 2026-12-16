// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readCaptureDate, toDateInputValue, toTimeInputValue } from "./exif-date";

const fixture = (name: string, lastModified?: number) =>
  new File([readFileSync(join(import.meta.dirname, "__fixtures__", name))], name, {
    type: "image/jpeg",
    ...(lastModified !== undefined ? { lastModified } : {}),
  });

describe("toDateInputValue / toTimeInputValue", () => {
  it("formats local date and time for <input type=date|time>", () => {
    const d = new Date(2024, 0, 5, 7, 3); // lokalnie: 5 stycznia 2024, 07:03
    expect(toDateInputValue(d)).toBe("2024-01-05");
    expect(toTimeInputValue(d)).toBe("07:03");
  });
});

describe("readCaptureDate", () => {
  it("reads DateTimeOriginal from real EXIF data (local time, no timezone shift)", async () => {
    const date = await readCaptureDate(fixture("exif-2003-07-15-0941.jpg", Date.UTC(2020, 0, 1)));
    expect(date).not.toBeNull();
    // Składowe lokalne muszą być dokładnie tym, co zapisano w EXIF — niezależnie od strefy.
    expect(toDateInputValue(date!)).toBe("2003-07-15");
    expect(toTimeInputValue(date!)).toBe("09:41");
  });

  it("falls back to the file's last-modified date when there is no EXIF", async () => {
    const modified = new Date(2021, 5, 30, 22, 15).getTime();
    const date = await readCaptureDate(fixture("no-exif.jpg", modified));
    expect(date?.getTime()).toBe(modified);
  });

  it("does not throw on garbage that merely claims to be an image", async () => {
    const junk = new File([new Uint8Array([1, 2, 3, 4, 5])], "junk.jpg", {
      type: "image/jpeg",
      lastModified: new Date(2019, 2, 3, 4, 5).getTime(),
    });
    const date = await readCaptureDate(junk);
    expect(date?.getTime()).toBe(new Date(2019, 2, 3, 4, 5).getTime());
  });

  it("returns null when there is neither EXIF nor a usable modification date", async () => {
    const junk = new File([new Uint8Array([1, 2, 3])], "junk.jpg", { type: "image/jpeg" });
    Object.defineProperty(junk, "lastModified", { value: 0 });
    expect(await readCaptureDate(junk)).toBeNull();
  });
});
