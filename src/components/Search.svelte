<script lang="ts">
import I18nKey from "@i18n/i18nKey";
import {
	DEFAULT_LOCALE,
	getLocaleFromPath,
	i18n,
	type SiteLocale,
} from "@i18n/translation";
import Icon from "@iconify/svelte";
import { url } from "@utils/url-utils.ts";
import { onMount, tick } from "svelte";
import { cubicOut } from "svelte/easing";
import { fade, scale } from "svelte/transition";
import type { SearchResult } from "@/global";

let isOpen = $state(false);
let keyword = $state("");
let result = $state<SearchResult[]>([]);
let isSearching = $state(false);
let pagefindLoaded = $state(false);
let initialized = $state(false);
let selectedIndex = $state(0);
let locale = $state<SiteLocale>(DEFAULT_LOCALE);

let searchInput = $state<HTMLInputElement | undefined>(undefined);
let listEl = $state<HTMLDivElement | undefined>(undefined);
let searchTimer: ReturnType<typeof setTimeout> | undefined;

const fakeResult: SearchResult[] = [
	{
		url: url("/"),
		meta: {
			title: "This Is a Fake Search Result",
		},
		excerpt:
			"Because the search cannot work in the <mark>dev</mark> environment.",
	},
	{
		url: url("/"),
		meta: {
			title: "If You Want to Test the Search",
		},
		excerpt:
			"Try running <mark>bun run build && bun run preview</mark> instead.",
	},
];

function portal(node: HTMLElement) {
	document.body.appendChild(node);
	return () => {
		node.remove();
	};
}

function syncLocale() {
	if (typeof window !== "undefined") {
		locale = getLocaleFromPath(window.location.pathname);
	}
}

async function openPalette() {
	syncLocale();
	isOpen = true;
	selectedIndex = 0;
	if (import.meta.env.PROD && !pagefindLoaded) {
		(
			window as unknown as { loadPagefind?: () => Promise<void> }
		).loadPagefind?.();
	}
	await tick();
	searchInput?.focus();
	searchInput?.select();
}

function closePalette() {
	isOpen = false;
}

function togglePalette() {
	if (isOpen) {
		closePalette();
	} else {
		void openPalette();
	}
}

function clearQuery() {
	keyword = "";
	result = [];
	selectedIndex = 0;
	searchInput?.focus();
}

function navigateTo(targetUrl: string) {
	closePalette();
	const swup = (
		window as unknown as { swup?: { navigate?: (u: string) => void } }
	).swup;
	if (swup?.navigate) {
		swup.navigate(targetUrl);
	} else {
		window.location.href = targetUrl;
	}
}

function scrollSelectedIntoView() {
	if (!listEl) return;
	const active = listEl.querySelector<HTMLElement>(
		`[data-search-idx="${selectedIndex}"]`,
	);
	active?.scrollIntoView({ block: "nearest" });
}

function handlePaletteKeydown(e: KeyboardEvent) {
	if (result.length === 0) return;
	if (e.key === "ArrowDown") {
		e.preventDefault();
		selectedIndex = (selectedIndex + 1) % result.length;
		void tick().then(scrollSelectedIntoView);
	} else if (e.key === "ArrowUp") {
		e.preventDefault();
		selectedIndex = (selectedIndex - 1 + result.length) % result.length;
		void tick().then(scrollSelectedIntoView);
	} else if (e.key === "Enter") {
		const active = result[selectedIndex];
		if (active) {
			e.preventDefault();
			navigateTo(active.url);
		}
	}
}

async function search(kw: string): Promise<void> {
	const trimmed = kw.trim();
	if (!trimmed) {
		result = [];
		selectedIndex = 0;
		isSearching = false;
		return;
	}

	if (!initialized) {
		return;
	}

	isSearching = true;

	try {
		let searchResults: SearchResult[] = [];

		if (import.meta.env.PROD && pagefindLoaded && window.pagefind) {
			const response = await window.pagefind.search(trimmed);
			searchResults = await Promise.all(
				response.results.slice(0, 10).map((item) => item.data()),
			);
		} else if (import.meta.env.DEV) {
			searchResults = fakeResult;
		} else {
			searchResults = [];
		}

		// Ignore stale responses if the user changed the query mid-flight
		if (keyword.trim() === trimmed) {
			result = searchResults;
			selectedIndex = 0;
		}
	} catch (error) {
		console.error("Search error:", error);
		if (keyword.trim() === trimmed) {
			result = [];
			selectedIndex = 0;
		}
	} finally {
		if (keyword.trim() === trimmed) {
			isSearching = false;
		}
	}
}

$effect(() => {
	if (!isOpen) return;
	const prevHtmlOverflow = document.documentElement.style.overflow;
	const prevBodyOverflow = document.body.style.overflow;
	document.documentElement.style.overflow = "hidden";
	document.body.style.overflow = "hidden";
	return () => {
		document.documentElement.style.overflow = prevHtmlOverflow;
		document.body.style.overflow = prevBodyOverflow;
	};
});

