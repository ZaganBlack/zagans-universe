import type { Game } from '../core/Game';
import type { Room } from '../core/Room';
import routes from '../config/RouteConfig.json';
import { StartupRoom } from '../rooms/StartupRoom';
import { HomeRoom } from '../rooms/HomeRoom';
import { AboutRoom } from '../rooms/AboutRoom';
import { ProjectsRoom } from '../rooms/ProjectsRoom';
import { MusicRoom } from '../rooms/MusicRoom';
import { ContactRoom } from '../rooms/ContactRoom';
import { CreditsRoom } from '../rooms/CreditsRoom';
import { ResumeRoom } from '../rooms/ResumeRoom';
import { NotFoundRoom } from '../rooms/NotFoundRoom';

/** Browser navigation only: room creation and fades remain in the existing managers. */
export class RouteManager {
    private game: Game;
    private pending: string | null = null;
    private navigating = false;
    private initial = true;
    private factories: Record<string, () => Room>;

    constructor(game: Game) {
        this.game = game;
        this.factories = {
            startUp: () => new StartupRoom(game),
            homePage: () => new HomeRoom(game),
            aboutPage: () => new AboutRoom(game, game.rooms.roomName === 'resumePage'),
            projectPage: () => new ProjectsRoom(game),
            musicPage: () => new MusicRoom(game),
            contactPage: () => new ContactRoom(game),
            creditsPage: () => new CreditsRoom(game),
            resumePage: () => new ResumeRoom(game),
            notFoundPage: () => new NotFoundRoom(game),
        };
    }

    // Static directory entry points may include a trailing slash.
    // Accept both forms and support Vite's configured deployment base.
    private get base(): string { return import.meta.env.BASE_URL.replace(/\/$/, ''); }
    private readPath(): string {
        const path = location.pathname.slice(this.base.length).replace(/\/+$/, '') || '/';
        return Object.hasOwn(routes, path) ? path : '/404';
    }
    private pathFor(name: string): string {
        return Object.entries(routes).find(([, room]) => room === name)?.[0] ?? '/';
    }
    private create(path: string): Room {
        const name = (routes as Record<string, string>)[path] ?? 'startUp';
        return this.factories[name]();
    }
    private write(path: string, replace: boolean): void {
        const pathname = this.base + path;
        const url = pathname + location.search + location.hash;
        if (location.pathname === pathname) return;
        if (replace) history.replaceState(null, '', url);
        else history.pushState(null, '', url);
    }

    public initialize(): void {
        window.addEventListener('popstate', () => { this.pending = this.readPath(); });
        const path = this.readPath();
        this.game.transitions.start(() => this.create(path));
    }

    /** Called only after a room has successfully activated. */
    public onRoomActivated(room: Room): void {
        if (this.pending === null) this.write(this.pathFor(room.name), this.initial || this.navigating);
        this.initial = false;
    }

    /** Queue browser navigation during a fade; the latest requested destination wins. */
    public update(): void {
        if (this.game.transitions.isTransitioning) return;
        if (this.navigating) {
            this.navigating = false;
            // Repair the URL if a destination failed to load.
            if (this.pending === null && this.game.rooms.currentRoom) {
                this.write(this.pathFor(this.game.rooms.currentRoom.name), true);
            }
        }
        if (this.pending === null) return;
        const path = this.pending;
        this.pending = null;
        const name = (routes as Record<string, string>)[path];
        if (this.game.rooms.roomName === name) { this.write(path, true); return; }
        this.navigating = this.game.transitions.start(() => this.create(path));
    }
}
