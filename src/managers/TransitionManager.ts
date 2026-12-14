
import { showStartupFailure } from '../interfaces/navigation/StartupFailure';
import type { Game } from '../core/Game';
import type { Room } from '../core/Room';

import {
    TransitionConfig,
} from '../config/TransitionConfig';

type TransitionPhase =
    | 'idle'
    | 'fadeOut'
    | 'loading'
    | 'fadeIn';

export class TransitionManager {
    private game: Game;

    private overlay: HTMLDivElement;

    private phase: TransitionPhase = 'idle';

    private elapsed = 0;

    private preserveMusic = false;

    private alpha = 0;

    private destination: (() => Room) | null = null;

    constructor(game: Game) {
        this.game = game;

        this.overlay = document.createElement('div');

        this.overlay.className =
            'transition-overlay';

        this.overlay.setAttribute(
            'aria-hidden',
            'true'
        );

        this.overlay.hidden = true;
    }

    // ========================================
    // INITIALIZATION
    // ========================================

    public initialize(): void {
        const color = TransitionConfig.color
            .toString(16)
            .padStart(6, '0');

        this.overlay.style.backgroundColor =
            `#${color}`;

        document.body.append(this.overlay);

        this.setAlpha(0);
    }

    // ========================================
    // STATE
    // ========================================

    public get isTransitioning(): boolean {
        return this.phase !== 'idle';
    }

    public get fadeAlpha(): number {
        return this.alpha;
    }

    private setAlpha(alpha: number): void {
        this.alpha = Math.max(
            0,
            Math.min(1, alpha)
        );

        this.overlay.style.opacity =
            String(this.alpha);
    }

    // ========================================
    // START TRANSITION
    // ========================================

    public start(
        destination: () => Room,
        preserveMusic = false
    ): boolean {
        if (this.isTransitioning) {
            return false;
        }

        this.destination = destination;
        this.preserveMusic = preserveMusic;

        this.phase = 'fadeOut';

        this.elapsed = 0;

        this.setAlpha(0);

        this.overlay.hidden = false;

        if (!this.preserveMusic) this.game.audio.beginRoomTransition(TransitionConfig.fadeOutDuration);
        this.game.rooms.currentRoom
            ?.onTransitionStart();

        return true;
    }

    // ========================================
    // UPDATE
    // ========================================

    public update(deltaTime: number): void {
        switch (this.phase) {
            case 'idle':
            case 'loading':
                return;

            case 'fadeOut':
                this.updateFadeOut(deltaTime);
                break;

            case 'fadeIn':
                this.updateFadeIn(deltaTime);
                break;
        }
    }

    // ========================================
    // FADE TO BLACK
    // ========================================

    private updateFadeOut(
        deltaTime: number
    ): void {
        const duration =
            TransitionConfig.fadeOutDuration;

        this.elapsed += deltaTime;

        const progress = Math.min(
            this.elapsed / duration,
            1
        );

        this.setAlpha(progress);

        if (progress >= 1) {
            this.setAlpha(1);

            // The initial introduction must remain until fully covered.
            if (!this.game.rooms.currentRoom) {
                document.querySelector('.startup-screen')?.remove();
            }

            this.phase = 'loading';
            if (!this.preserveMusic) this.game.audio.coverRoomTransition();

            this.game.rooms.currentRoom?.onTransitionCovered();
            this.game.pause.onTransitionCovered();

            void this.loadDestination();
        }
    }

    // ========================================
    // LOAD DESTINATION ROOM
    // ========================================

    private async loadDestination(): Promise<void> {
        try {
            if (!this.destination) {
                throw new Error(
                    'No transition destination.'
                );
            }

            await this.game.rooms.changeRoom(
                this.destination(),
                this.preserveMusic
            );
        } catch (error) {
            console.error(
                'Room transition failed:',
                error
            );
            if (!this.game.rooms.currentRoom) showStartupFailure();
        } finally {
            this.destination = null;

            this.elapsed = 0;

            this.phase = 'fadeIn';
            if (!this.preserveMusic) this.game.audio.revealRoomTransition(TransitionConfig.fadeInDuration);
        }
    }

    // ========================================
    // FADE FROM BLACK
    // ========================================

    private updateFadeIn(
        deltaTime: number
    ): void {
        const duration =
            TransitionConfig.fadeInDuration;

        this.elapsed += deltaTime;

        const progress = Math.min(
            this.elapsed / duration,
            1
        );

        this.setAlpha(1 - progress);

        if (progress >= 1) {
            this.setAlpha(0);

            this.overlay.hidden = true;

            this.elapsed = 0;

            this.phase = 'idle';
            if (!this.preserveMusic) this.game.audio.endRoomTransition();
            this.preserveMusic = false;

            this.game.rooms.currentRoom
                ?.onTransitionEnd();
        }
    }
}
