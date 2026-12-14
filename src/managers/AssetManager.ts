
import { Assets, Texture } from 'pixi.js';

export class AssetManager {
    private textures = new Map<string, Texture>();
    private pendingTextures = new Map<string, Promise<Texture>>();

    public get textureCount(): number { return this.textures.size; }

    public async loadTexture(
        name: string,
        path: string
    ): Promise<Texture> {
        const existing = this.textures.get(name);

        if (existing) {
            return existing;
        }

        const pending = this.pendingTextures.get(name);
        if (pending) return pending;
        const task = Assets.load<Texture>(
            `${import.meta.env.BASE_URL}assets/${path}`
        ).then(texture => {
            this.textures.set(name, texture);
            return texture;
        });
        this.pendingTextures.set(name, task);
        try { return await task; }
        finally { this.pendingTextures.delete(name); }
    }

    public getTexture(name: string): Texture {
        const texture = this.textures.get(name);

        if (!texture) {
            throw new Error(`Texture not loaded: ${name}`);
        }

        return texture;
    }

    public hasTexture(name: string): boolean {
        return this.textures.has(name);
    }

    public async loadTextures(
        assets: Record<string, string>
    ): Promise<void> {
        await Promise.all(
            Object.entries(assets).map(([name, path]) =>
                this.loadTexture(name, path)
            )
        );
    }
}
