import { clamp01 } from '../../utils/math';
import type { Game } from '../../core/Game';

import { GameConfig } from '../../config/GameConfig';

import { AudioHUDConfig } from '../../config/AudioHUDConfig';

import { VolumeSlider } from './VolumeSlider';

import { NowListening } from './NowListening';

export class AudioHUD {
    public readonly element: HTMLDivElement;

    private game: Game;

    private viewport: HTMLDivElement;

    private musicSlider: VolumeSlider;

    private soundSlider: VolumeSlider;

    private listening: NowListening;

    private resizeObserver: ResizeObserver;

    private visible = true;

    constructor(game: Game) {
        this.game = game;

        const config = AudioHUDConfig;

        const volumes =
            this.game.audio.getVolumes();

        this.element = document.createElement('div');

        this.element.className =
            'audio-hud';

        this.viewport = document.createElement('div');

        this.viewport.className =
            'audio-hud-viewport';

        this.viewport.style.width =
            `${GameConfig.display.width}px`;

        this.viewport.style.height =
            `${GameConfig.display.height}px`;

        // Original sprite URLs.

        const assetPath =
            `${import.meta.env.BASE_URL}assets/${config.assets.path}`;

        this.element.style.setProperty(
            '--audio-bar',
            `url("${assetPath}${config.assets.bar}")`
        );

        this.element.style.setProperty(
            '--audio-knob',
            `url("${assetPath}${config.assets.knob}")`
        );

        this.element.style.setProperty(
            '--audio-knob-hover',
            `url("${assetPath}${config.assets.knobHover}")`
        );

        // Music volume.

        this.musicSlider = new VolumeSlider(
            'MUSIC',
            volumes.music,
            value => {
                this.game.audio.setMusicVolume(
                    value
                );
            }
        );

        // Sound effects volume.

        this.soundSlider = new VolumeSlider(
            'SFX',
            volumes.sound,
            value => {
                this.game.audio.setSoundVolume(
                    value
                );
            }
        );

        // Current track.

        this.listening = new NowListening();

        this.viewport.append(
            this.musicSlider.element,
            this.soundSlider.element,
            this.listening.element
        );

        this.element.append(
            this.viewport
        );

        document.body.append(
            this.element
        );

        this.resetPositions();

        this.resizeObserver = new ResizeObserver(
            () => this.resize()
        );

        this.resizeObserver.observe(
            this.game.display.app.canvas
        );

        window.addEventListener(
            'resize',
            this.resize
        );

        this.resize();

        this.update();
    }

    // ========================================
    // VIEWPORT
    // ========================================

    private resize = (): void => {
        const canvas =
            this.game.display.app.canvas;

        const bounds =
            canvas.getBoundingClientRect();

        const scale =
            bounds.width /
            GameConfig.display.width;

        this.element.style.left =
            `${bounds.left}px`;

        this.element.style.top =
            `${bounds.top}px`;

        this.element.style.width =
            `${bounds.width}px`;

        this.element.style.height =
            `${bounds.height}px`;

        this.viewport.style.transform = `scale(${scale})`;
        const mobile = window.matchMedia('(any-pointer: coarse)').matches;
        const mobileScale = Math.min(0.65, bounds.width / 760, bounds.height / 300);
        this.element.style.setProperty('--mobile-slider-scale', String(mobileScale / Math.max(scale, 0.001)));
        this.element.style.setProperty('--mobile-slider-right', `${12 / Math.max(scale, 0.001)}px`);
        this.element.style.setProperty('--mobile-slider-top', `${8 / Math.max(scale, 0.001)}px`);
        this.element.style.setProperty('--mobile-slider-second', `${(8 + 112 * mobileScale) / Math.max(scale, 0.001)}px`);
        this.element.classList.toggle('audio-hud-mobile', mobile && this.preset !== 'startup');
    };

    // ========================================
    // POSITIONING
    // ========================================

