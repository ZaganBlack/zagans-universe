import { clamp } from '../utils/math';
import { CameraConfig as config } from '../config/CameraConfig';
import { GameConfig } from '../config/GameConfig';
import { ExplorableRoom } from '../core/ExplorableRoom';
import type { Game } from '../core/Game';
import type { Room } from '../core/Room';

/** Camera transforms rendering only; simulation stays in world coordinates. */
export class CameraManager {
    private room: Room | null = null;
    private x = 0;
    private y = 0;
    private goalX = 0;
    private goalY = 0;
    private lastX = 0;
    private lastY = 0;
    private inspecting = false;
    private readonly touch = window.matchMedia('(any-pointer: coarse)');
    private readonly game: Game;
    constructor(game: Game) { this.game = game; }

    update(dt: number): void {
        const room = this.game.rooms.currentRoom;
        const display = this.game.display;
        const { width: worldW, height: worldH } = GameConfig.display;
        if (!config.enabled || !this.touch.matches || !(room instanceof ExplorableRoom) || (!config.rooms.includes(room.name) && room.name !== 'notFoundPage')) {
            display.setCameraViewport(false);
            if (room) { room.container.scale.set(1); room.container.position.set(0); }
            this.room = null;
            return;
        }
        display.setCameraViewport(true);
        const { width, height } = display.app.screen;
        const zoom = Math.max(width / worldW, height / worldH) *
            (room.name === 'notFoundPage' && height > width
                ? 1.25
                : height > width
                    ? config.portraitZoom
                    : config.landscapeZoom);
        const target = room.cameraTarget;
        const halfW = width / (2 * zoom), halfH = height / (2 * zoom);
        const fresh = this.room !== room;
        if (fresh) {
            this.goalX = this.x = clamp(target.x, halfW, worldW - halfW);
            this.goalY = this.y = clamp(target.y, halfH, worldH - halfH);
            this.lastX = target.x;
            this.lastY = target.y;
            this.inspecting = false;
        }
        const input = this.game.input.movement;
        const active = !room.hasModalInterface && !this.game.pause.isPaused && !this.game.transitions.isTransitioning;
        const moving = active && Math.hypot(input.x, input.y) > 0.05;
        const dx = target.x - this.lastX, dy = target.y - this.lastY;
        const blockedX = moving && Math.abs(input.x) > 0.05 && dx * Math.sign(input.x) <= 0.01;
        const blockedY = moving && Math.abs(input.y) > 0.05 && dy * Math.sign(input.y) <= 0.01;
        const followOnly404 = room.name === 'notFoundPage';

        if (followOnly404) {
            // Never allow inspection panning in the void.
            this.inspecting = false;
            this.goalX = target.x;
            this.goalY = target.y;
        } else if (!fresh && dt > 0 && (blockedX || blockedY)) {
            if (!this.inspecting) {
                this.goalX = this.x;
                this.goalY = this.y;
            }
            this.inspecting = true;
            this.goalX = blockedX ? this.goalX + input.x * config.panSpeed * dt : Math.abs(input.x) > 0.05 ? target.x : this.goalX;
            this.goalY = blockedY ? this.goalY + input.y * config.panSpeed * dt : Math.abs(input.y) > 0.05 ? target.y : this.goalY;
        } else if (moving && Math.hypot(dx, dy) > 0.01) {
            this.inspecting = false;
            this.goalX = target.x;
            this.goalY = target.y;
        } else if (this.inspecting || !active) {
            this.goalX = this.x;
            this.goalY = this.y;
        } else {
            this.goalX = target.x;
            this.goalY = target.y;
        }
        this.lastX = target.x;
        this.lastY = target.y;
        this.goalX = clamp(this.goalX, halfW, worldW - halfW);
        this.goalY = clamp(this.goalY, halfH, worldH - halfH);
        const t = 1 - Math.exp(-config.followSpeed * dt);
        this.x = clamp(this.x + (this.goalX - this.x) * t, halfW, worldW - halfW);
        this.y = clamp(this.y + (this.goalY - this.y) * t, halfH, worldH - halfH);
        // The void has no physical camera boundaries.
        if (followOnly404) {
            this.x = target.x;
            this.y = target.y;
        }

        this.room = room;
        room.container.scale.set(zoom);
        room.container.position.set(Math.round(width / 2 - this.x * zoom), Math.round(height / 2 - this.y * zoom));
    }
}
