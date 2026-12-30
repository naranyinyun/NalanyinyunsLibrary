---

title: 为了不再害羞—友链交换系统的重新设计
published: 2026-12-30
tags: [web]
category: '技术'
draft: false
accent: "#000F4A"
---

## 起因

在我的印象里，站长之间互相交换友链这样的潮流大概是在 2015 年前后？具体的时间点我也记不太清楚，那时候我有一个很简单的，基于 GitHub Pages 和 Jekyll 主题 `cayman` 的一个小小的个人主页，那时候还是用的从什么Freenom申请的免费`.ml`顶级域。因为它们不提醒我续期，后来过期了又换成了`.top`，然后基于 Hugo 主题 `Hugo-theme-stack` 搭建了自己的博客。

我不太清楚其它人是怎么样的，因为我自己比较胆小，所以即使是在交换友链很流行的时候，也不敢和那些素不相识的站长们交换友链。毕竟要 GitHub PR，有的甚至需要发邮件或者在评论区留言，这对我来说可是太大的困难了，我总是不好意思去这么交换，害怕打扰了别人（或者他们看不起我的小网站！）。

因为在过去的各种部署平台能力没那么强，我一直搁置了重构它的计划，我也像那些曾经让我感到不好意思的站长们那样修改我 GitHub 里的文件然后 PR。没办法，人总是会变成自己讨厌的样子。

直到现在，我借助了 Vercel Serverless Function 重构了流程，尽量把交换友链的心理负担降到很低，直到我自己在别人网站上看见了也不会不好意思的程度。

