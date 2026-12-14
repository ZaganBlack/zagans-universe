import { GameConfig } from './GameConfig';

export const AudioConfig = {
    defaults: {
        master: GameConfig.audio.masterVolume,
        music: GameConfig.audio.musicVolume,
        sound: GameConfig.audio.soundVolume,
    },
    crossfadeDuration: GameConfig.audio.crossfadeDuration,
    volumeTimeConstant: 0.025,
    settingsSaveDelay: 250,
    storageKey: 'zagans-universe-audio',
    paths: {
        music: 'assets/music/',
        sounds: 'assets/sounds/',
    },
} as const;
