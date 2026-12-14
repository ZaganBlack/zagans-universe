
import type { Game } from './Game';

import { LayerManager } from '../managers/LayerManager';

import { CollisionSystem } from '../systems/CollisionSystem';
import { DepthSystem } from '../systems/DepthSystem';
import { InteractionSystem } from '../systems/InteractionSystem';
import { ExitSystem } from '../systems/ExitSystem';

export abstract class Room {
    public readonly layers = new LayerManager();

    public readonly container = this.layers.root;

    public readonly collision = new CollisionSystem();
    public readonly depth = new DepthSystem();
    public readonly interactions = new InteractionSystem();
    public readonly exits = new ExitSystem();

    public abstract readonly name: string;

    public music: string | null = null;

    protected game: Game;

    constructor(game: Game) {
        this.game = game;
    }

    public async enter(): Promise<void> {
        // Called when entering the room.
    }

    public onActivated(): void { }

    /** Synchronize world-anchored DOM after the camera has moved. */
    public onCameraUpdated(): void { }

    public update(deltaTime: number): void {
        void deltaTime;
    }

    public get hasModalInterface(): boolean { return false; }
    public get blocksAudioControls(): boolean { return this.hasModalInterface; }
    public get canPause(): boolean { return false; }
    public onPause(): void { }
    public onResume(): void { }

    public onTransitionStart(): void {
        // Called when the outgoing fade begins.
    }

    public onTransitionCovered(): void {
        // Called when the outgoing room is fully covered.
    }

    public onTransitionEnd(): void {
        // Called when the incoming fade finishes.
    }


    public exit(): void {
        // Called when leaving the room.
    }

    public destroy(): void {
        this.exits.clear();
        this.interactions.clear();
        this.collision.clear();
        this.depth.clear();

        this.container.destroy({
            children: true,
        });
    }
}
