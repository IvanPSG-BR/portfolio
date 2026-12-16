import { WEBSITE } from "../data.ts";

export const SOURCE_LABEL: Record<string, string> = {
  original: "Original",
  linkedin: "LinkedIn",
  instagram: "Instagram",
};

const DEFAULT_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "short",
  year: "numeric",
};

export function formatDate(
  date: Date,
  options: Intl.DateTimeFormatOptions = DEFAULT_DATE_FORMAT,
): string {
  return date.toLocaleDateString(WEBSITE.locale, options);
}
