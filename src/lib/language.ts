import { createContext, useContext, useSyncExternalStore } from "react";
import {
  LANGUAGE_COOKIE,
  chosenLanguage,
  knownLanguage,
  systemLanguage,
  translate,
  type Language,
  type TextKey,
  type TextValues,
} from "./i18n";

/**
 * Used by the web page and by the Android app (apk/main.tsx), so nothing from TanStack Start here.
 * On the web the server picks the language from the request (routes/__root.tsx) and the browser
 * starts from what it sent in `<html lang>`.
 */
let current: Language | undefined;
let inApp = false;
const listeners = new Set<() => void>();

export function getLanguage(): Language {
  return (current ??= document.documentElement.lang === "pl" ? "pl" : "en");
}

/** The web page keeps the choice in a cookie, for the server. The app has no server and keeps it in the phone. */
export function getChoice(): Language | null {
  return inApp
    ? knownLanguage(localStorage.getItem(LANGUAGE_COOKIE))
    : chosenLanguage(document.cookie);
}

export function showLanguage(language: Language) {
  current = language;
  if (typeof document !== "undefined") document.documentElement.lang = language;
  listeners.forEach((listener) => listener());
}

/** Call it in the Android app before the first render. */
export function startInApp() {
  inApp = true;
  showLanguage(getChoice() ?? systemLanguage(navigator.language));
}

/** Remembers the choice; null goes back to the system language. */
export function chooseLanguage(choice: Language | null) {
  if (!inApp) {
    document.cookie = `${LANGUAGE_COOKIE}=${choice ?? ""}; path=/; max-age=${choice ? 31536000 : 0}; samesite=lax`;
  } else if (choice) {
    localStorage.setItem(LANGUAGE_COOKIE, choice);
  } else {
    localStorage.removeItem(LANGUAGE_COOKIE);
  }
  showLanguage(choice ?? systemLanguage(navigator.language));
}

function subscribe(listener: () => void) {
  const onSystemChange = () => {
    if (!getChoice()) showLanguage(systemLanguage(navigator.language));
  };
  listeners.add(listener);
  window.addEventListener("languagechange", onSystemChange);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("languagechange", onSystemChange);
  };
}

/** What the server read from the request; also used for the first render in the browser. */
export const RequestLanguage = createContext<{ language: Language; choice: Language | null }>({
  language: "en",
  choice: null,
});

export function useLanguage() {
  const request = useContext(RequestLanguage);
  const language = useSyncExternalStore(subscribe, getLanguage, () => request.language);
  const choice = useSyncExternalStore(subscribe, getChoice, () => request.choice);
  return {
    language,
    choice,
    tr: (key: TextKey, values?: TextValues) => translate(language, key, values),
  };
}

/** For messages created outside of components. Browser only. */
export function tr(key: TextKey, values?: TextValues): string {
  return translate(getLanguage(), key, values);
}
