
import { Container } from 'pixi.js';

export class LayerManager {
    public readonly root = new Container();

    public readonly background = new Container();
    public readonly environment = new Container();
    public readonly entities = new Container();
    public readonly foreground = new Container();
    public readonly effects = new Container();
    public readonly ui = new Container();
    public readonly debug = new Container();

    constructor() {
        this.entities.sortableChildren = true;

        this.root.addChild(
            this.background,
            this.environment,
            this.entities,
            this.foreground,
            this.effects,
            this.ui,
            this.debug
        );
    }
}
