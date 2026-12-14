import { GameConfig } from '../config/GameConfig';
import { HowToPlayConfig } from '../config/rooms/HowToPlayConfig';
import { StartupConfig as config } from '../config/rooms/StartupConfig';
import { SocialLinks } from '../data/SocialLinks';
import { TilingSprite } from 'pixi.js';
import { FixedRoom } from '../core/FixedRoom';
import { BadEndingRoom } from './BadEndingRoom';
import { CreditsRoom } from './CreditsRoom';
import { HowToPlayRoom } from './HowToPlayRoom';
import type { Game } from '../core/Game';

export class StartupRoom extends FixedRoom {

    public readonly name = 'startUp';
    private skyline!: TilingSprite;
    private buttons: { button: HTMLButtonElement; hover: HTMLElement; alpha: number }[] = [];
    private selection = 0;
    private direction = 0;
    private leaving = false;

    constructor(game: Game) { super(game); this.music = config.music; }
    public get canPause(): boolean { return true; }

    private asset(name: string): string { return `${import.meta.env.BASE_URL}assets/sprites/startup/${name}.png`; }

    public async enter(): Promise<void> {
        await this.game.audio.loadSound('select_yes', 'Select_Yes_Button.mp3').catch(error => console.error('YES sound failed to load:', error));
        await Promise.all(['no_cutscene', 'glitches'].map(name => this.game.audio.loadSound(name, `${name}.mp3`).catch(error => console.error('Cutscene sound failed:', error))));
        const texture = await this.game.assets.loadTexture('startup_city', 'sprites/startup/Screen3BackgroundCity_1.png');
        this.skyline = new TilingSprite({ texture, width: GameConfig.display.width, height: GameConfig.display.height });
        this.layers.background.addChild(this.skyline);
        this.overlay.className = 'startup-room'; this.overlay.hidden = true;
        this.viewport.className = 'startup-room-viewport'; this.overlay.append(this.viewport);

        for (const [text, y, size, color] of [['welcome to', 100, 30, 'white'], ["zagan’s universe", 160, 64, '#5140ff'], ['are you ready to explore?', 300, 30, 'white']] as const) {
            const el = document.createElement('div'); el.className = 'startup-room-text'; el.textContent = text;
            Object.assign(el.style, { top: `${y}px`, fontSize: `${size}px`, color }); this.viewport.append(el);
        }
        this.button('yes', null, ...config.buttons.yes, 'yes', () => {
            if (!this.game.transitions.start(() => new HowToPlayRoom(this.game), true)) return;
            this.game.audio.playSound('select_yes');
            this.game.audio.stopMusic(config.yesMusicFade);
            void this.game.audio.playMusic(HowToPlayConfig.music, 0).catch(error => console.error('Navigation music failed:', error));
        }, true);
        this.button('no', null, ...config.buttons.no, 'no', () => {
            this.leaving = true;
            this.overlay.inert = true;
            this.game.audio.stopAll();
            this.game.audioHUD.setVisible(false);
            void this.game.rooms.changeRoom(new BadEndingRoom(this.game)).catch(error => {
                console.error('Bad ending failed:', error);
                this.leaving = false;
                this.game.audioHUD.setVisible(true);
                void this.game.audio.playMusic(this.music);
            });
        }, true);
        this.button('credits', 'credits41', ...config.buttons.credits, 'credits', () => {
            this.game.transitions.start(() => new CreditsRoom(this.game));
        });
        this.button('settings', 'settings40', ...config.buttons.settings, 'settings', () => this.game.pause.open());

        const socials = SocialLinks;

        socials.forEach(([name, hover, url], i) => this.button(name, hover, config.socials.x + i * config.socials.spacing, config.socials.y, config.socials.width, config.socials.height, name, () => { window.open(url, '_blank', 'noopener,noreferrer'); }));

        this.mountOverlay();
        this.bindOverlayViewport();

        this.game.audioHUD.setPreset(window.matchMedia('(any-pointer: coarse)').matches ? 'default' : 'startup');
        this.game.audioHUD.setVisible(true);
    }

    private button(name: string, hover: string | null, x: number, y: number, w: number, h: number, label: string, action: () => void, arrow = false, disabled = false): void {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'startup-room-button'; button.setAttribute('aria-label', label); button.disabled = disabled;
        Object.assign(button.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, backgroundImage: `url("${this.asset(name)}")` });
        const layer = document.createElement('span'); layer.className = arrow ? 'startup-room-arrow' : 'startup-room-hover';
        if (arrow) layer.textContent = '^'; else if (hover) layer.style.backgroundImage = `url("${this.asset(hover)}")`;
        if (SocialLinks.some(([key]) => key === name)) {
            button.classList.add('startup-social');
            const base = `${import.meta.env.BASE_URL}assets/sprites/contact/`;
            button.style.setProperty('--mobile-social-image', `url("${base}${name}.png")`);
            if (hover) layer.style.setProperty('--mobile-social-hover', `url("${base}${hover}.png")`);
        }
        button.append(layer); if (name === 'credits') { const t = document.createElement('span'); t.className = 'startup-room-credit'; t.textContent = 'credits'; button.append(t); }
        button.addEventListener('pointerdown', (event) => { if (event.pointerType === 'touch') this.game.input.activeDevice = 'touch'; else if (event.pointerType === 'mouse') this.game.input.activeDevice = 'keyboard'; });
        button.addEventListener('click', () => { if (!this.leaving && !this.game.pause.isPaused && !this.game.transitions.isTransitioning) action(); });
        this.viewport.append(button); this.buttons.push({ button, hover: layer, alpha: 0 });
    }


    public update(dt: number): void {
        this.overlay.hidden = false; this.game.audioHUD.setPreset(window.matchMedia('(any-pointer: coarse)').matches ? 'default' : 'startup');
        this.skyline.tilePosition.x += config.skylineSpeed * dt;
        const blocked = this.leaving || this.game.pause.isPaused || this.game.transitions.isTransitioning; this.overlay.inert = blocked;
        const x = this.game.input.movement.x; const d = x > .5 ? 1 : x < -.5 ? -1 : 0;
        if (!blocked && d && d !== this.direction) { do { this.selection = (this.selection + d + this.buttons.length) % this.buttons.length; } while (this.buttons[this.selection].button.disabled); }
        this.direction = d;
        if (!blocked && this.game.input.justPressed('interact') && (this.game.input.activeDevice !== 'keyboard' || !(document.activeElement instanceof HTMLButtonElement))) this.buttons[this.selection].button.click();
        this.buttons.forEach((b, i) => { const active = !blocked && !b.button.disabled && (b.button.matches(':hover,:focus-visible') || (this.game.input.activeDevice === 'controller' && i === this.selection)); b.alpha += ((active ? 1 : 0) - b.alpha) * (1 - Math.exp(-config.hoverSpeed * dt)); b.hover.style.opacity = String(b.alpha); });
    }
    public exit(): void { this.game.audioHUD.setPreset('default'); }
}
