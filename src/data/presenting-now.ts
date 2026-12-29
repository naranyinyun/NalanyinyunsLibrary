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
		title: "I'm Here",
		album: "I'm Here - Single",
		artist: "YUKIYANAGI",
		artwork: "/presenting/im-here.jpg",
		url: "https://music.apple.com/cn/album/im-here/1570088628?i=1570088629&ls",
		recommendedAt: "2026-12-29",
	},
	{
		title: "雪の降る街で、あなたを待っている。",
		album: "Snö",
		artist: "Snail's House",
		artwork: "/presenting/sno.jpg",
		url: "https://music.apple.com/cn/song/%E9%9B%AA%E3%81%AE%E9%99%8D%E3%82%8B%E8%A1%97%E3%81%A7-%E3%81%82%E3%81%AA%E3%81%9F%E3%82%92%E5%BE%85%E3%81%A3%E3%81%A6%E3%81%84%E3%82%8B/1360010327",
		recommendedAt: "2026-12-23",
		reason:
			"宽大的世界与纷繁的事物全都被静谧的白色的雪覆盖，一切的思绪和烦恼都被冻结而忘记，眼下的寒冷与不便都化作了雪景的组成，期盼与想念都化作雪中的浮沫，奇怪与不寻常的一切才称之为绮丽",
	},
];
