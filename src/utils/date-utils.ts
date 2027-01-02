import { LOCALE_META, type SiteLocale } from "@i18n/translation";

export const SITE_TIME_ZONE = "Asia/Shanghai";

const ymdFormatter = new Intl.DateTimeFormat("en-CA", {
	timeZone: SITE_TIME_ZONE,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
});

export function getSiteDateParts(date: Date): {
	year: number;
	month: string;
	day: string;
} {
	const parts = ymdFormatter.formatToParts(date);
	const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
	return {
		year: Number.parseInt(map.year, 10),
		month: map.month,
		day: map.day,
	};
}

export function formatDateToYYYYMMDD(date: Date): string {
	const { year, month, day } = getSiteDateParts(date);
	return `${year}-${month}-${day}`;
}

export function formatDateLocalized(
	date: Date | string,
	locale: SiteLocale,
): string {
	const d =
		typeof date === "string" ? new Date(`${date}T00:00:00+08:00`) : date;
	return new Intl.DateTimeFormat(LOCALE_META[locale].dateLocale, {
		timeZone: SITE_TIME_ZONE,
		year: "numeric",
		month: "long",
		day: "numeric",
	}).format(d);
}
