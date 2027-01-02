import type { APIRoute } from "astro";

export const prerender = false;

const UMAMI_SEND_URL = "https://quill.nalanyinyun.work/api/send";
const MAX_BODY_BYTES = 16 * 1024;
const UPSTREAM_TIMEOUT_MS = 8000;
const ALLOWED_ORIGINS = new Set([
	"https://nalanyinyun.work",
	"https://www.nalanyinyun.work",
]);

function getClientIp(headers: Headers): string | null {
	const vercelForwarded = headers
		.get("x-vercel-forwarded-for")
		?.split(",")[0]
		?.trim();
	if (vercelForwarded) return vercelForwarded;

	const direct = headers.get("x-real-ip")?.trim();
	if (direct) return direct;

	const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
	return forwarded || null;
}

export const POST: APIRoute = async ({ request }) => {
	const origin = request.headers.get("origin");
	if (origin) {
		const requestOrigin = new URL(request.url).origin;
		if (!ALLOWED_ORIGINS.has(origin) && origin !== requestOrigin) {
			return new Response(JSON.stringify({ error: "Forbidden origin" }), {
				status: 403,
				headers: {
					"content-type": "application/json",
					"cache-control": "no-store",
				},
			});
		}
	}

	const contentLength = Number.parseInt(
		request.headers.get("content-length") ?? "",
		10,
	);
	if (!Number.isNaN(contentLength) && contentLength > MAX_BODY_BYTES) {
		return new Response(JSON.stringify({ error: "Payload too large" }), {
			status: 413,
			headers: {
				"content-type": "application/json",
				"cache-control": "no-store",
			},
		});
	}

	const body = await request.text();
	if (Buffer.byteLength(body, "utf8") > MAX_BODY_BYTES) {
		return new Response(JSON.stringify({ error: "Payload too large" }), {
			status: 413,
			headers: {
				"content-type": "application/json",
				"cache-control": "no-store",
			},
		});
	}

	try {
		JSON.parse(body);
	} catch {
		return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
			status: 400,
			headers: {
				"content-type": "application/json",
				"cache-control": "no-store",
			},
		});
	}

	const headers = new Headers();
	const forwardHeaders = ["user-agent", "accept-language", "x-umami-cache"];
	for (const name of forwardHeaders) {
		const value = request.headers.get(name);
		if (value) {
			headers.set(name, value);
		}
	}
	const clientIp = getClientIp(request.headers);
	if (clientIp) {
		headers.set("x-client-ip", clientIp);
		headers.set("x-forwarded-for", clientIp);
	}
	headers.set("content-type", "application/json");

	let response: Response;
	try {
		response = await fetch(UMAMI_SEND_URL, {
			method: "POST",
			headers,
			body,
			signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
		});
	} catch (err) {
		console.error("Umami proxy error:", err);
		return new Response(JSON.stringify({ error: "Upstream unavailable" }), {
			status: 502,
			headers: {
				"content-type": "application/json",
				"cache-control": "no-store",
			},
		});
	}

	const responseHeaders = new Headers();
	const contentType = response.headers.get("content-type");
	if (contentType) {
		responseHeaders.set("content-type", contentType);
	}
	responseHeaders.set("cache-control", "no-store");

	return new Response(await response.text(), {
		status: response.status,
		headers: responseHeaders,
	});
};
