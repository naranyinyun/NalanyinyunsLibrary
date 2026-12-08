import { LOCALE_META, type SiteLocale } from "@i18n/translation";

export function formatDateToYYYYMMDD(date: Date): string {
	return date.toISOString().substring(0, 10);
}

export function formatDateLocalized(
	date: Date | string,
	locale: SiteLocale,
): string {
	const d = typeof date === "string" ? new Date(`${date}T00:00:00`) : date;
	return new Intl.DateTimeFormat(LOCALE_META[locale].dateLocale, {
		year: "numeric",
		month: "long",
		day: "numeric",
	}).format(d);
}
