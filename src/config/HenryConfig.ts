import { GameConfig } from './GameConfig';

export const HenryConfig = {
    movementSpeed: 300,

    sprite: {
        width: 32,
        height: 32,
        scale: GameConfig.artworkScale,
    },

    collision: {
        offsetX: -6,
        offsetY: 8,
        width: 12,
        height: 8,
    },

    animation: {
        walkFPS: 7,
        idleFPS: 4.2,

        walkFrames: 6,
        idleFrames: 5,
    },
} as const;

export const HenryDirections = [
    'Down',
    'DownLeftDiag',
    'Left',
    'UpLeftDiag',
    'Up',
    'UpRightDiag',
    'Right',
    'DownRightDiag',
] as const;

export type HenryDirection =
    typeof HenryDirections[number];
