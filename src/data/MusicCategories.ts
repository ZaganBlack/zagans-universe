export const MusicCategories = {
    "main-themes": "Main Themes",
    "exploration": "Exploration",
    "battle": "Battle Themes",
    "boss": "Boss Themes",
    "ambient": "Ambient & Atmospheric",
    "tension": "Tension & Suspense",
    "emotional": "Emotional & Narrative",
    "menus-ui": "Menus & UI",
    "cinematic": "Cinematic",
    "arcade": "Arcade & High Energy"
} as const;
export type MusicCategoryId = keyof typeof MusicCategories;
