import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { unified } from "@astrojs/markdown-remark";
import { slug as githubSlug } from "github-slugger";
import sitemap from "@astrojs/sitemap";
import svelte from "@astrojs/svelte";
import tailwind from "@astrojs/tailwind";
import vercel from "@astrojs/vercel";
import { pluginCollapsibleSections } from "@expressive-code/plugin-collapsible-sections";
import { pluginLineNumbers } from "@expressive-code/plugin-line-numbers";
import swup from "@swup/astro";
import AstroPWA from "@vite-pwa/astro";
import { defineConfig } from "astro/config";
import expressiveCode from "astro-expressive-code";
import icon from "astro-icon";
import pagefind from "astro-pagefind";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeComponents from "rehype-components"; /* Render the custom directive content */
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import remarkDirective from "remark-directive"; /* Handle directives */
import remarkGithubAdmonitionsToDirectives from "remark-github-admonitions-to-directives";
import remarkMath from "remark-math";
import remarkSectionize from "remark-sectionize";
import { expressiveCodeConfig } from "./src/config.ts";
import { pluginCustomCopyButton } from "./src/plugins/expressive-code/custom-copy-button.js";
import { pluginLanguageBadge } from "./src/plugins/expressive-code/language-badge.ts";
import { AdmonitionComponent } from "./src/plugins/rehype-component-admonition.mjs";
import { GithubCardComponent } from "./src/plugins/rehype-component-github-card.mjs";
import { parseDirectiveNode } from "./src/plugins/remark-directive-rehype.js";
import { remarkExcerpt } from "./src/plugins/remark-excerpt.js";
import { remarkReadingTime } from "./src/plugins/remark-reading-time.mjs";

const POST_CACHE_LIMIT = 5;
const postDirectory = new URL("./src/content/posts/", import.meta.url);

