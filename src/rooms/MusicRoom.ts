import { MusicGeometry } from '../config/collision/MusicCollision';
import { ExplorableRoom } from '../core/ExplorableRoom';
import { Graphics } from 'pixi.js';
import { ParticleEmitter } from '../systems/ParticleEmitter';
import { DoorParticles } from '../config/ParticleConfig';
import { MusicConfig as config } from '../config/rooms/MusicConfig';
import type { Game } from '../core/Game';
import { RadioManager } from '../managers/RadioManager';
import { AlbumData } from '../data/AlbumData';
import { MusicCategories } from '../data/MusicCategories';
import { MusicData } from '../data/MusicData';
import { HomeRoom } from './HomeRoom';
import { RadioInfoPanel } from '../interfaces/audio/RadioInfoPanel';
import { MusicPlatformLinks } from '../data/SocialLinks';
import '../styles/rooms/MusicRoom.css';

/** Temporary player shell; artwork and library browsing can evolve independently. */
export class MusicRoom extends ExplorableRoom {
    public readonly name = 'musicPage';
    private radio: RadioManager;
    private root = document.createElement('div');
    private viewport = document.createElement('div');
    private list = document.createElement('div');
    private art = document.createElement('img');
    private title = document.createElement('h2');
    private album = document.createElement('p');
    private time = document.createElement('span');
    private seek = document.createElement('input');
    private seekFill = document.createElement('div');
    private seekThumb = document.createElement('div');
    private play!: HTMLButtonElement;
    private shuffle!: HTMLButtonElement;
    private repeat!: HTMLButtonElement;
    private particles?: ParticleEmitter;
    private playerMode = false;
    private focusDelay = 0;
    private info!: RadioInfoPanel;
    private platforms!: RadioInfoPanel;
    public get hasModalInterface() { return this.playerMode || !!this.info?.isOpen || !!this.platforms?.isOpen; }
    public get blocksAudioControls() { return !!this.info?.isOpen || !!this.platforms?.isOpen; }
    private seekElapsed = 0;
    private seekDelta = 0;
    private displayed = '';
    private mode: 'all' | 'categories' | 'albums' = 'all';
    private collection: string | null = null;
    private tabs = new Map<string, HTMLButtonElement>();
    private libraryHeading = document.createElement('h2');
    private categories = document.createElement('p');
    private leaving = false;
    private seeking = false;
    private readonly touchLayout = window.matchMedia('(any-pointer: coarse)');
    constructor(game: Game) { super(game); this.radio = new RadioManager(game.audio); }
    public get canPause() { return true; }
    private get blocked() { return !!this.info?.isOpen || !!this.platforms?.isOpen || this.leaving || this.game.pause.isPaused || this.game.transitions.isTransitioning; }
    private add(parent: HTMLElement, tag: string, cls = '', text = '') { const e = document.createElement(tag); e.className = cls; e.textContent = text; parent.append(e); return e; }
    private button(parent: HTMLElement, text: string, action: () => void) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = () => { if (!this.blocked) action(); }; parent.append(b); return b; }
    public async enter(): Promise<void> {
        const bg = new Graphics();
        bg.rect(0, 0, 1920, 1408).fill(0x352b4b);
        bg.poly([0, 180, 330, 20, 1590, 20, 1920, 180, 1920, 740, 1590, 660, 330, 660, 0, 740]).fill(0x51466f).stroke({ color: 0x81729e, width: 4 });
        bg.rect(340, 40, 1240, 620).fill(0x171323);
        for (let y = 740; y < 1080; y += 16) for (let x = 8; x < 1920; x += 16) bg.rect(x, y, 2, 2).fill(0x67557f);
        bg.rect(330, 660, 1260, 95).fill(0x9b8ca9).stroke({ color: 0x655774, width: 5 });
        for (const x of [55, 1645]) { bg.rect(x, 180, 220, 540).fill(0x202532).stroke({ color: 0x526475, width: 5 }); for (let i = 0; i < 3; i++) { const y = 270 + i * 170; bg.circle(x + 110, y, 72).fill(0x111622).stroke({ color: 0x81729e, width: 8 }); bg.circle(x + 110, y, 35).fill(0x384859); } }
        this.layers.background.addChild(bg);
        this.collision.addGeometry(MusicGeometry);
        await this.spawnPlayer(config.spawn.x, config.spawn.y);
        await this.game.assets.loadTexture(config.information.texture, config.information.asset);
        this.info = new RadioInfoPanel(this.game);
        this.platforms = new RadioInfoPanel(this.game, { title: 'MUSIC PLATFORMS', lines: [], layout: config.informationPanel, links: MusicPlatformLinks });
        await this.info.initialize(); await this.platforms.initialize();
        this.addTerminal({ ...config.information, x: 540 }, () => this.info.show());
        this.addTerminal({ ...config.information, id: 'musicPlatforms', x: 1380, prompt: { ...config.information.prompt, label: 'find ', highlight: 'my music' } }, () => this.platforms.show());
        this.exits.register({ ...config.exit, destination: () => new HomeRoom(this.game) });
        this.particles = new ParticleEmitter({ ...DoorParticles, ...config.exitParticles }); this.layers.effects.addChild(this.particles);
        this.root.className = 'music-room'; this.viewport.className = 'music-viewport'; this.root.append(this.viewport);
        const panel = this.add(this.viewport, 'section', 'music-player');
        this.add(panel, 'h1', '', 'MUSIC LIBRARY');
        const body = this.add(panel, 'div', 'music-body');
        const library = this.add(body, 'section', 'music-library'); const tabs = this.add(library, 'div', 'music-tabs');
        for (const [mode, label] of [['all', 'All Tracks'], ['categories', 'Categories'], ['albums', 'Albums']] as const) {
            this.tabs.set(mode, this.button(tabs, label, () => { this.mode = mode; this.collection = null; this.renderLibrary(); }));
        }
        library.append(this.libraryHeading);
        this.list.className = 'music-list'; library.append(this.list);
        this.renderLibrary();
        const now = this.add(body, 'section', 'music-now'); this.add(now, 'p', '', 'NOW PLAYING');
        this.art.alt = 'Album artwork'; now.append(this.art, this.title, this.album, this.categories);
        const transport = this.add(panel, 'div', 'music-transport');
        this.seek.type = 'range'; this.seek.min = '0'; this.seek.max = '0'; this.seek.step = '0.1'; this.seek.setAttribute('aria-label', 'Playback position'); this.seek.oninput = () => { if (!this.blocked) this.radio.seek(Number(this.seek.value)); this.refreshSeekVisual(); };
        const seekControl = this.add(transport, 'div', 'music-seek');
        const seekTrack = this.add(seekControl, 'div', 'music-seek-track');
        seekTrack.setAttribute('aria-hidden', 'true');
        this.seekFill.className = 'music-seek-fill'; this.seekThumb.className = 'music-seek-thumb';
        seekTrack.append(this.seekFill, this.seekThumb); seekControl.append(this.seek); transport.append(this.time);
        const controls = this.add(panel, 'div', 'music-buttons');
        const previous = this.button(controls, 'Previous', () => this.radio.step(-1)); previous.dataset.transport = 'previous';
        this.play = this.button(controls, 'Play / Pause', () => this.radio.togglePause()); this.play.dataset.transport = 'play';
        const next = this.button(controls, 'Next', () => this.radio.step(1)); next.dataset.transport = 'next';
        this.shuffle = this.button(controls, 'Shuffle', () => this.radio.setShuffle(!this.radio.isShuffled)); this.repeat = this.button(controls, 'Repeat', () => this.radio.setRepeat(this.radio.repeat === 'off' ? 'playlist' : this.radio.repeat === 'playlist' ? 'track' : 'off'));
        this.shuffle.dataset.transport = 'shuffle'; this.repeat.dataset.transport = 'repeat';
        this.seek.addEventListener('pointerdown', () => { this.seeking = true; });
        for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'change']) this.seek.addEventListener(event, () => { this.seeking = false; });
        document.body.append(this.root); this.onCameraUpdated();
        this.game.audioHUD.setPreset('default'); this.game.audioHUD.resetPositions(); this.game.audioHUD.setVisible(true);
    }
    private cycleCollection(direction: number): void {
        const modes = ['all', 'categories', 'albums'] as const;
        this.mode = modes[(modes.indexOf(this.mode) + direction + modes.length) % modes.length];
        this.collection = null;
        this.renderLibrary();
        if (this.playerMode) this.focusLibrary();
    }
    private focusLibrary() {
        const first = this.list.querySelector<HTMLButtonElement>('button:not(:disabled)');
        (first ?? this.tabs.get(this.mode))?.focus({ preventScroll: true });
    }
    private renderLibrary() {
        const restoreFocus = this.playerMode && this.list.contains(document.activeElement);
        this.tabs.forEach((b, key) => b.setAttribute('aria-pressed', String(key === this.mode)));
        this.list.replaceChildren();
        const matches = (key: string) => MusicData.filter(t => this.mode === 'albums' ? t.albumId === key : t.categories.some(c => c === key));
        const entries = this.mode === 'albums' ? Object.entries(AlbumData).map(([key, a]) => [key, a.title] as const) : Object.entries(MusicCategories);
        if (this.mode !== 'all' && this.collection === null) {
            this.libraryHeading.textContent = this.mode === 'albums' ? 'ALBUMS' : 'CATEGORIES';
            for (const [key, label] of entries) { const count = matches(key).length; if (count) this.button(this.list, `${label} (${count})`, () => { this.collection = key; this.renderLibrary(); }); }
        } else {
            const tracks = this.collection === null ? MusicData : matches(this.collection);
            this.libraryHeading.textContent = `${entries.find(([key]) => key === this.collection)?.[1] ?? 'ALL TRACKS'} (${tracks.length})`;
            if (this.collection !== null) this.button(this.list, '← Back to collections', () => { this.collection = null; this.renderLibrary(); });
            const ids = tracks.map(t => t.id);
            for (const track of tracks) { const b = this.button(this.list, track.title, () => { const shuffled = this.radio.isShuffled; this.radio.selectPlaylist(ids, track.id); if (shuffled) this.radio.setShuffle(true); }); b.dataset.track = track.id; }
        }
        this.list.scrollTop = 0; this.markPlaying();
        if (restoreFocus) this.focusLibrary();
    }
    private markPlaying() { const id = this.radio.current?.id; this.list.querySelectorAll('button[data-track]').forEach(b => { if ((b as HTMLButtonElement).dataset.track === id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); }
    public onActivated(): void { this.radio.start(); this.refresh(); this.onCameraUpdated(); }
    public onCameraUpdated() {
        const app = this.game.display.app;
        const b = app.canvas.getBoundingClientRect();
        const origin = this.container.toGlobal({ x: 0, y: 0 });
        const unit = this.container.toGlobal({ x: 1, y: 1 });
        const sx = b.width / app.screen.width, sy = b.height / app.screen.height;
        Object.assign(this.root.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
        this.viewport.style.transform = `translate(${origin.x * sx}px,${origin.y * sy}px) scale(${(unit.x - origin.x) * sx},${(unit.y - origin.y) * sy})`;
    }
    private refreshTransport() {
        const paused = this.game.audio.isMusicPaused();
        const labels: Record<string, [string, string]> = {
            previous: ['Previous', '⏮'], play: [paused ? 'Play' : 'Pause', paused ? '▶' : 'Ⅱ'], next: ['Next', '⏭'],
            shuffle: ['Shuffle', '⤨'], repeat: [`Repeat: ${this.radio.repeat}`, this.radio.repeat === 'track' ? '↻1' : '↻'],
        };
        this.root.querySelectorAll<HTMLButtonElement>('[data-transport]').forEach(button => {
            const [label, icon] = labels[button.dataset.transport!]!;
            const text = this.touchLayout.matches ? icon : label;
            if (button.textContent !== text) button.textContent = text;
            button.setAttribute('aria-label', label); button.title = label;
        });
        this.shuffle.setAttribute('aria-pressed', String(this.radio.isShuffled));
        this.repeat.setAttribute('aria-pressed', String(this.radio.repeat !== 'off'));
    }

    private navigate(dt: number) {
        const input = this.game.input;
        const items = Array.from(this.root.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)'));
        const current = document.activeElement as HTMLElement;
        if (!items.includes(current)) { this.focusLibrary(); return; }
        const { x, y } = input.movement;
        this.focusDelay = Math.max(0, this.focusDelay - dt);
        if (Math.hypot(x, y) < .4) this.focusDelay = 0;
        else if (!this.focusDelay) {
            const horizontal = Math.abs(x) > Math.abs(y);
            const entries = Array.from(this.list.querySelectorAll<HTMLElement>('button:not(:disabled)'));
            const index = entries.indexOf(current);
            let target: HTMLElement | undefined;
            // Traverse the library in DOM order, including entries outside its scroll viewport.
            if (!horizontal && y > 0 && Array.from(this.tabs.values()).some(tab => tab === current)) {
                target = entries[0];
            } else if (!horizontal && index >= 0) {
                target = entries[index + Math.sign(y)];
            }
            if (!target) {
                const a = current.getBoundingClientRect();
                const ax = a.x + a.width / 2, ay = a.y + a.height / 2;
                const candidates = items.filter(e => e !== current && !(index >= 0 && this.list.contains(e))).map(e => {
                    const b = e.getBoundingClientRect();
                    const dx = b.x + b.width / 2 - ax, dy = b.y + b.height / 2 - ay;
                    const forward = horizontal ? dx * Math.sign(x) : dy * Math.sign(y);
                    return { e, forward, score: forward + 3 * Math.abs(horizontal ? dy : dx) };
                }).filter(e => e.forward > 2).sort((a, b) => a.score - b.score);
                target = candidates[0]?.e;
            }
            target?.focus({ preventScroll: true });
            target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            this.focusDelay = .18;
        }
        if (input.justPressed('interact') && document.activeElement instanceof HTMLButtonElement && this.root.contains(document.activeElement)) document.activeElement.click();
    }

    private refreshSeekVisual() {
        const max = Number(this.seek.max);
        const ratio = max > 0 ? Math.max(0, Math.min(1, Number(this.seek.value) / max)) : 0;
        const percent = `${ratio * 100}%`;
        this.seekFill.style.width = percent; this.seekThumb.style.left = percent;
    }
    private format(n: number) { n = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0; return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; }
    private refresh() {        
const track = this.radio.current; if (!track) return;
        if (this.displayed !== track.id) { this.displayed = track.id; this.art.crossOrigin = 'anonymous';
            
            this.art.src = /^https?:\/\//i.test(track.artwork)
                ? track.artwork
                : `${import.meta.env.BASE_URL}assets/${track.artwork}`; this.title.textContent = track.title; this.album.textContent = track.album; this.categories.textContent = track.categories.map(c => MusicCategories[c]).join(' · '); this.markPlaying(); }
        const duration = this.radio.duration; const position = this.radio.position; this.seek.max = String(duration || 0); if (!this.seeking) this.seek.value = String(position || 0); this.seek.disabled = !duration || this.radio.isLoading;
        this.refreshSeekVisual();
        this.time.textContent = `${this.format(position)} / ${this.format(duration)}`;
        this.refreshTransport();
    }
    private updateControllerSeek(dt: number) {
        const input = this.game.input;
        const axis = input.activeDevice === 'controller' ? input.rightStickX : 0;
        if (this.blocked || this.seeking || this.radio.isLoading || !this.radio.duration) {
            this.seekElapsed = this.seekDelta = 0;
            return;
        }
        if (axis) {
            this.seekElapsed += dt;
            this.seekDelta += axis * config.controllerSeekRate * dt;
        }
        // Batch media seeks to avoid issuing a decoder seek every frame.
        if (this.seekElapsed >= .1 || (!axis && this.seekElapsed > 0)) {
            const target = Math.max(0, Math.min(this.radio.duration, this.radio.position + this.seekDelta));
            if (this.seekDelta) this.radio.seek(target);
            this.seekElapsed = this.seekDelta = 0;
        }
    }
    public update(dt: number): void {
        const input = this.game.input; this.root.inert = this.blocked;
        const modal = this.info.isOpen ? this.info : this.platforms.isOpen ? this.platforms : null;
        if (modal) { this.seekElapsed = this.seekDelta = 0; if (input.justPressed('back') || input.justPressed('startupBack')) modal.close(); modal.update(dt); super.update(dt); this.particles?.update(dt); if (!this.leaving) this.radio.update(); this.refresh(); return; }
        if (!this.blocked && input.activeDevice === 'controller') {
            const previous = input.justPressed('collectionPrevious');
            const next = input.justPressed('collectionNext');
            if (previous !== next) this.cycleCollection(next ? 1 : -1);
            if (this.playerMode) { if (input.justPressed('back')) { this.playerMode = false; (document.activeElement as HTMLElement)?.blur(); } else this.navigate(dt); }
            else if (input.justPressed('interact') && !this.interactions.getActiveZone()) { this.playerMode = true; this.focusLibrary(); }
        } else if (input.activeDevice !== 'controller') this.playerMode = false;
        super.update(dt); this.particles?.update(dt);
        if (!this.leaving) this.radio.update(); if (!this.blocked) { if (input.justPressed('radioPrevious')) this.radio.step(-1); else if (input.justPressed('radioNext')) this.radio.step(1); else if (input.justPressed('radioPause') && !(input.activeDevice === 'keyboard' && document.activeElement instanceof HTMLButtonElement)) this.radio.togglePause(); else if (input.justPressed('radioShuffle')) this.radio.setShuffle(!this.radio.isShuffled); } if (input.justPressed('radioPrevious') || input.justPressed('radioNext')) this.seekElapsed = this.seekDelta = 0; else this.updateControllerSeek(dt); this.refresh();
    }
    public onTransitionStart(): void { super.onTransitionStart(); this.playerMode = false; this.leaving = true; this.radio.stop(); this.root.inert = true; }
    public exit(): void { this.radio.stop(); }
    public destroy(): void { this.info?.destroy(); this.platforms?.destroy(); this.root.remove(); super.destroy(); }
}
