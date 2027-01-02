import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { parse } from "node-html-parser";

export const SITE_HOSTS = new Set(["nalanyinyun.work", "www.nalanyinyun.work"]);
const DEFAULT_GITHUB_REPO = "naranyinyun/NalanyinyunsLibrary";
const DEFAULT_BASE_BRANCH = "main";
const DEFAULT_FRIENDS_PATH = "src/_data/friends.json";
const GITHUB_API_BASE = "https://api.github.com";

const FETCH_TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 5;
const MAX_HTML_BYTES = 1_500_000;
const USER_AGENT =
	"Mozilla/5.0 (compatible; NalanyinyunFriendBot/1.0; +https://nalanyinyun.work/linkexchange/)";

export interface FriendEntry {
	siteTitle: string;
	siteDesc: string;
	siteUrl: string;
	siteIcon: string;
}

export interface FriendApplicationInput {
	siteTitle: string;
	siteDesc: string;
	siteUrl: string;
	siteIcon: string;
	backlinkPageUrl: string;
	contactEmail?: string;
}

export interface MatchedBacklink {
	href: string;
	text: string;
	rel: string[];
	hasNofollow: boolean;
	hidden: boolean;
}

export interface FriendCheckReport {
	siteUrl: string;
	backlinkPageUrl: string;
	finalPageUrl: string;
	pageStatus: number | null;
	backlinkFound: boolean;
	matchedLinks: MatchedBacklink[];
	hasNofollow: boolean;
	robotsNofollow: boolean;
	robotsNoindex: boolean;
	hasHiddenStyle: boolean;
	botChallengeDetected: boolean;
	iconOk: boolean;
	iconStatus: number | null;
	iconContentType: string | null;
	errors: string[];
	warnings: string[];
	needsManualReview: boolean;
	checkedAt: string;
}

function getEnv(name: string): string | undefined {
	const metaEnv =
		typeof import.meta !== "undefined" && "env" in import.meta
			? (import.meta.env as Record<string, string | undefined>)
			: undefined;
	return (metaEnv?.[name] ?? process.env[name])?.trim();
}

export function normalizeSiteUrlKey(rawUrl: string): string {
	const parsed = new URL(rawUrl);
	const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
	const pathname = parsed.pathname.replace(/\/+$/, "");
	return `${host}${pathname}`;
}

export function normalizeUrl(raw: string): URL | null {
	const trimmed = raw.trim();
	if (!trimmed || trimmed.length > 2048) return null;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
			return null;
		}
		if (!parsed.hostname || parsed.username || parsed.password) {
			return null;
		}
		return parsed;
	} catch {
		return null;
	}
}

function isBlockedIpv4(ip: string): boolean {
	const parts = ip.split(".").map((n) => Number.parseInt(n, 10));
	if (
		parts.length !== 4 ||
		parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)
	) {
		return true;
	}
	const [a, b] = parts;
	if (a === 0) return true; // 0.0.0.0/8
	if (a === 10) return true; // 10.0.0.0/8
	if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
	if (a === 127) return true; // Loopback 127.0.0.0/8
	if (a === 169 && b === 254) return true; // Link-local / metadata 169.254.0.0/16
	if (a === 172 && b >= 16 && b <= 31) return true; // Private 172.16.0.0/12
	if (a === 192 && b === 168) return true; // Private 192.168.0.0/16
	if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking 198.18.0.0/15
	if (a >= 224) return true; // Multicast & reserved
	return false;
}

function isBlockedIpv6(rawIp: string): boolean {
	const ip = rawIp.toLowerCase().split("%")[0];
	if (ip === "::" || ip === "::1") return true;

	// IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1)
	const mappedV4 = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
	if (mappedV4) {
		return isBlockedIpv4(mappedV4[1]);
	}

	// Hex-form IPv4-mapped IPv6 (e.g. ::ffff:7f00:1)
	const mappedHex = ip.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
	if (mappedHex) {
		const high = Number.parseInt(mappedHex[1], 16);
		const low = Number.parseInt(mappedHex[2], 16);
		const reconstructed = `${(high >> 8) & 0xff}.${high & 0xff}.${(low >> 8) & 0xff}.${low & 0xff}`;
		return isBlockedIpv4(reconstructed);
	}

	// Unique local fc00::/7, link-local fe80::/10, multicast ff00::/8
	if (ip.startsWith("fc") || ip.startsWith("fd")) return true;
	if (
		ip.startsWith("fe8") ||
		ip.startsWith("fe9") ||
		ip.startsWith("fea") ||
		ip.startsWith("feb")
	) {
		return true;
	}
	if (ip.startsWith("ff")) return true;

	return false;
}

