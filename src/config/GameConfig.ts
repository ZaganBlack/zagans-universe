
export const GameConfig = {
    name: "Zagan's Universe",

    version: __APP_VERSION__,

    artworkScale: 4,

    display: {
        width: 1920,
        height: 1080,
        background: 0x000000,
        targetFPS: 60,
    },

    input: {
        controllerDeadzone: 0.2,
    },

    audio: {
        masterVolume: 1.0,
        musicVolume: 0.5,
        soundVolume: 0.5,
        crossfadeDuration: 1.0,
    },
} as const;
