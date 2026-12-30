<script lang="ts">
import Icon from "@iconify/svelte";
import { slide } from "svelte/transition";

interface Props {
	locale?: "zh" | "en" | "ja";
}

interface CheckReport {
	pageStatus: number | null;
	backlinkFound: boolean;
	hasNofollow: boolean;
	hasHiddenStyle: boolean;
	botChallengeDetected: boolean;
	iconOk: boolean;
	warnings: string[];
}

let { locale = "zh" }: Props = $props();

const copy = $derived(
	locale === "ja"
		? {
				ctaTitle: "相互リンクしませんか",
				ctaDesc:
					"サイト情報を送ってくれれば、リンクを確認して自動で PR を作ります。",
				toggleOpen: "フォームを開く",
				toggleClose: "閉じる",
				siteTitle: "サイト名",
				siteTitlePlaceholder: "どんな名前ですか？",
				siteDesc: "サイト紹介",
				siteDescPlaceholder: "ひとことで紹介してください",
				siteUrl: "サイト URL",
				siteUrlPlaceholder: "https://example.com/",
				siteIcon: "アイコン URL",
				siteIconPlaceholder: "https://example.com/avatar.png",
				backlinkPageUrl: "当サイトへのリンクがあるページ",
				backlinkPageUrlPlaceholder: "空欄ならトップページを見に行きます",
				contactEmail: "連絡用メール（任意）",
				contactEmailPlaceholder: "PR 内でのみ見え、公開はされません",
				submit: "確認して送信",
				submitting: "少し見てみますね...",
				confirmTitle: "先にいくつか確認させてください",
				confirmDesc:
					"フロントエンド描画やボット対策で見つけられなかっただけなら大丈夫です。そのまま送ってくれれば、あとで自分の目で確認します。",
				confirmProceed: "大丈夫、このまま送る",
				confirmBack: "少し直す",
				successTitle: "申請が届きました",
				successDesc: "PR を見てマージしたら、このページに並ぶようになります。",
				viewPr: "PR を見てみる",
				reset: "もうひとつ送る",
				invalidUrl: "URL には http:// か https:// を付けてくださいね。",
				required: "必須の項目がまだ空いていますよ。",
				networkError:
					"うまく送れませんでした。少し待ってから試してみてください。",
				labelBacklink: "当サイトへのリンク",
				labelNofollow: "nofollow",
				labelChallenge: "ボット対策",
				labelHidden: "非表示スタイル",
				labelIcon: "アイコン",
				statusPass: "問題なし",
				statusWarn: "要確認",
			}
		: locale === "en"
			? {
					ctaTitle: "Let's exchange links",
					ctaDesc:
						"Share your site details here. I will check the backlink and open a PR for you automatically.",
					toggleOpen: "Open form",
					toggleClose: "Collapse",
					siteTitle: "Site name",
					siteTitlePlaceholder: "What is your site called?",
					siteDesc: "Short bio",
					siteDescPlaceholder: "Describe it in a sentence",
					siteUrl: "Site URL",
					siteUrlPlaceholder: "https://example.com/",
					siteIcon: "Avatar URL",
					siteIconPlaceholder: "https://example.com/avatar.png",
					backlinkPageUrl: "Page linking to us",
					backlinkPageUrlPlaceholder: "Leave blank to check your homepage",
					contactEmail: "Contact email (optional)",
					contactEmailPlaceholder: "Only visible in the PR, never published",
					submit: "Check and submit",
					submitting: "Taking a quick look...",
					confirmTitle: "A few small things to double check",
					confirmDesc:
						"If your page is client-rendered or behind bot protection, no worries. You can still go ahead and I will take a look myself.",
					confirmProceed: "Go ahead and submit",
					confirmBack: "Let me edit",
					successTitle: "Your request is in",
					successDesc:
						"Once I review and merge the PR, your site will show up above.",
					viewPr: "View this PR",
					reset: "Submit another",
					invalidUrl: "Remember to start links with http:// or https://.",
					required: "Some required fields are still empty.",
					networkError:
						"Could not send that just now. Please try again in a bit.",
					labelBacklink: "Backlink",
					labelNofollow: "nofollow",
					labelChallenge: "Bot check",
					labelHidden: "Hidden style",
					labelIcon: "Avatar",
					statusPass: "Looks good",
					statusWarn: "Check needed",
				}
			: {
					ctaTitle: "来交换友链吧",
					ctaDesc: "填一下你的站点信息，确认互相挂好链接就能自动提 PR 啦。",
					toggleOpen: "展开表单",
					toggleClose: "收起",
					siteTitle: "网站名称",
					siteTitlePlaceholder: "你的小站叫什么？",
					siteDesc: "网站简介",
					siteDescPlaceholder: "一句话介绍一下吧",
					siteUrl: "网站链接",
					siteUrlPlaceholder: "https://example.com/",
					siteIcon: "头像链接",
					siteIconPlaceholder: "https://example.com/avatar.png",
					backlinkPageUrl: "挂有本站链接的页面",
					backlinkPageUrlPlaceholder: "留空就默认查首页",
					contactEmail: "联系邮箱（选填）",
					contactEmailPlaceholder: "仅在 PR 里可见，不会公开展示",
					submit: "检查并提交",
					submitting: "正在帮你看一眼...",
					confirmTitle: "有几个小地方想先跟你确认一下",
					confirmDesc:
						"如果是前端渲染或者开了人机验证没扫到，没关系，点下面继续提交就行，我会亲自看一遍的。",
					confirmProceed: "没关系，继续提交",
					confirmBack: "我再改改",
					successTitle: "申请已经递上去啦",
					successDesc: "我看到 PR 合并之后，你的小站就会出现在上面。",
					viewPr: "看看这个 PR",
					reset: "再填一个",
					invalidUrl: "链接记得带上 http:// 或 https:// 呀。",
					required: "还有必填的地方没写完哦。",
					networkError: "刚刚没发出去，稍后再试试吧。",
					labelBacklink: "反链",
					labelNofollow: "nofollow",
					labelChallenge: "人机验证",
					labelHidden: "隐藏样式",
					labelIcon: "头像",
					statusPass: "没问题",
					statusWarn: "需留意",
				},
);

