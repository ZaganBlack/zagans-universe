export interface CollisionRect {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface CollisionMask {
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
}
export interface CollisionResult {
    x: number;
    y: number;
    hitX: boolean;
    hitY: boolean;
}
export interface CollisionPoint {
    x: number;
    y: number;
}
export interface CollisionGeometry {
    rectangles?: readonly CollisionRect[];
    polygons?: readonly (readonly CollisionPoint[])[];
    rotatedRectangles?: readonly (readonly [
        number,
        number,
        number,
        number,
        number
    ])[];
}
interface Shape {
    points: CollisionPoint[];
    bounds: CollisionRect;
    axes: CollisionPoint[];
    rect?: CollisionRect;
}
const EPS = 1e-7;
const dot = (a: CollisionPoint, b: CollisionPoint) => a.x * b.x + a.y * b.y;
export class CollisionSystem {
    private shapes: Shape[] = [];
    /** Register static room walls in their original order. Rotated walls use 64px tiles and clockwise-negative angles. */
    public addGeometry(geometry: CollisionGeometry): void {
        for (const wall of geometry.rectangles ?? [])
            this.addSolid(wall);
        for (const polygon of geometry.polygons ?? [])
            this.addPolygon(polygon);
        for (const [x, y, sx, sy, angle] of geometry.rotatedRectangles ?? []) {
            const a = -angle * Math.PI / 180;
            const c = Math.cos(a), s = Math.sin(a);
            this.addPolygon([[0, 0], [64 * sx, 0], [64 * sx, 64 * sy], [0, 64 * sy]]
                .map(([u, v]) => ({ x: x + u * c - v * s, y: y + u * s + v * c })));
        }
    }
    public addSolid(rect: CollisionRect): CollisionRect {
        const { x, y, width: w, height: h } = rect;
        this.addPolygon([{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]);
        this.shapes[this.shapes.length - 1].rect = rect;
        return rect;
    }
    /** Vertices must describe a nondegenerate convex polygon in perimeter order. */
    public addPolygon(vertices: readonly CollisionPoint[]): void {
        const points = vertices.map(p => ({ ...p }));
        if (points.length < 3 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y)))
            throw new Error('Invalid collision polygon');
        const axes: CollisionPoint[] = [{ x: 1, y: 0 }, { x: 0, y: 1 }];
        let winding = 0;
        for (let i = 0; i < points.length; i++) {
            const p = points[i], q = points[(i + 1) % points.length], r = points[(i + 2) % points.length];
            const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy);
            if (len < EPS)
                throw new Error('Degenerate collision edge');
            const cross = dx * (r.y - q.y) - dy * (r.x - q.x);
            if (Math.abs(cross) > EPS) {
                if (winding && Math.sign(cross) !== winding)
                    throw new Error('Collision polygon must be convex');
                winding = Math.sign(cross);
            }
            const axis = { x: -dy / len, y: dx / len };
            if (!axes.some(a => Math.abs(dot(a, axis)) > 1 - EPS))
                axes.push(axis);
        }
        if (!winding)
            throw new Error('Degenerate collision polygon');
        const x = Math.min(...points.map(p => p.x)), y = Math.min(...points.map(p => p.y));
        this.shapes.push({ points, axes, bounds: { x, y, width: Math.max(...points.map(p => p.x)) - x, height: Math.max(...points.map(p => p.y)) - y } });
    }
    public removeSolid(rect: CollisionRect): void { this.shapes = this.shapes.filter(s => s.rect !== rect); }
    public clear(): void { this.shapes = []; }
    public getSolids(): readonly CollisionRect[] { return this.shapes.map(s => s.rect ?? s.bounds); }
    public getPolygons(): readonly (readonly CollisionPoint[])[] { return this.shapes.map(s => s.points); }
    public overlaps(a: CollisionRect, b: CollisionRect): boolean { return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y; }
    public getBounds(x: number, y: number, mask: CollisionMask): CollisionRect { return { x: x + mask.offsetX, y: y + mask.offsetY, width: mask.width, height: mask.height }; }
    private intervals(b: CollisionRect, s: Shape, a: CollisionPoint): [
        number,
        number,
        number,
        number
    ] {
        const center = dot({ x: b.x + b.width / 2, y: b.y + b.height / 2 }, a), radius = (Math.abs(a.x) * b.width + Math.abs(a.y) * b.height) / 2;
        const values = s.points.map(p => dot(p, a));
        return [center - radius, center + radius, Math.min(...values), Math.max(...values)];
    }
    public placeMeeting(x: number, y: number, mask: CollisionMask): boolean {
        const b = this.getBounds(x, y, mask);
        return this.shapes.some(s => this.overlaps(b, s.bounds) && s.axes.every(a => { const [lo, hi, min, max] = this.intervals(b, s, a); return hi > min + EPS && lo < max - EPS; }));
    }
    private sweep(b: CollisionRect, s: Shape, v: CollisionPoint): {
        time: number;
        normal: CollisionPoint;
    } | null {
        let enter = -Infinity, exit = Infinity, normal = { x: 0, y: 0 }, depth = Infinity, escape = { x: 0, y: 0 }, inside = true;
        for (const a of s.axes) {
            const [lo, hi, min, max] = this.intervals(b, s, a), speed = dot(v, a);
            const left = hi - min, right = max - lo;
            if (left <= EPS || right <= EPS)
                inside = false;
            if (left < depth) {
                depth = left;
                escape = { x: -a.x, y: -a.y };
            }
            if (right < depth) {
                depth = right;
                escape = a;
            }
            if (Math.abs(speed) < EPS) {
                if (left <= EPS || right <= EPS)
                    return null;
                continue;
            }
            const t1 = (min - hi) / speed, t2 = (max - lo) / speed, start = Math.min(t1, t2);
            if (start > enter) {
                enter = start;
                normal = speed > 0 ? { x: -a.x, y: -a.y } : a;
            }
            exit = Math.min(exit, Math.max(t1, t2));
            if (enter > exit)
                return null;
        }
        if (inside)
            return dot(v, escape) < -EPS ? { time: 0, normal: escape } : null;
        if (enter < -EPS || enter > 1 || exit <= Math.max(0, enter) + EPS)
            return null;
        return { time: Math.max(0, enter), normal };
    }
    public move(x: number, y: number, moveX: number, moveY: number, mask: CollisionMask): CollisionResult {
        let v = { x: moveX, y: moveY }, hitX = false, hitY = false;
        for (let iteration = 0; iteration < 8 && Math.hypot(v.x, v.y) > EPS; iteration++) {
            const b = this.getBounds(x, y, mask);
            const broad = { x: b.x + Math.min(0, v.x) - EPS, y: b.y + Math.min(0, v.y) - EPS, width: b.width + Math.abs(v.x) + 2 * EPS, height: b.height + Math.abs(v.y) + 2 * EPS };
            let first: {
                time: number;
                normal: CollisionPoint;
            } | null = null;
            for (const s of this.shapes) {
                if (!this.overlaps(broad, s.bounds))
                    continue;
                const hit = this.sweep(b, s, v);
                if (hit && (!first || hit.time < first.time))
                    first = hit;
            }
            if (!first) {
                x += v.x;
                y += v.y;
                break;
            }
            x += v.x * first.time;
            y += v.y * first.time;
            v = { x: v.x * (1 - first.time), y: v.y * (1 - first.time) };
            const n = first.normal, into = dot(v, n);
            hitX ||= Math.abs(n.x) > EPS;
            hitY ||= Math.abs(n.y) > EPS;
            if (into >= -EPS)
                break;
            v = { x: v.x - into * n.x, y: v.y - into * n.y };
        }
        return { x, y, hitX, hitY };
    }
}
