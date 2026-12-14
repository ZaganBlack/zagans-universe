import { clamp01 } from '../utils/math';
import { HowToPlayConfig as config } from '../config/rooms/HowToPlayConfig';
import { navigationContent } from '../data/NavigationContent';
import { FixedRoom } from '../core/FixedRoom';
import type { Game } from '../core/Game';
import type { InputDevice } from '../managers/InputManager';
import { HomeRoom } from './HomeRoom';

const purple = '#5140ff';

export class HowToPlayRoom extends FixedRoom {
    public readonly name = 'howToPlay';
    private prompt = document.createElement('div');
    private lines: HTMLDivElement[] = [];
    private closing = document.createElement('div');
    private deviceKey = '';
    private elapsed = 0;
    private ready = false;
    private leaving = false;

    constructor(game: Game) {
        super(game);
        this.music = config.music;
    }
    public get canPause(): boolean { return true; }

    public async enter(): Promise<void> {
        this.overlay.className = 'navigation-room';
        this.viewport.className = 'navigation-viewport';
        this.overlay.append(this.viewport);
        const title = this.line(160, 42);
        title.textContent = 'HOW TO NAVIGATE';
        this.closing = this.line(660, 33);
        this.closing.innerHTML = `have fun and <span style="color:${purple}">explore</span>`;
        this.prompt = this.line(930, 28);
        this.prompt.style.opacity = '0';
        this.overlay.addEventListener('pointerdown', this.pointer);
        this.mountOverlay();
        this.bindOverlayViewport();
        this.refreshDevice(this.game.input.activeDevice === 'keyboard' && window.matchMedia('(any-pointer: coarse)').matches ? 'touch' : this.game.input.activeDevice);
        this.game.audioHUD.setVisible(false);
    }
    private line(y: number, size: number): HTMLDivElement {
        const el = document.createElement('div');
        el.className = 'navigation-line';
        Object.assign(el.style, { top: `${y}px`, fontSize: `${size}px` });
        this.viewport.append(el);
        return el;
    }
    private refreshDevice(device: InputDevice): void {
        const family = device === 'controller' ? this.game.input.controllerFamily : 'generic';
        const key = `${device}:${family}`;
        if (key === this.deviceKey) return;
        this.deviceKey = key;
        const content = navigationContent(device, family);
        this.lines.forEach(line => line.remove());
        const instructions = content.slice(0, -1);
        const spacing = 100;
        const start = 460 - (instructions.length - 1) * spacing / 2;
        this.lines = instructions.map((html, i) => {
            const line = this.line(start + i * spacing, 33);
            line.innerHTML = html;
            this.viewport.insertBefore(line, this.closing);
            return line;
        });
        this.closing.style.top = `${start + instructions.length * spacing}px`;
        this.prompt.textContent = content[content.length - 1];
    }
    private pointer = (event: PointerEvent): void => {
        if (event.button !== 0) return;
        if (event.pointerType === 'touch') this.game.input.activeDevice = 'touch';
        else if (event.pointerType === 'mouse') this.game.input.activeDevice = 'keyboard';
        if (this.ready) this.advance();
    };
    private advance(): void {
        if (this.leaving || this.game.pause.isPaused || this.game.transitions.isTransitioning) return;
        this.leaving = this.game.transitions.start(() => new HomeRoom(this.game));
    }
    public update(dt: number): void {
        this.refreshDevice(this.game.input.activeDevice === 'keyboard' && window.matchMedia('(any-pointer: coarse)').matches ? 'touch' : this.game.input.activeDevice);
        const blocked = this.game.pause.isPaused || this.game.transitions.isTransitioning;
        this.overlay.inert = blocked;
        if (blocked || this.leaving) return;
        this.elapsed += dt;
        const alpha = clamp01((this.elapsed - config.continueDelay) / config.continueFade);
        this.prompt.style.opacity = String(alpha);
        this.ready = alpha >= 1;
        this.overlay.style.cursor = this.ready ? 'pointer' : 'default';
        if (this.game.input.justPressed('interact')) this.advance();
    }
    public exit(): void {
        this.game.audioHUD.setPreset('default');
        this.game.audioHUD.setVisible(true);
    }
}