$effect(() => {
	const currentKeyword = keyword;
	if (!initialized) return;
	if (searchTimer) clearTimeout(searchTimer);
	if (!currentKeyword.trim()) {
		result = [];
		selectedIndex = 0;
		isSearching = false;
		return;
	}
	isSearching = true;
	searchTimer = setTimeout(() => {
		void search(currentKeyword);
	}, 180);
	return () => {
		if (searchTimer) clearTimeout(searchTimer);
	};
});

onMount(() => {
	syncLocale();

	const initializeSearch = () => {
		initialized = true;
		pagefindLoaded =
			typeof window !== "undefined" &&
			!!window.pagefind &&
			typeof window.pagefind.search === "function";
		if (keyword.trim()) void search(keyword);
	};

	const handleGlobalKeydown = (e: KeyboardEvent) => {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
			e.preventDefault();
			togglePalette();
		} else if (e.key === "Escape" && isOpen) {
			e.preventDefault();
			closePalette();
		}
	};

	const bindSwup = () => {
		window.swup?.hooks?.on("visit:start", () => {
			closePalette();
		});
		window.swup?.hooks?.on("content:replace", () => {
			syncLocale();
		});
	};

	window.addEventListener("keydown", handleGlobalKeydown);

	if (window.swup?.hooks) {
		bindSwup();
	} else {
		document.addEventListener("swup:enable", bindSwup, { once: true });
	}

	if (import.meta.env.DEV) {
		initializeSearch();
	} else {
		document.addEventListener("pagefindready", initializeSearch);
		document.addEventListener("pagefindloaderror", initializeSearch);
		if (window.pagefind) {
			initializeSearch();
		}
	}

	return () => {
		window.removeEventListener("keydown", handleGlobalKeydown);
		document.removeEventListener("pagefindready", initializeSearch);
		document.removeEventListener("pagefindloaderror", initializeSearch);
		if (searchTimer) clearTimeout(searchTimer);
	};
});
</script>

<!-- Navbar trigger button -->
<button
	type="button"
	onclick={togglePalette}
	aria-label={i18n(I18nKey.search, locale)}
	title="{i18n(I18nKey.search, locale)} (Ctrl/⌘ + K)"
	id="search-switch"
	class="btn-plain scale-animation rounded-full w-10 h-10 active:scale-90"
>
	<Icon icon="material-symbols:search" class="text-[1.25rem]" />
</button>

