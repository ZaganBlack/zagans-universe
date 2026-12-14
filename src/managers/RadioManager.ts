import type { AudioManager } from './AudioManager';
import { MusicData } from '../data/MusicData';
import { MusicConfig } from '../config/rooms/MusicConfig';
export type RepeatMode = 'off' | 'playlist' | 'track';
interface Session { queue: number[]; cursor: number; position: number; paused: boolean; repeat: RepeatMode; shuffled: boolean; }
/** Playlist state is independent of the library being browsed. */
export class RadioManager {
    private static sessions = new WeakMap<AudioManager, Session>();
    private queue = MusicData.map((_, i) => i);
    private cursor = 0;
    private active = false;
    private pending = false;
    private request = 0;
    private audio: AudioManager;
    private repeatMode: RepeatMode = 'playlist'; // Preserve legacy continuous radio until new UI exposes repeat.
    private shuffled = false;
    constructor(audio: AudioManager) { this.audio = audio; }
    private wrap(i: number): number { return (i % this.queue.length + this.queue.length) % this.queue.length; }
    get current() { return MusicData[this.queue[this.cursor]]; }
    get previous() { return MusicData[this.queue[this.wrap(this.cursor - 1)]]; }
    get next() { return MusicData[this.queue[this.wrap(this.cursor + 1)]]; }
    get playlist() { return this.queue.map(i => MusicData[i]); }
    get repeat() { return this.repeatMode; }
    get isShuffled() { return this.shuffled; }
    get isLoading() { return this.pending; }
    get position() { return this.ownsAudio ? this.audio.getMusicPosition() : 0; }
    get duration() { return this.ownsAudio ? this.audio.getMusicDuration() : 0; }
    private get ownsAudio() { return this.audio.getCurrentMusic() === this.current?.file; }
    start(): void {
        if (!MusicData.length) return;
        this.active = true;
        const saved = RadioManager.sessions.get(this.audio);
        if (saved) {
            this.queue = [...saved.queue]; this.cursor = saved.cursor;
            this.repeatMode = saved.repeat; this.shuffled = saved.shuffled;
            this.load(saved.position, saved.paused);
        } else {
            this.cursor = MusicConfig.randomStart ? Math.floor(Math.random() * this.queue.length) : 0;
            this.load();
        }
    }
    private load(position = 0, paused = false): void {
        if (!this.active || !this.current) return;
        const request = ++this.request;
        this.pending = true;
        void this.audio.playMusic(this.current.file, MusicConfig.fadeSeconds, false, position, paused)
            .finally(() => { if (request === this.request) this.pending = false; });
    }
    select(index: number): void {
        if (!this.active || !Number.isInteger(index) || !MusicData[index]) return;
        if (!this.queue.includes(index)) this.queue = MusicData.map((_, i) => i);
        this.cursor = this.queue.indexOf(index);
        this.load();
    }
    selectPlaylist(ids: readonly string[], selectedId: string): void {
        if (!this.active) return;
        const queue = [...new Set(ids.map(id => MusicData.findIndex(t => t.id === id)).filter(i => i >= 0))];
        const selected = MusicData.findIndex(t => t.id === selectedId);
        if (!queue.includes(selected)) return;
        this.queue = queue; this.cursor = queue.indexOf(selected); this.shuffled = false;
        this.load();
    }
    step(delta: number): void {
        if (!this.active || !this.queue.length) return;
        if (delta < 0 && this.position > 3) { this.seek(0); return; }
        this.cursor = this.wrap(this.cursor + delta); this.load();
    }
    shuffle(): void {
        if (!this.active || this.queue.length < 2) return;
        // Legacy random button: pick a different track immediately.
        this.step(1 + Math.floor(Math.random() * (this.queue.length - 1)));
    }
    setShuffle(enabled: boolean): void {
        if (!this.active || enabled === this.shuffled) return;
        const current = this.queue[this.cursor];
        this.shuffled = enabled;
        if (enabled) {
            const rest = this.queue.filter(i => i !== current);
            for (let i = rest.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [rest[i], rest[j]] = [rest[j], rest[i]];
            }
            this.queue = [current, ...rest];
        } else this.queue.sort((a, b) => a - b);
        this.cursor = this.queue.indexOf(current);
    }
    setRepeat(mode: RepeatMode): void { this.repeatMode = mode; }
    seek(seconds: number): void { if (this.active && !this.pending && this.ownsAudio) this.audio.seekMusic(seconds); }
    togglePause(): void {
        if (!this.active || this.pending) return;
        if (!this.ownsAudio) { this.load(); return; }
        if (this.audio.hasMusicEnded()) { this.seek(0); this.audio.resumeMusic(); }
        else this.audio.toggleMusicPause();
    }
    update(): void {
        if (!this.active || this.pending || !this.ownsAudio || !this.audio.hasMusicEnded()) return;
        if (this.repeatMode === 'track') { this.seek(0); this.audio.resumeMusic(); }
        else if (this.cursor + 1 < this.queue.length || this.repeatMode === 'playlist') this.step(1);
    }
    stop(): void {
        if (!this.active) return;
        RadioManager.sessions.set(this.audio, { queue: [...this.queue], cursor: this.cursor,
            position: this.position, paused: this.ownsAudio && this.audio.isMusicPaused(), repeat: this.repeatMode, shuffled: this.shuffled });
        this.active = false; this.request++; this.pending = false;
    }
}
