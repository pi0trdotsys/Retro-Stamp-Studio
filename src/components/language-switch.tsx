import { chooseLanguage, useLanguage } from "@/lib/language";

export function LanguageSwitch() {
  const { choice, tr } = useLanguage();
  const options = [
    { value: null, label: tr("languageAuto") },
    { value: "pl", label: "Polski" },
    { value: "en", label: "English" },
  ] as const;

  return (
    <div role="group" aria-label={tr("language")} className="grid grid-cols-3 gap-1">
      {options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          lang={value ?? undefined}
          aria-pressed={value === choice}
          onClick={() => chooseLanguage(value)}
          className={`px-1 py-2 text-[11px] rounded cursor-pointer ${
            value === choice ? "bg-cam-amber text-cam-bg" : "ring-1 ring-cam-line text-cam-dim"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
