import type { AUTO_MODE, DARK_MODE, LIGHT_MODE } from "@constants/constants";

export type MonetVariant =
	| "fidelity"
	| "content"
	| "tonalSpot"
	| "vibrant"
	| "expressive"
	| "neutral"
	| "monochrome"
	| "rainbow"
	| "fruitSalad";

export type MonetConfig = {
	enable: boolean;
	variant?: MonetVariant;
	/** Contrast level from -1 (minimum) to 1 (maximum), 0 is standard. */
	contrastLevel?: number;
};

export type SiteConfig = {
	title: string;
	subtitle: string;

	lang:
		| "en"
		| "zh_CN"
		| "zh_TW"
		| "ja"
		| "ko"
		| "es"
		| "th"
		| "vi"
		| "tr"
		| "id";

	themeColor: {
		hue: number;
		fixed: boolean;
		monet?: MonetConfig;
	};
	banner: {
		enable: boolean;
		src: string;
		position?: "top" | "center" | "bottom";
		credit: {
			enable: boolean;
			text: string;
			url?: string;
		};
	};
	toc: {
		enable: boolean;
		depth: 1 | 2 | 3;
	};

	favicon: Favicon[];
};

export type Favicon = {
	src: string;
	theme?: "light" | "dark";
	sizes?: string;
};

export enum LinkPreset {
	Home = 0,
	Archive = 1,
	About = 2,
	LinkExchange = 3,
	Notes = 4,
}

export type NavBarLink = {
	name: string;
	url: string;
	external?: boolean;
};

export type NavBarConfig = {
	links: (NavBarLink | LinkPreset)[];
};

export type ProfileConfig = {
	avatar?: string;
	name: string;
	bio?: string;
	author?: string;
	links: {
		name: string;
		url: string;
		icon: string;
	}[];
};

export type LicenseConfig = {
	enable: boolean;
	name: string;
	url: string;
};

export type LIGHT_DARK_MODE =
	| typeof LIGHT_MODE
	| typeof DARK_MODE
	| typeof AUTO_MODE;

export type BlogPostData = {
	body: string;
	title: string;
	published: Date;
	description: string;
	tags: string[];
	draft?: boolean;
	image?: string;
	category?: string;
	prevTitle?: string;
	prevSlug?: string;
	nextTitle?: string;
	nextSlug?: string;
};

export type ExpressiveCodeConfig = {
	theme: string;
};

export type UmamiConfig = {
	enable: boolean;
	websiteId: string;
	scriptSrc: string;
	hostUrl?: string;
	domains?: string;
};

export type SeasonalThemeMode = "auto" | "on" | "off";

export type SeasonalThemeConfig = {
	christmas: {
		mode: SeasonalThemeMode;
		/** Start date in MM-DD format (inclusive) when mode is "auto". */
		start: string;
		/** End date in MM-DD format (inclusive) when mode is "auto". */
		end: string;
		/** Enable gentle falling snow overlay. */
		snowfall: boolean;
	};
};
