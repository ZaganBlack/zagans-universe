import { CreditsConfig } from './CreditsConfig';

/** Archive presentation settings. Asset paths are relative to public/assets/. */
export const ResumeConfig = {
    music: null,
    backgroundSpeed: CreditsConfig.backgroundSpeed,
    scrollSpeed: 650, // Game pixels per second.
    artwork: {
        frame: 'sprites/projects/pause_background.png',
    },
} as const;
