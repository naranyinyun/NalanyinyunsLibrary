import rss from "@astrojs/rss";
import I18nKey from "@i18n/i18nKey";
import {
	i18n,
	LOCALE_META,
	NON_DEFAULT_LOCALES,
	type SiteLocale,
} from "@i18n/translation";
import { getSortedPosts } from "@utils/content-utils";
import { getPostUrlBySlug } from "@utils/url-utils";
import type { APIContext } from "astro";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { siteConfig } from "@/config";

const parser = new MarkdownIt();

function stripInvalidXmlChars(str: string): string {
	return str.replace(
		// biome-ignore lint/suspicious/noControlCharactersInRegex: https://www.w3.org/TR/xml/#charsets
		/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g,
		"",
	);
}

export function getStaticPaths() {
	return NON_DEFAULT_LOCALES.map((lang) => ({ params: { lang } }));
}

export async function GET(context: APIContext) {
	const lang = (context.params.lang as SiteLocale) || "en";
	const blog = await getSortedPosts(lang);

	return rss({
		title: siteConfig.title,
		description: i18n(I18nKey.siteSubtitle, lang) || "No description",
		site: context.site ?? "https://nalanyinyun.work",
		items: blog.map((post) => {
			const content =
				typeof post.body === "string" ? post.body : String(post.body || "");
			const cleanedContent = stripInvalidXmlChars(content);
			return {
				title: post.data.title,
				pubDate: post.data.published,
				description: post.data.description || "",
				link: getPostUrlBySlug(post.slug, lang),
				content: sanitizeHtml(parser.render(cleanedContent), {
					allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
				}),
			};
		}),
		customData: `<language>${LOCALE_META[lang].htmlLang}</language>`,
	});
}
