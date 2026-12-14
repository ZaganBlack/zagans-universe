import { PerformanceManager } from '../managers/PerformanceManager';
import { CameraManager } from '../managers/CameraManager';
import { ShaderManager } from '../managers/ShaderManager';
import { PauseManager } from '../managers/PauseManager';

import { DisplayManager } from '../managers/DisplayManager';

import { InputManager } from '../managers/InputManager';

import { AssetManager } from '../managers/AssetManager';

import { RoomManager } from '../managers/RoomManager';

import { TransitionManager } from '../managers/TransitionManager';

import { AudioManager } from '../managers/AudioManager';

import { TouchControls } from '../interfaces/navigation/TouchControls';

import { StartupScreen } from '../interfaces/navigation/StartupScreen';

import { AudioHUD } from '../interfaces/audio/AudioHUD';

import { RouteManager } from '../managers/RouteManager';

export class Game {
    public readonly display: DisplayManager;
    public readonly performance: PerformanceManager;
    public readonly camera: CameraManager;

    public readonly input: InputManager;

    public readonly assets: AssetManager;

    public readonly rooms: RoomManager;
    public readonly routes: RouteManager;

    public readonly transitions: TransitionManager;

    public readonly audio: AudioManager;

    public readonly pause: PauseManager;
    public audioHUD!: AudioHUD;
    public readonly shaders: ShaderManager;

    constructor(container: HTMLElement) {
        this.display = new DisplayManager(
            container
        );

        this.camera = new CameraManager(this);
        this.input = new InputManager();

        this.assets = new AssetManager();

        this.audio = new AudioManager();

        this.rooms = new RoomManager(this);
        this.routes = new RouteManager(this);
        this.pause = new PauseManager(this);
        this.shaders = new ShaderManager(this);
        this.performance = new PerformanceManager(this);

        this.transitions = new TransitionManager(
            this
        );
    }

    // ========================================
    // INITIALIZATION
    // ========================================

    public async initialize(): Promise<void> {
        await this.display.initialize();

        this.transitions.initialize();
        this.shaders.initialize();
        this.performance.initialize();

        // Browser audio unlock.

        await StartupScreen.show(
            async () => {
                await this.audio.unlock();
                void this.shaders.unlockAudio();
            }, this.input
        );

        // Load interface font.

        await document.fonts
            .load('400 28px "Chakra Petch"')
            .catch(() => []);

        // Mobile controls.

        new TouchControls(this.input);

        // Global audio interface.

        this.audioHUD = new AudioHUD(this);
        this.audioHUD.setVisible(false);
        this.pause.initialize();

        // Initial room.

        this.routes.initialize();
        // Main game loop.

        this.display.app.ticker.add(
            ticker => {
                const deltaTime = Math.min(
                    ticker.deltaMS / 1000,
                    0.1
                );

                const start = this.performance.start();
                this.update(deltaTime);
                this.performance.end('update', start);
            }
        );
    }

    // ========================================
    // GAME LOOP
    // ========================================


    private update(deltaTime: number): void {
        const audioRooms = ['startUp', 'homePage', 'aboutPage', 'projectPage', 'musicPage', 'contactPage'];
        const reserveDpad = audioRooms.includes(this.rooms.roomName ?? '') && !this.pause.isPaused && !this.rooms.currentRoom?.blocksAudioControls && !this.transitions.isTransitioning;
        this.input.update(reserveDpad);
        this.routes.update();
        this.pause.update(deltaTime);

        const wasTransitioning = this.transitions.isTransitioning;

        // One room update per frame, including during fades.
        this.rooms.update(deltaTime);
        this.camera.update(deltaTime);
        this.rooms.currentRoom?.onCameraUpdated();

        // A transition started by this frame's room update
        // begins advancing on the next frame.
        if (wasTransitioning) {
            this.transitions.update(deltaTime);
        }

        this.audioHUD.element.inert = this.pause.isPaused ||
            (this.rooms.currentRoom?.blocksAudioControls ?? false) ||
            this.transitions.isTransitioning;
        this.audioHUD.update(deltaTime, reserveDpad && !this.audioHUD.element.inert);
    }
}