let expanded = $state(false);
let siteTitle = $state("");
let siteDesc = $state("");
let siteUrl = $state("");
let siteIcon = $state("");
let backlinkPageUrl = $state("");
let contactEmail = $state("");
let website = $state("");

let status = $state<
	"idle" | "submitting" | "needs_confirmation" | "success" | "error"
>("idle");
let errorMessage = $state("");
let report = $state<CheckReport | null>(null);
let prUrl = $state("");
let prNumber = $state(0);

const checkItems = $derived(
	report
		? [
				{ label: copy.labelBacklink, ok: report.backlinkFound },
				{ label: copy.labelNofollow, ok: !report.hasNofollow },
				{ label: copy.labelChallenge, ok: !report.botChallengeDetected },
				{ label: copy.labelHidden, ok: !report.hasHiddenStyle },
				{ label: copy.labelIcon, ok: report.iconOk },
			]
		: [],
);

function isValidHttpUrl(value: string): boolean {
	try {
		const parsed = new URL(value.trim());
		return parsed.protocol === "http:" || parsed.protocol === "https:";
	} catch {
		return false;
	}
}

async function submitApplication(confirmWarnings: boolean) {
	errorMessage = "";
	if (
		!siteTitle.trim() ||
		!siteDesc.trim() ||
		!siteUrl.trim() ||
		!siteIcon.trim()
	) {
		status = "error";
		errorMessage = copy.required;
		return;
	}
	if (!isValidHttpUrl(siteUrl) || !isValidHttpUrl(siteIcon)) {
		status = "error";
		errorMessage = copy.invalidUrl;
		return;
	}
	if (backlinkPageUrl.trim() && !isValidHttpUrl(backlinkPageUrl)) {
		status = "error";
		errorMessage = copy.invalidUrl;
		return;
	}

	status = "submitting";
	try {
		const response = await fetch("/api/friends/submit/", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				siteTitle: siteTitle.trim(),
				siteDesc: siteDesc.trim(),
				siteUrl: siteUrl.trim(),
				siteIcon: siteIcon.trim(),
				backlinkPageUrl: backlinkPageUrl.trim() || siteUrl.trim(),
				contactEmail: contactEmail.trim(),
				confirmWarnings,
				website,
			}),
		});

		const data = (await response.json()) as {
			ok?: boolean;
			status?: string;
			error?: string;
			prUrl?: string;
			prNumber?: number;
			report?: CheckReport;
		};

		if (data.report) {
			report = data.report;
		}

		if (!response.ok || !data.ok) {
			status = "error";
			errorMessage = data.error || copy.networkError;
			return;
		}

		if (data.status === "needs_confirmation") {
			status = "needs_confirmation";
			return;
		}

		prUrl = data.prUrl ?? "";
		prNumber = data.prNumber ?? 0;
		status = "success";
	} catch {
		status = "error";
		errorMessage = copy.networkError;
	}
}

