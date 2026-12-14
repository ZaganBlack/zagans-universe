
import type { Game } from '../core/Game';
import type { Room } from '../core/Room';

export class RoomManager {
    public currentRoom: Room | null = null;

    private game: Game;

    private changing = false;

    constructor(game: Game) {
        this.game = game;
    }

    public async changeRoom(
        room: Room,
        preserveMusic = false
    ): Promise<void> {
        if (this.changing) {
            room.destroy();
            return;
        }

        this.changing = true;

        try {
            try {
                await room.enter();
            } catch (error) {
                room.destroy();
                throw error;
            }

            const stage =
                this.game.display.app.stage;

            if (this.currentRoom) {
                this.currentRoom.exit();

                stage.removeChild(
                    this.currentRoom.container
                );

                this.currentRoom.destroy();
            }

            this.currentRoom = room;

            stage.addChild(
                room.container
            );

            // Update room-dependent music.
            // Do not block the visual transition
            // while waiting for music playback.

            if (!preserveMusic) {
                if (this.game.transitions.isTransitioning) this.game.audio.stopMusic(0);
                void this.game.audio
                    .playMusic(room.music)
                    .catch((error) => {
                        console.error(
                            'Room audio failed:',
                            error
                        );
                    });
            }

            this.game.camera.update(0);
            room.onActivated();
            this.game.routes.onRoomActivated(room);

            if (import.meta.env.DEV) {
                console.log(`Entered room: ${room.name}`);
            }
        } finally {
            this.changing = false;
        }
    }

    public update(
        deltaTime: number
    ): void {
        if (!this.currentRoom) {
            return;
        }

        this.currentRoom.update(
            deltaTime
        );

        this.currentRoom.depth.update();
    }

    public get roomName(): string | null {
        return this.currentRoom?.name ?? null;
    }
}
