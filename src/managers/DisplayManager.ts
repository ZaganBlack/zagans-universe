
import { Application, TextureStyle } from 'pixi.js';
import { GameConfig } from '../config/GameConfig';

export class DisplayManager {
    public readonly app = new Application();

    private container: HTMLElement;
    private cameraViewport = false;

    public setCameraViewport(enabled: boolean): void {
        if (this.cameraViewport === enabled) return;
        this.cameraViewport = enabled;
        this.resize();
    }

    constructor(container: HTMLElement) {
        this.container = container;
    }

    public async initialize(): Promise<void> {
        TextureStyle.defaultOptions.scaleMode = 'nearest';

        await this.app.init({
            width: GameConfig.display.width,
            height: GameConfig.display.height,
            background: GameConfig.display.background,
            antialias: false,
            resolution: 1,
            preference: 'webgl',
            preserveDrawingBuffer: true,
        });

        this.container.appendChild(this.app.canvas);

        this.app.ticker.maxFPS =
            GameConfig.display.targetFPS;

        window.addEventListener('resize', this.resize);
        new ResizeObserver(this.resize).observe(this.container);
        window.visualViewport?.addEventListener('resize', this.resize);
        this.resize();
    }

    private resize = (): void => {
        const { width, height } = GameConfig.display;

        if (this.cameraViewport) {
            const w = Math.max(1, this.container.clientWidth);
            const h = Math.max(1, this.container.clientHeight);
            const density = Math.min(width / w, height / h, 2);
            this.app.renderer.resize(Math.max(1, Math.round(w * density)), Math.max(1, Math.round(h * density)));
            this.app.canvas.style.width = `${w}px`;
            this.app.canvas.style.height = `${h}px`;
            return;
        }
        if (this.app.screen.width !== width || this.app.screen.height !== height) {
            this.app.renderer.resize(width, height);
        }
        const scale = Math.min(
            this.container.clientWidth / width,
            this.container.clientHeight / height
        );

        this.app.canvas.style.width = `${width * scale}px`;
        this.app.canvas.style.height = `${height * scale}px`;
    };
}
