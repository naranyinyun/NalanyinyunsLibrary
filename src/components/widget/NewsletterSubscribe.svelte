<script lang="ts">
import Icon from "@iconify/svelte";
import { initBotId } from "botid/client/core";
import { onMount, tick } from "svelte";
import { cubicOut } from "svelte/easing";
import { fade, scale } from "svelte/transition";

interface Props {
	locale?: "zh" | "en" | "ja";
}

let { locale = "zh" }: Props = $props();

const copy = $derived(
	locale === "ja"
		? {
				badge: "Newsletter",
				title: "Nalanyinyun's Library を購読",
				subtitle:
					"新しい記事が公開された際、要約と記事リンクをいち早くメールでお届けします。",
				emailLabel: "メールアドレス",
				placeholder: "you@example.com",
				submit: "購読を申し込む",
				submitting: "送信中...",
				successTitle: "購読が完了しました！",
				successDesc:
					"確認のウェルカムメールをお送りしました。今後の更新をお楽しみに。",
				close: "閉じる",
				invalid: "有効なメールアドレスを入力してください。",
				error: "購読に失敗しました。しばらくしてからもう一度お試しください。",
				note: "いつでもワンクリックで配信停止できます スパムは一切送りません。",
			}
		: locale === "en"
			? {
					badge: "Newsletter",
					title: "Subscribe to Nalanyinyun's Library",
					subtitle:
						"Receive a clean summary and direct reading link in your inbox whenever a new post is published.",
					emailLabel: "Email Address",
					placeholder: "you@example.com",
					submit: "Subscribe Now",
					submitting: "Subscribing...",
					successTitle: "You're subscribed!",
					successDesc:
						"A welcome email has been sent to your inbox. Stay tuned for upcoming posts.",
					close: "Close",
					invalid: "Please enter a valid email address.",
					error: "Subscription failed. Please try again later.",
					note: "One-click unsubscribe anytime, no spam.",
				}
			: {
					badge: "Newsletter",
					title: "订阅 Nalanyinyun's Library",
					subtitle:
						"每当图书馆发布新文章时，第一时间将文章摘要与直达链接送到你的收件箱。",
					emailLabel: "电子邮箱",
					placeholder: "you@example.com",
					submit: "确认订阅",
					submitting: "正在提交...",
					successTitle: "订阅成功！",
					successDesc: "欢迎邮件已发送至你的邮箱，期待与你在下一篇文章中相遇。",
					close: "完成",
					invalid: "请输入有效的邮箱地址。",
					error: "订阅失败，请稍后再试。",
					note: "邮件底部均附有一键退订链接，可以随时退订",
				},
);

const NEWSLETTER_HASH = "#newsletter";

let isOpen = $state(false);
let email = $state("");
let website = $state("");
let status = $state<"idle" | "submitting" | "success" | "error">("idle");
let message = $state("");
let emailInput = $state<HTMLInputElement | undefined>(undefined);

function portal(node: HTMLElement) {
	document.body.appendChild(node);
	return () => {
		node.remove();
	};
}

function openModal() {
	isOpen = true;
	if (status !== "success") {
		status = "idle";
		message = "";
		void tick().then(() => emailInput?.focus());
	}
}

function closeModal() {
	isOpen = false;
	if (window.location.hash === NEWSLETTER_HASH) {
		history.replaceState(
			null,
			"",
			window.location.pathname + window.location.search,
		);
	}
}

$effect(() => {
	if (!isOpen) return;
	const prevHtmlOverflow = document.documentElement.style.overflow;
	const prevBodyOverflow = document.body.style.overflow;
	document.documentElement.style.overflow = "hidden";
	document.body.style.overflow = "hidden";
	return () => {
		document.documentElement.style.overflow = prevHtmlOverflow;
		document.body.style.overflow = prevBodyOverflow;
	};
});

onMount(() => {
	initBotId({
		protect: [
			{
				path: "/api/newsletter/subscribe/",
				method: "POST",
			},
			{
				path: "/api/friends/submit/",
				method: "POST",
			},
		],
	});

	const handleToggle = () => {
		if (isOpen) {
			closeModal();
		} else {
			openModal();
		}
	};
	const syncFromHash = () => {
		if (window.location.hash === NEWSLETTER_HASH) {
			openModal();
		}
	};
	const handleKeydown = (e: KeyboardEvent) => {
		if (e.key === "Escape" && isOpen) {
			closeModal();
		}
	};
	window.addEventListener("toggle-newsletter", handleToggle);
	window.addEventListener("hashchange", syncFromHash);
	window.addEventListener("keydown", handleKeydown);
	syncFromHash();
	return () => {
		window.removeEventListener("toggle-newsletter", handleToggle);
		window.removeEventListener("hashchange", syncFromHash);
		window.removeEventListener("keydown", handleKeydown);
	};
});