    private preset: 'default' | 'startup' = 'default';
    public setPreset(preset: 'default' | 'startup'): void {
        if (this.preset === preset) return;
        this.preset = preset;
        const startup = preset === 'startup';
        this.element.classList.toggle('audio-hud-startup', startup);
        const a = AudioHUDConfig.assets;
        const path = `${import.meta.env.BASE_URL}assets/${a.path}`;
        for (const [key, file] of [['bar', startup ? 'menu_bar_1.png' : a.bar], ['knob', startup ? 'menu_knob_1.png' : a.knob], ['knob-hover', startup ? 'menu_knob50_1.png' : a.knobHover]]) {
            this.element.style.setProperty(`--audio-${key}`, `url("${path}${file}")`);
        }
        if (startup) this.setSliderPositions(384, 960, 384, 1035); else this.resetPositions();
        this.resize();
    }
    public resetPositions(): void {
        const positions =
            AudioHUDConfig.positions;

        this.musicSlider.setPosition(
            positions.music.x,
            positions.music.y
        );

        this.soundSlider.setPosition(
            positions.sound.x,
            positions.sound.y
        );

        this.listening.setPosition(
            positions.listening.x,
            positions.listening.y
        );
    }

    public setSliderPositions(
        musicX: number,
        musicY: number,
        soundX: number,
        soundY: number
    ): void {
        this.musicSlider.setPosition(
            musicX,
            musicY
        );

        this.soundSlider.setPosition(
            soundX,
            soundY
        );
    }

    public setListeningPosition(
        x: number,
        y: number
    ): void {
        this.listening.setPosition(x, y);
    }

    // ========================================
    // VISIBILITY
    // ========================================

    public setVisible(
        visible: boolean
    ): void {
        if (this.visible === visible) {
            return;
        }

        this.visible = visible;

        this.element.hidden = !visible;
    }

    // ========================================
    // UPDATE
    // ========================================

    private selectedSlider = 0;
    private highlightTime = 0;
    private repeatTime = 0;
    private lastDirection = 0;
    private armed = false;

    private updateController(dt: number, enabled: boolean): void {
        const { input, audio } = this.game;
        const { x, y } = input.dpad;
        if (!enabled || !this.visible || this.element.inert || !this.element.getClientRects().length) {
            this.armed = false;
            this.highlightTime = 0;
            this.lastDirection = 0;
        } else {
            if (!x && !y) this.armed = true;
            this.highlightTime = Math.max(0, this.highlightTime - dt);
            if (input.activeDevice !== 'controller') { this.highlightTime = 0; this.lastDirection = 0; }
            if (this.armed && input.activeDevice === 'controller') {
                if (y) { this.selectedSlider = y < 0 ? 0 : 1; this.highlightTime = 3; }
                const direction = y ? 0 : x;
                this.repeatTime -= dt;
                if (direction && (direction !== this.lastDirection || this.repeatTime <= 0)) {
                    const volumes = audio.getVolumes();
                    const value = clamp01(Math.round(((this.selectedSlider === 0 ? volumes.music : volumes.sound) + direction * 0.05) * 100) / 100);
                    if (this.selectedSlider === 0) audio.setMusicVolume(value);
                    else audio.setSoundVolume(value);
                    this.repeatTime = direction !== this.lastDirection ? 0.35 : 0.12;
                    this.highlightTime = 3;
                }
                this.lastDirection = direction;
            }
        }
        this.musicSlider.controllerSelected = this.highlightTime > 0 && this.selectedSlider === 0;
        this.soundSlider.controllerSelected = this.highlightTime > 0 && this.selectedSlider === 1;
    }

    public update(deltaTime: number = 0, controllerEnabled = false): void {
        this.updateController(deltaTime, controllerEnabled);
        const volumes = this.game.audio.getVolumes();

        this.musicSlider.setValue(volumes.music);
        this.soundSlider.setValue(volumes.sound);

        // Update slider animations.

        this.musicSlider.update(deltaTime);
        this.soundSlider.update(deltaTime);

        // Update current track information.

        this.listening.setRadioMode(this.game.rooms.roomName === 'musicPage');
        this.listening.setTrack(
            this.game.audio.getCurrentMusic()
        );
    }

    // ========================================
    // CLEANUP
    // ========================================

    public destroy(): void {
        this.resizeObserver.disconnect();

        window.removeEventListener(
            'resize',
            this.resize
        );

        this.musicSlider.destroy();

        this.soundSlider.destroy();

        this.listening.destroy();

        this.element.remove();
    }
}
