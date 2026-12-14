
import { AudioHUDConfig } from '../../config/AudioHUDConfig';

export class NowListening {
    public readonly element: HTMLDivElement;

    private heading: HTMLDivElement;

    private track: HTMLDivElement;

    private currentTrack: string | null = null;

    constructor() {
        this.element = document.createElement('div');

        this.element.className =
            'audio-hud-listening';

        this.heading = document.createElement('div');

        this.heading.className =
            'audio-hud-listening-heading';

        this.heading.textContent =
            'NOW LISTENING TO';

        this.track = document.createElement('div');

        this.track.className =
            'audio-hud-listening-track';

        this.element.append(
            this.heading,
            this.track
        );

        this.element.hidden = true;
    }

    private radio = false;
    public setRadioMode(enabled: boolean): void {
        if (this.radio === enabled) return;
        this.radio = enabled;
        this.currentTrack = null;
        this.element.hidden = !enabled;
        this.heading.textContent = enabled ? 'RADIO MODE ON' : 'NOW LISTENING TO';
        this.track.textContent = '';
    }
    public setTrack(
        path: string | null
    ): void {
        if (this.radio) return;
        if (this.currentTrack === path) {
            return;
        }

        this.currentTrack = path;

        if (!path) {
            this.element.hidden = true;

            return;
        }

        const filename =
            path.split('/').pop() ?? path;

        const trackName =
            AudioHUDConfig.trackNames[path] ??
            filename
                .replace(/\.[^.]+$/, '')
                .replace(/[-_]/g, ' ');

        this.heading.textContent =
            'NOW LISTENING TO';

        this.track.textContent =
            trackName;

        this.element.hidden = false;
    }

    public setPosition(
        x: number,
        y: number
    ): void {
        this.element.style.left = `${x}px`;

        this.element.style.top = `${y}px`;
    }

    public destroy(): void {
        this.element.remove();
    }
}
