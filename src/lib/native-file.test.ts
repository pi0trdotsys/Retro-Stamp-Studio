// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

type FileCall = { path: string; data: string };
const writeFile = vi.fn(async ({ path }: FileCall) => ({ uri: `file:///cache/${path}` }));
const appendFile = vi.fn(async (_call: FileCall) => undefined);
vi.mock("@capacitor/filesystem", () => ({
  Filesystem: { writeFile, appendFile },
  Directory: { Cache: "CACHE" },
}));

const { CHUNK_BYTES, writeBlobToCache } = await import("./native-file");
const { blobToBase64 } = await import("./render-stamp");

beforeEach(() => {
  writeFile.mockClear();
  appendFile.mockClear();
});

describe("blobToBase64", () => {
  it("returns raw base64 without the data: prefix", async () => {
    expect(await blobToBase64(new Blob(["hello"]))).toBe("aGVsbG8=");
  });
});

describe("writeBlobToCache", () => {
  it("uses a chunk size divisible by 3 so per-chunk base64 can be concatenated", () => {
    expect(CHUNK_BYTES % 3).toBe(0);
  });

  it("writes a small file with a single writeFile and no append", async () => {
    const uri = await writeBlobToCache(new Blob([new Uint8Array(1000)]), "a.png");
    expect(uri).toBe("file:///cache/a.png");
    expect(writeFile).toHaveBeenCalledTimes(1);
    expect(appendFile).not.toHaveBeenCalled();
  });

  it("splits a large file into writeFile + appendFile chunks that reassemble byte-for-byte", async () => {
    const bytes = new Uint8Array(CHUNK_BYTES * 2 + 12345);
    for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 31 + 7) & 0xff;

    await writeBlobToCache(new Blob([bytes]), "big.png");

    expect(writeFile).toHaveBeenCalledTimes(1);
    expect(appendFile).toHaveBeenCalledTimes(2);

    const parts = [writeFile.mock.calls[0]![0], ...appendFile.mock.calls.map((c) => c[0])].map(
      (call) => call.data,
    );
    const rebuilt = Buffer.concat(parts.map((p) => Buffer.from(p, "base64")));
    expect(rebuilt.equals(Buffer.from(bytes))).toBe(true);
  });

  it("refuses to hand back an empty file", async () => {
    await expect(writeBlobToCache(new Blob([]), "empty.png")).rejects.toThrow();
  });
});
