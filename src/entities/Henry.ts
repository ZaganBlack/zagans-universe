
import { AnimatedSprite, Texture } from 'pixi.js';

import type { Game } from '../core/Game';
import type { CollisionSystem } from '../systems/CollisionSystem';

import {
    HenryConfig,
    HenryDirections,
} from '../config/HenryConfig';

import type {
    HenryDirection,
} from '../config/HenryConfig';

export class Henry {
    public readonly sprite: AnimatedSprite;

    private game: Game;

    private direction: HenryDirection = 'Down';

    private animations = new Map<string, Texture[]>();

    private currentAnimation = '';

    private idleMultiplier = 0.9;
    private idleTimer = 2;

    private movementLocked = false;

    private collision: CollisionSystem | null = null;

    private scriptedMovement: {
        x: number;
        y: number;
    } | null = null;

    private lastMovement = {
        x: 0,
        y: 1,
    };

    private constructor(
        game: Game,
        animations: Map<string, Texture[]>
    ) {
        this.game = game;
        this.animations = animations;

        this.sprite = new AnimatedSprite(
            animations.get('Down_idle')!
        );

        this.sprite.anchor.set(0.5);

        this.sprite.scale.set(
            HenryConfig.sprite.scale
        );

        this.sprite.autoUpdate = false;
        this.sprite.loop = true;

        this.setAnimation('Down_idle');
    }

    public static async create(
        game: Game
    ): Promise<Henry> {
        const animations = new Map<string, Texture[]>();

        const tasks: Promise<void>[] = [];

        for (const direction of HenryDirections) {
            for (const idle of [false, true]) {
                const name =
                    direction + (idle ? '_idle' : '');

                const count = idle
                    ? HenryConfig.animation.idleFrames
                    : HenryConfig.animation.walkFrames;

                const frames = Array.from(
                    { length: count },
                    (_, index) =>
                        game.assets.loadTexture(
                            `henry_${name}_${index}`,
                            `sprites/henry/spr_henry${name}/${index}.png`
                        )
                );

                tasks.push(
                    Promise.all(frames).then((textures) => {
                        animations.set(name, textures);
                    })
                );
            }
        }

        await Promise.all(tasks);

        return new Henry(game, animations);
    }

    // ========================================
    // POSITION
    // ========================================

    public setPosition(
        x: number,
        y: number
    ): void {
        this.sprite.position.set(x, y);
    }

    // ========================================
    // MOVEMENT CONTROL
    // ========================================

    public setMovementLocked(
        locked: boolean
    ): void {
        this.movementLocked = locked;
    }

    public startScriptedMovement(
        x: number,
        y: number
    ): void {
        const length = Math.hypot(x, y);

        if (length === 0) {
            this.scriptedMovement = null;
            return;
        }

        this.scriptedMovement = {
            x: x / length,
            y: y / length,
        };
    }

    public continueLastMovement(): void {
        this.startScriptedMovement(
            this.lastMovement.x,
            this.lastMovement.y
        );
    }

    public stopScriptedMovement(): void {
        this.scriptedMovement = null;
    }

    public setFacingDirection(
        direction: HenryDirection
    ): void {
        this.direction = direction;

        this.setAnimation(`${direction}_idle`);
    }

    // ========================================
    // COLLISION
    // ========================================

    public setCollisionSystem(
        collision: CollisionSystem
    ): void {
        this.collision = collision;
    }

    public getCollisionBounds() {
        const scale = HenryConfig.sprite.scale;
        const mask = HenryConfig.collision;

        return {
            x: this.sprite.x + mask.offsetX * scale,
            y: this.sprite.y + mask.offsetY * scale,

            width: mask.width * scale,
            height: mask.height * scale,
        };
    }

    public getFeetPosition(): {
        x: number;
        y: number;
    } {
        const bounds = this.getCollisionBounds();

        return {
            x: bounds.x + bounds.width / 2,
            y: bounds.y + bounds.height,
        };
    }

