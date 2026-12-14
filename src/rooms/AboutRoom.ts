import { ParticleEmitter } from '../systems/ParticleEmitter';
import { DoorParticles } from '../config/ParticleConfig';
import { Sprite } from 'pixi.js';
import { placeSprite } from '../interfaces/shared/SpritePlacement';
import { ExplorableRoom } from '../core/ExplorableRoom';
import type { Game } from '../core/Game';
import { AboutGeometry } from '../config/collision/AboutCollision';
import { HomeRoom } from './HomeRoom';
import { ResumeRoom } from './ResumeRoom';
import { TextBox } from '../interfaces/panels/TextBox';
import { AboutContent } from '../data/AboutContent';
import { AboutConfig as config } from '../config/rooms/AboutConfig';

/** Edit biography in data/AboutContent.ts and layout in config/rooms/AboutConfig.ts. */
export class AboutRoom extends ExplorableRoom {
    public readonly name = 'aboutPage';
    private exitParticles?: ParticleEmitter;
    private returningFromResume: boolean;
    constructor(game: Game, returningFromResume = false) { super(game); this.music = config.music; this.returningFromResume = returningFromResume; }
    public async enter(): Promise<void> {
        const names = [...config.sprites.map(s => s.name), 'Altar4'];
        await this.game.assets.loadTextures(Object.fromEntries(names.map(n => ['about_' + n, `sprites/about/${n}.png`])));
        await document.fonts.load('400 30px "Chakra Petch"').catch(() => []);
        for (const layout of config.sprites) {
            const sprite = placeSprite(new Sprite(this.game.assets.getTexture('about_' + layout.name)), layout);
            this.layers.background.addChild(sprite);
        }
        this.collision.addGeometry(AboutGeometry);
        const biography = new TextBox(AboutContent, config.biography);
        biography.position.set(config.biography.x, config.biography.y);
        this.layers.ui.addChild(biography);
        const spawn = this.returningFromResume ? config.resumeReturnSpawn : config.spawn;
        await this.spawnPlayer(spawn.x, spawn.y);
        this.addTerminal(config.terminal, () => this.game.transitions.start(() => new ResumeRoom(this.game)));
        this.exits.register({ ...config.exit, destination: () => new HomeRoom(this.game) });
        // Draw exit particles above Henry, below the room UI.
        this.exitParticles = new ParticleEmitter({ ...DoorParticles, ...config.exitParticles });
        this.layers.effects.addChild(this.exitParticles);
        this.configureHUD();
    }

    public update(dt: number): void {
        super.update(dt);
        // Keep ambient particles moving during pauses and room fades.
        this.exitParticles?.update(dt);
    }
}
