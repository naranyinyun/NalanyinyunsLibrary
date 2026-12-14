import type { APIRoute } from "astro";
import { checkBotId } from "botid/server";
import { createSubscriber, sendWelcomeEmail } from "../../../lib/newsletter";

export const prerender = false;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function jsonResponse(body: Record<string, unknown>, status = 200) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

export const POST: APIRoute = async ({ request }) => {
	const verification = await checkBotId({
		advancedOptions: {
			headers: Object.fromEntries(request.headers.entries()),
		},
	});
	if (verification.isBot) {
		return jsonResponse(
			{ ok: false, error: "Access denied. Automated traffic detected." },
			403,
		);
	}

	let payload: { email?: unknown; website?: unknown };
	try {
		payload = (await request.json()) as { email?: unknown; website?: unknown };
	} catch {
		return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
	}

	// Honeypot field: silently succeed for bots without touching Resend.
	if (
		typeof payload.website === "string" &&
		payload.website.trim().length > 0
	) {
		return jsonResponse({ ok: true });
	}

	const email =
		typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
	if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
		return jsonResponse({ ok: false, error: "Invalid email address" }, 400);
	}

	try {
		const result = await createSubscriber(email);
		if (!result.ok) {
			return jsonResponse(
				{ ok: false, error: result.error },
				result.status >= 400 && result.status < 500 ? 400 : 502,
			);
		}

		// Welcome email is best-effort so a transient failure never fails the subscription.
		await sendWelcomeEmail(email).catch((err) => {
			console.error("Failed to send welcome email:", err);
		});

		return jsonResponse({ ok: true });
	} catch (err) {
		console.error("Newsletter subscribe error:", err);
		return jsonResponse({ ok: false, error: "Internal server error" }, 500);
	}
};
