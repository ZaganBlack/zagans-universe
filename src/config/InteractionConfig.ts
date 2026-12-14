
import { GameConfig } from './GameConfig';

/** Optional appearance overrides for a single proximity prompt. */
export interface ProximityPromptOptions {
    label?: string;
    highlight?: string;
    offsetX?: number;
    offsetY?: number;
    fontFamily?: string;
    fontSize?: number;
    color?: number;
    highlightColor?: number;
    fadeSpeed?: number;
}

export const InteractionConfig = {
    defaultRadius: 24 * GameConfig.artworkScale,

    // Original terminal labels. Distances are game pixels; fadeSpeed is alpha/second.
    proximity: { fontFamily: 'Chakra Petch', fontSize: 28, color: 0xffffff, highlightColor: 0xffa500, offsetX: 0, offsetY: 90, fadeSpeed: 3, radius: 100, centerOffsetY: 36, collision: { x: -52, y: 12, width: 104, height: 48 } },

    prompt: {
        fontSize: 24,
        offsetY: 20 * GameConfig.artworkScale,

        textColor: 0xffffff,
        backgroundColor: 0x000000,
        backgroundAlpha: 0.85,

        paddingX: 16,
        paddingY: 10,
        cornerRadius: 4,
    },

    labels: {
        keyboard: '[Enter]',
        controller: '[A / Cross]',
        touch: '[Interact]',
    },
} as const;
