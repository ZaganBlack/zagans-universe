import { Container, Graphics, Sprite } from 'pixi.js';
import { InteractionPrompt } from '../interfaces/shared/InteractionPrompt';
import { InteractionConfig, type ProximityPromptOptions } from '../config/InteractionConfig';
import { Room } from './Room';
import { Henry } from '../entities/Henry';

export interface TerminalConfig {
    id: string; x: number; y: number; texture: string;
    label?: string; highlight?: string; depthOffset: number;
    prompt?: ProximityPromptOptions;
    radius?: number;
    collision?: { x: number; y: number; width: number; height: number };
}

/** Shared setup and update loop for rooms where Henry can walk. Coordinates are in 1920×1080 game space. */
export abstract class ExplorableRoom extends Room {
    protected player!: Henry;
    public get cameraTarget(): { x: number; y: number } { return this.player.sprite.position; }
    private collisionDebug?: Graphics;
    private collisionDebugWalls?: Graphics;
    private prompts: { id: string; view: Container; fadeSpeed: number }[] = [];
    public get canPause(): boolean { return true; }

    protected async spawnPlayer(x: number, y: number): Promise<void> {
        this.player = await Henry.create(this.game);
        this.player.setPosition(x, y);
        this.player.setCollisionSystem(this.collision);
        this.player.setMovementLocked(true);
        this.layers.entities.addChild(this.player.sprite);
        this.depth.register(this.player.sprite, 64);
    }

    /** A terminal owns a sprite, a physical base, and an interaction zone. */
    protected addTerminal(config: TerminalConfig, action?: () => void): Container {
        const { x, y, texture, depthOffset } = config;
        const sprite = new Sprite(this.game.assets.getTexture(texture));
        sprite.anchor.set(0.5);
        // Sort the whole exhibit at its stationary base; children animate locally.
        const exhibit = new Container();
        exhibit.position.set(x, y);
        exhibit.addChild(sprite);
        this.layers.entities.addChild(exhibit);
        this.depth.register(exhibit, depthOffset);
        const mask = config.collision ?? InteractionConfig.proximity.collision;
        this.collision.addSolid({ ...mask, x: x + mask.x, y: y + mask.y });
        if (action) this.addProximityAction(config, action);
        return exhibit;
    }

    /** Register a prompt and action without creating a sprite or collision. */
    protected addProximityAction(config: Pick<TerminalConfig, 'id' | 'x' | 'y' | 'label' | 'highlight' | 'radius' | 'prompt'>, action: () => void): void {
        const { id, x, y } = config;
        const label = config.prompt?.label ?? config.label ?? '';
        const highlight = config.prompt?.highlight ?? config.highlight ?? '';
        const prompt = InteractionPrompt.proximity(label, highlight, x, y, config.prompt);
        this.layers.ui.addChild(prompt);
        this.prompts.push({ id, view: prompt, fadeSpeed: config.prompt?.fadeSpeed ?? InteractionConfig.proximity.fadeSpeed });
        this.interactions.register({ id, x, y: y + InteractionConfig.proximity.centerOffsetY, radius: config.radius ?? InteractionConfig.proximity.radius,
            prompt: label + highlight, enabled: true, onInteract: action });
    }

    protected configureHUD(): void {
        this.game.audioHUD.setPreset('default');
        this.game.audioHUD.resetPositions();
        this.game.audioHUD.setVisible(true);
    }

    public onPause(): void { this.player?.setMovementLocked(true); }
    public onResume(): void { this.player?.setMovementLocked(false); }
    public onTransitionStart(): void { this.player?.setMovementLocked(true); }
    public onTransitionCovered(): void { this.player?.stopScriptedMovement(); }
    public onTransitionEnd(): void { this.player?.setMovementLocked(false); }

    public update(dt: number): void {
        const blocked = this.hasModalInterface || this.game.pause.isPaused || this.game.transitions.isTransitioning;
        this.player.setMovementLocked(blocked);
        this.player.update(dt);
        if (new URLSearchParams(window.location.search).get('collision') === '1') {
            if (!this.collisionDebugWalls) {
                this.collisionDebugWalls = new Graphics();
                for (const polygon of this.collision.getPolygons()) {
                    this.collisionDebugWalls.poly(polygon.flatMap(p => [p.x,p.y])).fill({color:0xff4040,alpha:0.18}).stroke({color:0xff4040,width:1});
                }
                this.layers.debug.addChild(this.collisionDebugWalls);
                this.collisionDebug = new Graphics();
                this.layers.debug.addChild(this.collisionDebug);
            }
            const b = this.player.getCollisionBounds();
            this.collisionDebug?.clear().rect(b.x,b.y,b.width,b.height).fill({color:0x40ff80,alpha:0.25}).stroke({color:0x40ff80,width:2});
        }
        this.interactions.setEnabled(!blocked);
        this.exits.setEnabled(!blocked);
        const feet = this.player.getFeetPosition();
        this.interactions.update(feet.x, feet.y);
        const active = this.interactions.getActiveZone();
        for (const { id, view, fadeSpeed } of this.prompts) {
            InteractionPrompt.updateProximity(view, active?.id === id, dt, fadeSpeed);
        }
        if (blocked) return;
        // Walk-through exits retain Henry's last movement during the outgoing fade.
        const exit = this.exits.detect(feet.x, feet.y);
        if (exit && this.game.transitions.start(exit.destination)) {
            this.player.continueLastMovement();
            return;
        }
        if (this.game.input.justPressed('interact')) this.interactions.interact();
    }
}