function handleFormSubmit(event: SubmitEvent) {
	event.preventDefault();
	void submitApplication(false);
}

function resetForm() {
	siteTitle = "";
	siteDesc = "";
	siteUrl = "";
	siteIcon = "";
	backlinkPageUrl = "";
	contactEmail = "";
	website = "";
	report = null;
	prUrl = "";
	prNumber = 0;
	errorMessage = "";
	status = "idle";
}
</script>

<section class="mt-8 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-black/[0.012] dark:bg-white/[0.02] overflow-hidden transition-colors">
	<button
		type="button"
		class="w-full flex items-center justify-between gap-4 px-5 py-4 sm:px-6 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--btn-plain-bg-hover)_45%,transparent)] cursor-pointer"
		aria-expanded={expanded}
		onclick={() => (expanded = !expanded)}
	>
		<div class="flex items-center gap-3.5 min-w-0">
			<div
				aria-hidden="true"
				class="friend-badge-icon shrink-0 flex h-10 w-10 items-center justify-center rounded-xl text-[var(--primary)]"
			>
				<Icon icon="material-symbols:add-link-rounded" class="text-[1.3rem]" />
			</div>
			<div class="min-w-0">
				<h2 class="m-0 font-serif text-[1.05rem] font-bold text-90 leading-snug">
					{copy.ctaTitle}
				</h2>
				<p class="m-0 mt-0.5 text-xs sm:text-[0.82rem] text-50 leading-relaxed">
					{copy.ctaDesc}
				</p>
			</div>
		</div>
		<span
			class="shrink-0 inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--primary)_10%,transparent)] hover:bg-[color-mix(in_srgb,var(--primary)_16%,transparent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--primary)] transition-colors"
		>
			<span>{expanded ? copy.toggleClose : copy.toggleOpen}</span>
			<Icon
				icon="material-symbols:keyboard-arrow-down-rounded"
				class="text-base transition-transform duration-200 {expanded ? 'rotate-180' : ''}"
			/>
		</span>
	</button>

	{#if expanded}
		<div
			transition:slide={{ duration: 220 }}
			class="border-t border-black/[0.06] dark:border-white/[0.07] px-5 py-5 sm:px-6 sm:py-6"
		>
			{#if status === "success"}
				<div class="flex flex-col items-center text-center py-3">
					<div
						class="friend-badge-icon w-12 h-12 rounded-2xl flex items-center justify-center mb-3.5 text-[var(--primary)]"
					>
						<Icon icon="material-symbols:check-circle-outline-rounded" class="text-[1.7rem]" />
					</div>
					<h3 class="m-0 font-serif text-lg font-bold text-90">
						{copy.successTitle}
					</h3>
					<p class="m-0 mt-1.5 text-sm text-50 leading-relaxed max-w-md">
						{copy.successDesc}
					</p>
					<div class="mt-5 flex flex-wrap items-center justify-center gap-2.5">
						{#if prUrl}
							<a
								href={prUrl}
								target="_blank"
								rel="noopener noreferrer"
								class="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 active:scale-[0.98]"
							>
								<span>{copy.viewPr}{prNumber ? ` #${prNumber}` : ""}</span>
								<Icon icon="material-symbols:arrow-outward-rounded" class="text-base" />
							</a>
						{/if}
						<button
							type="button"
							onclick={resetForm}
							class="rounded-full bg-[color-mix(in_srgb,var(--primary)_8%,transparent)] hover:bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] px-4 py-2 text-sm font-medium text-[var(--primary)] transition-colors cursor-pointer"
						>
							{copy.reset}
						</button>
					</div>
				</div>
			{:else if status === "needs_confirmation" && report}
				<div class="space-y-4">
					<div class="flex items-start gap-3">
						<div
							aria-hidden="true"
							class="friend-badge-icon shrink-0 mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl text-[var(--primary)]"
						>
							<Icon icon="material-symbols:info-outline-rounded" class="text-xl" />
						</div>
						<div class="min-w-0">
							<h3 class="m-0 font-serif text-base font-bold text-90 leading-snug">
								{copy.confirmTitle}
							</h3>
							<p class="m-0 mt-1 text-xs sm:text-sm text-50 leading-relaxed">
								{copy.confirmDesc}
							</p>
						</div>
					</div>

					<div class="rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-[color-mix(in_srgb,var(--primary)_4%,transparent)] divide-y divide-black/[0.05] dark:divide-white/[0.06]">
						{#each checkItems as item}
							<div class="flex items-center justify-between gap-3 px-3.5 py-2 text-xs sm:text-[0.82rem]">
								<span class="text-75">{item.label}</span>
								<span
									class="inline-flex items-center gap-1.5 font-medium {item.ok ? 'text-[var(--primary)]' : 'text-75'}"
								>
									<span
										class="h-1.5 w-1.5 rounded-full {item.ok ? 'bg-[var(--primary)]' : 'bg-black/30 dark:bg-white/35'}"
									></span>
									{item.ok ? copy.statusPass : copy.statusWarn}
								</span>
							</div>
						{/each}
					</div>

					{#if report.warnings.length > 0}
						<ul class="m-0 space-y-1.5 pl-4 text-xs sm:text-[0.82rem] text-75 leading-relaxed list-disc marker:text-[var(--primary)]/50">
							{#each report.warnings as warning}
								<li>{warning}</li>
							{/each}
						</ul>
					{/if}

					<div class="flex flex-wrap items-center justify-end gap-2.5 pt-1">
						<button
							type="button"
							onclick={() => (status = "idle")}
							class="rounded-full bg-[color-mix(in_srgb,var(--btn-plain-bg-hover)_75%,transparent)] hover:bg-[var(--btn-plain-bg-hover)] px-4 py-2 text-sm font-medium text-75 transition-colors cursor-pointer"
						>
							{copy.confirmBack}
						</button>
						<button
							type="button"
							onclick={() => submitApplication(true)}
							class="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 active:scale-[0.98] cursor-pointer"
						>
							<span>{copy.confirmProceed}</span>
							<Icon icon="material-symbols:arrow-forward-rounded" class="text-base" />
						</button>
					</div>
				</div>
			{:else}
				<form onsubmit={handleFormSubmit} class="space-y-4">
					<!-- Honeypot field -->
					<div class="hidden" aria-hidden="true">
						<label>
							Website
							<input type="text" name="website" tabindex="-1" autocomplete="off" bind:value={website} />
						</label>
					</div>

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<label class="block">
							<span class="block text-xs font-medium text-75 mb-1.5">{copy.siteTitle}</span>
							<input
								type="text"
								required
								maxlength="60"
								placeholder={copy.siteTitlePlaceholder}
								bind:value={siteTitle}
								class="friend-input"
							/>
						</label>

						<label class="block">
							<span class="block text-xs font-medium text-75 mb-1.5">{copy.siteUrl}</span>
							<input
								type="url"
								required
								placeholder={copy.siteUrlPlaceholder}
								bind:value={siteUrl}
								class="friend-input"
							/>
						</label>
					</div>

					<label class="block">
						<span class="block text-xs font-medium text-75 mb-1.5">{copy.siteDesc}</span>
						<input
							type="text"
							required
							maxlength="160"
							placeholder={copy.siteDescPlaceholder}
							bind:value={siteDesc}
							class="friend-input"
						/>
					</label>

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<label class="block">
							<span class="block text-xs font-medium text-75 mb-1.5">{copy.siteIcon}</span>
							<input
								type="url"
								required
								placeholder={copy.siteIconPlaceholder}
								bind:value={siteIcon}
								class="friend-input"
							/>
						</label>

						<label class="block">
							<span class="block text-xs font-medium text-75 mb-1.5">{copy.backlinkPageUrl}</span>
							<input
								type="url"
								placeholder={copy.backlinkPageUrlPlaceholder}
								bind:value={backlinkPageUrl}
								class="friend-input"
							/>
						</label>
					</div>

					<label class="block">
						<span class="block text-xs font-medium text-75 mb-1.5">{copy.contactEmail}</span>
						<input
							type="email"
							placeholder={copy.contactEmailPlaceholder}
							bind:value={contactEmail}
							class="friend-input"
						/>
					</label>

					{#if status === "error" && errorMessage}
						<div
							class="flex items-start gap-2 rounded-xl border border-[color-mix(in_srgb,var(--primary)_24%,transparent)] bg-[color-mix(in_srgb,var(--primary)_7%,transparent)] px-3.5 py-2.5 text-sm text-75"
						>
							<Icon icon="material-symbols:info-outline-rounded" class="text-lg shrink-0 mt-0.5 text-[var(--primary)]" />
							<span>{errorMessage}</span>
						</div>
					{/if}

					<div class="flex items-center justify-end pt-1">
						<button
							type="submit"
							disabled={status === "submitting"}
							class="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
						>
							{#if status === "submitting"}
								<Icon icon="svg-spinners:ring-resize" class="text-base" />
								<span>{copy.submitting}</span>
							{:else}
								<span>{copy.submit}</span>
								<Icon icon="material-symbols:arrow-forward-rounded" class="text-base" />
							{/if}
						</button>
					</div>
				</form>
			{/if}
		</div>
	{/if}
</section>

<style>
	.friend-badge-icon {
		background: linear-gradient(
			135deg,
			color-mix(in srgb, var(--primary) 16%, transparent),
			color-mix(in srgb, var(--md-sys-color-tertiary, var(--primary)) 16%, transparent)
		);
		box-shadow: 0 4px 12px -4px color-mix(in srgb, var(--primary) 26%, transparent);
	}

	.friend-input {
		width: 100%;
		border-radius: 0.75rem;
		border: 1px solid rgb(0 0 0 / 0.08);
		background: rgb(255 255 255 / 0.6);
		padding: 0.55rem 0.85rem;
		font-size: 0.875rem;
		color: rgb(0 0 0 / 0.85);
		outline: none;
		transition:
			border-color 180ms ease,
			box-shadow 180ms ease,
			background-color 180ms ease;
	}

	.friend-input::placeholder {
		color: rgb(0 0 0 / 0.32);
	}

	.friend-input:focus {
		border-color: color-mix(in srgb, var(--primary) 55%, transparent);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 12%, transparent);
		background: rgb(255 255 255 / 0.88);
	}

	:global(.dark) .friend-input {
		border-color: rgb(255 255 255 / 0.1);
		background: rgb(0 0 0 / 0.18);
		color: rgb(255 255 255 / 0.9);
	}

	:global(.dark) .friend-input::placeholder {
		color: rgb(255 255 255 / 0.32);
	}

	:global(.dark) .friend-input:focus {
		border-color: color-mix(in srgb, var(--primary) 60%, transparent);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 18%, transparent);
		background: rgb(0 0 0 / 0.28);
	}
</style>
