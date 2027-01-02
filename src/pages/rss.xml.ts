import { DEFAULT_LOCALE } from "@i18n/translation";
import type { APIContext } from "astro";
import { buildRssResponse } from "@/lib/feed";

export async function GET(context: APIContext) {
	return buildRssResponse(DEFAULT_LOCALE, context.site);
}