function getLatestPostCachePaths() {
	const postsByLocale = new Map();
	const files = readdirSync(postDirectory, {
		recursive: true,
		withFileTypes: true,
	});

	for (const file of files) {
		if (!file.isFile() || !/\.mdx?$/.test(file.name)) continue;

		const filePath = path.join(file.parentPath, file.name);
		const frontmatter = readFileSync(filePath, "utf8");
		const published = frontmatter.match(/^published:\s*["']?([^\n"']+)/m)?.[1];
		const isDraft = /^draft:\s*true\s*$/m.test(frontmatter);
		if (!published || isDraft) continue;

		const rawSlug = path
			.relative(postDirectory.pathname, filePath)
			.replace(/\\/g, "/")
			.replace(/\.mdx?$/, "");
		const localeMatch = rawSlug.match(/^(en|ja)\/(.+)$/);
		const locale = localeMatch ? localeMatch[1] : "zh";
		const cleanRawSlug = localeMatch ? localeMatch[2] : rawSlug;
		const slug = cleanRawSlug.split("/").map(githubSlug).join("/");
		const prefix = localeMatch ? `${localeMatch[1]}/` : "";
		const bucket = postsByLocale.get(locale) ?? [];
		bucket.push({
			path: `${prefix}posts/${slug}/index.html`,
			published: new Date(published),
		});
		postsByLocale.set(locale, bucket);
	}

	const paths = new Set();
	for (const posts of postsByLocale.values()) {
		const latest = posts
			.sort((a, b) => b.published.getTime() - a.published.getTime())
			.slice(0, POST_CACHE_LIMIT);
		for (const { path: cachePath } of latest) {
			paths.add(cachePath);
		}
	}

	return paths;
}

const latestPostCachePaths = getLatestPostCachePaths();

// https://astro.build/config
export default defineConfig({
	site: "https://nalanyinyun.work/",
	base: "/",
	trailingSlash: "always",
	i18n: {
		defaultLocale: "zh",
		locales: ["zh", "en", "ja"],
		routing: {
			prefixDefaultLocale: false,
		},
	},

	integrations: [
		AstroPWA({
			outDir: "dist/client",
			// Astro renders pages after Vite's HTML transform, so Layout.astro owns registration.
			injectRegister: false,
			registerType: "prompt",
			manifest: {
				id: "/",
				name: "Nalanyinyun's Library",
				short_name: "Library",
				description: "纳兰音韵的大图书馆",
				lang: "zh-CN",
				start_url: "/",
				scope: "/",
				display: "standalone",
				orientation: "any",
				categories: ["blogs", "technology", "books"],
				background_color: "#ffffff",
				theme_color: "#ffffff",
				icons: [
					{
						src: "/favicon/192.png",
						sizes: "192x192",
						type: "image/png",
						purpose: "any",
					},
					{
						src: "/favicon/192.png",
						sizes: "192x192",
						type: "image/png",
						purpose: "maskable",
					},
					{
						src: "/favicon/512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "any",
					},
					{
						src: "/favicon/512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "maskable",
					},
				],
				shortcuts: [
					{
						name: "归档",
						short_name: "归档",
						url: "/archive/",
						description: "浏览全部文章归档",
					},
					{
						name: "随笔",
						short_name: "随笔",
						url: "/notes/",
						description: "查看随笔与短文",
					},
					{
						name: "关于",
						short_name: "关于",
						url: "/about/",
						description: "关于纳兰音韵的大图书馆",
					},
				],
				screenshots: [
					{
						src: "/screenshots/desktop_main.webp",
						sizes: "1280x720",
						type: "image/webp",
						form_factor: "wide",
						label: "桌面端首页",
					},
					{
						src: "/screenshots/desktop_post.webp",
						sizes: "1280x720",
						type: "image/webp",
						form_factor: "wide",
						label: "桌面端文章阅读",
					},
					{
						src: "/screenshots/desktop_note.webp",
						sizes: "1280x720",
						type: "image/webp",
						form_factor: "wide",
						label: "桌面端随笔",
					},
					{
						src: "/screenshots/desktop_presenting.webp",
						sizes: "1280x720",
						type: "image/webp",
						form_factor: "wide",
						label: "桌面端 Presenting NOW",
					},
					{
						src: "/screenshots/mobile_main.webp",
						sizes: "541x1214",
						type: "image/webp",
						form_factor: "narrow",
						label: "移动端首页",
					},
					{
						src: "/screenshots/mobile_post.webp",
						sizes: "541x1214",
						type: "image/webp",
						form_factor: "narrow",
						label: "移动端文章阅读",
					},
					{
						src: "/screenshots/mobile_note.webp",
						sizes: "541x1214",
						type: "image/webp",
						form_factor: "narrow",
						label: "移动端随笔",
					},
					{
						src: "/screenshots/mobile_presenting.webp",
						sizes: "541x1214",
						type: "image/webp",
						form_factor: "narrow",
						label: "移动端 Presenting NOW",
					},
				],
			},
			workbox: {
				// Only the five newest posts per locale are included in the offline precache;
				// same-origin images are cached on demand with a bounded CacheFirst rule.
				globPatterns: [
					"**/*.{css,html,ico,js,json,ttf,txt,webmanifest,woff,woff2,xml}",
				],
				globIgnores: [
					"**/*shippori-mincho*",
					"**/*newsreader*",
					"**/*serif-shippori-mincho*",
					"**/*serif-newsreader*",
				],
				manifestTransforms: [
					async (entries) => ({
						manifest: entries.filter((entry) => {
							const entryPath = decodeURI(entry.url).replace(/^\//, "");
							if (
								/(?:shippori-mincho|newsreader|serif-shippori-mincho|serif-newsreader)/i.test(
									entryPath,
								)
							) {
								return false;
							}
							return (
								!/^(?:(?:en|ja)\/)?posts\//.test(entryPath) ||
								latestPostCachePaths.has(entryPath)
							);
						}),
						warnings: [],
					}),
				],
				runtimeCaching: [
					{
						urlPattern: ({ request, url }) =>
							request.mode === "navigate" &&
							!url.pathname.startsWith("/api/") &&
							!url.pathname.startsWith("/stats/") &&
							url.pathname !== "/rss.xml" &&
							url.pathname !== "/atom.xml" &&
							!url.pathname.startsWith("/sitemap") &&
							url.pathname !== "/robots.txt" &&
							url.pathname !== "/llms.txt" &&
							!/\/[^/]+\.[a-z0-9]+$/i.test(url.pathname),
						handler: "NetworkFirst",
						options: {
							cacheName: "pages-cache",
							networkTimeoutSeconds: 1.5,
							expiration: {
								maxEntries: 100,
								maxAgeSeconds: 60 * 60 * 24 * 14,
							},
							cacheableResponse: {
								statuses: [200],
							},
							precacheFallback: {
								fallbackURL: "/offline/index.html",
							},
						},
					},
					{
						urlPattern: ({ request, url }) =>
							request.destination === "image" &&
							url.origin === self.location.origin,
						handler: "CacheFirst",
						options: {
							cacheName: "images-cache",
							expiration: {
								maxEntries: 60,
								maxAgeSeconds: 60 * 60 * 24 * 14,
							},
							cacheableResponse: {
								statuses: [0, 200],
							},
						},
					},
					{
						urlPattern:
							/\/_astro\/.*(?:shippori-mincho|newsreader|serif-shippori-mincho|serif-newsreader).*\.(?:woff2?|css)$/i,
						handler: "CacheFirst",
						options: {
							cacheName: "serif-fonts-cache",
							expiration: {
								maxEntries: 150,
								maxAgeSeconds: 60 * 60 * 24 * 365,
							},
							cacheableResponse: {
								statuses: [0, 200],
							},
						},
					},
				],
				maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
				cleanupOutdatedCaches: true,
				skipWaiting: false,
				clientsClaim: true,
				navigateFallback: null,
			},
		}),
		tailwind({
			nesting: true,
		}),
		swup({
			theme: false,
			animationClass: "transition-swup-", // see https://swup.js.org/options/#animationselector
			// the default value `transition-` cause transition delay
			// when the Tailwind class `transition-all` is used
			containers: ["main", "#toc"],
			smoothScrolling: true,
			cache: true,
			preload: true,
			accessibility: true,
			updateHead: true,
			updateBodyClass: false,
			globalInstance: true,
		}),
		icon({
			include: {
				"fa6-brands": ["bilibili", "creative-commons", "github"],
				"fa6-regular": ["address-card"],
				"fa6-solid": ["arrow-up-right-from-square", "pen"],
			},
		}),
		expressiveCode({
			themes: [expressiveCodeConfig.theme, expressiveCodeConfig.theme],
			plugins: [
				pluginCollapsibleSections(),
				pluginLineNumbers(),
				pluginLanguageBadge(),
				pluginCustomCopyButton(),
			],
			defaultProps: {
				wrap: true,
				overridesByLang: {
					shellsession: {
						showLineNumbers: false,
					},
				},
			},
			styleOverrides: {
				codeBackground: "var(--codeblock-bg)",
				borderRadius: "0.75rem",
				borderColor: "none",
				codeFontSize: "0.875rem",
				codeFontFamily:
					"'JetBrains Mono Variable', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
				codeLineHeight: "1.5rem",
				frames: {
					editorBackground: "var(--codeblock-bg)",
					terminalBackground: "var(--codeblock-bg)",
					terminalTitlebarBackground: "var(--codeblock-topbar-bg)",
					editorTabBarBackground: "var(--codeblock-topbar-bg)",
					editorActiveTabBackground: "none",
					editorActiveTabIndicatorBottomColor: "var(--primary)",
					editorActiveTabIndicatorTopColor: "none",
					editorTabBarBorderBottomColor: "var(--codeblock-topbar-bg)",
					terminalTitlebarBorderBottomColor: "none",
				},
				textMarkers: {
					delHue: 0,
					insHue: 180,
					markHue: 250,
				},
			},
			frames: {
				showCopyToClipboardButton: false,
			},
		}),
		svelte(),
		sitemap({
			i18n: {
				defaultLocale: "zh",
				locales: {
					zh: "zh-CN",
					en: "en",
					ja: "ja",
				},
			},
		}),
		pagefind(),
	],

	markdown: {
		processor: unified({
			remarkPlugins: [
				remarkMath,
				remarkReadingTime,
				remarkExcerpt,
				remarkGithubAdmonitionsToDirectives,
				remarkDirective,
				remarkSectionize,
				parseDirectiveNode,
			],
			rehypePlugins: [
				rehypeKatex,
				rehypeSlug,
				[
					rehypeComponents,
					{
						components: {
							github: GithubCardComponent,

							note: (x, y) => AdmonitionComponent(x, y, "note"),
							tip: (x, y) => AdmonitionComponent(x, y, "tip"),
							important: (x, y) => AdmonitionComponent(x, y, "important"),
							caution: (x, y) => AdmonitionComponent(x, y, "caution"),
							warning: (x, y) => AdmonitionComponent(x, y, "warning"),
						},
					},
				],
				[
					rehypeAutolinkHeadings,
					{
						behavior: "append",
						properties: {
							className: ["anchor"],
						},
						content: {
							type: "element",
							tagName: "span",
							properties: {
								className: ["anchor-icon"],
								"data-pagefind-ignore": true,
							},
							children: [
								{
									type: "text",
									value: "#",
								},
							],
						},
					},
				],
			],
		}),
	},

	vite: {
		plugins: [
			{
				name: "bundle-material-color-utilities",
				configEnvironment(name) {
					if (name === "prerender" || name === "ssr") {
						return {
							resolve: {
								noExternal: ["@material/material-color-utilities"],
							},
						};
					}
				},
			},
		],
		ssr: {
			noExternal: ["@material/material-color-utilities"],
		},
		build: {
			rollupOptions: {
				onwarn(warning, warn) {
					// temporarily suppress this warning
					if (
						warning.message.includes("is dynamically imported by") &&
						warning.message.includes("but also statically imported by")
					) {
						return;
					}
					warn(warning);
				},
			},
		},
	},

	adapter: vercel(),
});