function isBlockedIp(ip: string): boolean {
	const family = isIP(ip);
	if (family === 4) return isBlockedIpv4(ip);
	if (family === 6) return isBlockedIpv6(ip);
	return true;
}

export async function assertSafePublicUrl(url: URL): Promise<void> {
	if (url.protocol !== "http:" && url.protocol !== "https:") {
		throw new Error("仅支持 http 或 https 链接");
	}
	const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
	if (
		hostname === "localhost" ||
		hostname.endsWith(".localhost") ||
		hostname.endsWith(".local") ||
		hostname.endsWith(".internal")
	) {
		throw new Error("不允许访问本地或内网地址");
	}

	if (isIP(hostname) !== 0) {
		if (isBlockedIp(hostname)) {
			throw new Error("不允许访问私有或保留 IP 地址");
		}
		return;
	}

	const addresses = await lookup(hostname, { all: true, verbatim: true });
	if (!addresses.length) {
		throw new Error("无法解析目标域名");
	}
	for (const addr of addresses) {
		if (isBlockedIp(addr.address)) {
			throw new Error("目标域名解析到了受限制的内网地址");
		}
	}
}

async function readBodyWithLimit(
	response: Response,
	maxBytes: number,
): Promise<{ text: string; truncated: boolean }> {
	if (!response.body) {
		return { text: "", truncated: false };
	}
	const reader = response.body.getReader();
	const chunks: Uint8Array[] = [];
	let total = 0;
	let truncated = false;

	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			if (!value) continue;
			if (total + value.byteLength > maxBytes) {
				const remaining = maxBytes - total;
				if (remaining > 0) {
					chunks.push(value.subarray(0, remaining));
				}
				truncated = true;
				await reader.cancel().catch(() => {});
				break;
			}
			chunks.push(value);
			total += value.byteLength;
		}
	} finally {
		reader.releaseLock();
	}

	const merged = new Uint8Array(Math.min(total, maxBytes));
	let offset = 0;
	for (const chunk of chunks) {
		merged.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return { text: new TextDecoder("utf-8").decode(merged), truncated };
}

async function safeFetch(
	initialUrl: string,
	options: { method?: "GET" | "HEAD"; accept?: string } = {},
): Promise<{ response: Response; finalUrl: string }> {
	const parsedInitial = normalizeUrl(initialUrl);
	if (!parsedInitial) {
		throw new Error("URL 格式无效");
	}
	let current: URL = parsedInitial;

	for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
		await assertSafePublicUrl(current);
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

		let response: Response;
		try {
			response = await fetch(current.toString(), {
				method: options.method ?? "GET",
				redirect: "manual",
				signal: controller.signal,
				headers: {
					"User-Agent": USER_AGENT,
					Accept:
						options.accept ??
						"text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
					"Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8,ja;q=0.7",
				},
			});
		} finally {
			clearTimeout(timer);
		}

		if (
			response.status >= 300 &&
			response.status < 400 &&
			response.headers.get("location")
		) {
			if (hop === MAX_REDIRECTS) {
				throw new Error("重定向次数过多");
			}
			const nextLocation = response.headers.get("location") ?? "";
			const nextUrl: URL = new URL(nextLocation, current);
			if (nextUrl.protocol !== "http:" && nextUrl.protocol !== "https:") {
				throw new Error("重定向目标协议不受支持");
			}
			await response.body?.cancel().catch(() => {});
			current = nextUrl;
			continue;
		}

		return { response, finalUrl: current.toString() };
	}

	throw new Error("请求失败");
}

function detectBotChallenge(
	status: number,
	headers: Headers,
	html: string,
): boolean {
	const cfMitigated = headers.get("cf-mitigated")?.toLowerCase() ?? "";
	if (cfMitigated.includes("challenge")) return true;

	const server = headers.get("server")?.toLowerCase() ?? "";
	const lowerHtml = html.toLowerCase();
	const challengePatterns = [
		"cf-browser-verification",
		"/cdn-cgi/challenge-platform",
		"just a moment...",
		"attention required! | cloudflare",
		"checking your browser",
		"enable javascript and cookies to continue",
		"verify you are human",
		"cf-turnstile",
		"g-recaptcha",
		"hcaptcha",
		"__cf_chl_",
		"ddos-guard",
		"anubis",
	];

	const hasChallengeSignature = challengePatterns.some((pattern) =>
		lowerHtml.includes(pattern),
	);
	if (hasChallengeSignature) return true;

	if (
		(status === 403 || status === 429 || status === 503) &&
		server.includes("cloudflare")
	) {
		return true;
	}

	return false;
}

