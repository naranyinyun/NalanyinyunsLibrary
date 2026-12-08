import I18nKey from "@i18n/i18nKey";
import { DEFAULT_LOCALE, i18n, type SiteLocale } from "@i18n/translation";
import { LinkPreset, type NavBarLink } from "@/types/config";

export function getLinkPresets(
	locale: SiteLocale = DEFAULT_LOCALE,
): { [key in LinkPreset]: NavBarLink } {
	return {
		[LinkPreset.Home]: {
			name: i18n(I18nKey.home, locale),
			url: "/",
		},
		[LinkPreset.About]: {
			name: i18n(I18nKey.about, locale),
			url: "/about/",
		},
		[LinkPreset.Archive]: {
			name: i18n(I18nKey.archive, locale),
			url: "/archive/",
		},
		[LinkPreset.LinkExchange]: {
			name: i18n(I18nKey.linkExchange, locale),
			url: "/linkexchange/",
		},
		[LinkPreset.Notes]: {
			name: i18n(I18nKey.notes, locale),
			url: "/notes/",
		},
	};
}

export const LinkPresets = getLinkPresets(DEFAULT_LOCALE);
