export interface MusicRecommendation {
	title: string;
	album: string;
	artist: string;
	artwork: string;
	recommendedAt?: string;
	url: string;
	reason?: string;
}

export const musicRecommendations: MusicRecommendation[] = [
	{
		title: "Melt",
		album:
			"Miku Symphony Live at Sapporo & Tokyo - 10th Anniversary Best - (Sapporo ver. DISC2)",
		artist: "Supercell、东京爱乐乐团",
		artwork: "/presenting/600x600bb-60.jpg",
		url: "https://beta.music.apple.com/cn/song/melt/1842268956",
		recommendedAt: "2026-12-09",
	},
];
