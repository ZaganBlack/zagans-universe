import { Sprite } from 'pixi.js';
import { placeSprite } from '../interfaces/shared/SpritePlacement';
import { ExplorableRoom } from '../core/ExplorableRoom';
import type { Game } from '../core/Game';
import { MusicRoom } from './MusicRoom';
import { ContactRoom } from './ContactRoom';
import { ProjectsRoom } from './ProjectsRoom';
import { AboutRoom } from './AboutRoom';
import { HomeGeometry } from '../config/collision/HomeCollision';
import { HomeConfig as config } from '../config/rooms/HomeConfig';
import { HubContent } from '../data/HubContent';
import { TextBox } from '../interfaces/panels/TextBox';

/** Hub artwork and routes. Shared movement, collision and terminal behavior live in ExplorableRoom. */
export class HomeRoom extends ExplorableRoom {
    public readonly name = 'homePage';
    constructor(game: Game) { super(game); this.music = config.music; }
    public async enter(): Promise<void> {
        await this.game.assets.loadTextures(config.assets);
        await document.fonts.load('400 28px "Chakra Petch"').catch(() => []);
        for (const layout of config.sprites) {
            this.layers.background.addChild(placeSprite(new Sprite(this.game.assets.getTexture(layout.name)), layout));
        }
        this.collision.addGeometry(HomeGeometry);
        await this.spawnPlayer(config.spawn.x, config.spawn.y);
        for (const d of config.terminals) {
            this.addTerminal({ ...d, id: `hub_${d.name}`, texture: 'hub_terminal',
                depthOffset: 44 }, () => {
                if (d.name === 'about') this.game.transitions.start(() => new AboutRoom(this.game));
                else if (d.name === 'music') this.game.transitions.start(() => new MusicRoom(this.game));
                else if (d.name === 'project') this.game.transitions.start(() => new ProjectsRoom(this.game));
                else if (d.name === 'contact') this.game.transitions.start(() => new ContactRoom(this.game));
            });
        }
        // Wrap the editable welcome message inside the existing holographic panel.
        const welcome = new TextBox(HubContent, config.welcome);
        welcome.position.set(config.welcome.x, config.welcome.y);
        this.layers.ui.addChild(welcome);
        this.configureHUD();
    }
}
