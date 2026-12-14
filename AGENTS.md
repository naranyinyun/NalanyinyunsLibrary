# AGENTS.md

## Tech Stack & Commands

- **Framework**: Astro 5 (`@astrojs/vercel` adapter, `trailingSlash: "always"`), Svelte 5, Tailwind CSS
- **Package Manager**: Bun (`bun@1.x`)
- **Checks & Build**:
  - Type check: `bun run check` (in sandboxed environments without `~/.config/astro` write access, prefix with `ASTRO_TELEMETRY_DISABLED=1`)
  - Lint / Format: `bun run lint` / `bun run format` (Biome)
  - Production build: `bun run build` (`astro build && pagefind --site dist`)

## Newsletter System Architecture

### Key Files
- `src/components/widget/NewsletterSubscribe.svelte`: Subscription modal UI (mounted in `src/layouts/MainGridLayout.astro` with `client:idle`, toggled via the `toggle-newsletter` window event).
- `src/pages/api/newsletter/subscribe.ts`: `POST /api/newsletter/subscribe/` (`prerender = false`). Validates requests, adds the contact to Resend, and sends a best-effort welcome email.
- `src/pages/api/newsletter/publish.ts`: `POST /api/newsletter/publish/` (`prerender = false`). Protected by `Authorization: Bearer <NEWSLETTER_SECRET>` (constant-time `timingSafeEqual`). Checks `/.noupdate`, frontmatter `newsletter: false`, and existing Resend broadcasts (`post:<slug>` / subject) to avoid duplicate sends before broadcasting the latest default-locale post.
- `src/lib/newsletter.ts`: Resend REST API wrapper (`createSubscriber`, `sendWelcomeEmail`, `listBroadcasts`, `createAndSendBroadcast`, `renderPostBroadcastHtml`).

### Bot Protection & Security Conventions
- **Vercel BotID (Targeted to Subscription Only)**:
  - Client: `NewsletterSubscribe.svelte` calls `initBotId()` inside `onMount` protecting only `{ path: "/api/newsletter/subscribe/", method: "POST" }`.
  - Server: `src/pages/api/newsletter/subscribe.ts` calls `checkBotId({ advancedOptions: { headers: Object.fromEntries(request.headers.entries()) } })` at the start of `POST` and rejects bots with `403`.
  - Because `astro.config.mjs` enforces `trailingSlash: "always"`, keep the trailing slash on `/api/newsletter/subscribe/` in both `fetch()` and `initBotId()`.
  - Keep Vercel Dashboard Firewall managed rulesets (`Bot Protection` / `AI Bots`) in `Log` mode so other pages and verified bots are not blocked.
- **Honeypot**: The subscription form includes a hidden `website` field; if non-empty, `subscribe.ts` silently returns `{ ok: true }` without calling Resend.

### Environment Variables
- `RESEND_API_KEY`: Required for all Resend operations.
- `RESEND_SEGMENT_ID`: Optional override for the target Resend segment.
- `RESEND_FROM`: Optional override for the sender address.
- `NEWSLETTER_SECRET`: Required Bearer token for `POST /api/newsletter/publish/`.
- **Vercel OIDC**: Required in production on Vercel for `checkBotId()` (`x-vercel-oidc-token`). In local development (`NODE_ENV !== "production"`), `checkBotId()` automatically bypasses as human unless `developmentOptions.bypass` is set.