<!-- Centered Command Palette -->
{#if isOpen}
	<div
		{@attach portal}
		id="search-panel"
		transition:fade={{ duration: 150 }}
		role="dialog"
		aria-modal="true"
		aria-label={i18n(I18nKey.search, locale)}
		class="fixed inset-0 z-[9998] flex items-start justify-center pt-[10vh] sm:pt-[13vh] px-4 pb-6
		bg-black/40 dark:bg-black/60 backdrop-blur-sm pointer-events-auto"
		onclick={(e) => {
			if (e.target === e.currentTarget) closePalette();
		}}
		onkeydown={(e) => {
			if (e.key === "Escape") closePalette();
		}}
		tabindex="-1"
	>
		<div
			transition:scale={{ duration: 200, start: 0.96, easing: cubicOut }}
			class="search-panel w-full max-w-xl rounded-2xl float-panel-glass overflow-hidden shadow-2xl flex flex-col"
		>
			<!-- Top search input bar -->
			<div class="flex items-center gap-3 px-4 h-14 border-b border-black/[0.06] dark:border-white/[0.08]">
				<Icon
					icon={isSearching
						? "material-symbols:progress-activity"
						: "material-symbols:search-rounded"}
					class="text-xl shrink-0 {isSearching
						? 'animate-spin text-[var(--primary)]'
						: 'text-black/40 dark:text-white/40'}"
				/>
				<input
					bind:this={searchInput}
					type="text"
					bind:value={keyword}
					onkeydown={handlePaletteKeydown}
					placeholder={i18n(I18nKey.searchPlaceholder, locale)}
					class="w-full h-full bg-transparent outline-0 text-[0.95rem] text-90 placeholder:text-black/35 dark:placeholder:text-white/35"
					autocomplete="off"
					spellcheck="false"
				/>
				{#if keyword}
					<button
						type="button"
						onclick={clearQuery}
						aria-label="Clear search"
						class="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-50 hover:text-90 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
					>
						<Icon icon="material-symbols:close-rounded" class="text-base" />
					</button>
				{/if}
				<button
					type="button"
					onclick={closePalette}
					class="shrink-0 hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md border border-black/[0.1] dark:border-white/[0.12] bg-black/[0.03] dark:bg-white/[0.05] text-[10px] font-semibold tracking-wider text-50 hover:text-90 transition-colors cursor-pointer"
				>
					ESC
				</button>
			</div>

			<!-- Results list -->
			<div
				bind:this={listEl}
				class="max-h-[55vh] overflow-y-auto p-2"
				role="listbox"
			>
				{#if !keyword.trim()}
					<div class="py-10 px-4 text-center text-sm text-50">
						<Icon
							icon="material-symbols:manage-search-rounded"
							class="text-3xl mx-auto mb-2 text-black/25 dark:text-white/25"
						/>
						<p class="m-0">{i18n(I18nKey.searchEmptyHint, locale)}</p>
					</div>
				{:else if isSearching && result.length === 0}
					<div class="py-10 px-4 flex flex-col items-center justify-center gap-2 text-sm text-50">
						<div class="w-40 h-2 rounded-full bg-black/[0.06] dark:bg-white/[0.08] animate-pulse"></div>
						<div class="w-64 h-2 rounded-full bg-black/[0.04] dark:bg-white/[0.05] animate-pulse"></div>
					</div>
				{:else if result.length === 0}
					<div class="py-10 px-4 text-center text-sm text-50">
						<Icon
							icon="material-symbols:search-off-rounded"
							class="text-3xl mx-auto mb-2 text-black/25 dark:text-white/25"
						/>
						<p class="m-0">{i18n(I18nKey.searchNoResults, locale)}</p>
					</div>
				{:else}
					<div class="flex flex-col gap-0.5">
						{#each result as item, i (item.url + "-" + i)}
							<a
								href={item.url}
								data-search-idx={i}
								role="option"
								aria-selected={i === selectedIndex}
								onmouseenter={() => {
									selectedIndex = i;
								}}
								onclick={(e) => {
									if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
										closePalette();
										return;
									}
									e.preventDefault();
									navigateTo(item.url);
								}}
								class="group flex items-start justify-between gap-3 rounded-xl px-3.5 py-2.5 transition-colors {i === selectedIndex
									? 'bg-[var(--btn-plain-bg-hover)]'
									: 'hover:bg-[color-mix(in_srgb,var(--btn-plain-bg-hover)_70%,transparent)]'}"
							>
								<div class="min-w-0 flex-1">
									<div
										class="font-bold text-[0.95rem] leading-snug truncate transition-colors {i === selectedIndex
											? 'text-[var(--primary)]'
											: 'text-90'}"
									>
										{item.meta.title}
									</div>
									{#if item.excerpt}
										<div class="mt-0.5 text-xs leading-relaxed text-50 line-clamp-2 search-excerpt">
											{@html item.excerpt}
										</div>
									{/if}
								</div>
								<Icon
									icon="material-symbols:subdirectory-arrow-left-rounded"
									class="shrink-0 mt-1 text-base transition-all {i === selectedIndex
										? 'text-[var(--primary)] opacity-100 translate-x-0'
										: 'text-30 opacity-0 -translate-x-1'}"
								/>
							</a>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Footer keyboard hint bar -->
			<div class="hidden sm:flex items-center justify-between px-4 py-2 border-t border-black/[0.06] dark:border-white/[0.08] bg-black/[0.015] dark:bg-white/[0.02] text-[11px] text-50">
				<div class="flex items-center gap-3.5">
					<span class="inline-flex items-center gap-1">
						<kbd class="px-1.5 py-0.5 rounded border border-black/[0.1] dark:border-white/[0.12] bg-white/60 dark:bg-white/[0.06] font-sans text-[10px]">↑</kbd>
						<kbd class="px-1.5 py-0.5 rounded border border-black/[0.1] dark:border-white/[0.12] bg-white/60 dark:bg-white/[0.06] font-sans text-[10px]">↓</kbd>
						<span>{i18n(I18nKey.searchNavigateHint, locale)}</span>
					</span>
					<span class="inline-flex items-center gap-1">
						<kbd class="px-1.5 py-0.5 rounded border border-black/[0.1] dark:border-white/[0.12] bg-white/60 dark:bg-white/[0.06] font-sans text-[10px]">↵</kbd>
						<span>{i18n(I18nKey.searchOpenHint, locale)}</span>
					</span>
				</div>
				<span class="inline-flex items-center gap-1">
					<kbd class="px-1.5 py-0.5 rounded border border-black/[0.1] dark:border-white/[0.12] bg-white/60 dark:bg-white/[0.06] font-sans text-[10px]">ESC</kbd>
					<span>{i18n(I18nKey.searchCloseHint, locale)}</span>
				</span>
			</div>
		</div>
	</div>
{/if}

<style>
	input:focus {
		outline: 0;
	}
	.search-excerpt :global(mark) {
		background-color: transparent;
		color: var(--primary);
		font-weight: 600;
	}
</style>
