import { Room } from './Room';
import { bindRoomViewport } from '../interfaces/shared/RoomViewport';

/** Shared DOM lifecycle for fixed-screen rooms. World-anchored interfaces stay in ExplorableRoom. */
export abstract class FixedRoom extends Room {
    protected readonly overlay = document.createElement('div');
    protected readonly viewport = document.createElement('div');
    private observer: ResizeObserver | null = null;

    protected mountOverlay(): void {
        document.body.append(this.overlay);
    }

    protected bindOverlayViewport(): void {
        this.observer?.disconnect();
        this.observer = bindRoomViewport(this.game.display.app.canvas, this.overlay, this.viewport);
    }

    public destroy(): void {
        this.observer?.disconnect();
        this.observer = null;
        this.overlay.remove();
        super.destroy();
    }
}
