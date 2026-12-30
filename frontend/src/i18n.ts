import { english } from "./english";

export type Language = "es" | "en";
export function chooseLanguage(
  saved: string | null,
  preferences: readonly string[],
): Language {
  if (saved === "en" || saved === "es") return saved;
  for (const locale of preferences) {
    const code = locale.toLowerCase().split("-")[0];
    if (code === "en" || code === "es") return code;
  }
  return "es";
}

let language: Language = "es";
export function setLanguage(next: Language) {
  language = next;
  if (typeof document !== "undefined") document.documentElement.lang = next;
}

export function tr(key: keyof typeof english, ...values: (string | number)[]) {
  const pattern = language === "en" ? english[key] : key;
  return pattern.replace(/\{(\d+)\}/g, (_, index: string) =>
    String(values[Number(index)]),
  );
}

// Only application messages and server-generated ranking comments use this lookup.
export function translateMessage(message: string) {
  return Object.prototype.hasOwnProperty.call(english, message)
    ? tr(message as keyof typeof english)
    : message;
}
