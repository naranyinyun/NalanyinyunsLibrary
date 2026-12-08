import { siteConfig } from "../config";
import type I18nKey from "./i18nKey";
import { en } from "./languages/en";
import { es } from "./languages/es";
import { id } from "./languages/id";
import { ja } from "./languages/ja";
import { ko } from "./languages/ko";
import { th } from "./languages/th";
import { tr } from "./languages/tr";
import { vi } from "./languages/vi";
import { zh_CN } from "./languages/zh_CN";
import { zh_TW } from "./languages/zh_TW";

export type SiteLocale = "zh" | "en" | "ja";

export const DEFAULT_LOCALE: SiteLocale = "zh";
export const SUPPORTED_LOCALES: readonly SiteLocale[] = ["zh", "en", "ja"];
export const NON_DEFAULT_LOCALES: readonly Exclude<SiteLocale, "zh">[] = [
	"en",
	"ja",
];

export const LOCALE_META: Record<
	SiteLocale,
	{
		label: string;
		htmlLang: string;
		hreflang: string;
		ogLocale: string;
		dateLocale: string;
		translationKey: string;
	}
> = {
	zh: {
		label: "简体中文",
		htmlLang: "zh-CN",
		hreflang: "zh-CN",
		ogLocale: "zh_CN",
		dateLocale: "zh-CN",
		translationKey: "zh_cn",
	},
	en: {
		label: "English",
		htmlLang: "en",
		hreflang: "en",
		ogLocale: "en_US",
		dateLocale: "en-US",
		translationKey: "en",
	},
	ja: {
		label: "日本語",
		htmlLang: "ja",
		hreflang: "ja",
		ogLocale: "ja_JP",
		dateLocale: "ja-JP",
		translationKey: "ja",
	},
};

export function isSiteLocale(
	value: string | undefined | null,
): value is SiteLocale {
	return value === "zh" || value === "en" || value === "ja";
}

export function getLocaleFromPath(pathname: string): SiteLocale {
	const base = import.meta.env.BASE_URL || "/";
	const normalizedBase = base.endsWith("/") ? base : `${base}/`;
	let rel = pathname;
	if (normalizedBase !== "/" && rel.startsWith(normalizedBase)) {
		rel = `/${rel.slice(normalizedBase.length)}`;
	}
	const segment = rel.replace(/^\/+/, "").split("/")[0]?.toLowerCase();
	if (segment === "en") return "en";
	if (segment === "ja") return "ja";
	return DEFAULT_LOCALE;
}

export type FullTranslation = {
	[K in I18nKey]: string;
};

export type Translation = Partial<FullTranslation>;

const defaultTranslation: FullTranslation = en;

const map: { [key: string]: Translation } = {
	es: es,
	en: en,
	en_us: en,
	en_gb: en,
	en_au: en,
	zh: zh_CN,
	"zh-cn": zh_CN,
	zh_cn: zh_CN,
	zh_tw: zh_TW,
	ja: ja,
	ja_jp: ja,
	ko: ko,
	ko_kr: ko,
	th: th,
	th_th: th,
	vi: vi,
	vi_vn: vi,
	id: id,
	tr: tr,
	tr_tr: tr,
};

export function getTranslation(lang: string): FullTranslation {
	const key = lang.toLowerCase();
	const resolved = isSiteLocale(key) ? LOCALE_META[key].translationKey : key;
	const selected = map[resolved];
	if (!selected) return defaultTranslation;
	return { ...defaultTranslation, ...selected };
}

export function i18n(key: I18nKey, lang?: string): string {
	let targetLang = lang;
	if (!targetLang && typeof window !== "undefined") {
		targetLang = getLocaleFromPath(window.location.pathname);
	}
	if (!targetLang) {
		targetLang = siteConfig.lang || "en";
	}
	return getTranslation(targetLang)[key];
}
