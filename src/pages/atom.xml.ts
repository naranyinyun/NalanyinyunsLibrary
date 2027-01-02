import { DEFAULT_LOCALE } from "@i18n/translation";
import type { APIContext } from "astro";
import { buildAtomResponse } from "@/lib/feed";

export async function GET(context: APIContext) {
	return buildAtomResponse(DEFAULT_LOCALE, context.site);
}
