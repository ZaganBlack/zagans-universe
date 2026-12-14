import { PerformanceConfig } from '../config/PerformanceConfig';
import { PerformanceHUD } from '../interfaces/shared/PerformanceHUD';
import type { Game } from '../core/Game';

type Metric = 'update' | 'composition' | 'submission';
export class PerformanceManager {
    readonly enabled = PerformanceConfig.enabled && new URLSearchParams(location.search).get(PerformanceConfig.queryParameter) === '1';
    private hud: PerformanceHUD | null = null;
    private lastFrame = 0;
    private windowStart = 0;
    private frames = 0;
    private elapsed = 0;
    private worst = 0;
    private sums = { update: 0, composition: 0, submission: 0 };
    private counts = { update: 0, composition: 0, submission: 0 };
    private game: Game;
    constructor(game: Game) { this.game = game; }
    initialize(): void {
        if (!this.enabled) return;
        this.hud = new PerformanceHUD();
        document.addEventListener('visibilitychange', () => this.reset());
        this.game.display.app.ticker.add(() => this.frame(), undefined, -200);
    }
    start(): number { return this.enabled ? performance.now() : 0; }
    end(metric: Metric, start: number): void {
        if (!this.enabled || document.hidden) return;
        this.sums[metric] += performance.now() - start;
        this.counts[metric]++;
    }
    private reset(): void {
        this.lastFrame = this.windowStart = this.frames = this.elapsed = this.worst = 0;
        this.sums = { update: 0, composition: 0, submission: 0 };
        this.counts = { update: 0, composition: 0, submission: 0 };
    }
    private frame(): void {
        if (document.hidden) return;
        const now = performance.now();
        if (!this.lastFrame) { this.lastFrame = this.windowStart = now; return; }
        const dt = now - this.lastFrame;
        this.lastFrame = now;
        this.frames++; this.elapsed += dt; this.worst = Math.max(this.worst, dt);
        if (now - this.windowStart < PerformanceConfig.refreshMilliseconds) return;
        const mean = (key: Metric) => this.counts[key] ? `${(this.sums[key] / this.counts[key]).toFixed(2)} ms` : '—';
        const canvas = this.game.display.app.canvas;
        const shader = this.game.shaders.performanceState;
        const audio = this.game.audio.resourceCounts;
        this.hud?.update([
            'ZAGAN / PERFORMANCE',
            `FPS ${(1000 * this.frames / this.elapsed).toFixed(1)}`,
            `Frame ${(this.elapsed / this.frames).toFixed(2)} ms | max ${this.worst.toFixed(2)}`,
            `Game update ${mean('update')}`,
            `Composition ${mean('composition')}`,
            `Shader CPU ${mean('submission')}`,
            `World ${canvas.width} x ${canvas.height}`,
            `Shader ${shader}`,
            `Texture keys ${this.game.assets.textureCount}`,
            `Music tracks ${audio.tracks} | SFX buffers ${audio.sounds}`,
            `Active SFX ${audio.active}`,
            `Room ${this.game.rooms.currentRoom?.name ?? 'startup screen'}`,
        ].join('\n'));
        this.reset(); this.lastFrame = this.windowStart = now;
    }
}
