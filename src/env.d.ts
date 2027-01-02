/// <reference types="astro/client" />
/// <reference path="../.astro/types.d.ts" />
/// <reference types="vite-plugin-pwa/client" />

interface Window {
	loadPagefind?: () => Promise<void>;
}
