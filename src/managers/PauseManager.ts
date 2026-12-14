import { controllerLabels } from '../data/ControllerLabels';
import type { Game } from '../core/Game';
import { PauseConfig } from '../config/PauseConfig';
import { StartupRoom } from '../rooms/StartupRoom';
import { PauseMenu } from '../interfaces/navigation/PauseMenu';

export class PauseManager {
    private game: Game;
    private menu!: PauseMenu;
    private direction = 0;
    private shader = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    constructor(game: Game) { this.game = game; }
    public initialize(): void {
        try { const saved = localStorage.getItem(PauseConfig.storageKey); if (saved !== null) this.shader = saved !== 'false'; } catch { /* storage unavailable */ }
        this.menu = new PauseMenu(this.game.display.app.canvas, () => this.toggleShader(), () => this.returnToStartup());
        this.menu.setShader(this.shader);
        this.menu.setReturnAvailable(false);
    }
    public get isPaused(): boolean { return this.menu?.active ?? false; }
    public get shadersEnabled(): boolean { return this.shader; }
    private returnToStartup(): void {
        const room = this.game.rooms.currentRoom;
        if (!this.isPaused || !room?.canPause || this.game.transitions.isTransitioning) return;
        if (room.name === 'startUp') {
            window.alert('you are already in the start up room silly');
            return;
        }
        this.game.transitions.start(() => new StartupRoom(this.game));
    }
    public onTransitionCovered(): void {
        this.menu?.closeImmediately();
        this.direction = 0;
    }
    public open(): void {
        const room = this.game.rooms.currentRoom;
        if (!this.isPaused && room?.canPause && !this.game.transitions.isTransitioning) {
            this.menu.setReturnAvailable(true);
            room.onPause(); this.menu.setOpen(true, room.name === 'startUp');
        }
    }
    private toggleShader(): void {
        this.shader = !this.shader;
        this.menu.setShader(this.shader);
        try { localStorage.setItem(PauseConfig.storageKey, String(this.shader)); } catch { /* storage unavailable */ }
    }
    public update(dt: number): void {
        const { input, rooms, transitions } = this.game;
        const room = rooms.currentRoom;
        const wasActive = this.isPaused;
        if (transitions.isTransitioning) return;
        this.menu.setReturnAvailable(!!room?.canPause);
        if (!transitions.isTransitioning && input.justPressed('pause')) {
            if (wasActive) this.menu.setOpen(!this.menu.isOpening, room?.name === 'startUp');
            else if (room?.canPause) this.open();
        } else if (wasActive && (input.justPressed('back') || (room?.name === 'startUp' && input.justPressed('startupBack')))) this.menu.setOpen(false);
        const y = input.movement.y;
        const direction = y > 0.5 ? 1 : y < -0.5 ? -1 : 0;
        if (wasActive && this.menu.isOpening) {
            if (direction && direction !== this.direction) this.menu.navigate(direction);
            if (input.justPressed('interact') && (input.activeDevice !== 'keyboard' || !(document.activeElement instanceof HTMLButtonElement))) this.menu.activate();
        }
        this.direction = direction;
        this.menu.update(dt, input.activeDevice !== 'touch', input.activeDevice === 'controller' ? controllerLabels[input.controllerFamily].back : 'backspace');
        if (wasActive && !this.isPaused) room?.onResume();
    }
}
