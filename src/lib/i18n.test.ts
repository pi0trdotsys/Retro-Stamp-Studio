import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderErrorPage } from "./error-page";
import {
  LANGUAGES,
  TEXTS,
  chosenLanguage,
  requestLanguage,
  systemLanguage,
  translate,
  type TextKey,
} from "./i18n";
import { showLanguage } from "./language";
import { decodeErrorMessage, validatePhotoFile } from "./photo";

const root = join(import.meta.dirname, "..", "..");
// The dictionary, the update screens with their own two languages and the parts of shadcn/ui nobody uses stay out.
const skipped =
  /(^|[\\/])(i18n\.ts|app-update\.tsx|routeTree\.gen\.ts|.*\.test\.ts)$|components[\\/]ui[\\/]/;
const files = ["src", "apk"]
  .flatMap((dir) =>
    (readdirSync(join(root, dir), { recursive: true }) as string[]).map((f) => join(dir, f)),
  )
  .filter((file) => /\.tsx?$/.test(file) && !skipped.test(file))
  .map((file) => ({
    file,
    // Comments may be in Polish.
    code: readFileSync(join(root, file), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|\s)\/\/.*$/gm, ""),
  }));

const keys = Object.keys(TEXTS.en) as TextKey[];
const places = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("the dictionary", () => {
  it("has the same texts in both languages, with the same places for values, and none is empty", () => {
    expect(Object.keys(TEXTS.pl).sort()).toEqual(Object.keys(TEXTS.en).sort());
    for (const key of keys) {
      for (const language of LANGUAGES) expect(TEXTS[language][key].trim(), key).not.toBe("");
      expect(places(TEXTS.pl[key]), key).toEqual(places(TEXTS.en[key]));
    }
  });

  it("fills in the values", () => {
    expect(translate("pl", "fileTooBig", { size: 51, max: 50 })).toBe(
      "Plik ma 51 MB — maksimum to 50 MB.",
    );
    expect(translate("en", "stylesLoaded", { n: "14" })).toBe("14 LOADED");
  });

  it("has no text nobody uses", () => {
    const code =
      files.map((f) => f.code).join("\n") +
      readFileSync(join(root, "src/components/ui/dialog.tsx"), "utf8");
    for (const key of keys) {
      // Built from the position of the stamp: text(`short${pos}`)
      if (/^(short|position)[A-Z]{2}$/.test(key)) continue;
      expect(code.includes(`"${key}"`), key).toBe(true);
    }
  });
});

describe("the code outside the dictionary", () => {
  it("has no Polish text", () => {
    expect(files.length).toBeGreaterThan(15);
    for (const { file, code } of files) expect(code, file).not.toMatch(/[ąćęłńóśźż]/i);
  });

  it("has no text written straight into the markup", () => {
    const names = [
      "LUMA",
      "dateback",
      "REC",
      "· 35MM ·",
      "CAM_01",
      "PNG ·",
      "404",
      "NullPointer Studio",
    ];
    for (const { file, code } of files.filter((f) => f.file.endsWith(".tsx"))) {
      const texts = [
        ...code.matchAll(/(?<!=)>(?!\()\s*([^<>{}=;]*\p{L}{2}[^<>{}=]*?)\s*(?=[<{])/gu),
      ];
      const attributes = [...code.matchAll(/\b(?:aria-label|title|alt|placeholder)="([^"]*)"/g)];
      for (const [, text] of [...texts, ...attributes]) expect(names, file).toContain(text);
    }
  });
});

describe("the language", () => {
  it("follows the system until the user picks one", () => {
    expect(systemLanguage("pl-PL,pl;q=0.9,en;q=0.8")).toBe("pl");
    expect(systemLanguage("en-US,en;q=0.9,pl;q=0.8")).toBe("en");
    expect(systemLanguage("de-DE")).toBe("en");
    expect(systemLanguage(null)).toBe("en");

    expect(chosenLanguage("a=1; luma-dateback-lang=en; b=2")).toBe("en");
    expect(chosenLanguage("luma-dateback-lang=xx")).toBeNull();
    expect(chosenLanguage("not-luma-dateback-lang=pl")).toBeNull();

    const headers = { "accept-language": "pl-PL", cookie: "luma-dateback-lang=en" };
    expect(requestLanguage(new Request("http://localhost/", { headers }))).toBe("en");
  });

  it("applies to messages about files and to the server's error page", () => {
    const heic = { name: "a.heic", type: "image/heic" };
    showLanguage("en");
    expect(decodeErrorMessage(heic)).toBe(TEXTS.en.heicUnsupported);
    showLanguage("pl");
    expect(decodeErrorMessage(heic)).toBe(TEXTS.pl.heicUnsupported);
    expect(validatePhotoFile({ name: "a.pdf", type: "application/pdf", size: 1 })).toEqual({
      ok: false,
      message: TEXTS.pl.notAPhoto,
    });

    for (const language of LANGUAGES) {
      const html = renderErrorPage(language);
      expect(html).toContain(`<html lang="${language}">`);
      expect(html).toContain(TEXTS[language].loadFailedDetails);
    }
  });
});
