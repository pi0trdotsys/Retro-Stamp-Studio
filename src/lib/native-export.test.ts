import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const share = vi.fn();
vi.mock("@capacitor/share", () => ({ Share: { share } }));

const savePng = vi.fn();
vi.mock("./gallery-save", () => ({
  GallerySave: { savePng },
  GALLERY_UNSUPPORTED: "UNSUPPORTED",
}));

const { saveToGallery, shareFile } = await import("./native-export");
const { showLanguage } = await import("./language");

beforeEach(() => {
  showLanguage("pl");
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  share.mockReset();
  savePng.mockReset();
});
afterEach(() => vi.useRealTimers());

/** Odrzuca "Share canceled" po `afterMs` ms udawanego czasu. */
const cancelAfter = (afterMs: number) => async () => {
  vi.setSystemTime(Date.now() + afterMs);
  throw new Error("Share canceled");
};

describe("shareFile", () => {
  it("resolves as shared when the sheet opens normally", async () => {
    share.mockResolvedValueOnce({});
    await expect(shareFile("file:///a.png")).resolves.toBe("shared");
    expect(share).toHaveBeenCalledTimes(1);
    expect(share.mock.calls[0]![0].files).toEqual(["file:///a.png"]);
  });

  it("silently retries once when the system rejects immediately (spurious cancel)", async () => {
    share.mockImplementationOnce(cancelAfter(50)).mockResolvedValueOnce({});
    const promise = shareFile("file:///a.png");
    await vi.advanceTimersByTimeAsync(300);
    await expect(promise).resolves.toBe("shared");
    expect(share).toHaveBeenCalledTimes(2);
  });

  it("does NOT reopen the sheet when the user closes it (cancel after a real delay)", async () => {
    share.mockImplementationOnce(cancelAfter(4000));
    await expect(shareFile("file:///a.png")).resolves.toBe("dismissed");
    expect(share).toHaveBeenCalledTimes(1);
  });

  it("gives up quietly after a second immediate cancel instead of looping", async () => {
    share.mockImplementation(cancelAfter(10));
    const promise = shareFile("file:///a.png");
    await vi.advanceTimersByTimeAsync(300);
    await expect(promise).resolves.toBe("dismissed");
    expect(share).toHaveBeenCalledTimes(2);
  });

  it("surfaces real errors instead of swallowing them", async () => {
    share.mockRejectedValueOnce(new Error("FileProvider exploded"));
    await expect(shareFile("file:///a.png")).rejects.toThrow("FileProvider exploded");
    expect(share).toHaveBeenCalledTimes(1);
  });
});

describe("saveToGallery", () => {
  it("returns saved and forwards the path and file name to the native plugin", async () => {
    savePng.mockResolvedValueOnce({ uri: "content://media/1", album: "LUMA dateback" });
    await expect(saveToGallery("file:///cache/a.png", "a.png")).resolves.toBe("saved");
    expect(savePng).toHaveBeenCalledWith({ path: "file:///cache/a.png", fileName: "a.png" });
  });

  it("maps the plugin's UNSUPPORTED code (Android < 10) to a fallback signal", async () => {
    savePng.mockRejectedValueOnce(
      Object.assign(new Error("needs Android 10+"), { code: "UNSUPPORTED" }),
    );
    await expect(saveToGallery("file:///cache/a.png", "a.png")).resolves.toBe("unsupported");
  });

  it("rethrows every other native failure", async () => {
    savePng.mockRejectedValueOnce(Object.assign(new Error("disk full"), { code: "WRITE_FAILED" }));
    await expect(saveToGallery("file:///cache/a.png", "a.png")).rejects.toThrow("disk full");
  });
});
