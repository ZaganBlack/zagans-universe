import { PauseConfig as config } from '../../config/PauseConfig';
import { GameConfig } from '../../config/GameConfig';

export class PauseMenu {
    private root = document.createElement('div');
    private viewport = document.createElement('div');
    private dim = document.createElement('div');
    private panel = document.createElement('div');
    private closeMobile = document.createElement('button');
    private startupHint = document.createElement('p');
    private startupKey = document.createElement('span');
    private buttons: HTMLButtonElement[] = [];
    private hover: HTMLSpanElement[] = [];
    private alpha = [0, 0, 0, 0];
    private hoverAlpha = [0, 0];
    private elapsed = 0;
    private opening = false;
    private selected = 0;
    private keyboardNavigation = false;
    private canvas: HTMLCanvasElement;
    private observer: ResizeObserver;
    private mobile = window.matchMedia('(any-pointer: coarse)');

    constructor(canvas: HTMLCanvasElement, toggle: () => void, goBack: () => void) {
        this.canvas = canvas;
        this.root.className = 'pause-overlay';
        this.root.hidden = true;
        this.viewport.className = 'pause-viewport';
        this.viewport.setAttribute('role', 'dialog');
        this.viewport.setAttribute('aria-label', 'Pause menu');
        this.dim.className = 'pause-dim';
        this.panel.className = 'pause-panel';
        const base = `${import.meta.env.BASE_URL}assets/sprites/`;
        this.panel.style.backgroundImage = `url("${base}projects/pause_background.png")`;
        const title = document.createElement('h2');
        title.textContent = 'MENU';
        this.startupHint.hidden = true;
        Object.assign(this.startupHint.style, {
            position: 'absolute', left: '1120px', top: '135px',
            margin: '0', fontSize: '33px', lineHeight: '42px',
            fontWeight: '400', whiteSpace: 'nowrap', pointerEvents: 'none',
        });
        const key = this.startupKey;
        key.textContent = 'backspace';
        key.style.color = '#ffa500';
        this.startupHint.append('press ', key, ' to exit');
        this.panel.append(title, this.startupHint);
        this.viewport.append(this.dim, this.panel);
        ['SHADER: ON', 'return to start up'].forEach((label, i) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'pause-option';
            button.style.top = `${i === 0 ? 380 : 630}px`;
            button.style.backgroundImage = `url("${base}pause-menu/menu_button.png")`;
            const hover = document.createElement('span');
            hover.className = 'pause-hover';
            hover.style.backgroundImage = `url("${base}pause-menu/menu_button23.png")`;
            const text = document.createElement('span');
            text.className = 'pause-label';
            text.textContent = label;
            button.append(hover, text);
            button.addEventListener('pointerenter', () => { this.selected = i; this.keyboardNavigation = false; });
            button.addEventListener('focus', () => { this.selected = i; });
            button.addEventListener('click', () => { if (this.opening && !button.disabled) (i === 0 ? toggle : goBack)(); });
            this.buttons.push(button);
            this.hover.push(hover);
            this.viewport.append(button);
        });
        this.closeMobile.type = 'button';
        this.closeMobile.className = 'pause-close-mobile';
        this.closeMobile.textContent = 'close';
        this.closeMobile.style.display = 'none';
        this.closeMobile.addEventListener('click', () => { if (this.opening) this.setOpen(false); });
        this.viewport.append(this.closeMobile);
        this.root.append(this.viewport);
        document.body.append(this.root);
        this.observer = new ResizeObserver(this.resize);
        this.observer.observe(canvas);
        window.addEventListener('resize', this.resize);
        window.visualViewport?.addEventListener('resize', this.resize);
        this.mobile.addEventListener('change', this.resize);
        this.resize();
    }
    private resize = (): void => {
        this.root.classList.toggle('pause-mobile', this.mobile.matches);
        this.closeMobile.style.display = this.mobile.matches ? 'block' : 'none';
        if (this.mobile.matches) {
            for (const property of ['left', 'top', 'width', 'height']) this.root.style.removeProperty(property);
            this.viewport.style.removeProperty('transform');
            return;
        }
        const r = this.canvas.getBoundingClientRect();
        Object.assign(this.root.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
        this.viewport.style.transform = `scale(${Math.min(r.width / GameConfig.display.width, r.height / GameConfig.display.height)})`;
    };
    public get active(): boolean { return !this.root.hidden; }
    public get isOpening(): boolean { return this.opening; }
    public setOpen(open: boolean, startup = false): void {
        if (open) this.startupHint.hidden = !startup;
        this.opening = open;
        this.closeMobile.disabled = true;
        this.elapsed = 0;
        if (open) { this.resize(); this.root.hidden = false; this.selected = 0; this.keyboardNavigation = false; }
        else { this.buttons.forEach(b => { b.disabled = true; b.blur(); }); }
    }
    public closeImmediately(): void {
        this.setOpen(false);
        this.alpha.fill(0);
        this.hoverAlpha.fill(0);
        [this.dim, this.panel, ...this.buttons, ...this.hover].forEach(el => el.style.opacity = '0');
        this.root.hidden = true;
    }
    public setShader(enabled: boolean): void {
        this.buttons[0].querySelector('.pause-label')!.textContent = `SHADER: ${enabled ? 'ON' : 'OFF'}`;
        this.buttons[0].setAttribute('aria-pressed', String(enabled));
    }
    public setReturnAvailable(available: boolean): void {
        this.buttons[1].dataset.available = String(available);
        this.buttons[1].title = available ? '' : 'Already in startup';
    }
    public navigate(direction: number): void {
        this.keyboardNavigation = true;
        this.selected = (this.selected + direction + 2) % 2;
        if (this.buttons[this.selected].disabled) this.selected = 0;
    }
    public activate(): void { this.buttons[this.selected].click(); }
    public update(dt: number, navigation: boolean, backLabel = 'backspace'): void {
        if (!this.active) return;
        if (this.startupKey.textContent !== backLabel) this.startupKey.textContent = backLabel;
        this.elapsed += dt;
        const approach = (v: number, target: number, speed: number) => {
            const next = v + (target - v) * (1 - Math.exp(-speed * dt));
            return Math.abs(next - target) < 0.002 ? target : next;
        };
        const elements = [this.dim, this.panel, ...this.buttons];
        elements.forEach((element, i) => {
            const delay = this.opening ? Math.max(0, i - 1) * config.stagger : Math.max(0, 3 - i) * config.stagger;
            if (this.elapsed >= delay) this.alpha[i] = approach(this.alpha[i], this.opening ? 1 : 0, config.fadeSpeed);
            element.style.opacity = String(this.alpha[i] * (i === 0 ? config.dimAlpha : 1));
        });
        this.buttons.forEach((button, i) => {
            button.disabled = !this.opening || this.alpha[i + 2] < 0.95 || button.dataset.available === 'false';
            const highlighted = !button.disabled && (button.matches(':hover, :focus-visible') || (navigation && this.keyboardNavigation && this.selected === i));
            this.hoverAlpha[i] = approach(this.hoverAlpha[i], highlighted ? 1 : 0, config.hoverSpeed);
            this.hover[i].style.opacity = String(this.hoverAlpha[i]);
        });
        this.closeMobile.style.opacity = String(this.alpha[3]);
        this.closeMobile.disabled = !this.opening || this.alpha[3] < 0.95;
        if (!this.opening && this.alpha.every(a => a === 0)) this.root.hidden = true;
    }
}
