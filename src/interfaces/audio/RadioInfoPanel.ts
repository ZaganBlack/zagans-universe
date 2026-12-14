import { controllerLabels } from '../../data/ControllerLabels';
import { bindPanelViewport } from '../shared/PanelViewport';
import type { Game } from '../../core/Game';
import { MusicConfig } from '../../config/rooms/MusicConfig';
import { ProjectPanelConfig } from '../../config/ProjectPanelConfig';
import { TextBox } from '../panels/TextBox';

/** Informational modal using the existing project frame and shader-visible DOM layer. */
export class RadioInfoPanel {
    private root = document.createElement('div');
    private viewport = document.createElement('div');
    private observer?: ResizeObserver;
    private game: Game;
    private frame!: HTMLImageElement;
    private heading!: HTMLElement;
    private instructions: HTMLElement[] = [];
    private radioRows: HTMLElement[] = [];
    private deviceKey = '';
    private linkHint?: HTMLElement;
    private closeButton!: HTMLButtonElement;
    private opening = false;
    private links: HTMLButtonElement[] = [];
    private selected = 0;
    private navigationHeld = false;
    private readonly defaultRadio: boolean;
    private timing = 0;
    private alpha = [0, 0, 0];
    private options: { title: string; lines: string[]; layout: typeof MusicConfig.informationPanel; links?: readonly { label: string; url: string }[] };
    constructor(game: Game, options?: { title: string; lines: string[]; layout: typeof MusicConfig.informationPanel; links?: readonly { label: string; url: string }[] }) {
        this.game = game;
        this.defaultRadio = !options || options.title === 'RADIO CONTROLS';
        this.options = options ?? { title: 'RADIO CONTROLS', layout: MusicConfig.informationPanel, lines: Array<string>(8).fill('') };
    }
    get isOpen(): boolean { return !this.root.hidden; }
    async initialize(): Promise<void> {
        const c = this.options.layout;
        this.root.className = 'project-overlay info-modal';
        this.root.hidden = true;
        this.viewport.className = 'project-viewport';
        this.viewport.setAttribute('role', 'dialog');
        this.viewport.setAttribute('aria-label', this.options.title);
        const frame = new Image();
        this.frame = frame;
        frame.className = 'project-image';
        frame.src = import.meta.env.BASE_URL + 'assets/' + ProjectPanelConfig.assetPath + ProjectPanelConfig.background.artwork;
        frame.alt = '';
        Object.assign(frame.style, { left: `${c.x}px`, top: `${c.y}px` });
        await frame.decode();
        const content = document.createElement('div');
        content.className = 'info-content';
        Object.assign(content.style, { position: 'absolute', left: `${c.textX}px`, top: `${c.textY}px`, width: `${c.width}px`, height: `${c.height}px`, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: this.defaultRadio ? '8px' : this.options.links?.length ? '12px' : '22px' });
        const title = document.createElement('div');
        TextBox.configureHTML(title, { fontSize: 48, align: 'center' }, 58);
        this.heading = title;
        title.className = 'info-heading';
        title.textContent = this.options.title;
        content.append(title);
        // These labels describe the existing InputManager bindings.
        for (const line of this.defaultRadio ? Array<string>(8).fill('') : this.options.lines) {
            const text = document.createElement('div');
            TextBox.configureHTML(text, { fontSize: c.fontSize, align: 'center' }, 44);
            text.textContent = line;
            this.instructions.push(text);
            if (this.defaultRadio) this.radioRows.push(text);
            content.append(text);
        }
        for (const link of this.options.links ?? []) {
            const button = document.createElement('button');
            TextBox.configureHTML(button, { fontSize: 34, align: 'center' }, 44);
            Object.assign(button.style, { background: 'transparent', border: '1px solid #9baac0', color: 'white', pointerEvents: 'auto', cursor: 'pointer', width: '55%', alignSelf: 'center', boxSizing: 'border-box' });
            button.textContent = link.label;
            button.onclick = () => { if (!button.disabled) window.open(link.url, '_blank', 'noopener,noreferrer'); };
            this.links.push(button); this.instructions.push(button); content.append(button);
        }
        if (this.links.length) {
            this.linkHint = document.createElement('div');
            TextBox.configureHTML(this.linkHint, { fontSize: 28, align: 'center' }, 36);
            this.instructions.push(this.linkHint);
            content.append(this.linkHint);
        }
        const close = document.createElement('button');
        TextBox.configureHTML(close, { fontSize: 28, align: 'center' }, 36);
        Object.assign(close.style, { background: 'transparent', border: '0', color: '#ffa500', pointerEvents: 'auto', cursor: 'pointer' });
        close.textContent = 'press backspace to close / tap here';
        this.closeButton = close;
        close.className = 'info-close';
        this.instructions.push(close);
        close.onclick = () => this.close();
        content.append(close);
        this.viewport.append(frame, content);
        this.root.append(this.viewport);
        document.body.append(this.root);
        this.observer = bindPanelViewport(this.game.display.app.canvas, this.root, this.viewport);
        this.resize();
        this.applyAlpha();
    }
    private resize = (): void => {
        this.root.dispatchEvent(new Event('panelresize'));
        this.refreshLabels();
    };
    private refreshLabels(): void {
        const input = this.game.input;
        const labels = controllerLabels[input.controllerFamily];
        const controller = input.activeDevice === 'controller';
        const touch = input.activeDevice === 'touch' || (input.activeDevice === 'keyboard' && window.matchMedia('(any-pointer: coarse)').matches);
        const deviceKey = `${controller ? input.controllerFamily : touch ? 'touch' : 'keyboard'}`;
        if (this.deviceKey === deviceKey) return;
        this.deviceKey = deviceKey;
        const close = controller ? `press ${labels.back} to close` : touch ? 'tap here to close' : 'press backspace to close';
        if (this.closeButton.textContent !== close) this.closeButton.textContent = close;
        if (this.linkHint) {
            const hint = controller ? `Left stick — navigate · ${labels.confirm} — open link` : touch ? 'Tap a platform to visit' : 'Click a platform or use up / down and Enter';
            if (this.linkHint.textContent !== hint) this.linkHint.textContent = hint;
        }
        if (!this.defaultRadio) return;
        const lines = controller ? [
            [`${labels.previous} / ${labels.next}`, 'Previous / next track'],
            [`${labels.collectionPrevious} / ${labels.collectionNext}`, 'Change collection'],
            [labels.playback, 'Pause / resume'], [labels.shuffle, 'Shuffle'],
            ['Right stick left / right', 'Seek'],
            [labels.confirm, 'Enter player mode / select'],
            [labels.back, 'Resume walking (in player mode)']
        ] : touch ? [
            ['Tap', 'Select track or playback control'], ['Swipe', 'Browse tracks'], ['Drag', 'Seek']
        ] : [
            ['Q / E', 'Previous / next track'], ['Space', 'Pause / resume'], ['Z', 'Shuffle'],
            ['Click', 'Select track or playback control'], ['Drag', 'Seek'], ['Scroll', 'Browse tracks']
        ];
        this.radioRows.forEach((row, i) => {
            const line = lines[i];
            row.style.display = line ? 'flex' : 'none';
            if (!line) return;
            Object.assign(row.style, { alignItems: 'center', gap: '16px', textAlign: 'left', width: '78%', alignSelf: 'center' });
            const key = document.createElement('span');
            Object.assign(key.style, { color: '#5140ff', width: '40%', flexShrink: '0', textAlign: 'left' });
            key.textContent = line[0];
            const description = document.createElement('span');
            Object.assign(description.style, { color: 'white', flex: '1', textAlign: 'left' });
            description.textContent = line[1];
            row.replaceChildren(key, description);
        });
    }
    show(): void {
        if (this.isOpen) return;
        this.selected = 0; this.navigationHeld = false;
        this.deviceKey = '';
        this.timing = 0;
        this.alpha.fill(0);
        this.opening = true;
        this.applyAlpha();
        this.root.hidden = false;
        this.resize();
    }
    close(): void { this.opening = false; }