function isElementHiddenInline(
	element: ReturnType<typeof parse> | null,
): boolean {
	let current: ReturnType<typeof parse> | null = element;
	for (let depth = 0; depth < 5 && current; depth++) {
		const ariaHidden = current.getAttribute?.("aria-hidden")?.toLowerCase();
		if (ariaHidden === "true") return true;
		if (current.hasAttribute?.("hidden")) return true;

		const style = current.getAttribute?.("style")?.toLowerCase() ?? "";
		if (style) {
			const normalized = style.replace(/\s+/g, "");
			if (
				normalized.includes("display:none") ||
				normalized.includes("visibility:hidden") ||
				normalized.includes("opacity:0;") ||
				/opacity:0$/.test(normalized)
			) {
				return true;
			}
		}

		current = (current.parentNode as ReturnType<typeof parse> | null) ?? null;
	}
	return false;
}

export async function checkFriendIcon(iconUrl: string): Promise<{
	ok: boolean;
	status: number | null;
	contentType: string | null;
	warning?: string;
}> {
	try {
		let result = await safeFetch(iconUrl, {
			method: "HEAD",
			accept: "image/*,*/*;q=0.8",
		});
		// Some image hosts reject HEAD with 403/405.
		if (result.response.status === 405 || result.response.status === 403) {
			await result.response.body?.cancel().catch(() => {});
			result = await safeFetch(iconUrl, {
				method: "GET",
				accept: "image/*,*/*;q=0.8",
			});
		}

		const status = result.response.status;
		const contentType = result.response.headers.get("content-type");
		await result.response.body?.cancel().catch(() => {});

		if (status < 200 || status >= 300) {
			return {
				ok: false,
				status,
				contentType,
				warning: `头像链接返回状态码 ${status}，请确认可直接访问。`,
			};
		}

		if (contentType && !contentType.toLowerCase().startsWith("image/")) {
			return {
				ok: false,
				status,
				contentType,
				warning: `头像链接返回的 Content-Type 不是图片 (${contentType})。`,
			};
		}

		return { ok: true, status, contentType };
	} catch (err) {
		const message = err instanceof Error ? err.message : "未知错误";
		return {
			ok: false,
			status: null,
			contentType: null,
			warning: `无法校验头像链接: ${message}`,
		};
	}
}

