import type { APIRoute } from "astro";

export const prerender = false;

const UMAMI_SEND_URL = "https://quill.nalanyinyun.work/api/send";

function getClientIp(headers: Headers): string | null {
	const direct = headers.get("x-real-ip")?.trim();
	if (direct) return direct;

	const vercelForwarded = headers
		.get("x-vercel-forwarded-for")
		?.split(",")[0]
		?.trim();
	if (vercelForwarded) return vercelForwarded;

	const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
	return forwarded || null;
}

export const POST: APIRoute = async ({ request }) => {
	const body = await request.text();
	const headers = new Headers();

	const forwardHeaders = [
		"content-type",
		"user-agent",
		"accept-language",
		"x-forwarded-for",
		"x-real-ip",
		"x-umami-cache",
	];
	for (const name of forwardHeaders) {
		const value = request.headers.get(name);
		if (value) {
			headers.set(name, value);
		}
	}
	const clientIp = getClientIp(request.headers);
	if (clientIp) {
		headers.set("x-client-ip", clientIp);
	}
	if (!headers.has("content-type")) {
		headers.set("content-type", "application/json");
	}

	const response = await fetch(UMAMI_SEND_URL, {
		method: "POST",
		headers,
		body,
	});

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
