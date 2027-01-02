import { timingSafeEqual } from "node:crypto";
import { DEFAULT_LOCALE } from "@i18n/translation";
import { getSortedPosts } from "@utils/content-utils";
import { formatDateToYYYYMMDD } from "@utils/date-utils";
import { getPostUrlBySlug } from "@utils/url-utils";
import type { APIRoute } from "astro";
import {
	createAndSendBroadcast,
	getNewsletterSecret,
	listBroadcasts,
	renderPostBroadcastHtml,
} from "../../../lib/newsletter";

export const prerender = false;

function jsonResponse(body: Record<string, unknown>, status = 200) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function isAuthorized(authHeader: string | null, secret: string): boolean {
	if (!authHeader?.startsWith("Bearer ")) return false;
	const token = authHeader.slice("Bearer ".length).trim();
	const tokenBuf = Buffer.from(token);
	const secretBuf = Buffer.from(secret);
	if (tokenBuf.length !== secretBuf.length) return false;
	return timingSafeEqual(tokenBuf, secretBuf);
}

async function hasNoUpdateFlag(requestUrl: string): Promise<boolean> {
	try {
		const noUpdateUrl = new URL("/.noupdate", requestUrl);
		const res = await fetch(noUpdateUrl, { method: "HEAD" });
		return res.status === 200;
	} catch {
		return false;
	}
}

export const POST: APIRoute = async ({ request, site }) => {
	const secret = getNewsletterSecret();
	if (!secret) {
		return jsonResponse(
			{ ok: false, error: "NEWSLETTER_SECRET is not configured" },
			500,
		);
	}

	if (!isAuthorized(request.headers.get("authorization"), secret)) {
		return jsonResponse({ ok: false, error: "Unauthorized" }, 401);
	}

	if (await hasNoUpdateFlag(request.url)) {
		console.log("[newsletter] Skipped: noupdate_flag_present");
		return jsonResponse({
			ok: true,
			skipped: true,
			reason: "noupdate_flag_present",
		});
	}

	const posts = await getSortedPosts(DEFAULT_LOCALE);
	const latest = posts[0];
	if (!latest) {
		console.log("[newsletter] Skipped: no_posts");
		return jsonResponse({ ok: true, skipped: true, reason: "no_posts" });
	}

	if (latest.data.newsletter === false) {
		console.log(
			`[newsletter] Skipped: disabled_in_frontmatter (${latest.slug})`,
		);
		return jsonResponse({
			ok: true,
			skipped: true,
			reason: "disabled_in_frontmatter",
			slug: latest.slug,
		});
	}

	const broadcastName = `post:${latest.slug}`;
	const subject = `Nalanyinyun's Library: ${latest.data.title}`;

	try {
		const existing = await listBroadcasts();
		if (!existing.ok) {
			console.error(
				`[newsletter] Failed to list broadcasts (${latest.slug}):`,
				existing.error,
			);
			return jsonResponse(
				{ ok: false, error: "Failed to verify broadcast deduplication state" },
				502,
			);
		}
		const alreadySent = existing.data.data.some(
			(item) => item.name === broadcastName || item.subject === subject,
		);
		if (alreadySent) {
			console.log(`[newsletter] Skipped: already_sent (${latest.slug})`);
			return jsonResponse({
				ok: true,
				skipped: true,
				reason: "already_sent",
				slug: latest.slug,
			});
		}

		const baseSite = site?.toString() ?? "https://nalanyinyun.work/";
		const postPath = getPostUrlBySlug(latest.slug, DEFAULT_LOCALE);
		const postUrl = new URL(postPath, baseSite).toString();
		const published = formatDateToYYYYMMDD(latest.data.published);

		const html = renderPostBroadcastHtml({
			title: latest.data.title,
			published,
			description: latest.data.description || "",
			url: postUrl,
		});

		const sent = await createAndSendBroadcast({
			name: broadcastName,
			subject,
			html,
		});

		if (!sent.ok) {
			console.error(
				`[newsletter] Failed to send (${latest.slug}):`,
				sent.error,
			);
			return jsonResponse({ ok: false, error: sent.error }, 502);
		}

		console.log(
			`[newsletter] Sent broadcast ${sent.data.id} for ${latest.slug}`,
		);
		return jsonResponse({
			ok: true,
			sent: true,
			id: sent.data.id,
			slug: latest.slug,
		});
	} catch (err) {
		console.error("Newsletter publish error:", err);
		return jsonResponse({ ok: false, error: "Internal server error" }, 500);
	}
};
