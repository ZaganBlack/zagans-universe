import { BlurFilter, Container, Graphics, Sprite, Text } from 'pixi.js';
import { ExplorableRoom } from '../core/ExplorableRoom';
import type { Game } from '../core/Game';
import { HomeRoom } from './HomeRoom';
import { ParticleEmitter } from '../systems/ParticleEmitter';
import { DoorParticles } from '../config/ParticleConfig';
import { notFoundNarrative, doorRevealIndex, returningNarrative, returningDoorRevealIndex } from '../data/NotFoundNarrative';

export class NotFoundRoom extends ExplorableRoom {
    public readonly name = 'notFoundPage';
    private reflection!: Sprite;
    private heading!: Text;
    private caption!: Text;
    private dialogue!: Text;
    private door!: Container;
    private doorCore!: Graphics;
    private doorParticles?: ParticleEmitter;
    private started = false;
    private returning = false;

    private get cues() {
        return this.returning ? returningNarrative : notFoundNarrative;
    }

    private get revealIndex(): number {
        return this.returning ? returningDoorRevealIndex : doorRevealIndex;
    }
    private distance = 0;
    private line = 0;
    private elapsed = 0;
    private revealed = false;
    private lastDirectionX = 0;
    private lastDirectionY = -1;
    private doorX = 960;
    private doorY = 540;
    private readonly doorSpawnDistance = 340;
    private revealTime = 0;
    private leaving = false;
    public get journeyProgress(): number {
        return this.revealed ? 1 : Math.min(0.99, (this.line + Math.min(1, this.elapsed / 6)) / this.revealIndex);
    }
    public get doorRevealed(): boolean { return this.revealed; }
    public get narrativeStage(): number { return this.cues[this.line]?.act ?? 5; }
    constructor(game: Game) { super(game); }

    public async enter(): Promise<void> {
        try {
            this.returning = localStorage.getItem('zagan.404.completed') === 'true';
        } catch {
            this.returning = false;
        }
        await document.fonts.load('400 28px "Chakra Petch"').catch(() => []);
        await this.spawnPlayer(960, 620);
        this.reflection = new Sprite(this.player.sprite.texture);
        this.reflection.anchor.set(0.5);
        this.reflection.alpha = 0.18;
        this.layers.environment.addChild(this.reflection);
        this.door = new Container();
        const halo = new Graphics().rect(900, 390, 120, 150).fill(0xffffff);
        halo.filters = [new BlurFilter({ strength: 48, quality: 4 })];
        halo.alpha = 0.65;
        const bloom = new Graphics().rect(900, 390, 120, 150).fill(0xffffff);
        bloom.filters = [new BlurFilter({ strength: 14, quality: 4 })];
        const reflection = new Graphics();
        for (let i = 0; i < 48; i++) {
            const t = i / 48;
            const width = 120 + t * 40;
            reflection.rect(960 - width / 2, 540 + i * 2, width, 2)
                .fill({ color: 0xffffff, alpha: 0.45 * (1 - t) ** 2 });
        }
        const core = new Graphics().rect(900, 390, 120, 150).fill(0xffffff);
        this.door.addChild(halo, bloom, reflection);
        this.doorCore = core;
        this.doorCore.alpha = 0;
        this.layers.entities.addChild(this.doorCore);
        this.depth.register(this.doorCore, 540);
        this.door.alpha = 0;
        this.layers.environment.addChild(this.door);
        this.heading = new Text({ text: '404 ERROR', style: {
            fontFamily: 'Chakra Petch', fontSize: 72, fontWeight: '300',
            letterSpacing: 12, fill: 0xffffff, align: 'center'
        }});
        this.caption = new Text({ text: this.returning
                ? "It seems you've gotten lost again."
                : "It seems you've gotten lost.", style: {
            fontFamily: 'Chakra Petch', fontSize: 28, fill: 0xaaaaaa, align: 'center'
        }});
        this.dialogue = new Text({ text: '', style: {
            fontFamily: 'Chakra Petch', fontSize: 32, fill: 0xffffff,
            align: 'center', wordWrap: true, wordWrapWidth: 1100
        }});
        this.heading.anchor.set(0.5);
        this.caption.anchor.set(0.5);
        this.dialogue.anchor.set(0.5);
        this.heading.position.set(960, 300);
        this.caption.position.set(960, 385);
        this.dialogue.position.set(960, 260);
        this.dialogue.alpha = 0;
        this.layers.ui.addChild(this.heading, this.caption, this.dialogue);
        this.syncReflection();
    }
    public onActivated(): void { this.game.audioHUD.setVisible(false); }
    private syncReflection(): void {
        const sprite = this.player.sprite;
        this.reflection.texture = sprite.texture;
        this.reflection.scale.set(sprite.scale.x, -sprite.scale.y * 0.7);
        this.reflection.position.set(sprite.x, sprite.y + sprite.height * 0.85);

        // Illuminate Henry's reflection relative to the doorway.
        const lightDistance = Math.hypot(
            sprite.x - this.doorX,
            sprite.y - this.doorY
        );

        const lightRadius = 500;

        const proximity = Math.max(
            0, 1 - lightDistance / lightRadius
        );

        const illumination = this.revealed
            ? Math.pow(proximity, 1.5) * this.door.alpha
            : 0;

        this.reflection.alpha = 0.18 + illumination * 0.42;

    }
    public update(dt: number): void {
        const { x, y } = this.player.sprite;
        super.update(dt);
        const sprite = this.player.sprite;
        if (this.game.pause.isPaused || this.game.transitions.isTransitioning) {
            this.syncReflection();
            return;
        }
        const moved = Math.hypot(sprite.x - x, sprite.y - y);
        if (moved > 0.01) {
            this.started = true;
            this.distance += moved;
            this.lastDirectionX = (sprite.x - x) / moved;
            this.lastDirectionY = (sprite.y - y) / moved;
        }
        if (!this.revealed) {
            sprite.position.set(960 + (sprite.x - 960) * Math.exp(-dt * 2),
                620 + (sprite.y - 620) * Math.exp(-dt * 2));
        } else {
            sprite.position.set(
                Math.max(Math.min(100, this.doorX - 80),
                    Math.min(Math.max(1820, this.doorX + 80), sprite.x)),
                Math.max(Math.min(180, this.doorY - 80),
                    Math.min(Math.max(1000, this.doorY + 80), sprite.y))
            );
            this.revealTime += dt;
            this.door.alpha = Math.min(1, this.revealTime / 1.4);
            this.doorCore.alpha = this.door.alpha;

            if (this.doorParticles) {
                this.doorParticles.alpha = this.door.alpha;
                this.doorParticles.update(dt);
            }
        }
        this.syncReflection();
        if (!this.started) return;
        this.heading.alpha = Math.max(0, this.heading.alpha - dt * 0.65);
        this.caption.alpha = this.heading.alpha;
        if (this.heading.alpha > 0) return;
        this.updateNarrative(dt);
        if (this.revealed && this.revealTime >= 1.0 && !this.leaving &&
            this.isEnteringDoor(sprite.x, sprite.y)) {
            this.leaving = this.game.transitions.start(() => new HomeRoom(this.game));
            if (this.leaving) {
                try {
                    localStorage.setItem('zagan.404.completed', 'true');
                } catch {
                    // Storage may be unavailable.
                }
            }
        }
    }
    private isEnteringDoor(x: number, y: number): boolean {
        const left = this.doorX - 60;
        const right = this.doorX + 60;
        const top = this.doorY - 150;
        const bottom = this.doorY;

        const nearestX = Math.max(left, Math.min(right, x));
        const nearestY = Math.max(top, Math.min(bottom, y));

        return Math.hypot(x - nearestX, y - nearestY) < 25;
    }

