import I18nKey from "@i18n/i18nKey";
import {
	DEFAULT_LOCALE,
	getLocaleFromPath,
	i18n,
	type SiteLocale,
	SUPPORTED_LOCALES,
} from "@i18n/translation";

export function pathsEqual(path1: string, path2: string) {
	const normalizedPath1 = path1.replace(/^\/|\/$/g, "").toLowerCase();
	const normalizedPath2 = path2.replace(/^\/|\/$/g, "").toLowerCase();
	return normalizedPath1 === normalizedPath2;
}

export function isHomePath(pathname: string): boolean {
	return SUPPORTED_LOCALES.some((locale) =>
		pathsEqual(pathname, url("/", locale)),
	);
}

function joinUrl(...parts: string[]): string {
	const joined = parts.join("/");
	return joined.replace(/\/+/g, "/");
}

export function getLocalePrefix(locale: SiteLocale): string {
	return locale === DEFAULT_LOCALE ? "" : `/${locale}`;
}

export function stripLocalePrefix(pathname: string): string {
	const base = import.meta.env.BASE_URL || "/";
	const normalizedBase = base.endsWith("/") ? base : `${base}/`;
	let rel = pathname;
	if (normalizedBase !== "/" && rel.startsWith(normalizedBase)) {
		rel = `/${rel.slice(normalizedBase.length)}`;
	}
	const locale = getLocaleFromPath(pathname);
	if (locale !== DEFAULT_LOCALE) {
		rel = rel.replace(new RegExp(`^/${locale}(?=/|$)`), "") || "/";
	}
	return rel.startsWith("/") ? rel : `/${rel}`;
}

export function switchLocalePath(
	pathname: string,
	targetLocale: SiteLocale,
): string {
	const stripped = stripLocalePrefix(pathname);
	return url(stripped, targetLocale);
}

export function getPostUrlBySlug(
	slug: string,
	locale: SiteLocale = DEFAULT_LOCALE,
): string {
	return url(`/posts/${slug}/`, locale);
}

export function getTagUrl(
	tag: string,
	locale: SiteLocale = DEFAULT_LOCALE,
): string {
	if (!tag) return url("/archive/", locale);
	return url(`/archive/?tag=${encodeURIComponent(tag.trim())}`, locale);
}

export function getCategoryUrl(
	category: string | null,
	locale: SiteLocale = DEFAULT_LOCALE,
): string {
	if (
		!category ||
		category.trim() === "" ||
		category.trim().toLowerCase() ===
			i18n(I18nKey.uncategorized, locale).toLowerCase()
	)
		return url("/archive/?uncategorized=true", locale);
	return url(
		`/archive/?category=${encodeURIComponent(category.trim())}`,
		locale,
	);
}

export function getDir(path: string): string {
	const lastSlashIndex = path.lastIndexOf("/");
	if (lastSlashIndex < 0) {
		return "/";
	}
	return path.substring(0, lastSlashIndex + 1);
}

export function url(path: string, locale: SiteLocale = DEFAULT_LOCALE) {
	const prefix = getLocalePrefix(locale);
	return joinUrl("", import.meta.env.BASE_URL, prefix, path);
}
