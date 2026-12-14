import { GameConfig } from '../config/GameConfig';
import { controllerLabels } from '../data/ControllerLabels';
import { CreditsConfig as config } from '../config/rooms/CreditsConfig';
import { CreditsLines } from '../data/CreditsContent';
import { Sprite, TilingSprite } from 'pixi.js';
import { FixedRoom } from '../core/FixedRoom';
import type { Game } from '../core/Game';
import { StartupRoom } from './StartupRoom';

export class CreditsRoom extends FixedRoom {
    public readonly name = 'creditsPage';
    private background!: TilingSprite;
    private back = document.createElement('button');
    private leaving = false;
    constructor(game: Game) { super(game); this.music = config.music; }
    public get canPause(): boolean { return true; }
    public async enter(): Promise<void> {
        const [background, logo] = await Promise.all([
            this.game.assets.loadTexture('credits_background', 'sprites/credits/background.png'),
            this.game.assets.loadTexture('credits_logo', 'sprites/credits/logo.png')
        ]);
        this.background = new TilingSprite({ texture: background, width: GameConfig.display.width, height: GameConfig.display.height });
        this.layers.background.addChild(this.background);
        const mark = new Sprite(logo);
        mark.position.set(config.logo.x, config.logo.y); mark.scale.set(config.logo.scaleX, config.logo.scaleY);
        this.layers.environment.addChild(mark);
        this.overlay.className = 'credits-room';
        this.viewport.className = 'credits-viewport';
        this.overlay.append(this.viewport);
        const lines = CreditsLines;
        for (const [y, size, html] of lines) {
            const line = document.createElement('div'); line.className = 'credits-line';
            Object.assign(line.style, { top: `${y}px`, fontSize: `${size}px` }); line.innerHTML = html; this.viewport.append(line);
        }
        this.back.type = 'button'; this.back.className = 'credits-back';
        this.back.addEventListener('click', () => this.goBack()); this.viewport.append(this.back);
        this.mountOverlay();
        this.bindOverlayViewport();
        this.refreshBack(); this.configureHUD();
    }
    private configureHUD(): void {
        const hud = this.game.audioHUD;
        hud.setPreset('default'); hud.setSliderPositions(1568, 147.2, 1568, 247.2);
        hud.element.classList.add('audio-hud-credits'); hud.setVisible(true);
    }
    private refreshBack(): void {
        const device = this.game.input.activeDevice;
        const text = device === 'touch' ? 'tap <span>here</span> to go back' : device === 'controller' ? `press <span>${controllerLabels[this.game.input.controllerFamily].back}</span> to go back` : 'press <span>backspace</span> to go back';
        if (this.back.innerHTML !== text) this.back.innerHTML = text;
    }
    private goBack(): void {
        if (this.leaving || this.game.pause.isPaused || this.game.transitions.isTransitioning) return;
        this.leaving = this.game.transitions.start(() => new StartupRoom(this.game));
    }
    public update(dt: number): void {
        this.background.tilePosition.x += config.backgroundSpeed * dt;
        this.configureHUD(); this.refreshBack();
        const blocked = this.leaving || this.game.pause.isPaused || this.game.transitions.isTransitioning;
        this.overlay.inert = blocked;
        if (!blocked && (this.game.input.justPressed('startupBack') || this.game.input.justPressed('back'))) this.goBack();
    }
    public exit(): void { this.game.audioHUD.element.classList.remove('audio-hud-credits'); }
}
