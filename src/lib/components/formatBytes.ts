import type { DigitStyle } from "../utils/locale";

export interface FormatBytesOptions {
  /** Language for the decimal separator and unit, e.g. "fr" gives 1,2 Mo. */
  lang?: string;
  digits?: DigitStyle;
}

/** 1258291 → "1.2 MB". Pass a language and digits to write the number and unit in that locale. */
export function formatBytes(b: number, locale?: FormatBytesOptions): string {
  const [n, unit, intlUnit, decimals] = b < 1024 ? [b, "B", "byte", 0] as const
    : b < 1048576 ? [Math.round(b / 1024), "KB", "kilobyte", 0] as const
    : [b / 1048576, "MB", "megabyte", 1] as const;
  if (!locale) return `${decimals ? n.toFixed(decimals) : n} ${unit}`;
  const { lang = "en", digits = "latn" } = locale;
  // English keeps the plain B / KB / MB (Intl writes "byte" and "kB").
  const english = lang.split("-")[0].toLowerCase() === "en";
  // No grouping, as in the plain output: 1024 KB, not 1,024 KB.
  const format = new Intl.NumberFormat(lang, {
    numberingSystem: digits, useGrouping: false, minimumFractionDigits: decimals, maximumFractionDigits: decimals,
    ...(english ? {} : { style: "unit", unit: intlUnit, unitDisplay: "short" }),
  });
  return english ? `${format.format(n)} ${unit}` : format.format(n);
}
