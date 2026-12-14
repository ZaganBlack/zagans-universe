import type { Sprite } from 'pixi.js';

/** Game pixels, relative to parent. Default anchor is top-left. Scale 1 = native artwork. */
export interface SpritePlacement {
    x: number;
    y: number;
    scaleX?: number;
    scaleY?: number;
}

export function placeSprite<T extends Sprite>(sprite: T, layout: SpritePlacement): T {
    sprite.position.set(layout.x, layout.y);
    sprite.scale.set(layout.scaleX ?? 1, layout.scaleY ?? 1);
    return sprite;
}
