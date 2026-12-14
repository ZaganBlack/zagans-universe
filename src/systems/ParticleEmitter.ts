import { Graphics } from 'pixi.js';

/** All distances are game pixels; speeds are pixels/second and times are seconds. */
export interface ParticleEmitterConfig {
    x: number; y: number; width: number; height: number;
    interval: readonly [number, number];
    lifetime: readonly [number, number];
    speed: readonly [number, number];
    direction: readonly [number, number];
    size: readonly [number, number];
    colors: readonly [number, number, number];
    opacity: readonly [number, number, number];
}
interface Particle { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; }
const random = (range: readonly [number, number]) => range[0] + Math.random() * (range[1] - range[0]);

/** Room-owned pixel emitter. The room's container destroys its graphics on exit. */
export class ParticleEmitter extends Graphics {
    private readonly config: ParticleEmitterConfig;
    private particles: Particle[] = [];
    private untilEmission = 0;
    constructor(config: ParticleEmitterConfig) { super(); this.config = config; }

    public update(dt: number): void {
        const c = this.config;
        this.untilEmission -= dt;
        // A minimum interval avoids an unbounded loop for zero-delay presets.
        while (this.untilEmission <= 0) {
            const angle = random(c.direction) * Math.PI / 180;
            const speed = random(c.speed);
            this.particles.push({ x: c.x + (Math.random() - .5) * c.width,
                y: c.y + (Math.random() - .5) * c.height,
                vx: Math.cos(angle) * speed, vy: -Math.sin(angle) * speed,
                age: 0, life: random(c.lifetime), size: random(c.size) });
            this.untilEmission += Math.max(1 / 60, random(c.interval));
        }
        this.clear();
        for (const p of this.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
        this.particles = this.particles.filter(p => p.age < p.life);
        for (const p of this.particles) {
            // Interpolate the original three color/alpha stops over particle lifetime.
            const progress = p.age / p.life * 2;
            const i = progress < 1 ? 0 : 1;
            const t = progress - i;
            const a = c.colors[i], b = c.colors[i + 1];
            const channel = (shift: number) => Math.round(((a >> shift) & 255) * (1-t) + ((b >> shift) & 255) * t);
            const color = (channel(16) << 16) | (channel(8) << 8) | channel(0);
            const alpha = c.opacity[i] * (1-t) + c.opacity[i+1] * t;
            this.rect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size)).fill({ color, alpha });
        }
    }
}