如果你想以不会感到害羞的方式和我交换友链，可以填写这个页面的[自助表单](https://nalanyinyun.work/linkexchange/index.html)，也非常欢迎大家和我交换友链，毕竟这也是这个系统设计之初的目的。

## 技术选型与架构设计

因为网站本身就有大量依赖 Vercel 的功能，所以无服务器函数的部署平台也选在了 Vercel 的 Fluid Compute 上。考虑到自托管表单有缓解自动化请求和防刷的需求，也使用了 Vercel 的平台能力 BotID。

为了防止出现跨域问题，脚本本身选用了 TypeScript 在 Vercel 的 Nodejs 运行时中与其它 API 一起运行，不选其它语言的原因也有一部分是因为这样的 IO 密集任务使用 `webassembly` 的开销太大，而且如果需要与外部交互还是需要借用 TypeScript 的能力。

在架构设计上同样采用了事件驱动模型，提交者在网站的表单填写并进行前端基础校验后，请求进入 `/api/friends/submit`，在这里调用 `checkBotId()` 进行机器人检验，不通过则终止请求返回 403，其它进行的校验和检测如下：

- JSON 解析，失败则返回 400
- Honeypot 字段检测，如果非空则终止请求并返回 200
- 参数清洗并限制字段长度

接下来将 URL 转化为全小写和斜杆与 `friends.json` 进行去重，若匹配则返回 409.

然后，由 `assertSafePublicUrl()` 与 `safeFetch()` 进行进一步的安全校验，包括 SSRF 防护，仅允许`http`和`https`，拦截 `localhost` 等没有意义的域名，然后对获得的域名进行 DNS 查询，拦截注入 0.0.0.0/8 一类无效 IP（也包括 IPv6），最后如果填入的域名有重定向，后端会最多追踪 5 次重定向，并对每次重定向的域名都进行相同的校验。

后端每次请求只有 8s 的生命周期，如果抓取得到的响应体超过 1.5mb 则立刻截断并终止请求。

如果请求能走到这里，则依次进行如下五项检查：

1. 人机验证 / WAF 识别特征
2. 全局 Robots 策略检查
3. 反链存在性与 rel 检查
4. 隐藏链接启发式检查
5. 头像可用性检查

最终将以上所有检查结果返回前端解析并展示，由提交者确认后通过 `createFriendPullRequest()` 调用 GitHub REST API 创建带有检测报告的 PR，经由我确认后 Merge 即添加成功。

## 代码实现

由于架构设计比较复杂，这里只展示一些核心代码实现，如果你需要了解具体代码，可以下滑前往本站 GitHub 仓库查看具体代码; 如果你使用 Agent, 位于根目录的 AGENTS.md 中记录了具体实现和注意事项。

### 请求入口、参数校验

这是 `/api/friends/submit` 最开始进行的检查：

```typescript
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

	// Honeypot field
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

	// 参数清洗与长度限制
	const siteTitle = cleanText(payload.siteTitle, 60);
	const siteDesc = cleanText(payload.siteDesc, 160);
	const rawSiteUrl = cleanText(payload.siteUrl, 2048);
	const rawSiteIcon = cleanText(payload.siteIcon, 2048);

	// URL 规范化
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

	// 后续进行重复检查与申请信息构建
};
```

在完成基础校验后，后端调用 `checkFriendSite()` 进行实际检测，检测结果有软硬之分：硬错误会终止请求，而软错误会返回前端由申请者进行确认：

```typescript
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

if (report.warnings.length > 0 && !confirmWarnings) {
  return jsonResponse({
    ok: true,
    status: "needs_confirmation",
    report,
  });
}

const prResult = await createFriendPullRequest(application, report);
```

## SSRF 防护与抓取防护

为了缓解恶意请求，后端服务并不信任用户提交的 URL,请求接下来会进入 `assertSafePublicUrl()` 进行 SSRF、主机名和 DNS 相关检查。除了 `localhost` 和常见的私有地址之外，它也会过滤一些特殊用途地址：

```typescript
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

	const addresses = await lookup(hostname, {
		all: true,
		verbatim: true,
	});

	if (!addresses.length) {
		throw new Error("无法解析目标域名");
	}

	for (const addr of addresses) {
		if (isBlockedIp(addr.address)) {
			throw new Error("目标域名解析到了受限制的内网地址");
		}
	}
}
```

在后端服务中，由 `safeFetch()` 统一处理外部请求，已经对重定向行为的追踪和检测。同时请求的生命周期计时器从这里获得并开始计时，并在获得请求后回收计时器:

```typescript
const FETCH_TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 5;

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
			const nextUrl = new URL(nextLocation, current);

			if (nextUrl.protocol !== "http:" && nextUrl.protocol !== "https:") {
				throw new Error("重定向目标协议不受支持");
			}

			await response.body?.cancel().catch(() => {});
			current = nextUrl;
			continue;
		}

		return {
			response,
			finalUrl: current.toString(),
		};
	}

	throw new Error("请求失败");
}
```

为了防止 Vercel Serverless Function 额度爆炸，使用了 Web Streams API 流式读取响应体，当总体积超过限制后立刻停止读取并终止请求：

```typescript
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

	return {
		text: new TextDecoder("utf-8").decode(merged),
		truncated,
	};
}
```

### 反向链接检测与小把戏的识别

使用 `node-html-parser` 解析 HTML, 除了检查链接地址，还会检查 rel 属性，识别 nofollow、ugc 和 sponsored 等标记。

```typescript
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
```

对于隐藏容器，也会同时检查一定层级的父元素，用来识破并不是很老实的申请者们：

```typescript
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
```

### GitHub Pull Request

由于依赖 GitHub REST API,这里就不展示具体实现了，总之检测报告也会写入 PR 制作，最终的友链是否添加归落到所有者手里，由人类检查并决定。

## 设计取舍

复杂度不会消失，只会转移。

系统要面对的请求者并非只有和我一样腼腆的站长们，它包括填写错误的请求、恶意构造的请求之类无法默认信任的内容，所以流程将自动校验设计的十分复杂。但保留这种复杂的同时，我尽最大可能将其隐藏了起来，在实际测试中，请求者只需要 5s ～ 10s 便能获得初次检测报告并决定是否继续提交，隐藏这些复杂度可以保护请求者们的信心。这么说可能很夸张，但我确实是以我自己的体验出发如此设计的。

当然也有一些没有得到实际考虑的安全问题，比如 8s 的限制并不是请求的完整生命周期限制，SSRF 防护用到的 DNS 解析结果并没有实际绑定到 HTTP 连接，可能会受到攻击者精心构造的 DNS Rebinding 影响。但依托最终环节人类审核以及无服务器函数的特性和平台自动部署的缓解措施，这些问题不会实际影响服务的安全性。

在实际的观测指标中，网站整体的 API 服务表现良好。在过去 24 小时的 814 次请求中，错误率为 0%。平均 Fluid Compute CPU 使用时间为 39 ms, P95最差情况为 56 ms,平均内存使用为 211 mb, 接近 91.9% 的请求都为热启动.

如果你想知道最终生成的 PR 是什么样子，[你可以参考我的测试 PR](https://github.com/naranyinyun/NalanyinyunsLibrary/pull/167).

最后也欢迎大家来和我交换友链啦，如果你想实际体验这个流程，[填写此页面的表单](https://nalanyinyun.work/linkexchange/index.html)即可。

感谢阅读。
