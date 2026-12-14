import { GameConfig } from '../config/GameConfig';
import { controllerLabels } from '../data/ControllerLabels';
import { TilingSprite } from 'pixi.js';
import { FixedRoom } from '../core/FixedRoom';
import type { Game } from '../core/Game';
import { AboutRoom } from './AboutRoom';
import { ResumeConfig as config } from '../config/rooms/ResumeConfig';
import { ResumeContent } from '../data/ResumeContent';
import type { ResumeEntry } from '../data/ResumeContent';

/** Scrollable personnel archive. Content lives in data/ResumeContent.ts; styling in styles/global.css. */
export class ResumeRoom extends FixedRoom {
    public readonly name = 'resumePage';
    private background!: TilingSprite;
    private scroll = document.createElement('div');
    private back = document.createElement('button');
    private leaving = false;
    constructor(game: Game) { super(game); this.music = config.music; }
    public get canPause(): boolean { return true; }
    private add(parent: HTMLElement, tag: string, text: string, className = ''): HTMLElement {
        const el = document.createElement(tag); el.textContent = text; el.className = className; parent.append(el); return el;
    }
    private entry(parent: HTMLElement, entry: ResumeEntry): void {
        const el = document.createElement('article'); parent.append(el);
        if (entry.title) this.add(el, 'h3', entry.title);
        if (entry.role) this.add(el, 'p', entry.role, 'resume-role');
        if (entry.date) this.add(el, 'p', entry.date, 'resume-meta');
        if (entry.location) this.add(el, 'p', entry.location, 'resume-meta');
        if (entry.body) this.add(el, 'p', entry.body);
        if (entry.bullets) { const list = document.createElement('ul'); el.append(list); for (const item of entry.bullets) this.add(list, 'li', '• ' + item); }
        if (entry.tech) this.add(el, 'p', 'Technologies: ' + entry.tech, 'resume-meta');
    }
    public async enter(): Promise<void> {
        const texture = await this.game.assets.loadTexture('credits_background', 'sprites/credits/background.png');
        this.background = new TilingSprite({ texture, width: GameConfig.display.width, height: GameConfig.display.height }); this.layers.background.addChild(this.background);
        // Use original interface artwork. CSS controls layout; content stays editable.
        for (const [key, path] of Object.entries(config.artwork)) {
            this.viewport.style.setProperty(`--archive-${key}`, `url("${import.meta.env.BASE_URL}assets/${path}")`);
        }
        this.overlay.className = 'resume-room'; this.viewport.className = 'resume-viewport'; this.overlay.append(this.viewport);
        const frame = document.createElement('div'); frame.className = 'resume-frame'; frame.setAttribute('aria-hidden', 'true'); this.viewport.append(frame);
        const header = document.createElement('header'); this.viewport.append(header);
        this.add(header, 'div', 'PERSONNEL ARCHIVE / 001', 'resume-meta');
        this.add(header, 'h1', ResumeContent.name); this.add(header, 'p', ResumeContent.role, 'resume-role');
        const contact = this.add(header, 'p', ResumeContent.location + '  |  ', 'resume-meta');
        const email = this.add(contact, 'a', ResumeContent.email) as HTMLAnchorElement; email.href = 'mailto:' + ResumeContent.email;
        contact.append('  |  ' + ResumeContent.website);
        const nav = document.createElement('nav'); nav.className = 'resume-index'; this.viewport.append(nav);
        this.scroll.className = 'resume-scroll'; this.scroll.tabIndex = 0; this.scroll.setAttribute('aria-label', 'Résumé'); this.viewport.append(this.scroll);
        // Track the selected section without duplicating the navigation labels.
        const buttons: HTMLButtonElement[] = [];
        const sections: HTMLElement[] = [];
        const updateSelection = () => {
            const top = this.scroll.getBoundingClientRect().top;
            let active = 0;
            sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= top + 24 * this.viewport.getBoundingClientRect().width / Math.max(1, this.viewport.offsetWidth)) active = i; });
            if (this.scroll.scrollTop + this.scroll.clientHeight >= this.scroll.scrollHeight - 2) active = sections.length - 1;
            buttons.forEach((button, i) => button.setAttribute('aria-current', i === active ? 'true' : 'false'));
        };
        for (const section of ResumeContent.sections) {
            const target = document.createElement('section'); this.scroll.append(target); this.add(target, 'h2', section.title);
            for (const entry of section.entries) this.entry(target, entry);
            const button = this.add(nav, 'button', section.title) as HTMLButtonElement; button.type = 'button';
            buttons.push(button); sections.push(target);
            button.addEventListener('click', () => { this.scroll.scrollTop += (target.getBoundingClientRect().top - this.scroll.getBoundingClientRect().top) / (this.viewport.getBoundingClientRect().width / Math.max(1, this.viewport.offsetWidth)); updateSelection(); });
        }
        this.scroll.addEventListener('scroll', updateSelection);
        buttons[0]?.setAttribute('aria-current', 'true');
        this.back.type = 'button'; this.back.className = 'resume-back'; this.back.addEventListener('click', () => this.goBack()); this.viewport.append(this.back);
        this.mountOverlay(); this.bindOverlayViewport();
        this.game.audioHUD.setVisible(false); this.refreshBack();
    }
    private refreshBack(): void {
        const device = this.game.input.activeDevice === 'keyboard' && window.matchMedia('(any-pointer: coarse)').matches ? 'touch' : this.game.input.activeDevice;
        const text = device === 'touch' ? 'tap <span>here</span> to go back' : device === 'controller' ? `press <span>${controllerLabels[this.game.input.controllerFamily].back}</span> to go back` : 'press <span>backspace</span> to go back';
        if (this.back.innerHTML !== text) this.back.innerHTML = text;
    }
    private goBack(): void {
        if (this.leaving || this.game.pause.isPaused || this.game.transitions.isTransitioning) return;
        this.leaving = this.game.transitions.start(() => new AboutRoom(this.game, true));
    }
    public update(dt: number): void {
        this.background.tilePosition.x += config.backgroundSpeed * dt;
        this.game.audioHUD.setVisible(false); this.refreshBack();
        const blocked = this.leaving || this.game.pause.isPaused || this.game.transitions.isTransitioning; this.overlay.inert = blocked;
        if (blocked) return;
        if (this.game.input.justPressed('startupBack') || this.game.input.justPressed('back')) { this.goBack(); return; }
        this.scroll.scrollTop += this.game.input.movement.y * config.scrollSpeed * dt;
    }
}
