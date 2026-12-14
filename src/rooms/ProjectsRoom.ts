import { ProjectsGeometry } from '../config/collision/ProjectsCollision';
import { Sprite } from 'pixi.js';
import { placeSprite } from '../interfaces/shared/SpritePlacement';
import { ExplorableRoom } from '../core/ExplorableRoom';
import type { Game } from '../core/Game';
import { ProjectsConfig as config } from '../config/rooms/ProjectsConfig';
import { ProjectData } from '../data/ProjectData';
import { ProjectPanel } from '../interfaces/panels/ProjectPanel';
import { ParticleEmitter } from '../systems/ParticleEmitter';
import { DoorParticles } from '../config/ParticleConfig';
import { HomeRoom } from './HomeRoom';

/** A data-driven gallery. Edit ProjectData to change the exhibits. */
export class ProjectsRoom extends ExplorableRoom {
    public readonly name = 'projectPage';
    private panel: ProjectPanel;
    private particles?: ParticleEmitter;
    private icons: { sprite: Sprite; y: number; phase: number }[] = [];
    private time = 0;
    constructor(game: Game) { super(game); this.music = config.music; this.panel = new ProjectPanel(game); }
    public get hasModalInterface(): boolean { return this.panel.isActive; }
    public get canPause(): boolean { return !this.panel.isActive; }
    public async enter(): Promise<void> {
        const projects = Object.values(ProjectData).filter(p => p.displayOrder !== undefined).sort((a, b) => a.displayOrder! - b.displayOrder!);
        const assets: Record<string, string> = {};
        for (const file of ['Base.png', 'Background.png', 'Altar.png', ...projects.map(p => p.icon ?? 'Icons6.png')]) assets['gallery_' + file] = 'sprites/projects/' + file;
        await this.game.assets.loadTextures(assets);
        await this.panel.initialize();
        for (const layout of config.sprites) this.layers.background.addChild(placeSprite(new Sprite(this.game.assets.getTexture('gallery_' + layout.name)), layout));
        this.collision.addGeometry(ProjectsGeometry);
        await this.spawnPlayer(config.spawn.x, config.spawn.y);
        // Allocate one independent exhibit per catalog entry. Never silently omit projects.
        const capacity = config.rows.reduce((sum, row) => sum + row.capacity, 0);
        if (projects.length > capacity) throw new Error(`Projects gallery capacity is ${capacity}; extend ProjectsConfig.rows before adding more exhibits.`);
        const slots: { x: number; y: number }[] = [];
        for (const row of config.rows) {
            const count = Math.min(row.capacity, projects.length - slots.length);
            for (let j = 0; j < count; j++) {
                slots.push({ x: count === 1 ? (row.left + row.right) / 2 : row.left + j * (row.right - row.left) / (count - 1), y: row.y });
            }
        }
        for (let i = 0; i < projects.length; i++) {
            const project = projects[i], slot = config.positions[project.id] ?? slots[i];
            const exhibit = this.addTerminal({ ...slot, id: 'project_' + project.id, texture: 'gallery_Altar.png', prompt: { ...config.pedestal.prompt, ...config.promptOverrides[project.id] }, depthOffset: 60, radius: config.pedestal.radius, collision: { x: -64, y: -12, width: 127, height: 72 } }, () => this.panel.show(project.id));
            const icon = new Sprite(this.game.assets.getTexture('gallery_' + (project.icon ?? 'Icons6.png')));
            icon.anchor.set(.5); icon.position.set(0, config.pedestal.iconOffset);
            // Draw the hologram above its own altar, independent of bobbing height.
            exhibit.addChild(icon);
            this.icons.push({ sprite: icon, y: icon.y, phase: i });
        }
        this.exits.register({ ...config.exit, destination: () => new HomeRoom(this.game) });
        this.particles = new ParticleEmitter({ ...DoorParticles, ...config.exitParticles }); this.layers.effects.addChild(this.particles);
        this.configureHUD();
    }
    public update(dt: number): void {
        const active = this.panel.isActive;
        if (active) { if ((this.game.input.justPressed('interact') && !document.activeElement?.closest('.project-overlay a,.project-overlay button')) || this.game.input.justPressed('back') || this.game.input.justPressed('startupBack')) this.panel.close(); }
        this.panel.update(dt);
        super.update(dt);
        this.time += dt;
        for (const icon of this.icons) icon.sprite.y = icon.y + config.pedestal.amplitude * Math.sin(this.time * config.pedestal.speed / config.pedestal.amplitude + icon.phase);
        this.particles?.update(dt);
    }
    public destroy(): void { this.panel.destroy(); super.destroy(); }
}