export async function checkFriendSite(input: {
	siteUrl: string;
	backlinkPageUrl: string;
	siteIcon?: string;
}): Promise<FriendCheckReport> {
	const report: FriendCheckReport = {
		siteUrl: input.siteUrl,
		backlinkPageUrl: input.backlinkPageUrl,
		finalPageUrl: input.backlinkPageUrl,
		pageStatus: null,
		backlinkFound: false,
		matchedLinks: [],
		hasNofollow: false,
		robotsNofollow: false,
		robotsNoindex: false,
		hasHiddenStyle: false,
		botChallengeDetected: false,
		iconOk: true,
		iconStatus: null,
		iconContentType: null,
		errors: [],
		warnings: [],
		needsManualReview: false,
		checkedAt: new Date().toISOString(),
	};

	// Validate URLs for SSRF before doing any requests.
	const parsedSite = normalizeUrl(input.siteUrl);
	const parsedBacklink = normalizeUrl(input.backlinkPageUrl);
	if (!parsedSite) {
		report.errors.push("网站链接格式无效，仅支持 http:// 或 https://。");
	}
	if (!parsedBacklink) {
		report.errors.push("反链页面链接格式无效，仅支持 http:// 或 https://。");
	}
	if (input.siteIcon && !normalizeUrl(input.siteIcon)) {
		report.errors.push("头像链接格式无效，仅支持 http:// 或 https://。");
	}
	if (!parsedSite || !parsedBacklink || report.errors.length > 0) {
		return report;
	}

	// Fetch backlink page
	try {
		const { response, finalUrl } = await safeFetch(parsedBacklink.toString(), {
			method: "GET",
		});
		report.finalPageUrl = finalUrl;
		report.pageStatus = response.status;

		const xRobots = response.headers.get("x-robots-tag")?.toLowerCase() ?? "";
		if (xRobots.includes("nofollow")) {
			report.robotsNofollow = true;
			report.hasNofollow = true;
		}
		if (xRobots.includes("noindex")) {
			report.robotsNoindex = true;
		}

		const { text: html } = await readBodyWithLimit(response, MAX_HTML_BYTES);
		const isChallenge = detectBotChallenge(
			response.status,
			response.headers,
			html,
		);
		if (isChallenge) {
			report.botChallengeDetected = true;
			report.warnings.push(
				"疑似检测到人机验证或 WAF 防护（如 Cloudflare），自动检查可能无法读取页面内容。",
			);
		} else if (response.status < 200 || response.status >= 300) {
			report.warnings.push(
				`反链页面返回了异常状态码 (${response.status})，无法自动确认链接状态。`,
			);
		}

		if (html && !isChallenge) {
			const root = parse(html);

			const robotsMeta = root.querySelectorAll('meta[name="robots"]');
			for (const meta of robotsMeta) {
				const content = meta.getAttribute("content")?.toLowerCase() ?? "";
				if (content.includes("nofollow")) {
					report.robotsNofollow = true;
					report.hasNofollow = true;
				}
				if (content.includes("noindex")) {
					report.robotsNoindex = true;
				}
			}

			const anchors = root.querySelectorAll("a[href]");
			for (const anchor of anchors) {
				const rawHref = anchor.getAttribute("href")?.trim() ?? "";
				if (!rawHref) continue;

				let resolved: URL;
				try {
					resolved = new URL(rawHref, finalUrl);
				} catch {
					continue;
				}
				if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
					continue;
				}

				const host = resolved.hostname.toLowerCase();
				if (!SITE_HOSTS.has(host)) continue;

				const relAttr = anchor.getAttribute("rel")?.toLowerCase() ?? "";
				const relTokens = relAttr.split(/\s+/).filter(Boolean);
				const linkHasNofollow =
					relTokens.includes("nofollow") ||
					relTokens.includes("ugc") ||
					relTokens.includes("sponsored");
				const hidden = isElementHiddenInline(anchor);

				if (linkHasNofollow) report.hasNofollow = true;
				if (hidden) report.hasHiddenStyle = true;

				report.matchedLinks.push({
					href: resolved.toString(),
					text: anchor.text.trim().slice(0, 80),
					rel: relTokens,
					hasNofollow: linkHasNofollow,
					hidden,
				});
			}

			report.backlinkFound = report.matchedLinks.length > 0;
			if (!report.backlinkFound) {
				report.warnings.push(
					"未在指定页面的 HTML 中检测到指向 nalanyinyun.work 的链接。如果页面是前端 JS 动态渲染，确认后仍可继续提交人工审核。",
				);
			}
			if (report.hasNofollow) {
				report.warnings.push(
					"检测到本站链接或页面设置了 nofollow（含 ugc、sponsored 或 robots meta/header），建议移除后再交换友链。",
				);
			}
			if (report.hasHiddenStyle) {
				report.warnings.push(
					"检测到指向本站的链接疑似设置了隐藏样式（如 display:none、visibility:hidden、opacity:0 或 aria-hidden）。",
				);
			}
		}
	} catch (err) {
		const message = err instanceof Error ? err.message : "请求失败";
		if (
			message.includes("不允许访问") ||
			message.includes("内网") ||
			message.includes("协议") ||
			message.includes("URL 格式")
		) {
			report.errors.push(message);
		} else {
			report.warnings.push(
				`无法自动访问反链页面 (${message})，如果是站点限制或网络波动，确认后仍可继续提交人工审核。`,
			);
		}
	}

	// Check icon accessibility if provided
	if (input.siteIcon && report.errors.length === 0) {
		const iconResult = await checkFriendIcon(input.siteIcon);
		report.iconOk = iconResult.ok;
		report.iconStatus = iconResult.status;
		report.iconContentType = iconResult.contentType;
		if (!iconResult.ok && iconResult.warning) {
			report.warnings.push(iconResult.warning);
		}
	}

	report.needsManualReview =
		report.warnings.length > 0 || !report.backlinkFound || report.hasNofollow;
	return report;
}

export function getGitHubConfig() {
	const token = getEnv("GITHUB_TOKEN");
	if (!token) {
		throw new Error("GITHUB_TOKEN is not configured");
	}
	return {
		token,
		repo: getEnv("GITHUB_REPO") || DEFAULT_GITHUB_REPO,
		baseBranch: getEnv("GITHUB_BASE_BRANCH") || DEFAULT_BASE_BRANCH,
		friendsPath: DEFAULT_FRIENDS_PATH,
	};
}