    // ========================================
    // UPDATE
    // ========================================

    public update(deltaTime: number): void {
        // Scripted movement takes priority over
        // normal player input and movement locks.

        const movement = this.scriptedMovement
            ?? (
                this.movementLocked
                    ? { x: 0, y: 0 }
                    : this.game.input.movement
            );

        const oldX = this.sprite.x;
        const oldY = this.sprite.y;

        const moveX =
            movement.x *
            HenryConfig.movementSpeed *
            deltaTime;

        const moveY =
            movement.y *
            HenryConfig.movementSpeed *
            deltaTime;

        const scale = HenryConfig.sprite.scale;
        const mask = HenryConfig.collision;

        // Apply movement and collision detection.

        if (this.collision) {
            const result = this.collision.move(
                oldX,
                oldY,
                moveX,
                moveY,
                {
                    offsetX: mask.offsetX * scale,
                    offsetY: mask.offsetY * scale,

                    width: mask.width * scale,
                    height: mask.height * scale,
                }
            );

            this.sprite.position.set(
                result.x,
                result.y
            );
        } else {
            this.sprite.x += moveX;
            this.sprite.y += moveY;
        }

        // Calculate actual movement after collision.

        const actualX = this.sprite.x - oldX;
        const actualY = this.sprite.y - oldY;

        const length = Math.hypot(
            actualX,
            actualY
        );

        const moving = length > 0.001;

        if (moving) {
            // Remember the last valid movement direction.

            this.lastMovement = {
                x: actualX / length,
                y: actualY / length,
            };

            // Update facing direction.

            this.direction = this.getDirection(
                actualX,
                actualY
            );

            // Play walking animation.

            this.setAnimation(this.direction);
        } else {
            // Update idle animation timing.

            this.idleTimer -= deltaTime;

            if (this.idleTimer <= 0) {
                this.idleMultiplier =
                    0.6 + Math.random() * 0.3;

                this.idleTimer = 1;
            }

            // Play idle animation.

            this.setAnimation(
                `${this.direction}_idle`
            );
        }

        // Update animation speed.

        // Match the walk cycle to distance actually travelled,
        // including analog input and collision-limited movement.
        const fullSpeedDistance =
            HenryConfig.movementSpeed * deltaTime;

        const walkSpeedRatio = fullSpeedDistance > 0
            ? Math.min(1, length / fullSpeedDistance)
            : 0;

        // Normalized exponential ease-out; 0 gives a linear curve.
        const curveIntensity: number = 2.0;
        const animationRatio = curveIntensity === 0
            ? walkSpeedRatio
            : Math.expm1(-curveIntensity * walkSpeedRatio) /
            Math.expm1(-curveIntensity);

        const fps = moving
            ? HenryConfig.animation.walkFPS * animationRatio
            : HenryConfig.animation.idleFPS *
            this.idleMultiplier;

        this.sprite.animationSpeed = fps / 60;

        this.sprite.update({
            deltaTime: deltaTime * 60,
        } as Parameters<AnimatedSprite['update']>[0]);
    }

    // ========================================
    // ANIMATION
    // ========================================

    private setAnimation(name: string): void {
        if (this.currentAnimation === name) {
            return;
        }

        const textures = this.animations.get(name);

        if (!textures) {
            throw new Error(
                `Missing Henry animation: ${name}`
            );
        }

        this.currentAnimation = name;

        this.sprite.textures = textures;

        this.sprite.gotoAndPlay(0);
    }

    private getDirection(
        x: number,
        y: number
    ): HenryDirection {
        const angle = Math.atan2(y, x);

        const index =
            (Math.round(angle / (Math.PI / 4)) + 8) % 8;

        const directions: HenryDirection[] = [
            'Right',
            'DownRightDiag',
            'Down',
            'DownLeftDiag',
            'Left',
            'UpLeftDiag',
            'Up',
            'UpRightDiag',
        ];

        return directions[index]!;
    }
}
