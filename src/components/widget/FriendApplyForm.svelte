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
				ctaTitle: "相互リンクを申請する",
				ctaDesc:
					"フォームから送信すると、自動でリンクと nofollow を確認し PR を作成します。",
				toggleOpen: "フォームを開く",
				toggleClose: "閉じる",
				siteTitle: "サイト名",
				siteTitlePlaceholder: "例: 星河避難所",
				siteDesc: "サイト紹介",
				siteDescPlaceholder: "簡単な紹介文を入力してください",
				siteUrl: "サイト URL",
				siteUrlPlaceholder: "https://example.com/",
				siteIcon: "アイコン URL",
				siteIconPlaceholder: "https://example.com/avatar.png",
				backlinkPageUrl: "当サイトへのリンクがあるページ（省略時はサイト URL）",
				backlinkPageUrlPlaceholder: "https://example.com/friends/",
				contactEmail: "連絡用メール（任意、公開 JSON には保存されません）",
				contactEmailPlaceholder: "you@example.com",
				submit: "チェックして申請",
				submitting: "チェック中...",
				confirmTitle: "自動チェックで注意点が見つかりました",
				confirmDesc:
					"問題ない場合や誤検知（SPA や Cloudflare など）と思われる場合は、このまま PR を作成して手動確認に回せます。",
				confirmProceed: "確認して PR を作成",
				confirmBack: "戻って修正",
				successTitle: "PR を作成しました！",
				successDesc:
					"管理者が確認のうえマージすると、このページに反映されます。",
				viewPr: "GitHub で PR を見る",
				reset: "別のサイトを申請",
				invalidUrl:
					"http:// または https:// で始まる有効な URL を入力してください。",
				required: "必須項目を入力してください。",
				networkError:
					"送信に失敗しました。しばらくしてからもう一度お試しください。",
				labelBacklink: "被リンク",
				labelNofollow: "nofollow",
				labelChallenge: "Bot 認証 / WAF",
				labelHidden: "非表示スタイル",
				labelIcon: "アイコン",
				statusPass: "問題なし",
				statusWarn: "要確認",
			}
		: locale === "en"
			? {
					ctaTitle: "Apply for Link Exchange",
					ctaDesc:
						"Submit the form to automatically verify your backlink and nofollow settings, then open a PR.",
					toggleOpen: "Open Form",
					toggleClose: "Close",
					siteTitle: "Site Name",
					siteTitlePlaceholder: "e.g. Example Blog",
					siteDesc: "Description",
					siteDescPlaceholder: "A short introduction to your site",
					siteUrl: "Site URL",
					siteUrlPlaceholder: "https://example.com/",
					siteIcon: "Avatar URL",
					siteIconPlaceholder: "https://example.com/avatar.png",
					backlinkPageUrl: "Page linking back to us (defaults to Site URL)",
					backlinkPageUrlPlaceholder: "https://example.com/friends/",
					contactEmail: "Contact Email (optional, not saved to public JSON)",
					contactEmailPlaceholder: "you@example.com",
					submit: "Verify & Submit",
					submitting: "Checking...",
					confirmTitle: "Automated check found warnings",
					confirmDesc:
						"If you believe this is a false positive (such as a client-rendered page or Cloudflare challenge), you can still continue to open a PR for manual review.",
					confirmProceed: "Continue & Create PR",
					confirmBack: "Edit Details",
					successTitle: "Pull Request Created!",
					successDesc:
						"Once reviewed and merged, your site will appear on this page automatically.",
					viewPr: "View PR on GitHub",
					reset: "Submit Another",
					invalidUrl:
						"Please enter a valid URL starting with http:// or https://.",
					required: "Please fill in all required fields.",
					networkError: "Submission failed. Please try again later.",
					labelBacklink: "Backlink",
					labelNofollow: "nofollow",
					labelChallenge: "Bot Check / WAF",
					labelHidden: "Hidden Style",
					labelIcon: "Avatar",
					statusPass: "Passed",
					statusWarn: "Needs Review",
				}
			: {
					ctaTitle: "自助申请友链",
					ctaDesc:
						"填写表单后自动检测本站反链与 nofollow，校验通过自动发起 GitHub PR。",
					toggleOpen: "填写申请",
					toggleClose: "收起",
					siteTitle: "网站名称",
					siteTitlePlaceholder: "例如：星河避难所",
					siteDesc: "网站简介",
					siteDescPlaceholder: "一句话介绍你的网站",
					siteUrl: "网站链接",
					siteUrlPlaceholder: "https://example.com/",
					siteIcon: "头像链接",
					siteIconPlaceholder: "https://example.com/avatar.png",
					backlinkPageUrl: "挂有本站链接的页面（留空则检查网站首页）",
					backlinkPageUrlPlaceholder: "https://example.com/friends/",
					contactEmail: "联系邮箱（选填，仅 PR 可见，不会写入公开 JSON）",
					contactEmailPlaceholder: "you@example.com",
					submit: "自动检查并提交",
					submitting: "正在检查...",
					confirmTitle: "自动检查发现以下提示",
					confirmDesc:
						"如果已确认添加，或者属于前端动态渲染、人机验证拦截等误判情况，可以确认后继续创建 PR 等待人工复核。",
					confirmProceed: "确认继续提交 PR",
					confirmBack: "返回修改",
					successTitle: "已成功创建友链 PR",
					successDesc: "合并后你的网站就会自动出现在上方友链列表中啦。",
					viewPr: "在 GitHub 查看 PR",
					reset: "继续申请其他站点",
					invalidUrl: "请输入以 http:// 或 https:// 开头的有效链接。",
					required: "请完整填写必填项。",
					networkError: "提交失败，请稍后再试。",
					labelBacklink: "反链检测",
					labelNofollow: "nofollow 检查",
					labelChallenge: "人机验证 / WAF",
					labelHidden: "隐藏样式",
					labelIcon: "头像可用性",
					statusPass: "通过",
					statusWarn: "需注意",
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

<div class="mt-8 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-black/[0.015] dark:bg-white/[0.025] overflow-hidden">
	<button
		type="button"
		class="w-full flex items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
		aria-expanded={expanded}
		onclick={() => (expanded = !expanded)}
	>
		<div class="min-w-0">
			<div class="flex items-center gap-2 font-bold text-90">
				<Icon icon="material-symbols:add-link-rounded" class="text-xl text-[var(--primary)] shrink-0" />
				<span>{copy.ctaTitle}</span>
			</div>
			<p class="mt-0.5 text-xs sm:text-sm text-50 leading-relaxed">
				{copy.ctaDesc}
			</p>
		</div>
		<span class="shrink-0 inline-flex items-center gap-1 rounded-xl bg-[var(--primary)]/12 px-3 py-1.5 text-xs font-semibold text-[var(--primary)]">
			{expanded ? copy.toggleClose : copy.toggleOpen}
			<Icon
				icon="material-symbols:keyboard-arrow-down-rounded"
				class="text-base transition-transform duration-200 {expanded ? 'rotate-180' : ''}"
			/>
		</span>
	</button>

	{#if expanded}
		<div transition:slide={{ duration: 220 }} class="border-t border-black/[0.06] dark:border-white/[0.08] px-5 py-5">
			{#if status === "success"}
				<div class="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] p-4">
					<div class="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
						<Icon icon="material-symbols:check-circle-rounded" class="text-xl" />
						<span>{copy.successTitle}</span>
					</div>
					<p class="mt-1 text-sm text-75">{copy.successDesc}</p>
					<div class="mt-4 flex flex-wrap items-center gap-2.5">
						{#if prUrl}
							<a
								href={prUrl}
								target="_blank"
								rel="noopener noreferrer"
								class="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
							>
								<span>{copy.viewPr}{prNumber ? ` #${prNumber}` : ""}</span>
								<Icon icon="material-symbols:open-in-new-rounded" class="text-base" />
							</a>
						{/if}
						<button
							type="button"
							onclick={resetForm}
							class="rounded-xl border border-black/[0.1] dark:border-white/[0.14] px-4 py-2 text-sm font-medium text-75 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
						>
							{copy.reset}
						</button>
					</div>
				</div>
			{:else if status === "needs_confirmation" && report}
				<div class="rounded-xl border border-amber-500/30 bg-amber-500/[0.08] p-4">
					<div class="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
						<Icon icon="material-symbols:warning-rounded" class="text-xl" />
						<span>{copy.confirmTitle}</span>
					</div>
					<p class="mt-1 text-xs sm:text-sm text-75 leading-relaxed">
						{copy.confirmDesc}
					</p>

					<div class="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
						<div class="rounded-lg bg-white/60 dark:bg-black/20 px-2.5 py-2">
							<div class="text-50">{copy.labelBacklink}</div>
							<div class="mt-0.5 font-semibold {report.backlinkFound ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}">
								{report.backlinkFound ? copy.statusPass : copy.statusWarn}
							</div>
						</div>
						<div class="rounded-lg bg-white/60 dark:bg-black/20 px-2.5 py-2">
							<div class="text-50">{copy.labelNofollow}</div>
							<div class="mt-0.5 font-semibold {!report.hasNofollow ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}">
								{!report.hasNofollow ? copy.statusPass : copy.statusWarn}
							</div>
						</div>
						<div class="rounded-lg bg-white/60 dark:bg-black/20 px-2.5 py-2">
							<div class="text-50">{copy.labelChallenge}</div>
							<div class="mt-0.5 font-semibold {!report.botChallengeDetected ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}">
								{!report.botChallengeDetected ? copy.statusPass : copy.statusWarn}
							</div>
						</div>
						<div class="rounded-lg bg-white/60 dark:bg-black/20 px-2.5 py-2">
							<div class="text-50">{copy.labelHidden}</div>
							<div class="mt-0.5 font-semibold {!report.hasHiddenStyle ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}">
								{!report.hasHiddenStyle ? copy.statusPass : copy.statusWarn}
							</div>
						</div>
						<div class="rounded-lg bg-white/60 dark:bg-black/20 px-2.5 py-2">
							<div class="text-50">{copy.labelIcon}</div>
							<div class="mt-0.5 font-semibold {report.iconOk ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}">
								{report.iconOk ? copy.statusPass : copy.statusWarn}
							</div>
						</div>
					</div>

					{#if report.warnings.length > 0}
						<ul class="mt-3 space-y-1 text-xs sm:text-sm text-75 list-disc pl-5">
							{#each report.warnings as warning}
								<li>{warning}</li>
							{/each}
						</ul>
					{/if}

					<div class="mt-4 flex flex-wrap items-center gap-2.5">
						<button
							type="button"
							onclick={() => submitApplication(true)}
							class="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
						>
							<Icon icon="material-symbols:check-rounded" class="text-base" />
							<span>{copy.confirmProceed}</span>
						</button>
						<button
							type="button"
							onclick={() => (status = "idle")}
							class="rounded-xl border border-black/[0.1] dark:border-white/[0.14] px-4 py-2 text-sm font-medium text-75 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
						>
							{copy.confirmBack}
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
							<span class="block text-xs font-semibold text-75 mb-1.5">{copy.siteTitle} *</span>
							<input
								type="text"
								required
								maxlength="60"
								placeholder={copy.siteTitlePlaceholder}
								bind:value={siteTitle}
								class="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white/70 dark:bg-black/20 px-3.5 py-2 text-sm text-90 placeholder:text-black/30 dark:placeholder:text-white/30 outline-none focus:border-[var(--primary)]"
							/>
						</label>

						<label class="block">
							<span class="block text-xs font-semibold text-75 mb-1.5">{copy.siteUrl} *</span>
							<input
								type="url"
								required
								placeholder={copy.siteUrlPlaceholder}
								bind:value={siteUrl}
								class="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white/70 dark:bg-black/20 px-3.5 py-2 text-sm text-90 placeholder:text-black/30 dark:placeholder:text-white/30 outline-none focus:border-[var(--primary)]"
							/>
						</label>
					</div>

					<label class="block">
						<span class="block text-xs font-semibold text-75 mb-1.5">{copy.siteDesc} *</span>
						<input
							type="text"
							required
							maxlength="160"
							placeholder={copy.siteDescPlaceholder}
							bind:value={siteDesc}
							class="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white/70 dark:bg-black/20 px-3.5 py-2 text-sm text-90 placeholder:text-black/30 dark:placeholder:text-white/30 outline-none focus:border-[var(--primary)]"
						/>
					</label>

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<label class="block">
							<span class="block text-xs font-semibold text-75 mb-1.5">{copy.siteIcon} *</span>
							<input
								type="url"
								required
								placeholder={copy.siteIconPlaceholder}
								bind:value={siteIcon}
								class="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white/70 dark:bg-black/20 px-3.5 py-2 text-sm text-90 placeholder:text-black/30 dark:placeholder:text-white/30 outline-none focus:border-[var(--primary)]"
							/>
						</label>

						<label class="block">
							<span class="block text-xs font-semibold text-75 mb-1.5">{copy.backlinkPageUrl}</span>
							<input
								type="url"
								placeholder={copy.backlinkPageUrlPlaceholder}
								bind:value={backlinkPageUrl}
								class="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white/70 dark:bg-black/20 px-3.5 py-2 text-sm text-90 placeholder:text-black/30 dark:placeholder:text-white/30 outline-none focus:border-[var(--primary)]"
							/>
						</label>
					</div>

					<label class="block">
						<span class="block text-xs font-semibold text-75 mb-1.5">{copy.contactEmail}</span>
						<input
							type="email"
							placeholder={copy.contactEmailPlaceholder}
							bind:value={contactEmail}
							class="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white/70 dark:bg-black/20 px-3.5 py-2 text-sm text-90 placeholder:text-black/30 dark:placeholder:text-white/30 outline-none focus:border-[var(--primary)]"
						/>
					</label>

					{#if status === "error" && errorMessage}
						<div class="flex items-start gap-2 rounded-xl border border-red-500/25 bg-red-500/[0.07] px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
							<Icon icon="material-symbols:error-outline-rounded" class="text-lg shrink-0 mt-0.5" />
							<span>{errorMessage}</span>
						</div>
					{/if}

					<div class="flex items-center justify-end pt-1">
						<button
							type="submit"
							disabled={status === "submitting"}
							class="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
						>
							{#if status === "submitting"}
								<Icon icon="svg-spinners:ring-resize" class="text-base" />
								<span>{copy.submitting}</span>
							{:else}
								<Icon icon="material-symbols:send-rounded" class="text-base" />
								<span>{copy.submit}</span>
							{/if}
						</button>
					</div>
				</form>
			{/if}
		</div>
	{/if}
</div>