async function githubRequest<T>(
	token: string,
	path: string,
	init?: RequestInit,
): Promise<
	{ ok: true; data: T } | { ok: false; status: number; error: string }
> {
	const response = await fetch(`${GITHUB_API_BASE}${path}`, {
		...init,
		headers: {
			Authorization: `Bearer ${token}`,
			Accept: "application/vnd.github+json",
			"X-GitHub-Api-Version": "2022-11-28",
			"Content-Type": "application/json",
			...init?.headers,
		},
	});

	if (!response.ok) {
		const text = await response.text().catch(() => response.statusText);
		return {
			ok: false,
			status: response.status,
			error: text || `GitHub API error (${response.status})`,
		};
	}

	const data = (await response.json()) as T;
	return { ok: true, data };
}

function slugifyHost(url: string): string {
	try {
		const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
		return (
			host
				.replace(/[^a-z0-9]+/g, "-")
				.replace(/^-+|-+$/g, "")
				.slice(0, 32) || "friend"
		);
	} catch {
		return "friend";
	}
}

function sanitizeSingleLine(value: string): string {
	return value.replace(/[\r\n\u2028\u2029]+/g, " ").trim();
}

function sanitizeMarkdownInline(value: string): string {
	return sanitizeSingleLine(value)
		.replaceAll("\\", "\\\\")
		.replaceAll("|", "\\|")
		.replaceAll("`", "\\`")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll("[", "\\[")
		.replaceAll("]", "\\]");
}

function formatPrBody(
	app: FriendApplicationInput,
	report: FriendCheckReport,
): string {
	const statusIcon = (ok: boolean) => (ok ? "PASS" : "WARN");
	const lines: string[] = [
		"## 友链自动申请",
		"",
		"| 字段 | 内容 |",
		"| --- | --- |",
		`| 网站名称 | ${sanitizeMarkdownInline(app.siteTitle)} |`,
		`| 网站简介 | ${sanitizeMarkdownInline(app.siteDesc)} |`,
		`| 网站链接 | ${sanitizeMarkdownInline(app.siteUrl)} |`,
		`| 头像链接 | ${sanitizeMarkdownInline(app.siteIcon)} |`,
		`| 反链页面 | ${sanitizeMarkdownInline(app.backlinkPageUrl)} |`,
	];

	if (app.contactEmail) {
		lines.push(
			`| 联系邮箱（仅 PR 可见，不入库） | ${sanitizeMarkdownInline(app.contactEmail)} |`,
		);
	}

	lines.push(
		"",
		"## 自动检测报告",
		"",
		`- 检测时间: \`${report.checkedAt}\``,
		`- 页面状态码: \`${report.pageStatus ?? "N/A"}\``,
		`- 反链检测: **${statusIcon(report.backlinkFound)}** (${report.matchedLinks.length} 条匹配)`,
		`- nofollow 检查: **${statusIcon(!report.hasNofollow)}**`,
		`- 人机验证/WAF: **${report.botChallengeDetected ? "WARN (疑似检出)" : "PASS"}**`,
		`- 隐藏样式检查: **${statusIcon(!report.hasHiddenStyle)}**`,
		`- 头像检查: **${statusIcon(report.iconOk)}** (${report.iconStatus ?? "N/A"}, \`${sanitizeMarkdownInline(report.iconContentType ?? "unknown")}\`)`,
	);

	if (report.matchedLinks.length > 0) {
		lines.push("", "### 匹配到的链接");
		for (const link of report.matchedLinks.slice(0, 5)) {
			const relText =
				link.rel.length > 0
					? sanitizeMarkdownInline(link.rel.join(", "))
					: "无";
			lines.push(
				`- \`${sanitizeMarkdownInline(link.href)}\` (rel: \`${relText}\`${link.hidden ? ", 疑似隐藏" : ""})`,
			);
		}
	}

	if (report.warnings.length > 0) {
		lines.push("", "### 需要注意的问题");
		for (const warning of report.warnings) {
			lines.push(`- ${sanitizeMarkdownInline(warning)}`);
		}
	}

	lines.push(
		"",
		report.needsManualReview
			? "> 提示: 该申请触发了自动检查警告，申请人已确认继续提交，请合并前人工核实。"
			: "> 提示: 自动检查全部通过，确认站点内容与国内访问正常后直接 Merge 即可。",
	);

	return lines.join("\n");
}

export async function createFriendPullRequest(
	app: FriendApplicationInput,
	report: FriendCheckReport,
): Promise<
	| { ok: true; prUrl: string; prNumber: number }
	| { ok: false; status: number; error: string }
