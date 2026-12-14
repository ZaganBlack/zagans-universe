
import { GameConfig } from './GameConfig';

export const TransitionConfig = {
    fadeOutDuration: 1.5,
    fadeInDuration: 1.5,

    color: 0x000000,

    exitWidth: 48 * GameConfig.artworkScale,
    exitDepth: 32 * GameConfig.artworkScale,
} as const;
