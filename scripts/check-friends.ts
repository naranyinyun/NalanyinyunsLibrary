import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { checkFriendSite, type FriendEntry } from "../src/lib/friends";

const ISSUE_TITLE = "友链定期巡检报告";
const FRIENDS_FILE = path.resolve(process.cwd(), "src/_data/friends.json");

interface CheckItemResult {
	entry: FriendEntry;
	ok: boolean;
	issues: string[];
	pageStatus: number | null;
	backlinkFound: boolean;
	hasNofollow: boolean;
	botChallengeDetected: boolean;
	iconOk: boolean;
}

async function runChecks(): Promise<CheckItemResult[]> {
	const raw = readFileSync(FRIENDS_FILE, "utf8");
	const friends = JSON.parse(raw) as FriendEntry[];
	const results: CheckItemResult[] = [];

	for (const entry of friends) {
		const report = await checkFriendSite({
			siteUrl: entry.siteUrl,
			backlinkPageUrl: entry.siteUrl,
			siteIcon: entry.siteIcon,
		});
		const issues = [...report.errors, ...report.warnings];
		results.push({
			entry,
			ok: issues.length === 0,
			issues,
			pageStatus: report.pageStatus,
			backlinkFound: report.backlinkFound,
			hasNofollow: report.hasNofollow,
			botChallengeDetected: report.botChallengeDetected,
			iconOk: report.iconOk,
		});
	}

	return results;
}

function buildMarkdownReport(results: CheckItemResult[]): string {
	const unhealthy = results.filter((r) => !r.ok);
	const lines: string[] = [
		`## 友链巡检汇总 (${new Date().toISOString()})`,
		"",
		`共检查 **${results.length}** 个友链，其中 **${results.length - unhealthy.length}** 个正常，**${unhealthy.length}** 个需要关注。`,
		"",
		"| 站点 | 状态码 | 反链 | nofollow | 人机验证 | 头像 | 结果 |",
		"| --- | --- | --- | --- | --- | --- | --- |",
	];

	for (const item of results) {
		lines.push(
			`| [${item.entry.siteTitle}](${item.entry.siteUrl}) | \`${item.pageStatus ?? "N/A"}\` | ${item.backlinkFound ? "有" : "未找到"} | ${item.hasNofollow ? "有" : "无"} | ${item.botChallengeDetected ? "疑似拦截" : "否"} | ${item.iconOk ? "正常" : "异常"} | ${item.ok ? "正常" : "需关注"} |`,
		);
	}

	if (unhealthy.length > 0) {
		lines.push("", "### 异常详情");
		for (const item of unhealthy) {
			lines.push("", `#### ${item.entry.siteTitle} (${item.entry.siteUrl})`);
			for (const issue of item.issues) {
				lines.push(`- ${issue}`);
			}
		}
		lines.push(
			"",
			"> 注意：巡检脚本不会自动删除友链。若为站点临时波动、SPA 或人机验证拦截，请人工复核。",
		);
	}

	return lines.join("\n");
}

async function syncGitHubIssue(
	results: CheckItemResult[],
	markdown: string,
): Promise<void> {
	const token = process.env.GITHUB_TOKEN;
	const repo = process.env.GITHUB_REPOSITORY;
	if (!token || !repo) return;

	const headers = {
		Authorization: `Bearer ${token}`,
		Accept: "application/vnd.github+json",
		"X-GitHub-Api-Version": "2022-11-28",
		"Content-Type": "application/json",
	};

	const listRes = await fetch(
		`https://api.github.com/repos/${repo}/issues?state=open&per_page=100`,
		{ headers },
	);
	if (!listRes.ok) {
		console.error(`Failed to list GitHub issues: ${listRes.status}`);
		return;
	}
	const openIssues = (await listRes.json()) as Array<{
		number: number;
		title: string;
		pull_request?: unknown;
	}>;
	const existing = openIssues.find(
		(issue) => !issue.pull_request && issue.title === ISSUE_TITLE,
	);

	const hasIssues = results.some((r) => !r.ok);

	if (hasIssues) {
		if (existing) {
			await fetch(
				`https://api.github.com/repos/${repo}/issues/${existing.number}`,
				{
					method: "PATCH",
					headers,
					body: JSON.stringify({ body: markdown }),
				},
			);
			console.log(`Updated existing issue #${existing.number}`);
		} else {
			const createRes = await fetch(
				`https://api.github.com/repos/${repo}/issues`,
				{
					method: "POST",
					headers,
					body: JSON.stringify({ title: ISSUE_TITLE, body: markdown }),
				},
			);
			if (createRes.ok) {
				const created = (await createRes.json()) as { number: number };
				console.log(`Created issue #${created.number}`);
			} else {
				console.error(`Failed to create issue: ${createRes.status}`);
			}
		}
	} else if (existing) {
		await fetch(
			`https://api.github.com/repos/${repo}/issues/${existing.number}/comments`,
			{
				method: "POST",
				headers,
				body: JSON.stringify({ body: "本周巡检所有友链均恢复正常，已自动关闭。" }),
			},
		);
		await fetch(
			`https://api.github.com/repos/${repo}/issues/${existing.number}`,
			{
				method: "PATCH",
				headers,
				body: JSON.stringify({ state: "closed" }),
			},
		);
		console.log(`Closed resolved issue #${existing.number}`);
	}
}

async function main() {
	const results = await runChecks();
	const markdown = buildMarkdownReport(results);
	console.log(markdown);

	if (process.env.GITHUB_STEP_SUMMARY) {
		appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
	}

	await syncGitHubIssue(results, markdown);
}

main().catch((err) => {
	console.error("Friend health check failed:", err);
	process.exit(1);
});
