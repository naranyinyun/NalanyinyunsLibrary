export type HeroAccent = string | [string, string] | null | undefined;

interface OklchColor {
	l: number;
	c: number;
	h: number;
}

const ACCENT_PRESETS: Record<string, [string, string]> = {
	snow: ["#7eaad1", "#5c7ca8"],
	sunset: ["#d97852", "#8a4d70"],
	rain: ["#567a8a", "#3f536e"],
	summer: ["#3b93c9", "#2a7f8c"],
	night: ["#4d5594", "#6e477d"],
	sakura: ["#d47c99", "#9e6da8"],
	forest: ["#4e8a6b", "#3d6f7a"],
	amber: ["#c78b43", "#8f5446"],
};

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

function normalizeHue(hue: number): number {
	return ((hue % 360) + 360) % 360;
}

function parseHex(input: string): [number, number, number] | null {
	const raw = input.trim().replace(/^#/, "");
	if (/^[0-9a-fA-F]{3,4}$/.test(raw)) {
		const r = Number.parseInt(raw[0] + raw[0], 16) / 255;
		const g = Number.parseInt(raw[1] + raw[1], 16) / 255;
		const b = Number.parseInt(raw[2] + raw[2], 16) / 255;
		return [r, g, b];
	}
	if (/^[0-9a-fA-F]{6}$/.test(raw) || /^[0-9a-fA-F]{8}$/.test(raw)) {
		const r = Number.parseInt(raw.slice(0, 2), 16) / 255;
		const g = Number.parseInt(raw.slice(2, 4), 16) / 255;
		const b = Number.parseInt(raw.slice(4, 6), 16) / 255;
		return [r, g, b];
	}
	return null;
}

function srgbToLinear(channel: number): number {
	return channel <= 0.04045
		? channel / 12.92
		: ((channel + 0.055) / 1.055) ** 2.4;
}

function hexToOklch(hex: string): OklchColor | null {
	const rgb = parseHex(hex);
	if (!rgb) return null;

	const r = srgbToLinear(rgb[0]);
	const g = srgbToLinear(rgb[1]);
	const b = srgbToLinear(rgb[2]);

	const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
	const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
	const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

	const l_ = Math.cbrt(l);
	const m_ = Math.cbrt(m);
	const s_ = Math.cbrt(s);

	const okL = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
	const okA = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
	const okB = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

	const chroma = Math.hypot(okA, okB);
	const hue = normalizeHue((Math.atan2(okB, okA) * 180) / Math.PI);

	return { l: okL, c: chroma, h: hue };
}

function formatOklch(l: number, c: number, h: number, alpha?: number): string {
	const lStr = l.toFixed(3);
	const cStr = c.toFixed(3);
	const hStr = h.toFixed(1);
	return alpha !== undefined
		? `oklch(${lStr} ${cStr} ${hStr} / ${alpha})`
		: `oklch(${lStr} ${cStr} ${hStr})`;
}

/**
 * Derive safe, harmonious OKLCH CSS variables for the hero post card.
 * Falls back to empty string when unset or invalid so the site's Monet `--hue` applies.
 */
export function getHeroAccentStyle(accent: HeroAccent): string {
	if (!accent) return "";

	let primaryHex: string;
	let secondaryHex: string | undefined;

	if (Array.isArray(accent)) {
		[primaryHex, secondaryHex] = accent;
	} else {
		const preset = ACCENT_PRESETS[accent.trim().toLowerCase()];
		if (preset) {
			[primaryHex, secondaryHex] = preset;
		} else {
			primaryHex = accent;
		}
	}

	const primary = hexToOklch(primaryHex);
	if (!primary) return "";

	const secondary = secondaryHex ? hexToOklch(secondaryHex) : null;

	const aL = clamp(primary.l, 0.62, 0.74);
	const aC = clamp(primary.c, 0.08, 0.16);
	const aH = primary.h;

	const bL = secondary
		? clamp(secondary.l, 0.58, 0.7)
		: clamp(aL - 0.06, 0.56, 0.68);
	const bC = secondary
		? clamp(secondary.c, 0.07, 0.15)
		: clamp(aC * 0.92, 0.07, 0.15);
	const bH = secondary ? secondary.h : normalizeHue(aH + 12);

	const cL = clamp(aL - 0.18, 0.42, 0.52);
	const cC = clamp(aC * 0.72, 0.05, 0.12);
	const cH = normalizeHue(aH - 8);

	const dL = clamp((secondary ? bL : aL) - 0.24, 0.36, 0.46);
	const dC = clamp((secondary ? bC : aC) * 0.65, 0.04, 0.1);
	const dH = secondary ? secondary.h : normalizeHue(aH + 6);

	return [
		`--hero-a: ${formatOklch(aL, aC, aH, 0.94)}`,
		`--hero-b: ${formatOklch(bL, bC, bH, 0.88)}`,
		`--hero-c: ${formatOklch(cL, cC, cH)}`,
		`--hero-d: ${formatOklch(dL, dC, dH)}`,
		`--mood-accent: ${formatOklch(clamp(aL, 0.56, 0.7), clamp(aC, 0.09, 0.16), aH)}`,
		`--mood-accent-alt: ${formatOklch(clamp(bL, 0.54, 0.68), clamp(bC, 0.08, 0.15), bH)}`,
	].join("; ");
}
