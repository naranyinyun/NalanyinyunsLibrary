import {
	type CollectionEntry,
	getCollection,
	getEntry,
	render,
} from "astro:content";
import I18nKey from "@i18n/i18nKey";
import { DEFAULT_LOCALE, i18n, type SiteLocale } from "@i18n/translation";
import { getCategoryUrl } from "@utils/url-utils.ts";

export function getEntryLocale(
	id: string,
	frontmatterLang?: string,
): SiteLocale {
	if (id.startsWith("en/")) return "en";
	if (id.startsWith("ja/")) return "ja";
	const normalized = frontmatterLang?.trim().toLowerCase();
	if (normalized === "en" || normalized?.startsWith("en_")) return "en";
	if (normalized === "ja" || normalized?.startsWith("ja_")) return "ja";
	return DEFAULT_LOCALE;
}

export function stripLocaleFromSlug(slug: string, locale: SiteLocale): string {
	if (locale !== DEFAULT_LOCALE && slug.startsWith(`${locale}/`)) {
		return slug.slice(locale.length + 1);
	}
	return slug;
}

async function getRawSortedPosts(locale: SiteLocale = DEFAULT_LOCALE) {
	const allBlogPosts = await getCollection("posts", ({ id, data }) => {
		const isPublished = import.meta.env.PROD ? data.draft !== true : true;
		if (!isPublished) return false;
		return getEntryLocale(id, data.lang) === locale;
	});

	const sorted = allBlogPosts
		.map((post) => {
			const cleanSlug = stripLocaleFromSlug(post.id, locale);
			return {
				...post,
				slug: cleanSlug,
				render: () => render(post),
			};
		})
		.sort((a, b) => {
			const diff = b.data.published.getTime() - a.data.published.getTime();
			return diff !== 0 ? diff : a.slug.localeCompare(b.slug);
		});
	return sorted;
}

export async function getSortedPosts(locale: SiteLocale = DEFAULT_LOCALE) {
	const sorted = await getRawSortedPosts(locale);

	for (let i = 1; i < sorted.length; i++) {
		sorted[i].data.nextSlug = sorted[i - 1].slug;
		sorted[i].data.nextTitle = sorted[i - 1].data.title;
	}
	for (let i = 0; i < sorted.length - 1; i++) {
		sorted[i].data.prevSlug = sorted[i + 1].slug;
		sorted[i].data.prevTitle = sorted[i + 1].data.title;
	}

	return sorted;
}

export async function getPostAvailableLocalesMap(): Promise<
	Map<string, Set<SiteLocale>>
> {
	const allBlogPosts = await getCollection("posts", ({ data }) => {
		return import.meta.env.PROD ? data.draft !== true : true;
	});
	const map = new Map<string, Set<SiteLocale>>();
	for (const post of allBlogPosts) {
		const locale = getEntryLocale(post.id, post.data.lang);
		const cleanSlug = stripLocaleFromSlug(post.id, locale);
		let set = map.get(cleanSlug);
		if (!set) {
			set = new Set<SiteLocale>();
			map.set(cleanSlug, set);
		}
		set.add(locale);
	}
	return map;
}

export type PostForList = {
	slug: string;
	data: CollectionEntry<"posts">["data"];
};

export async function getSortedPostsList(
	locale: SiteLocale = DEFAULT_LOCALE,
): Promise<PostForList[]> {
	const sortedFullPosts = await getRawSortedPosts(locale);

	return sortedFullPosts.map((post) => ({
		slug: post.slug,
		data: post.data,
	}));
}

export type Tag = {
	name: string;
	count: number;
};

export async function getTagList(
	locale: SiteLocale = DEFAULT_LOCALE,
): Promise<Tag[]> {
	const allBlogPosts = await getCollection<"posts">("posts", ({ id, data }) => {
		const isPublished = import.meta.env.PROD ? data.draft !== true : true;
		if (!isPublished) return false;
		return getEntryLocale(id, data.lang) === locale;
	});

	const countMap: { [key: string]: number } = {};
	allBlogPosts.forEach((post: { data: { tags: string[] } }) => {
		post.data.tags.forEach((tag: string) => {
			if (!countMap[tag]) countMap[tag] = 0;
			countMap[tag]++;
		});
	});

	const keys: string[] = Object.keys(countMap).sort((a, b) => {
		return a.toLowerCase().localeCompare(b.toLowerCase());
	});

	return keys.map((key) => ({ name: key, count: countMap[key] }));
}

export type Category = {
	name: string;
	count: number;
	url: string;
};

export async function getCategoryList(
	locale: SiteLocale = DEFAULT_LOCALE,
): Promise<Category[]> {
	const allBlogPosts = await getCollection<"posts">("posts", ({ id, data }) => {
		const isPublished = import.meta.env.PROD ? data.draft !== true : true;
		if (!isPublished) return false;
		return getEntryLocale(id, data.lang) === locale;
	});
	const count: { [key: string]: number } = {};
	allBlogPosts.forEach((post: { data: { category: string | null } }) => {
		if (!post.data.category) {
			const ucKey = i18n(I18nKey.uncategorized, locale);
			count[ucKey] = count[ucKey] ? count[ucKey] + 1 : 1;
			return;
		}

		const categoryName =
			typeof post.data.category === "string"
				? post.data.category.trim()
				: String(post.data.category).trim();

		count[categoryName] = count[categoryName] ? count[categoryName] + 1 : 1;
	});

	const lst = Object.keys(count).sort((a, b) => {
		return a.toLowerCase().localeCompare(b.toLowerCase());
	});

	const ret: Category[] = [];
	for (const c of lst) {
		ret.push({
			name: c,
			count: count[c],
			url: getCategoryUrl(c, locale),
		});
	}
	return ret;
}

export async function getSortedNotes(locale: SiteLocale = DEFAULT_LOCALE) {
	const entries = await getCollection("notes", ({ id, data }) => {
		const isPublished = import.meta.env.PROD ? data.draft !== true : true;
		if (!isPublished) return false;
		return getEntryLocale(id) === locale;
	});

	return entries.sort(
		(a, b) => b.data.published.getTime() - a.data.published.getTime(),
	);
}

export async function getSpecEntry(
	name: "about" | "linkexchange" | "privacy",
	locale: SiteLocale = DEFAULT_LOCALE,
): Promise<{
	entry: CollectionEntry<"spec">;
	isFallback: boolean;
}> {
	if (locale !== DEFAULT_LOCALE) {
		const localized = await getEntry("spec", `${locale}/${name}`);
		if (localized) {
			return { entry: localized, isFallback: false };
		}
	}
	const fallback = await getEntry("spec", name);
	if (!fallback) {
		throw new Error(`Spec page content "${name}" not found`);
	}
	return {
		entry: fallback,
		isFallback: locale !== DEFAULT_LOCALE,
	};
}
