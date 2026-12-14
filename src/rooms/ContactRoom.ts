import { ContactGeometry } from '../config/collision/ContactCollision';
import { Container, Graphics, Sprite } from 'pixi.js';
import { ExplorableRoom } from '../core/ExplorableRoom';
import type { Game } from '../core/Game';
import { ContactConfig as c } from '../config/rooms/ContactConfig';
import { ContactContent as data } from '../data/ContactContent';
import { controllerLabels } from '../data/ControllerLabels';
import { SocialLinks } from '../data/SocialLinks';
import { TextBox } from '../interfaces/panels/TextBox';
import { ContactFormPanel } from '../interfaces/contact/ContactFormPanel';
import { ParticleEmitter } from '../systems/ParticleEmitter';
import { DoorParticles } from '../config/ParticleConfig';
import { HomeRoom } from './HomeRoom';

/** Communications station. Edit ContactConfig for layout and ContactContent for copy. */
export class ContactRoom extends ExplorableRoom {
    public readonly name = 'contactPage';
    private sweep?: Sprite;
    private dot?: Sprite;
    private angle = 0;
    private socialBase?: Sprite;
    private socialHover?: Sprite;
    private socialIndex = 0;
    private socialElapsed = 0;
    private socialHovered = false;
    private socialHint?: TextBox;
    private socialHintText = '';
    private socialIconKeys = SocialLinks.map(([key, hover]) => ({ base: `contact_social_${key}`, hover: `contact_social_${hover}` }));
    private particles?: ParticleEmitter;
    private panel?: ContactFormPanel;
    public get hasModalInterface(): boolean { return this.panel?.isOpen ?? false; }
    public get canPause(): boolean { return !this.hasModalInterface; }
    constructor(game: Game) { super(game); this.music = c.music; }
    public async enter(): Promise<void> {
        await this.game.assets.loadTextures({ contactTerminal: 'sprites/about/Altar4.png', rd_circle: 'sprites/contact/rd_circle.png', rd_line: 'sprites/contact/rd_line.png', rd_dot: 'sprites/contact/rd_dot.png', rd_texas: 'sprites/contact/rd_texas.png' });
        // Load original contact icons, using the shared startup URL catalog.
        await this.game.assets.loadTextures(Object.fromEntries(SocialLinks.flatMap(([key, hover], i) => [
            [this.socialIconKeys[i].base, `sprites/contact/${key}.png`],
            [this.socialIconKeys[i].hover, `sprites/contact/${hover}.png`],
        ])));
        await document.fonts.load('400 30px "Chakra Petch"').catch(() => []);
        this.collision.addGeometry(ContactGeometry);
        await this.spawnPlayer(c.spawn.x, c.spawn.y);
        this.card(c.personnel); this.card(c.radarCard); this.card(c.links);
        const p = c.personnel;
        this.text('WHERE IS ZAGAN BLACK?', c.heading.x, c.heading.y, c.heading.width, c.heading.height, c.heading.fontSize, undefined, { ZAGAN: 0x5140ff, BLACK: 0x5140ff });
        const tx = p.x + 30, tw = p.width - 60;
        this.text(data.role, tx, p.y + 65, tw, 36, 27);
        this.text(data.inquiryHeading, tx, p.y + 112, tw, 38, 28);
        this.text(data.inquiryMessage, tx, p.y + 155, tw, 100, 25);
        this.text(data.availability, tx, p.y + 260, tw, 36, 26, undefined, { Open: 0xb3a8ff, to: 0xb3a8ff, select: 0xb3a8ff, projects: 0xb3a8ff });
        this.text(data.email, tx, p.y + 309, tw, 38, 28, () => window.location.href = 'mailto:' + data.email);
        this.text('discord: ' + data.discord, tx, p.y + 356, tw, 38, 26);
        this.text('SIGNAL LOCATION', c.radarCard.x, c.radarCard.y + 20, c.radarCard.width, 45, 28);
        const radar = new Container(); radar.position.set(c.radar.x, c.radar.y); this.layers.ui.addChild(radar);
        const sprite = (key: string, x = 0, y = 0, ax = .5, ay = .5) => { const s = new Sprite(this.game.assets.getTexture(key)); s.anchor.set(ax, ay); s.position.set(x, y); radar.addChild(s); return s; };
        sprite('rd_texas', 3, 0, 145 / 280, 142 / 280).alpha = .5;
        sprite('rd_circle'); this.dot = sprite('rd_dot', 37, 102, 0, 0); this.dot.alpha = 0; this.sweep = sprite('rd_line');
        this.text(data.location, c.radarCard.x, c.radarCard.y + 360, c.radarCard.width, 40, 27);
        this.text('SOCIAL SIGNALS', c.links.x, c.links.y + 24, c.links.width, 48, 30);
        // A single cycling icon; the hover layer never changes its hit area.
        const social = new Container(); social.position.set(c.links.iconX, c.links.iconY);
        this.socialBase = new Sprite(); this.socialHover = new Sprite();
        for (const icon of [this.socialBase, this.socialHover]) { icon.anchor.set(.5); social.addChild(icon); }
        this.socialHover.alpha = 0;
        social.eventMode = 'static'; social.cursor = 'pointer';
        social.on('pointerover', () => { this.socialHovered = true; });
        social.on('pointerout', () => { this.socialHovered = false; });
        social.on('pointertap', () => this.openSocialLink());
        this.layers.ui.addChild(social); this.refreshSocialIcon();
        this.refreshSocialHint();
        this.panel = new ContactFormPanel();
        this.addTerminal(c.terminal, () => this.panel?.show());
        this.exits.register({ ...c.exit, destination: () => new HomeRoom(this.game) });
        this.particles = new ParticleEmitter({ ...DoorParticles, ...c.exitParticles }); this.layers.effects.addChild(this.particles);
        this.configureHUD();
    }
    private openSocialLink(): void {
        if (!this.hasModalInterface && !this.game.pause.isPaused && !this.game.transitions.isTransitioning) {
            window.open(SocialLinks[this.socialIndex][2], '_blank', 'noopener,noreferrer');
        }
    }
    private refreshSocialHint(): void {
        const input = this.game.input;
        const button = controllerLabels[input.controllerFamily].playback;
        const value = input.activeDevice === 'controller' ? `press ${button} to visit` : input.activeDevice === 'touch' ? 'tap to visit' : 'click to visit';
        if (value === this.socialHintText) return;
        this.socialHintText = value;
        this.socialHint?.destroy({ children: true });
        this.socialHint = new TextBox(value, { width: c.links.width, height: 40, fontSize: 25, align: 'center', highlights: input.activeDevice === 'controller' ? { X: 0xffa500, square: 0xffa500 } : undefined });
        this.socialHint.position.set(c.links.x, c.links.y + 330);
        this.layers.ui.addChild(this.socialHint);
    }
    private refreshSocialIcon(): void {
        const keys = this.socialIconKeys[this.socialIndex];
        if (!keys || !this.socialBase || !this.socialHover) return;
        this.socialBase.texture = this.game.assets.getTexture(keys.base);
        this.socialHover.texture = this.game.assets.getTexture(keys.hover);
        for (const icon of [this.socialBase, this.socialHover]) { icon.width = c.links.iconSize; icon.height = c.links.iconSize; }
    }
    private updateSocial(dt: number): void {
        if (!this.socialHover) return;
        this.socialElapsed += dt;
        if (this.socialElapsed >= c.links.cycleSeconds) {
            const steps = Math.floor(this.socialElapsed / c.links.cycleSeconds);
            this.socialElapsed %= c.links.cycleSeconds;
            this.socialIndex = (this.socialIndex + steps) % SocialLinks.length;
            this.refreshSocialIcon();
        }
        const target = this.socialHovered && !this.hasModalInterface && !this.game.pause.isPaused && !this.game.transitions.isTransitioning ? 1 : 0;
        const delta = c.links.hoverFadeSpeed * dt;
        this.socialHover.alpha = target ? Math.min(1, this.socialHover.alpha + delta) : Math.max(0, this.socialHover.alpha - delta);
    }
    private card(r: { x: number; y: number; width: number; height: number }): void {
        this.layers.ui.addChild(new Graphics().rect(r.x, r.y, r.width, r.height).fill({ color: 0x10131c, alpha: .8 }).stroke({ color: 0x64828c, width: 2 }));
    }
    private text(value: string, x: number, y: number, width: number, height: number, fontSize: number, action?: () => void, highlights?: Record<string, number>): void {
        const box = new TextBox(value, { width, height, fontSize, align: 'center', highlights, color: action ? 0xb3a8ff : 0xffffff }); box.position.set(x, y);
        if (action) { box.eventMode = 'static'; box.cursor = 'pointer'; box.on('pointertap', () => { if (!this.hasModalInterface && !this.game.pause.isPaused && !this.game.transitions.isTransitioning) action(); }); }
        this.layers.ui.addChild(box);
    }
    public update(dt: number): void {
        const wasOpen = this.hasModalInterface; super.update(dt);
        if (wasOpen) this.panel?.handleController(this.game.input, dt);
        this.panel?.update(dt);
        // Sweep uses delta time and detects crossing the original 158° signal bearing.
        const old = this.angle; this.angle = (old + c.radar.degreesPerSecond * dt) % 360;
        if (this.sweep) this.sweep.angle = this.angle;
        if (this.dot) { this.dot.alpha = Math.max(0, this.dot.alpha - c.radar.dotFadePerSecond * dt); if (old < 158 && this.angle >= 158) this.dot.alpha = 1; }
        this.refreshSocialHint();
        // Open the currently displayed icon before advancing the cycling timer.
        if (!wasOpen && this.game.input.activeDevice === 'controller' && this.game.input.justPressed('radioPause')) this.openSocialLink();
        this.updateSocial(dt);
        this.particles?.update(dt);
    }
    public destroy(): void { this.panel?.destroy(); super.destroy(); }
}
