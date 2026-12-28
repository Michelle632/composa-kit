import type { DigitStyle } from "../utils/locale";

export interface FormatBytesOptions {
  /** Language for the decimal separator, e.g. "fr" gives 1,2 MB. */
  lang?: string;
  digits?: DigitStyle;
}

/** 1258291 → "1.2 MB". Pass a language and digits to write the number in that locale. */
export function formatBytes(b: number, locale?: FormatBytesOptions): string {
  const [n, unit, decimals] = b < 1024 ? [b, "B", 0] as const
    : b < 1048576 ? [Math.round(b / 1024), "KB", 0] as const
    : [b / 1048576, "MB", 1] as const;
  if (!locale) return `${decimals ? n.toFixed(decimals) : n} ${unit}`;
  const { lang = "en", digits = "latn" } = locale;
  // No grouping, as in the plain output: 1024 KB, not 1,024 KB.
  const format = new Intl.NumberFormat(lang, { numberingSystem: digits, useGrouping: false, minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${format.format(n)} ${unit}`;
}
