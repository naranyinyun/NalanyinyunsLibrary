const RESEND_API_BASE = "https://api.resend.com";
const DEFAULT_SEGMENT_ID = "76654bf7-fd97-45e9-81a6-e38cda6391fc";
const DEFAULT_FROM = "Nalanyinyun <nalanyinyun@nalanyinyun.work>";

function getEnv(name: string): string | undefined {
	return (
		(import.meta.env[name] as string | undefined) ?? process.env[name]
	)?.trim();
}

export function getResendConfig() {
	const apiKey = getEnv("RESEND_API_KEY");
	if (!apiKey) {
		throw new Error("RESEND_API_KEY is not configured");
	}
	return {
		apiKey,
		segmentId: getEnv("RESEND_SEGMENT_ID") || DEFAULT_SEGMENT_ID,
		from: getEnv("RESEND_FROM") || DEFAULT_FROM,
	};
}

export function getNewsletterSecret(): string | undefined {
	return getEnv("NEWSLETTER_SECRET");
}

export function escapeHtml(input: string): string {
	return input
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

async function resendRequest<T>(
	apiKey: string,
	path: string,
	init?: RequestInit,
): Promise<
	{ ok: true; data: T } | { ok: false; status: number; error: string }
> {
	const response = await fetch(`${RESEND_API_BASE}${path}`, {
		...init,
		headers: {
			Authorization: `Bearer ${apiKey}`,
			"Content-Type": "application/json",
			...init?.headers,
		},
	});

	if (!response.ok) {
		const errorText = await response.text().catch(() => response.statusText);
		return {
			ok: false,
			status: response.status,
			error: errorText || `Resend API error (${response.status})`,
		};
	}

	const data = (await response.json()) as T;
	return { ok: true, data };
}

export async function createSubscriber(email: string) {
	const { apiKey, segmentId } = getResendConfig();
	return resendRequest<{ id: string }>(apiKey, "/contacts", {
		method: "POST",
		body: JSON.stringify({
			email,
			unsubscribed: false,
			segments: [{ id: segmentId }],
		}),
	});
}

export async function sendWelcomeEmail(email: string) {
	const { apiKey, from } = getResendConfig();
	const html = `<!doctype html>
<html lang="zh-CN">
  <body style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#222;font-size:14px;line-height:1.7;">
    <div style="max-width:600px;margin:0 auto;">
      <p style="margin:0 0 16px;">欢迎订阅 <strong>Nalanyinyun's Library</strong>！</p>
      <p style="margin:0 0 16px;">每当图书馆有新文章发布时，你都会在第一时间收到邮件通知。</p>
      <p style="margin:0 0 24px;"><a href="https://nalanyinyun.work/" style="color:#333;">前往图书馆首页</a></p>
      <p style="margin:0;color:#666;font-size:12px;">如果这不是你的操作，直接忽略本邮件即可。</p>
    </div>
  </body>
</html>`;

	return resendRequest<{ id: string }>(apiKey, "/emails", {
		method: "POST",
		body: JSON.stringify({
			from,
			to: [email],
			subject: "欢迎订阅 Nalanyinyun's Library",
			html,
		}),
	});
}

export interface ResendBroadcast {
	id: string;
	name?: string | null;
	subject?: string | null;
	status?: string | null;
}

export async function listBroadcasts() {
	const { apiKey } = getResendConfig();
	return resendRequest<{ data: ResendBroadcast[] }>(apiKey, "/broadcasts", {
		method: "GET",
	});
}

export async function createAndSendBroadcast(params: {
	name: string;
	subject: string;
	html: string;
}) {
	const { apiKey, segmentId, from } = getResendConfig();
	return resendRequest<{ id: string }>(apiKey, "/broadcasts", {
		method: "POST",
		body: JSON.stringify({
			segment_id: segmentId,
			from,
			name: params.name,
			subject: params.subject,
			html: params.html,
			send: true,
		}),
	});
}

export function renderPostBroadcastHtml(post: {
	title: string;
	published: string;
	description: string;
	url: string;
}): string {
	const safeTitle = escapeHtml(post.title || "Untitled");
	const safeDate = escapeHtml(post.published || "Unknown date");
	const safeDesc = escapeHtml(post.description || "暂无摘要。").replaceAll(
		"\n",
		"<br>",
	);
	const safeUrl =
		post.url.startsWith("https://") || post.url.startsWith("http://")
			? escapeHtml(post.url)
			: "https://nalanyinyun.work/";

	return `<!doctype html>
<html lang="zh-CN">
  <body style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#222;font-size:14px;line-height:1.7;">
    <div style="max-width:600px;margin:0 auto;">
      <p style="margin:0 0 20px;">Nalanyinyun's Library 已更新，以下是摘要：</p>
      <p style="margin:0 0 8px;"><strong>标题：</strong>${safeTitle}</p>
      <p style="margin:0 0 16px;color:#666;"><strong>日期：</strong>${safeDate}</p>
      <hr style="height:0;border:0;border-top:1px solid #ddd;margin:0 0 16px;">
      <div style="margin:0 0 16px;white-space:normal;overflow-wrap:anywhere;">${safeDesc}</div>
      <p style="margin:0 0 24px;"><a href="${safeUrl}" style="color:#333;">点击此处阅读全文</a></p>
      <p style="margin:0;color:#666;font-size:12px;">退订见：
        <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#555;">点击此处退订</a>
      </p>
    </div>
  </body>
</html>`;
}
