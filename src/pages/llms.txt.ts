import {
	DEFAULT_LOCALE,
	LOCALE_META,
	SUPPORTED_LOCALES,
} from "@i18n/translation";
import { getSortedPosts } from "@utils/content-utils";
import { formatDateToYYYYMMDD } from "@utils/date-utils";
import { getPostUrlBySlug, url } from "@utils/url-utils";
import type { APIRoute } from "astro";
import { profileConfig, siteConfig } from "@/config";

export const GET: APIRoute = async ({ site }) => {
	const siteOrigin = site ?? "https://nalanyinyun.work";
	const abs = (path: string) => new URL(path, siteOrigin).href;

	const mainPages = [
		{
			title: "Home (中文)",
			href: abs(url("/", DEFAULT_LOCALE)),
			desc: "Latest posts and featured articles",
		},
		{
			title: "Home (English)",
			href: abs(url("/", "en")),
			desc: "English edition homepage",
		},
		{
			title: "Home (日本語)",
			href: abs(url("/", "ja")),
			desc: "Japanese edition homepage",
		},
		{
			title: "Archive",
			href: abs(url("/archive/", DEFAULT_LOCALE)),
			desc: "Chronological archive of all published posts",
		},
		{
			title: "Featured",
			href: abs(url("/featured/", DEFAULT_LOCALE)),
			desc: "Curated featured articles",
		},
		{
			title: "Notes",
			href: abs(url("/notes/", DEFAULT_LOCALE)),
			desc: "Short-form notes and thoughts",
		},
		{
			title: "Presenting NOW",
			href: abs(url("/presenting-now/", DEFAULT_LOCALE)),
			desc: "Music recommendations and listening log",
		},
		{
			title: "About",
			href: abs(url("/about/", DEFAULT_LOCALE)),
			desc: `About ${profileConfig.name} and this site`,
		},
		{
			title: "Link Exchange",
			href: abs(url("/linkexchange/", DEFAULT_LOCALE)),
			desc: "Friend links and recommended blogs",
		},
		{
			title: "Privacy Policy",
			href: abs(url("/privacy/", DEFAULT_LOCALE)),
			desc: "Privacy and analytics policy",
		},
	];

	const feedLines = [
		...SUPPORTED_LOCALES.map(
			(loc) =>
				`- [RSS (${LOCALE_META[loc].label})](${abs(url("/rss.xml", loc))})`,
		),
		...SUPPORTED_LOCALES.map(
			(loc) =>
				`- [Atom (${LOCALE_META[loc].label})](${abs(url("/atom.xml", loc))})`,
		),
		`- [Sitemap](${abs(url("/sitemap-index.xml"))})`,
	];

	const postSections: string[] = [];
	for (const locale of SUPPORTED_LOCALES) {
		const posts = await getSortedPosts(locale);
		if (posts.length === 0) continue;
		const lines = posts.map((post) => {
			const postUrl = abs(getPostUrlBySlug(post.slug, locale));
			const dateStr = formatDateToYYYYMMDD(post.data.published);
			const desc = post.data.description?.trim().replace(/\s+/g, " ");
			return desc
				? `- [${post.data.title}](${postUrl}): ${desc} (${dateStr})`
				: `- [${post.data.title}](${postUrl}) (${dateStr})`;
		});
		postSections.push(
			`## Posts (${LOCALE_META[locale].label} / ${locale})\n\n${lines.join("\n")}`,
		);
	}

	const content = [
		`# ${siteConfig.title}`,
		`> ${siteConfig.subtitle} — ${profileConfig.bio}`,
		`Author: ${profileConfig.name} | Languages: ${SUPPORTED_LOCALES.join(", ")}`,
		`## Main Pages\n\n${mainPages.map((p) => `- [${p.title}](${p.href}): ${p.desc}`).join("\n")}`,
		`## Feeds & Discovery\n\n${feedLines.join("\n")}`,
		...postSections,
	].join("\n\n");

	return new Response(`${content}\n`, {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
		},
	});
};