async function handleSubmit(event: SubmitEvent) {
	event.preventDefault();
	const trimmed = email.trim();
	if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
		status = "error";
		message = copy.invalid;
		return;
	}

	status = "submitting";
	message = "";

	try {
		const res = await fetch("/api/newsletter/subscribe/", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ email: trimmed, website }),
		});
		const data = (await res.json().catch(() => ({}))) as {
			ok?: boolean;
			error?: string;
		};
		if (!res.ok || !data.ok) {
			status = "error";
			message = data.error || copy.error;
			return;
		}
		status = "success";
		message = "";
		email = "";
	} catch {
		status = "error";
		message = copy.error;
	}
}
</script>

{#if isOpen}
	<div
		{@attach portal}
		transition:fade={{ duration: 180 }}
		role="dialog"
		aria-modal="true"
		aria-labelledby="newsletter-modal-title"
		tabindex="-1"
		class="fixed inset-0 z-[9999] flex items-center justify-center p-4
		bg-black/45 dark:bg-black/65 backdrop-blur-sm
		pointer-events-auto overscroll-contain overflow-y-auto"
		onclick={(e) => {
			if (e.target === e.currentTarget) closeModal();
		}}
		onkeydown={(e) => {
			if (e.key === "Escape") closeModal();
		}}
	>
		<div
			transition:scale={{ duration: 220, start: 0.94, easing: cubicOut }}
			class="relative w-full max-w-md rounded-2xl p-6 sm:p-7
			float-panel-glass text-[var(--deep-text)]
			shadow-2xl"
		>
			<button
				type="button"
				onclick={closeModal}
				aria-label={copy.close}
				class="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center
				text-black/45 dark:text-white/45 hover:text-black/80 dark:hover:text-white/85
				hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
			>
				<Icon icon="material-symbols:close-rounded" class="text-xl" />
			</button>

			{#if status === "success"}
				<div class="flex flex-col items-center text-center py-3">
					<div
						class="w-14 h-14 rounded-2xl flex items-center justify-center mb-4
						bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
					>
						<Icon icon="material-symbols:check-circle-outline-rounded" class="text-3xl" />
					</div>
					<h2
						id="newsletter-modal-title"
						class="font-serif text-xl font-bold text-black/85 dark:text-white/90 mb-2"
					>
						{copy.successTitle}
					</h2>
					<p class="text-sm text-black/60 dark:text-white/60 leading-relaxed mb-6">
						{copy.successDesc}
					</p>
					<button
						type="button"
						onclick={closeModal}
						class="w-full rounded-xl py-2.5 text-sm font-medium
						bg-[var(--primary)] text-white hover:opacity-90 active:scale-[0.99]
						transition-all cursor-pointer"
					>
						{copy.close}
					</button>
				</div>
			{:else}
				<div class="flex flex-col">
					<div class="flex items-center gap-3 mb-3">
						<div
							class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0
							bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] text-[var(--primary)]"
						>
							<Icon icon="material-symbols:mail-outline-rounded" class="text-2xl" />
						</div>
						<div>
							<span
								class="inline-block text-[11px] font-semibold uppercase tracking-wider
								text-[var(--primary)]"
							>
								{copy.badge}
							</span>
							<h2
								id="newsletter-modal-title"
								class="font-serif text-xl font-bold text-black/85 dark:text-white/90 leading-snug"
							>
								{copy.title}
							</h2>
						</div>
					</div>

					<p class="text-sm text-black/60 dark:text-white/60 leading-relaxed mb-5">
						{copy.subtitle}
					</p>

					<form onsubmit={handleSubmit} class="flex flex-col gap-3">
						<input
							type="text"
							name="website"
							bind:value={website}
							tabindex="-1"
							autocomplete="off"
							aria-hidden="true"
							class="hidden"
						/>

						<label class="flex flex-col gap-1.5">
							<span class="text-xs font-medium text-black/70 dark:text-white/70">
								{copy.emailLabel}
							</span>
							<div class="relative flex items-center">
								<Icon
									icon="material-symbols:alternate-email-rounded"
									class="absolute left-3.5 text-base text-black/35 dark:text-white/35 pointer-events-none"
								/>
								<input
									bind:this={emailInput}
									type="email"
									required
									bind:value={email}
									placeholder={copy.placeholder}
									disabled={status === "submitting"}
									class="w-full rounded-xl pl-10 pr-3.5 py-2.5 text-sm
									bg-black/[0.03] dark:bg-white/[0.05]
									text-black/85 dark:text-white/90
									placeholder:text-black/35 dark:placeholder:text-white/35
									border border-black/10 dark:border-white/10
									focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_20%,transparent)]
									transition-all"
								/>
							</div>
						</label>

						{#if message}
							<p class="text-xs text-rose-500 dark:text-rose-400">
								{message}
							</p>
						{/if}

						<button
							type="submit"
							disabled={status === "submitting"}
							class="mt-1 w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium
							bg-[var(--primary)] text-white
							hover:opacity-90 active:scale-[0.99] disabled:opacity-60
							transition-all cursor-pointer"
						>
							<Icon icon="material-symbols:send-rounded" class="text-base" />
							<span>{status === "submitting" ? copy.submitting : copy.submit}</span>
						</button>
					</form>

					<p class="mt-4 text-[11px] text-center text-black/45 dark:text-white/45">
						{copy.note}
					</p>
				</div>
			{/if}
		</div>
	</div>
{/if}
