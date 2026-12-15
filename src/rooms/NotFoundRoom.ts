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

    private get isMobile(): boolean {
        return navigator.maxTouchPoints > 0 &&
            window.matchMedia('(pointer: coarse)').matches;
    }

    private mobileLayoutKey = '';

    private updateMobileLayout(): void {
        const mobile = this.isMobile;
        const portrait = window.innerHeight > window.innerWidth;
        const key = `${mobile}:${portrait}`;

        if (key === this.mobileLayoutKey) return;
        this.mobileLayoutKey = key;

        this.heading.style.fontSize = mobile
            ? (portrait ? 120 : 100) : 72;

        this.caption.style.fontSize = mobile
            ? (portrait ? 64 : 48) : 28;

        this.dialogue.style.fontSize = mobile
            ? (portrait ? 64 : 48) : 32;

        this.caption.style.wordWrap = mobile;
        this.caption.style.wordWrapWidth = 1500;

        this.dialogue.style.wordWrapWidth = mobile
            ? 1500 : 1100;

        this.heading.position.set(960, mobile ? 240 : 300);
        this.caption.position.set(960, mobile ? 370 : 385);
        this.dialogue.position.set(960, mobile ? 210 : 260);
    }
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
        halo.filters = [new BlurFilter({ strength: 48, quality: this.isMobile ? 2 : 4 })];
        halo.alpha = 0.65;
        const bloom = new Graphics().rect(900, 390, 120, 150).fill(0xffffff);
        bloom.filters = [new BlurFilter({ strength: 14, quality: this.isMobile ? 2 : 4 })];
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
        this.updateMobileLayout();
        this.syncReflection();
    }
    public onActivated(): void { this.game.audioHUD.setVisible(false); }
    private portraitCameraLayout = false;

    public onCameraUpdated(): void {
        const mobile = window.matchMedia('(any-pointer: coarse)').matches;
        const screen = this.game.display.app.screen;
        const zoom = this.container.scale.x;

        if (!mobile || zoom <= 0) {
            if (this.portraitCameraLayout) {
                this.portraitCameraLayout = false;
                this.layers.ui.scale.set(1);
                this.layers.ui.position.set(0);
                this.mobileLayoutKey = '';
                this.heading.style.letterSpacing = 12;
                this.updateMobileLayout();
            }
            return;
        }

        this.portraitCameraLayout = true;

        // Cancel the camera transform for dialogue and headings.
        this.layers.ui.scale.set(1 / zoom);
        this.layers.ui.position.set(
            -this.container.x / zoom,
            -this.container.y / zoom
        );

        const canvas = this.game.display.app.canvas;
        const cssWidth = canvas.getBoundingClientRect().width;
        const density = screen.width / Math.max(1, cssWidth);

        const portrait = screen.height > screen.width;

        this.heading.style.fontSize = 34 * density;
        this.heading.style.letterSpacing = 4 * density;
        this.caption.style.fontSize = 16 * density;
        this.dialogue.style.fontSize = 19 * density;

        this.caption.style.wordWrap = true;
        this.caption.style.wordWrapWidth = screen.width * 0.85;
        this.dialogue.style.wordWrapWidth = screen.width * 0.85;

        this.heading.position.set(
            screen.width / 2,
            screen.height * 0.22
        );

        this.caption.position.set(
            screen.width / 2,
            screen.height * 0.32
        );

        this.dialogue.position.set(
            screen.width / 2,
            screen.height * (portrait ? 0.23 : 0.20)
        );
    }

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
        this.updateMobileLayout();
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

            // Keep the complete doorway inside the mobile play area.
            if (this.isMobile) {
                this.doorX = Math.max(180, Math.min(1740, this.doorX));
                this.doorY = Math.max(260, Math.min(900, this.doorY));
            }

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
                interval: this.isMobile ? [0.14, 0.24] : [0.06, 0.14],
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
