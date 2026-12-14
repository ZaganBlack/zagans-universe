import { clamp, clamp01 } from '../utils/math';
import { AudioConfig } from '../config/AudioConfig';
export interface AudioVolumes {
    master: number;
    music: number;
    sound: number;
}
interface MusicTrack {
    path: string;
    element: HTMLAudioElement;
    source: MediaElementAudioSourceNode;
    gain: GainNode;
    cleanupTimer: number | null;
}
export class AudioManager {
    private context: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private musicGain: GainNode | null = null;
    private transitionGain: GainNode | null = null;
    private roomTransition = false;
    private soundGain: GainNode | null = null;
    private currentMusic: MusicTrack | null = null;
    private tracks = new Set<MusicTrack>();
    private loadingTrack: MusicTrack | null = null;
    private pendingSounds = new Map<string, Promise<void>>();
    public get resourceCounts() {
        return { tracks: this.tracks.size, sounds: this.soundBuffers.size, active: this.activeSounds.size };
    }
    private soundBuffers =
        new Map<string, AudioBuffer>();
    private activeSounds = new Map<AudioBufferSourceNode, string>();
    private pendingMusic: string | null = null;
    private musicRequest = 0;
    private unlocked = false;
    private settingsTimer: number | null = null;
    private gainAutomation = new WeakMap<AudioParam, {
        start: number; from: number; target: number;
        duration: number; exponential: boolean;
    }>();
    private volumes: AudioVolumes = {
        ...AudioConfig.defaults,
    };
    constructor() {
        this.loadSettings();
        window.addEventListener('pagehide', () => this.flushSettings());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.flushSettings();
        });
    }
    // ========================================
    // INITIALIZATION
    // ========================================
    public get isUnlocked(): boolean {
        return this.unlocked;
    }
    public async unlock(): Promise<void> {
        if (!this.context) {
            this.context = new AudioContext();
            this.masterGain =
                this.context.createGain();
            this.musicGain =
                this.context.createGain();
            this.soundGain =
                this.context.createGain();
            this.transitionGain = this.context.createGain();
            this.transitionGain.gain.value = 1;
            this.musicGain.connect(this.transitionGain);
            this.transitionGain.connect(this.masterGain);
            this.soundGain.connect(
                this.masterGain
            );
            this.masterGain.connect(
                this.context.destination
            );
            this.masterGain.gain.value =
                this.volumes.master;
            this.musicGain.gain.value =
                this.volumes.music;
            this.soundGain.gain.value =
                this.volumes.sound;
        }
        await this.context.resume();
        this.unlocked =
            this.context.state === 'running';
        if (!this.unlocked) {
            throw new Error(
                'Audio context could not be unlocked.'
            );
        }
        if (this.pendingMusic) {
            await this.playMusic(
                this.pendingMusic
            );
        }
    }
    // ========================================
    // MUSIC PLAYBACK
    // ========================================
    public beginRoomTransition(duration: number): void {
        this.roomTransition = true;
        this.rampGain(this.transitionGain, 0, duration);
    }
    public coverRoomTransition(): void {
        this.rampGain(this.transitionGain, 0, 0);
    }
    public revealRoomTransition(duration: number): void {
        this.rampGain(this.transitionGain, 1, duration);
    }
    public endRoomTransition(): void {
        this.roomTransition = false;
    }
    public async playMusic(
        path: string | null,
        duration: number = AudioConfig.crossfadeDuration,
        loop = true,
        position = 0,
        paused = false
    ): Promise<void> {
        if (this.roomTransition) duration = Math.min(duration, 0.15);
        this.pendingMusic = path;
        if (
            !this.unlocked ||
            !this.context ||
            !this.musicGain
        ) {
            return;
        }
        const request = ++this.musicRequest;
        this.cancelLoadingTrack();
        if (!path) {
            this.stopMusic(duration);
            return;
        }
        // Do not restart music when rooms share
        // the same track.
        if (this.currentMusic?.path === path && !this.currentMusic.element.ended && this.currentMusic.element.loop === loop && position === 0 && !paused) {
            return;
        }
        const context = this.context;
        const element = new Audio();
        element.preload = 'auto';
        element.loop = loop;
        if (/^https?:\/\//i.test(path)) {
            element.crossOrigin = 'anonymous';
            element.src = path;
        } else {
            element.src =
                `${import.meta.env.BASE_URL}` +
                `${AudioConfig.paths.music}${path}`;
        }
        const source =
            context.createMediaElementSource(
                element
            );
        const gain = context.createGain();
        gain.gain.value = 0;
        source.connect(gain);
        gain.connect(this.musicGain);
        const track: MusicTrack = {
            path,
            element,
            source,
            gain,
            cleanupTimer: null,
        };
        this.tracks.add(track);
        this.loadingTrack = track;
        try {
            if (position > 0) element.currentTime = position;
            await element.play();
            if (paused) element.pause();
        } catch (error) {
            this.disposeTrack(track);
            if (request === this.musicRequest) {
                console.error(
                    'Music playback failed:',
                    path,
                    error
                );
            }
            return;
        }
        // Discard outdated requests if another
        // room requested music while loading.
        if (request !== this.musicRequest) {
            this.disposeTrack(track);
            return;
        }
        this.loadingTrack = null;
        const previous = this.currentMusic;
        this.currentMusic = track;
        this.rampGain(gain, 1, duration);
        if (previous) {
            this.fadeOutTrack(
                previous,
                duration
            );
        }
    }
    public stopMusic(
        duration: number = AudioConfig.crossfadeDuration
    ): void {
        this.pendingMusic = null;
        this.musicRequest++;
        this.cancelLoadingTrack();
        const track = this.currentMusic;
        this.currentMusic = null;
        if (track) {
            this.fadeOutTrack(
                track,
                duration
            );
        }
    }
    /** Radio playback uses the same music bus and volume automation as room music. */
    public hasMusicEnded(): boolean { return this.currentMusic?.element.ended ?? false; }
    public isMusicPaused(): boolean { return this.currentMusic?.element.paused ?? true; }
    public toggleMusicPause(): void {
        const element = this.currentMusic?.element;
        if (!element || element.ended) return;
        if (element.paused) void element.play().catch(console.error);
        else element.pause();
    }
    public getMusicPosition(): number { return this.currentMusic?.element.currentTime ?? 0; }
    public getMusicDuration(): number {
        const duration = this.currentMusic?.element.duration ?? 0;
        return Number.isFinite(duration) ? duration : 0;
    }
    public seekMusic(seconds: number): void {
        const element = this.currentMusic?.element;
        if (!element || !Number.isFinite(seconds) || !Number.isFinite(element.duration)) return;
        element.currentTime = clamp(seconds, 0, element.duration);
    }
    public resumeMusic(): void {
        const element = this.currentMusic?.element;
        if (element) void element.play().catch(console.error);
    }
    public getCurrentMusic(): string | null {
        return this.currentMusic?.path ?? null;
    }
    private fadeOutTrack(
        track: MusicTrack,
        duration: number
    ): void {
        if (duration <= 0) {
            this.disposeTrack(track);
            return;
        }
        this.rampGain(
            track.gain,
            0,
            duration
        );
        if (track.cleanupTimer !== null) {
            window.clearTimeout(
                track.cleanupTimer
            );
        }
        track.cleanupTimer =
            window.setTimeout(() => {
                this.disposeTrack(track);
            }, duration * 1000 + 100);
    }
    private cancelLoadingTrack(): void {
        if (this.loadingTrack) this.disposeTrack(this.loadingTrack);
    }
    private disposeTrack(
        track: MusicTrack
    ): void {
        if (!this.tracks.delete(track)) return;
        if (this.loadingTrack === track) this.loadingTrack = null;
        if (track.cleanupTimer !== null) {
            window.clearTimeout(track.cleanupTimer);
            track.cleanupTimer = null;
        }
        track.element.pause();
        track.source.disconnect();
        track.gain.disconnect();
        track.element.removeAttribute('src');
        track.element.load();
    }
    // ========================================
    // SOUND EFFECTS
    // ========================================
    public async loadSound(
        name: string,
        path: string
    ): Promise<void> {
        if (!this.context) {
            throw new Error(
                'Unlock audio before loading sounds.'
            );
        }
        if (this.soundBuffers.has(name)) {
            return;
        }
        const pending = this.pendingSounds.get(name);
        if (pending) return pending;
        const context = this.context;
        const task = (async () => {
            const url = `${import.meta.env.BASE_URL}${AudioConfig.paths.sounds}${path}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Failed to load sound: ${path}`);
            const data = await response.arrayBuffer();
            const buffer = await context.decodeAudioData(data);
            this.soundBuffers.set(name, buffer);
        })();
        this.pendingSounds.set(name, task);
        try { await task; }
        finally { this.pendingSounds.delete(name); }
    }
    public stopSound(name: string): void {
        for (const [source, key] of this.activeSounds) {
            if (key !== name) continue;
            this.activeSounds.delete(source);
            try { source.stop(); } catch { /* already ended */ }
        }
    }
    public stopAll(): void {
        this.stopMusic(0);
        for (const track of this.tracks) this.disposeTrack(track);
        for (const name of new Set(this.activeSounds.values())) this.stopSound(name);
    }
    public playSound(
        name: string,
        volume = 1
    ): boolean {
        if (
            !this.unlocked ||
            !this.context ||
            !this.soundGain
        ) {
            return false;
        }
        const buffer =
            this.soundBuffers.get(name);
        if (!buffer) {
            console.warn(
                `Sound not loaded: ${name}`
            );
            return false;
        }
        const source =
            this.context.createBufferSource();
        const gain =
            this.context.createGain();
        source.buffer = buffer;
        gain.gain.value =
            this.clampVolume(volume);
        source.connect(gain);
        gain.connect(this.soundGain);
        this.activeSounds.set(source, name);
        source.onended = () => {
            this.activeSounds.delete(source);
            source.disconnect();
            gain.disconnect();
        };
        source.start();
        return true;
    }

    // ========================================
    // VOLUME CONTROL
    // ========================================
    public getVolumes(): AudioVolumes {
        return { ...this.volumes };
    }
    public setMasterVolume(
        value: number
    ): void {
        const target = this.clampVolume(value);
        if (target === this.volumes.master) return;
        this.volumes.master = target;
        this.smoothGain(this.masterGain, this.volumes.master);
        this.scheduleSettingsSave();
    }
    public setMusicVolume(
        value: number
    ): void {
        const target = this.clampVolume(value);
        if (target === this.volumes.music) return;
        this.volumes.music = target;
        this.smoothGain(this.musicGain, this.volumes.music);
        this.scheduleSettingsSave();
    }
    public setSoundVolume(
        value: number
    ): void {
        const target = this.clampVolume(value);
        if (target === this.volumes.sound) return;
        this.volumes.sound = target;
        this.smoothGain(this.soundGain, this.volumes.sound);
        this.scheduleSettingsSave();
    }
    private holdGain(param: AudioParam, now: number): number {
        const state = this.gainAutomation.get(param);
        let value = param.value;
        if (state) {
            const elapsed = Math.max(0, now - state.start);
            if (elapsed >= state.duration) value = state.target;
            else if (state.exponential) {
                value = state.target + (state.from - state.target) *
                    Math.exp(-elapsed / AudioConfig.volumeTimeConstant);
            } else {
                value = state.from + (state.target - state.from) * elapsed / state.duration;
            }
        }

        // Reconstruct the scheduled value for browsers without cancelAndHoldAtTime.
        if (typeof param.cancelAndHoldAtTime === 'function') {
            param.cancelAndHoldAtTime(now);
        } else {
            param.cancelScheduledValues(now);
            param.setValueAtTime(value, now);
        }
        return value;
    }

    private smoothGain(node: GainNode | null, target: number): void {
        if (!node || !this.context) return;
        const param = node.gain;
        const now = this.context.currentTime;
        const from = this.holdGain(param, now);
        const tau = AudioConfig.volumeTimeConstant;
        const duration = tau * 12;
        param.setTargetAtTime(target, now, tau);
        // Finish at the exact target after the residual becomes negligible.
        param.setValueAtTime(target, now + duration);
        this.gainAutomation.set(param, {
            start: now, from, target, duration, exponential: true,
        });
    }

    private rampGain(node: GainNode | null, target: number, duration: number): void {
        if (!node || !this.context) return;
        const now = this.context.currentTime;
        const param = node.gain;
        const from = this.holdGain(param, now);
        param.setValueAtTime(from, now);
        if (duration <= 0) param.setValueAtTime(target, now);
        else param.linearRampToValueAtTime(target, now + duration);
        this.gainAutomation.set(param, {
            start: now, from, target, duration: Math.max(0, duration), exponential: false,
        });
    }

    private clampVolume(
        value: number
    ): number {
        if (!Number.isFinite(value)) {
            return 1;
        }
        return clamp01(value);
    }

    // ========================================
    // PERSISTENT SETTINGS
    // ========================================
    private loadSettings(): void {
        try {
            const stored =
                localStorage.getItem(
                    AudioConfig.storageKey
                );
            if (!stored) {
                return;
            }
            const saved = JSON.parse(
                stored
            ) as Partial<AudioVolumes>;
            this.volumes = {
                master: this.clampVolume(
                    saved.master ??
                    AudioConfig.defaults.master
                ),
                music: this.clampVolume(
                    saved.music ??
                    AudioConfig.defaults.music
                ),
                sound: this.clampVolume(
                    saved.sound ??
                    AudioConfig.defaults.sound
                ),
            };
        } catch (error) {
            console.warn(
                'Could not load audio settings:',
                error
            );
        }
    }
    private scheduleSettingsSave(): void {
        if (this.settingsTimer !== null) window.clearTimeout(this.settingsTimer);
        this.settingsTimer = window.setTimeout(() => this.flushSettings(), AudioConfig.settingsSaveDelay);
    }

    private flushSettings(): void {
        if (this.settingsTimer === null) return;
        window.clearTimeout(this.settingsTimer);
        this.settingsTimer = null;
        this.saveSettings();
    }

    private saveSettings(): void {
        try {
            localStorage.setItem(
                AudioConfig.storageKey,
                JSON.stringify(this.volumes)
            );
        } catch (error) {
            console.warn(
                'Could not save audio settings:',
                error
            );
        }
    }
}
