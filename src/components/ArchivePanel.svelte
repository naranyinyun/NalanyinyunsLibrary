<script lang="ts">
import Icon from "@iconify/svelte";
import { onMount } from "svelte";

import I18nKey from "../i18n/i18nKey";
import { DEFAULT_LOCALE, i18n, type SiteLocale } from "../i18n/translation";
import { getPostUrlBySlug, url } from "../utils/url-utils";

interface Post {
	slug: string;
	data: {
		title: string;
		tags: string[];
		category?: string;
		published: Date;
	};
}

interface Group {
	year: number;
	posts: Post[];
}

interface Props {
	tags?: string[];
	categories?: string[];
	sortedPosts?: Post[];
	locale?: SiteLocale;
}

let {
	tags: initialTags = [],
	categories: initialCategories = [],
	sortedPosts = [],
	locale = DEFAULT_LOCALE,
}: Props = $props();

const params = new URLSearchParams(window.location.search);
const tags = params.has("tag") ? params.getAll("tag") : [];
const categories = params.has("category") ? params.getAll("category") : [];
const uncategorized = params.get("uncategorized");
const hasActiveFilter =
	tags.length > 0 || categories.length > 0 || Boolean(uncategorized);

let groups = $state<Group[]>([]);
let matchedCount = $state(0);

function formatDate(date: Date) {
	const d = date instanceof Date ? date : new Date(date);
	const month = (d.getMonth() + 1).toString().padStart(2, "0");
	const day = d.getDate().toString().padStart(2, "0");
	return `${month}-${day}`;
}

function formatTag(tagList: string[]) {
	return tagList
		.slice(0, 3)
		.map((t) => `#${t}`)
		.join(" ");
}

onMount(async () => {
	let filteredPosts: Post[] = sortedPosts;

	if (tags.length > 0) {
		filteredPosts = filteredPosts.filter(
			(post) =>
				Array.isArray(post.data.tags) &&
				post.data.tags.some((tag) => tags.includes(tag)),
		);
	}

	if (categories.length > 0) {
		filteredPosts = filteredPosts.filter(
			(post) => post.data.category && categories.includes(post.data.category),
		);
	}

	if (uncategorized) {
		filteredPosts = filteredPosts.filter((post) => !post.data.category);
	}

	matchedCount = filteredPosts.length;

	const grouped = filteredPosts.reduce(
		(acc, post) => {
			const d =
				post.data.published instanceof Date
					? post.data.published
					: new Date(post.data.published);
			const year = d.getFullYear();
			if (!acc[year]) {
				acc[year] = [];
			}
			acc[year].push(post);
			return acc;
		},
		{} as Record<number, Post[]>,
	);

	const groupedPostsArray = Object.keys(grouped).map((yearStr) => ({
		year: Number.parseInt(yearStr, 10),
		posts: grouped[Number.parseInt(yearStr, 10)],
	}));

	groupedPostsArray.sort((a, b) => b.year - a.year);

	groups = groupedPostsArray;
});
</script>