    private updateNarrative(dt: number): void {
        if (this.line === this.revealIndex && !this.revealed) {
            const sprite = this.player.sprite;

            this.doorX = sprite.x +
                this.lastDirectionX * this.doorSpawnDistance;

            this.doorY = sprite.y +
                this.lastDirectionY * this.doorSpawnDistance;

            this.door.position.set(
                this.doorX - 960,
                this.doorY - 540
            );

            this.doorCore.position.copyFrom(this.door.position);

            // White fragments of light surrounding the doorway.
            this.doorParticles = new ParticleEmitter({
                ...DoorParticles,
                x: this.doorX,
                y: this.doorY - 75,
                width: 180,
                height: 190,
                interval: [0.06, 0.14],
                lifetime: [2, 5],
                speed: [8, 24],
                direction: [25, 155],
                size: [1, 4],
                colors: [0xffffff, 0xffffff, 0xffffff],
                opacity: [0, 0.85, 0]
            });

            this.doorParticles.alpha = 0;
            this.layers.effects.addChild(this.doorParticles);
            this.revealed = true;
            this.dialogue.alpha = 0;
        }
        if (this.revealed && this.revealTime < 1.0) return;
        const cue = this.cues[this.line];
        if (!cue || this.distance < cue.distance) return;
        const hold = Math.max(2.2, cue.text.length / 19);
        const end = 0.9 + hold + 1.1;
        this.elapsed += dt;
        this.dialogue.text = cue.text;
        this.dialogue.alpha = Math.max(0, Math.min(1, this.elapsed / 0.9, (end - this.elapsed) / 1.1));
        const nextCue = this.cues[this.line + 1];
        const pause = this.line + 1 === this.revealIndex
            ? 2
            : nextCue && nextCue.act !== cue.act
                ? 4
                : 0.65;

        if (this.elapsed >= end + pause) {
            this.dialogue.alpha = 0;
            this.line++;
            this.elapsed = 0;
        }
    }
}