    /** Use the same staged, delta-time-based fade as ProjectPanel. Keep the
     * modal visible (and gameplay locked) until every layer has faded out. */
    update(dt: number): void {
        if (!this.isOpen) return;
        this.refreshLabels();
        const input = this.game.input;
        if (this.links.length && this.opening && this.alpha[2] >= .95) {
            const controller = input.activeDevice === 'controller';
            const y = input.movement.y;
            if (Math.abs(y) < .4) this.navigationHeld = false;
            else if (!this.navigationHeld && (controller || input.activeDevice === 'keyboard')) {
                this.selected = (this.selected + Math.sign(y) + this.links.length) % this.links.length;
                this.navigationHeld = true;
            }
            this.links.forEach((b, i) => { b.style.color = (controller || input.activeDevice === 'keyboard') && i === this.selected ? '#ffa500' : 'white'; });
            if (input.justPressed('interact') && (controller || !(document.activeElement instanceof HTMLButtonElement))) this.links[this.selected]?.click();
        }
        const c = ProjectPanelConfig.animation;
        this.timing = this.opening
            ? Math.min(c.timingMaximum, this.timing + c.openingSpeed * dt)
            : Math.max(0, this.timing - c.closingSpeed * dt);
        const thresholds = [c.backgroundThreshold, c.statusThreshold, c.contentThreshold];
        for (let i = 0; i < thresholds.length; i++) {
            if (this.opening && this.timing > thresholds[i]) {
                this.alpha[i] = Math.min(1, this.alpha[i] + c.fadeInSpeed * dt);
            } else if (!this.opening && this.timing < thresholds[i]) {
                this.alpha[i] = Math.max(0, this.alpha[i] - c.fadeOutSpeed * dt);
            }
        }
        this.applyAlpha();
        if (!this.opening && this.alpha.every(a => a === 0)) this.root.hidden = true;
    }

    private applyAlpha(): void {
        this.frame.style.opacity = String(this.alpha[0]);
        this.heading.style.opacity = String(this.alpha[1]);
        for (const element of this.instructions) element.style.opacity = String(this.alpha[2]);
        this.closeButton.disabled = !this.opening || this.alpha[2] < 0.95;
        for (const b of this.links) b.disabled = this.closeButton.disabled;
    }
    destroy(): void { this.observer?.disconnect(); this.root.remove(); }
}