> {
	const { token, repo, baseBranch, friendsPath } = getGitHubConfig();

	// 1. Fetch current friends.json from GitHub
	const fileRes = await githubRequest<{ content: string; sha: string }>(
		token,
		`/repos/${repo}/contents/${friendsPath}?ref=${encodeURIComponent(baseBranch)}`,
	);
	if (!fileRes.ok) {
		return { ok: false, status: fileRes.status, error: fileRes.error };
	}

	const decoded = Buffer.from(fileRes.data.content, "base64").toString("utf8");
	let friends: FriendEntry[];
	try {
		friends = JSON.parse(decoded) as FriendEntry[];
		if (!Array.isArray(friends))
			throw new Error("friends.json is not an array");
	} catch {
		return {
			ok: false,
			status: 500,
			error: "仓库中的 friends.json 格式异常，无法自动追加。",
		};
	}

	const targetKey = normalizeSiteUrlKey(app.siteUrl);
	if (friends.some((item) => normalizeSiteUrlKey(item.siteUrl) === targetKey)) {
		return {
			ok: false,
			status: 409,
			error: "该站点已经在友链列表中啦，请勿重复申请。",
		};
	}

	// 2. Check for existing open PR with the same site slug
	const slug = slugifyHost(app.siteUrl);
	const prsRes = await githubRequest<
		Array<{ head: { ref: string }; html_url: string }>
	>(token, `/repos/${repo}/pulls?state=open&per_page=100`);
	if (prsRes.ok) {
		const duplicatePr = prsRes.data.find((pr) =>
			pr.head.ref.startsWith(`friends/${slug}-`),
		);
		if (duplicatePr) {
			return {
				ok: false,
				status: 409,
				error: `该站点已有一个待审核的友链申请 PR：${duplicatePr.html_url}`,
			};
		}
	}

	// 3. Get base branch SHA
	const refRes = await githubRequest<{ object: { sha: string } }>(
		token,
		`/repos/${repo}/git/ref/heads/${encodeURIComponent(baseBranch)}`,
	);
	if (!refRes.ok) {
		return { ok: false, status: refRes.status, error: refRes.error };
	}

	// 4. Create branch
	const branchName = `friends/${slug}-${Date.now().toString(36)}`;
	const createRefRes = await githubRequest<{ ref: string }>(
		token,
		`/repos/${repo}/git/refs`,
		{
			method: "POST",
			body: JSON.stringify({
				ref: `refs/heads/${branchName}`,
				sha: refRes.data.object.sha,
			}),
		},
	);
	if (!createRefRes.ok) {
		return {
			ok: false,
			status: createRefRes.status,
			error: createRefRes.error,
		};
	}

	// 5. Commit updated friends.json (tab-indented to match Biome)
	const updatedFriends: FriendEntry[] = [
		...friends,
		{
			siteTitle: app.siteTitle,
			siteDesc: app.siteDesc,
			siteUrl: app.siteUrl,
			siteIcon: app.siteIcon,
		},
	];
	const nextContent = `${JSON.stringify(updatedFriends, null, "\t")}\n`;

	const updateRes = await githubRequest<{ commit: { sha: string } }>(
		token,
		`/repos/${repo}/contents/${friendsPath}`,
		{
			method: "PUT",
			body: JSON.stringify({
				message: `feat(friends): add ${sanitizeSingleLine(app.siteTitle)}`,
				content: Buffer.from(nextContent, "utf8").toString("base64"),
				sha: fileRes.data.sha,
				branch: branchName,
			}),
		},
	);
	if (!updateRes.ok) {
		return { ok: false, status: updateRes.status, error: updateRes.error };
	}

	// 6. Open pull request
	const titlePrefix = report.needsManualReview
		? "feat(friends): [待复核] 添加友链"
		: "feat(friends): 添加友链";
	const prRes = await githubRequest<{ html_url: string; number: number }>(
		token,
		`/repos/${repo}/pulls`,
		{
			method: "POST",
			body: JSON.stringify({
				title: `${titlePrefix} ${sanitizeSingleLine(app.siteTitle)}`,
				head: branchName,
				base: baseBranch,
				body: formatPrBody(app, report),
			}),
		},
	);
	if (!prRes.ok) {
		return { ok: false, status: prRes.status, error: prRes.error };
	}

	return {
		ok: true,
		prUrl: prRes.data.html_url,
		prNumber: prRes.data.number,
	};
}