<div class="card-base px-6 md:px-10 py-7 md:py-9">
	<!-- Editorial Archive Header -->
	<header class="mb-6 flex items-start justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.07] pb-5">
		<div>
			<div class="mb-1.5 flex items-center gap-2 text-[var(--primary)]">
				<Icon icon="material-symbols:archive-outline-rounded" class="text-xl" />
				<span class="text-[11px] font-bold uppercase tracking-[0.2em]">Archive</span>
			</div>
			<h1 class="m-0 text-2xl md:text-3xl font-bold tracking-tight text-90">
				{i18n(I18nKey.archive, locale)}
			</h1>
		</div>
		<span class="shrink-0 rounded-full bg-[var(--btn-plain-bg-hover)] px-3.5 py-1.5 text-xs font-medium text-50 tabular-nums">
			{matchedCount} {i18n(matchedCount === 1 ? I18nKey.postCount : I18nKey.postsCount, locale)}
		</span>
	</header>

	<!-- Active filter banner -->
	{#if hasActiveFilter}
		<div class="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[color-mix(in_srgb,var(--primary)_20%,transparent)] bg-[color-mix(in_srgb,var(--primary)_6%,transparent)] px-4 py-3 text-xs sm:text-sm">
			<div class="flex flex-wrap items-center gap-2 min-w-0">
				{#if tags.length > 0}
					<span class="font-medium text-50">{i18n(I18nKey.archiveFilterByTag, locale)}:</span>
					{#each tags as tag}
						<span class="inline-flex items-center rounded-full bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] px-2.5 py-0.5 text-xs font-semibold text-[var(--primary)]">
							#{tag}
						</span>
					{/each}
				{/if}
				{#if categories.length > 0}
					<span class="font-medium text-50">{i18n(I18nKey.archiveFilterByCategory, locale)}:</span>
					{#each categories as cat}
						<span class="inline-flex items-center rounded-full bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] px-2.5 py-0.5 text-xs font-semibold text-[var(--primary)]">
							{cat}
						</span>
					{/each}
				{/if}
				{#if uncategorized}
					<span class="font-medium text-50">{i18n(I18nKey.archiveFilterByCategory, locale)}:</span>
					<span class="inline-flex items-center rounded-full bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] px-2.5 py-0.5 text-xs font-semibold text-[var(--primary)]">
						{i18n(I18nKey.uncategorized, locale)}
					</span>
				{/if}
			</div>
			<a
				href={url("/archive/", locale)}
				class="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--card-bg)] border border-black/[0.08] dark:border-white/[0.1] px-3 py-1 text-xs font-semibold text-75 hover:text-[var(--primary)] hover:border-[color-mix(in_srgb,var(--primary)_40%,transparent)] transition-colors"
			>
				<Icon icon="material-symbols:close-rounded" class="text-sm" />
				<span>{i18n(I18nKey.archiveClearFilter, locale)}</span>
			</a>
		</div>
	{/if}

	<!-- Grouped editorial index list -->
	{#if groups.length > 0}
		<div class="space-y-8">
			{#each groups as group}
				<section>
					<div class="flex items-baseline justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.07] pb-2 mb-2">
						<h2 class="m-0 text-xl md:text-2xl font-bold tracking-tight text-90 tabular-nums">
							{group.year}
						</h2>
						<span class="text-xs font-medium text-50 tabular-nums">
							{group.posts.length} {i18n(group.posts.length === 1 ? I18nKey.postCount : I18nKey.postsCount, locale)}
						</span>
					</div>

					<ul class="m-0 p-0 list-none divide-y divide-black/[0.04] dark:divide-white/[0.05]">
						{#each group.posts as post}
							<li>
								<a
									href={getPostUrlBySlug(post.slug, locale)}
									aria-label={post.data.title}
									class="group grid grid-cols-[3.5rem_minmax(0,1fr)_auto] md:grid-cols-[4rem_minmax(0,1fr)_auto_auto] items-center gap-3 md:gap-4 rounded-xl px-2.5 md:px-3 py-2.5 -mx-2.5 md:-mx-3 hover:bg-[var(--btn-plain-bg-hover)] transition-colors"
								>
									<time class="text-xs md:text-sm font-medium text-50 tabular-nums">
										{formatDate(post.data.published)}
									</time>
									<span class="min-w-0 truncate text-sm md:text-[0.95rem] font-semibold text-90 group-hover:text-[var(--primary)] transition-colors">
										{post.data.title}
									</span>
									{#if post.data.tags && post.data.tags.length > 0}
										<span class="hidden md:block max-w-[14rem] truncate text-xs text-black/35 dark:text-white/35">
											{formatTag(post.data.tags)}
										</span>
									{:else}
										<span class="hidden md:block"></span>
									{/if}
									<Icon
										icon="material-symbols:arrow-forward-rounded"
										class="shrink-0 text-base text-black/25 dark:text-white/25 group-hover:text-[var(--primary)] group-hover:translate-x-0.5 transition-all"
									/>
								</a>
							</li>
						{/each}
					</ul>
				</section>
			{/each}
		</div>
	{:else}
		<div class="py-12 text-center">
			<Icon
				icon="material-symbols:search-off-rounded"
				class="text-4xl mx-auto mb-2 text-black/25 dark:text-white/25"
			/>
			<p class="m-0 text-sm text-50">{i18n(I18nKey.searchNoResults, locale)}</p>
		</div>
	{/if}
</div>
