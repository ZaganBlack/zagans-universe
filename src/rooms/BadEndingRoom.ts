import { clamp01 } from '../utils/math';
import { FixedRoom } from '../core/FixedRoom';
import type { Game } from '../core/Game';
import { HowToPlayRoom } from './HowToPlayRoom';

export class BadEndingRoom extends FixedRoom {
    public readonly name = 'badEnding';
    private error = document.createElement('div');
    private first = document.createElement('div');
    private second = document.createElement('div');
    private yes = document.createElement('button');
    private arrow = document.createElement('span');
    private elapsed = 0;
    private leaving = false;
    private started = false;
    private glitching = false;
    private trigger = 100;
    private arrowAlpha = 0;
    constructor(game: Game) { super(game); }
    public async enter(): Promise<void> {
        this.overlay.className = 'bad-ending';
        this.viewport.className = 'startup-room-viewport';
        this.overlay.append(this.viewport);
        this.error.className = 'bad-ending-error';
        this.error.textContent = 'SYSTEM ERROR';
        this.first.className = 'bad-ending-line';
        this.first.textContent = 'one more time...';
        this.first.style.top = '464px';
        this.second.className = 'bad-ending-line';
        this.second.textContent = 'are you ready...?';
        this.second.style.top = '369px';
        this.yes.type = 'button';
        this.yes.className = 'startup-room-button bad-ending-yes';
        this.yes.setAttribute('aria-label', 'yes');
        this.yes.style.backgroundImage = `url("${import.meta.env.BASE_URL}assets/sprites/startup/yes.png")`;
        this.yes.disabled = true;
        this.arrow.className = 'startup-room-arrow';
        this.arrow.textContent = '^';
        this.yes.append(this.arrow);
        this.yes.addEventListener('click', () => this.advance());
        this.viewport.append(this.error, this.first, this.second, this.yes);
        this.mountOverlay();
        await Promise.all([
            document.fonts.load('700 152px "Chakra Petch"'),
            document.fonts.load('400 77px "Chakra Petch"'),
        ]).catch(() => []);
        this.game.shaders.setBadPreset(0);
        this.bindOverlayViewport();
        this.game.audioHUD.setVisible(false);
        document.body.classList.add('bad-ending-active');
    }
    private advance(): void {
        if (this.leaving || this.yes.disabled) return;
        this.leaving = this.game.transitions.start(() => new HowToPlayRoom(this.game));
        if (this.leaving) this.yes.disabled = true;
    }
    public update(dt: number): void {
        if (this.leaving) {
            // Keep the original final glitch preset animating beneath the fade.
            // RoomManager destroys this room only after the screen is covered.
            this.elapsed += dt;
            this.game.shaders.setBadPreset(2);
            return;
        }
        if (!this.started) { this.started = true; this.game.audio.playSound('no_cutscene'); }
        this.elapsed += dt;
        const t = this.elapsed;
        this.error.hidden = t >= 5;
        if (t < 5) {
            this.trigger -= dt * 60;
            if (this.trigger <= 0.6) this.trigger = 60 + Math.floor(Math.random() * 31);
        }
        const strong = t < 5 && (t >= 4 || this.trigger <= 50);
        if (strong !== this.glitching) {
            this.glitching = strong;
            if (strong && this.game.pause.shadersEnabled) this.game.audio.playSound('glitches');
            else this.game.audio.stopSound('glitches');
        }
        if (t >= 5) this.game.audio.stopSound('no_cutscene');
        this.first.style.opacity = String(t < 12 ? clamp01((t - 6) * 0.6) : clamp01(1 - (t - 12) * 0.6));
        this.second.style.opacity = String(clamp01((t - 15) * 0.6));
        this.yes.style.opacity = String(clamp01((t - 16) * 0.6));
        this.yes.disabled = t < 16;
        const hover = t >= 17.67 && (this.yes.matches(':hover,:focus-visible') || this.game.input.activeDevice === 'controller');
        this.arrowAlpha += ((hover ? 1 : 0) - this.arrowAlpha) * (1 - Math.exp(-8 * dt));
        this.arrow.style.opacity = String(this.arrowAlpha);
        this.game.shaders.setBadPreset(t >= 5 ? 2 : strong ? 1 : 0);
        if (!this.yes.disabled && this.game.input.justPressed('interact')) this.advance();
    }
    public destroy(): void {
        this.game.audio.stopSound('no_cutscene');
        this.game.audio.stopSound('glitches');
        document.body.classList.remove('bad-ending-active');
        super.destroy();
    }
}
