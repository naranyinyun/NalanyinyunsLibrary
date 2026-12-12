import type { APIRoute } from "astro";

export const prerender = false;

const UMAMI_SEND_URL = "https://api-gateway.umami.is/api/send";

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
