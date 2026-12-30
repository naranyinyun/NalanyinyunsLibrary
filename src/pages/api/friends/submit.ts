import type { APIRoute } from "astro";
import { checkBotId } from "botid/server";
import friendsItems from "../../../_data/friends.json";
import {
	checkFriendSite,
	createFriendPullRequest,
	type FriendApplicationInput,
	normalizeSiteUrlKey,
	normalizeUrl,
} from "../../../lib/friends";

export const prerender = false;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function jsonResponse(body: Record<string, unknown>, status = 200) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function cleanText(value: unknown, maxLen: number): string {
	if (typeof value !== "string") return "";
	return value.trim().slice(0, maxLen);
}

export const POST: APIRoute = async ({ request }) => {
	const verification = await checkBotId({
		advancedOptions: {
			headers: Object.fromEntries(request.headers.entries()),
		},
	});
	if (verification.isBot) {
		return jsonResponse(
			{
				ok: false,
				stage: "bot",
				error: "Access denied. Automated traffic detected.",
			},
			403,
		);
	}

	let payload: Record<string, unknown>;
	try {
		payload = (await request.json()) as Record<string, unknown>;
	} catch {
		return jsonResponse(
			{ ok: false, stage: "validation", error: "请求体不是有效的 JSON。" },
			400,
		);
	}

	// Honeypot field: silently succeed without fetching external URLs or calling GitHub.
	if (
		typeof payload.website === "string" &&
		payload.website.trim().length > 0
	) {
		return jsonResponse({
			ok: true,
			status: "pr_created",
			prUrl: "",
			prNumber: 0,
		});
	}

	const siteTitle = cleanText(payload.siteTitle, 60);
	const siteDesc = cleanText(payload.siteDesc, 160);
	const rawSiteUrl = cleanText(payload.siteUrl, 2048);
	const rawSiteIcon = cleanText(payload.siteIcon, 2048);
	const rawBacklinkPageUrl =
		cleanText(payload.backlinkPageUrl, 2048) || rawSiteUrl;
	const contactEmail = cleanText(payload.contactEmail, 254).toLowerCase();
	const confirmWarnings = payload.confirmWarnings === true;

	if (!siteTitle) {
		return jsonResponse(
			{ ok: false, stage: "validation", error: "请填写网站名称。" },
			400,
		);
	}
	if (!siteDesc) {
		return jsonResponse(
			{ ok: false, stage: "validation", error: "请填写网站简介。" },
			400,
		);
	}

	const parsedSiteUrl = normalizeUrl(rawSiteUrl);
	if (!parsedSiteUrl) {
		return jsonResponse(
			{
				ok: false,
				stage: "validation",
				error: "网站链接格式无效，请包含 http:// 或 https://。",
			},
			400,
		);
	}

	const parsedSiteIcon = normalizeUrl(rawSiteIcon);
	if (!parsedSiteIcon) {
		return jsonResponse(
			{
				ok: false,
				stage: "validation",
				error: "头像链接格式无效，请包含 http:// 或 https://。",
			},
			400,
		);
	}

	const parsedBacklinkUrl = normalizeUrl(rawBacklinkPageUrl);
	if (!parsedBacklinkUrl) {
		return jsonResponse(
			{
				ok: false,
				stage: "validation",
				error: "反链页面链接格式无效，请包含 http:// 或 https://。",
			},
			400,
		);
	}

	if (contactEmail && !EMAIL_REGEX.test(contactEmail)) {
		return jsonResponse(
			{ ok: false, stage: "validation", error: "联系邮箱格式无效。" },
			400,
		);
	}

	// Quick local duplicate check before fetching external pages.
	const targetKey = normalizeSiteUrlKey(parsedSiteUrl.toString());
	if (
		friendsItems.some((item) => {
			try {
				return normalizeSiteUrlKey(item.siteUrl) === targetKey;
			} catch {
				return false;
			}
		})
	) {
		return jsonResponse(
			{
				ok: false,
				stage: "duplicate",
				error: "该站点已经在友链列表中啦，请勿重复申请。",
			},
			409,
		);
	}

	const application: FriendApplicationInput = {
		siteTitle,
		siteDesc,
		siteUrl: parsedSiteUrl.toString(),
		siteIcon: parsedSiteIcon.toString(),
		backlinkPageUrl: parsedBacklinkUrl.toString(),
		contactEmail: contactEmail || undefined,
	};

	try {
		const report = await checkFriendSite({
			siteUrl: application.siteUrl,
			backlinkPageUrl: application.backlinkPageUrl,
			siteIcon: application.siteIcon,
		});

		if (report.errors.length > 0) {
			return jsonResponse(
				{
					ok: false,
					stage: "validation",
					error: report.errors[0],
					report,
				},
				400,
			);
		}

		// Prompt user first when nofollow, bot challenge, missing backlink, or icon warning is detected.
		if (report.warnings.length > 0 && !confirmWarnings) {
			return jsonResponse({
				ok: true,
				status: "needs_confirmation",
				report,
			});
		}

		const prResult = await createFriendPullRequest(application, report);
		if (!prResult.ok) {
			return jsonResponse(
				{
					ok: false,
					stage: prResult.status === 409 ? "duplicate" : "github",
					error: prResult.error,
					report,
				},
				prResult.status === 409 ? 409 : 502,
			);
		}

		return jsonResponse({
			ok: true,
			status: "pr_created",
			prUrl: prResult.prUrl,
			prNumber: prResult.prNumber,
			report,
		});
	} catch (err) {
		console.error("Friend application submit error:", err);
		return jsonResponse(
			{
				ok: false,
				stage: "server",
				error: "服务器处理申请时出错，请稍后再试。",
			},
			500,
		);
	}
};
