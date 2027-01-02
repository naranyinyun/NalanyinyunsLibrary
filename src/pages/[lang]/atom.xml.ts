import { NON_DEFAULT_LOCALES, type SiteLocale } from "@i18n/translation";
import type { APIContext } from "astro";
import { buildAtomResponse } from "@/lib/feed";

export function getStaticPaths() {
	return NON_DEFAULT_LOCALES.map((lang) => ({ params: { lang } }));
}

export async function GET(context: APIContext) {
	const lang = (context.params.lang as SiteLocale) || "en";
	return buildAtomResponse(lang, context.site);
}
