import rss from "@astrojs/rss";
import I18nKey from "@i18n/i18nKey";
import { i18n, LOCALE_META, type SiteLocale } from "@i18n/translation";
import { getSortedPosts } from "@utils/content-utils";
import { SITE_TIME_ZONE } from "@utils/date-utils";
import { getPostUrlBySlug, url } from "@utils/url-utils";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { profileConfig, siteConfig } from "@/config";

const DEFAULT_SITE = "https://nalanyinyun.work";
const parser = new MarkdownIt();

const isoPartsFormatter = new Intl.DateTimeFormat("en-CA", {
	timeZone: SITE_TIME_ZONE,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	hour: "2-digit",
	minute: "2-digit",
	second: "2-digit",
	hourCycle: "h23",
});

type SortedPost = Awaited<ReturnType<typeof getSortedPosts>>[number];

function stripInvalidXmlChars(str: string): string {
	return str.replace(
		// biome-ignore lint/suspicious/noControlCharactersInRegex: https://www.w3.org/TR/xml/#charsets
		/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g,
		"",
	);
}

function escapeXml(str: string): string {
	return stripInvalidXmlChars(str)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");
}

function formatIsoWithSiteOffset(date: Date): string {
	const parts = isoPartsFormatter.formatToParts(date);
	const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
	return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}:${map.second}+08:00`;
}

function resolveAbsoluteUrl(
	rawUrl: string | undefined,
	siteOrigin: string,
): string | undefined {
	if (!rawUrl) return rawUrl;
	const trimmed = rawUrl.trim();
	if (
		!trimmed ||
		trimmed.startsWith("#") ||
		trimmed.startsWith("//") ||
		/^(https?:|mailto:|tel:|data:|javascript:)/i.test(trimmed)
	) {
		return rawUrl;
	}
	try {
		return new URL(trimmed, siteOrigin).href;
	} catch {
		return rawUrl;
	}
}

function renderFeedHtml(body: unknown, siteOrigin: string): string {
	const raw = typeof body === "string" ? body : String(body || "");
	const cleaned = stripInvalidXmlChars(raw);
	const rendered = parser.render(cleaned);

	return sanitizeHtml(rendered, {
		allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
		transformTags: {
			a: (tagName, attribs) => {
				const resolved = resolveAbsoluteUrl(attribs.href, siteOrigin);
				return {
					tagName,
					attribs: resolved ? { ...attribs, href: resolved } : attribs,
				};
			},
			img: (tagName, attribs) => {
				const nextAttribs = { ...attribs };
				const resolvedSrc = resolveAbsoluteUrl(attribs.src, siteOrigin);
				if (resolvedSrc) {
					nextAttribs.src = resolvedSrc;
				}
				return { tagName, attribs: nextAttribs };
			},
		},
	});
}

function getPostAuthor(post: SortedPost): string {
	const customAuthor = post.data.author?.trim();
	return customAuthor || profileConfig.author || profileConfig.name;
}

function getPostCategories(post: SortedPost): string[] {
	const values = [
		...(post.data.category?.trim() ? [post.data.category.trim()] : []),
		...(post.data.tags ?? []).map((t) => t.trim()).filter(Boolean),
	];
	return [...new Set(values)];
}

function getLatestBuildDate(posts: SortedPost[]): Date | undefined {
	let latest: Date | undefined;
	for (const post of posts) {
		const candidate = post.data.updated ?? post.data.published;
		if (!latest || candidate.getTime() > latest.getTime()) {
			latest = candidate;
		}
	}
	return latest;
}

function getSiteOrigin(site: URL | undefined): string {
	return (site?.toString() ?? DEFAULT_SITE).replace(/\/$/, "");
}

export async function buildRssResponse(
	locale: SiteLocale,
	site: URL | undefined,
): Promise<Response> {
	const siteOrigin = getSiteOrigin(site);
	const blog = await getSortedPosts(locale);
	const selfUrl = new URL(url("/rss.xml", locale), `${siteOrigin}/`).href;
	const latestBuildDate = getLatestBuildDate(blog);
	const language = LOCALE_META[locale].htmlLang;

	const customDataParts = [
		`<language>${escapeXml(language)}</language>`,
		`<atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />`,
	];
	if (latestBuildDate) {
		customDataParts.push(
			`<lastBuildDate>${latestBuildDate.toUTCString()}</lastBuildDate>`,
		);
	}

	return rss({
		title: siteConfig.title,
		description: i18n(I18nKey.siteSubtitle, locale) || siteConfig.subtitle,
		site: `${siteOrigin}/`,
		xmlns: {
			atom: "http://www.w3.org/2005/Atom",
		},
		items: blog.map((post) => {
			const categories = getPostCategories(post);
			return {
				title: post.data.title,
				pubDate: post.data.published,
				description: post.data.description || "",
				link: getPostUrlBySlug(post.slug, locale),
				author: getPostAuthor(post),
				...(categories.length > 0 ? { categories } : {}),
				content: renderFeedHtml(post.body, `${siteOrigin}/`),
			};
		}),
		customData: customDataParts.join(""),
	});
}

export async function buildAtomResponse(
	locale: SiteLocale,
	site: URL | undefined,
): Promise<Response> {
	const siteOrigin = getSiteOrigin(site);
	const blog = await getSortedPosts(locale);
	const siteHomeUrl = new URL(url("/", locale), `${siteOrigin}/`).href;
	const selfUrl = new URL(url("/atom.xml", locale), `${siteOrigin}/`).href;
	const latestBuildDate = getLatestBuildDate(blog) ?? new Date();
	const language = LOCALE_META[locale].htmlLang;
	const subtitle = i18n(I18nKey.siteSubtitle, locale) || siteConfig.subtitle;
	const defaultAuthor = profileConfig.author || profileConfig.name;

	const entriesXml = blog
		.map((post) => {
			const postUrl = new URL(
				getPostUrlBySlug(post.slug, locale),
				`${siteOrigin}/`,
			).href;
			const published = formatIsoWithSiteOffset(post.data.published);
			const updated = formatIsoWithSiteOffset(
				post.data.updated ?? post.data.published,
			);
			const author = getPostAuthor(post);
			const categories = getPostCategories(post)
				.map((term) => `\t\t<category term="${escapeXml(term)}" />`)
				.join("\n");
			const summary = post.data.description?.trim()
				? `\t\t<summary type="text">${escapeXml(post.data.description.trim())}</summary>\n`
				: "";
			const htmlContent = renderFeedHtml(post.body, `${siteOrigin}/`);

			return [
				"\t<entry>",
				`\t\t<id>${escapeXml(postUrl)}</id>`,
				`\t\t<title type="text">${escapeXml(post.data.title)}</title>`,
				`\t\t<link rel="alternate" type="text/html" href="${escapeXml(postUrl)}" />`,
				`\t\t<published>${published}</published>`,
				`\t\t<updated>${updated}</updated>`,
				`\t\t<author><name>${escapeXml(author)}</name></author>`,
				categories,
				`${summary}\t\t<content type="html">${escapeXml(htmlContent)}</content>`,
				"\t</entry>",
			]
				.filter(Boolean)
				.join("\n");
		})
		.join("\n");

	const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${escapeXml(language)}">
	<id>${escapeXml(siteHomeUrl)}</id>
	<title type="text">${escapeXml(siteConfig.title)}</title>
	<subtitle type="text">${escapeXml(subtitle)}</subtitle>
	<updated>${formatIsoWithSiteOffset(latestBuildDate)}</updated>
	<link rel="alternate" type="text/html" href="${escapeXml(siteHomeUrl)}" />
	<link rel="self" type="application/atom+xml" href="${escapeXml(selfUrl)}" />
	<author>
		<name>${escapeXml(defaultAuthor)}</name>
	</author>
${entriesXml}
</feed>
`;

	return new Response(xml, {
		headers: {
			"Content-Type": "application/atom+xml; charset=utf-8",
		},
	});
}
