# Collision geometry

Static geometry lives in `src/config/collision`. Register it through `this.collision.addGeometry(geometry)` in room setup. CollisionSystem supports rectangles, convex polygons and legacy rotated rectangles.

```ts
import type { CollisionGeometry } from '../../systems/CollisionSystem';

export const ExampleGeometry: CollisionGeometry = {
    rectangles: [{ x: 0, y: 0, width: 64, height: 1080 }],
    polygons: [[{ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 200, y: 200 }]],
};
```

Coordinates are in logical room space. Rectangle dimensions must be positive. Polygon vertices must be finite, nondegenerate, convex and in perimeter order; split concave shapes into convex pieces. Rotated rectangles use tuples `[x,y,sx,sy,angle]`, with 64-pixel base tiles and negative-angle conversion in the implementation. Prefer explicit geometry for new rooms.

Henry uses a collision mask distinct from his sprite bounds. Terminal bases can register additional solid rectangles. Depth sorting and collision are separate responsibilities.
