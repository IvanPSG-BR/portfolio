import { WEBSITE } from "../data.ts";

export const BLOG_SOURCES = ["original", "linkedin", "instagram"] as const;

export type BlogSource = (typeof BLOG_SOURCES)[number];

export const SOURCE_LABEL: Record<BlogSource, string> = {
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
