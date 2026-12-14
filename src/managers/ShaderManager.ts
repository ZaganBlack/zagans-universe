import { continuous, burst } from '../config/ShaderConfig';
import type { Game } from '../core/Game';
import { PauseConfig } from '../config/PauseConfig';
import { BadEndingShader, presets } from '../shaders/BadEndingShader';
import { UnifiedSurface } from '../shaders/UnifiedSurface';
export class ShaderManager {
    private renderer: BadEndingShader | null = null;
    private surface = new UnifiedSurface();
    private time = 0;
    private trigger = 100 + Math.random() * 200;
    private strong = false;
    private badPreset = 0;
    private audioReady = false;
    private game: Game;
    constructor(game: Game) { this.game = game; }
    initialize(): void {
        try {
            this.renderer = new BadEndingShader('');
            const canvas = this.renderer.canvas; canvas.className = 'unified-shader';
            document.body.append(canvas);
            canvas.addEventListener('webglcontextlost', () => { canvas.hidden = true; this.renderer = null; });
            this.game.display.app.ticker.add(t => this.update(Math.min(t.deltaMS / 1000, .1)), undefined, -100);
        } catch (error) { console.warn('Global shader unavailable', error); }
    }
    get performanceState(): string {
        if (!this.renderer) return 'unavailable';
        if (this.renderer.canvas.hidden) return 'OFF';
        return `ON ${this.surface.canvas.width} x ${this.surface.canvas.height}`;
    }
    async unlockAudio(): Promise<void> {
        try { await this.game.audio.loadSound('glitch_sizzle', 'glitch_sizzle.mp3'); this.audioReady = true; } catch (error) { console.warn('Glitch audio unavailable', error); }
    }
    setBadPreset(index: number): void { this.badPreset = index; }
    private update(dt: number): void {
        this.time += dt;
        const renderer = this.renderer; if (!renderer) return;
        let enabled = this.game.pause.shadersEnabled;
        if (!this.game.audioHUD) { try { const saved = localStorage.getItem(PauseConfig.storageKey); enabled = saved === null ? !window.matchMedia('(prefers-reduced-motion: reduce)').matches : saved !== 'false'; } catch { /* unavailable */ } }
        const room = this.game.rooms.currentRoom?.name;
        const bursts = room === 'startUp' || room === 'homePage' || room === 'aboutPage' || room === 'contactPage' || room === 'projectPage';
        if (bursts && enabled) { this.trigger -= dt * 60; if (this.trigger <= 0) this.trigger = 200 + Math.random() * 800; }
        else if (room === 'howToPlay' || room === 'musicPage') this.trigger = 100;
        const strong = !!(enabled && bursts && this.trigger <= 60);
        if (strong !== this.strong) { this.strong = strong; if (strong && this.audioReady) this.game.audio.playSound('glitch_sizzle'); else this.game.audio.stopSound('glitch_sizzle'); }
        renderer.canvas.hidden = !enabled;
        if (!enabled) return;
        try {
            const perf = this.game.performance;
            const composeStart = perf.start();
            const surface = this.surface.render(this.game.display.app.canvas);
            perf.end('composition', composeStart);
            const submitStart = perf.start();
            renderer.renderSurface(surface, this.time, room === 'badEnding' ? presets[this.badPreset] : strong ? burst : continuous);
            perf.end('submission', submitStart);
        }
        catch (error) { renderer.canvas.hidden = true; this.renderer = null; console.warn('Unified shader failed', error); }
    }
}
