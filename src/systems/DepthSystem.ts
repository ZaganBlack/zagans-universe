
import type { Container } from 'pixi.js';

interface DepthEntry {
    object: Container;
    offset: number;
}

export class DepthSystem {
    private entries: DepthEntry[] = [];

    public register(
        object: Container,
        offset = 0
    ): void {
        this.unregister(object);

        this.entries.push({
            object,
            offset,
        });

        object.zIndex = object.y + offset;
    }

    public unregister(object: Container): void {
        this.entries = this.entries.filter(
            (entry) => entry.object !== object
        );
    }

    public update(): void {
        for (const entry of this.entries) {
            entry.object.zIndex =
                entry.object.y + entry.offset;
        }
    }

    public clear(): void {
        this.entries = [];
    }
}
