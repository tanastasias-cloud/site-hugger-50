import type { TLang } from "./lang";

/** 2026-11-23 -> «23 ноября 2026» / «23 листопада 2026» (без «г.» / «р.») */
export function formatDate(iso: string, lang: TLang): string {
  const parts = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).formatToParts(
    new Date(`${iso}T00:00:00Z`),
  );
  const pick = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${pick("day")} ${pick("month")} ${pick("year")}`;
}

/** 2026-11-23 -> «23.11.2026» (короткая дата для телефона) */
export function formatDateShort(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}
