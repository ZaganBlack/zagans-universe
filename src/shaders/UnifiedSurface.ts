import { GameConfig } from '../config/GameConfig';
// Rasterizes the project's existing HTML interface primitives into the same
// surface as the Pixi world. DOM remains the source of input and layout.
export class UnifiedSurface {
    readonly canvas = document.createElement('canvas');
    private ctx = this.canvas.getContext('2d')!;
    private images = new Map<string, HTMLImageElement>();
    private range = document.createRange();
    private resumeCache?: { element: HTMLElement; canvas: HTMLCanvasElement; key: string; observer: MutationObserver };
    private fontRevision = 0;
    constructor() {
        document.fonts.addEventListener('loadingdone', () => this.fontRevision++);
        document.fonts.addEventListener('loadingerror', () => this.fontRevision++);
    }
    private clearResumeCache(): void {
        this.resumeCache?.observer.disconnect();
        this.resumeCache = undefined;
    }
    private paintResume(el: HTMLElement, alpha: number, scale: number): void {
        const r = el.getBoundingClientRect(), c = this.ctx;
        const t = c.getTransform();
        if (!r.width || !r.height) return;
        if (this.resumeCache?.element !== el) {
            this.clearResumeCache();
            const observer = new MutationObserver(() => { if (this.resumeCache?.element === el) this.resumeCache.key = ''; });
            observer.observe(el, { subtree: true, childList: true, characterData: true, attributes: true });
            this.resumeCache = { element: el, canvas: document.createElement('canvas'), key: '', observer };
        }
        const cache = this.resumeCache!;
        const key = [r.x, r.y, r.width, r.height, el.scrollTop, el.scrollLeft, el.scrollHeight, el.scrollWidth, alpha, scale, t.a, t.d, this.fontRevision, document.fonts.status, el.matches(':focus-visible'), getComputedStyle(el).opacity].join('|');
        if (cache.observer.takeRecords().length) cache.key = '';
        if (cache.key !== key) {
            const x = Math.floor(r.x * t.a), y = Math.floor(r.y * t.d);
            const width = Math.ceil(r.right * t.a) - x, height = Math.ceil(r.bottom * t.d) - y;
            if (cache.canvas.width !== width) cache.canvas.width = width;
            if (cache.canvas.height !== height) cache.canvas.height = height;
            const layer = cache.canvas.getContext('2d')!;
            layer.setTransform(1, 0, 0, 1, 0, 0); layer.clearRect(0, 0, width, height);
            layer.setTransform(t.a, 0, 0, t.d, -x, -y); layer.imageSmoothingEnabled = false;
            this.ctx = layer;
            try { this.paint(el, alpha, scale, true); cache.key = key; }
            finally { this.ctx = c; }
        }
        c.save(); c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
        c.drawImage(cache.canvas, Math.floor(r.x * t.a), Math.floor(r.y * t.d)); c.restore();
    }
    private image(url: string): HTMLImageElement {
        let image = this.images.get(url);
        if (!image) { image = new Image(); image.src = url; this.images.set(url, image); }
        return image;
    }
    render(world: HTMLCanvasElement): HTMLCanvasElement {
        const w = window.innerWidth, h = window.innerHeight;
        const scale = Math.min(GameConfig.display.width / w, GameConfig.display.height / h, 2);
        const width = Math.max(1, Math.round(w * scale)), height = Math.max(1, Math.round(h * scale));
        if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
        const c = this.ctx;
        c.setTransform(width / w, 0, 0, height / h, 0, 0);
        c.globalAlpha = 1; c.fillStyle = 'black'; c.fillRect(0, 0, w, h); c.imageSmoothingEnabled = false;
        const b = world.getBoundingClientRect();
        c.drawImage(world, b.x, b.y, b.width, b.height);
        const roots = Array.from(document.body.children).filter((e): e is HTMLElement => e instanceof HTMLElement && e.matches('.startup-screen,.startup-room,.navigation-room,.credits-room,.resume-room,.music-room,.bad-ending,.audio-hud,.pause-overlay,.project-overlay,.touch-controls'));
        if (this.resumeCache && !this.resumeCache.element.isConnected) this.clearResumeCache();
        roots.sort((a, b) => (Number(getComputedStyle(a).zIndex) || 0) - (Number(getComputedStyle(b).zIndex) || 0));
        roots.forEach(e => this.paint(e, 1, 1));
        return this.canvas;
    }
    private paint(el: HTMLElement, alpha: number, scale: number, bypassCache = false): void {
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden') return;
        if (!bypassCache && el.matches('.resume-scroll')) { this.paintResume(el, alpha, scale); return; }
        alpha *= Number(s.opacity); if (alpha <= 0.001) return;
        const r = el.getBoundingClientRect(), c = this.ctx;
        if (el.offsetWidth > 0 && r.width > 0) scale = r.width / el.offsetWidth;
        c.save(); c.globalAlpha = alpha;
        if (['hidden', 'clip', 'auto', 'scroll'].includes(s.overflowX) || ['hidden', 'clip', 'auto', 'scroll'].includes(s.overflowY)) { c.beginPath(); c.rect(r.x, r.y, r.width, r.height); c.clip(); }
        if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent') { c.fillStyle = s.backgroundColor; c.fillRect(r.x, r.y, r.width, r.height); }
        const url = /^url\(["']?(.*?)["']?\)$/.exec(s.backgroundImage)?.[1];
        if (url) { const img = this.image(url); if (img.complete && img.naturalWidth) c.drawImage(img, r.x, r.y, r.width, r.height); }
        if (el instanceof HTMLImageElement && el.complete && el.naturalWidth) c.drawImage(el, r.x, r.y, r.width, r.height);
        if (el instanceof HTMLInputElement) { c.restore(); return; }
        const border = parseFloat(s.borderTopWidth) * scale;
        if (border > 0 && s.borderTopStyle !== 'none') { c.strokeStyle = s.borderTopColor; c.lineWidth = border; c.strokeRect(r.x + border / 2, r.y + border / 2, Math.max(0, r.width - border), Math.max(0, r.height - border)); }
        if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) { c.strokeStyle = s.outlineColor; c.lineWidth = parseFloat(s.outlineWidth) * scale; c.strokeRect(r.x, r.y, r.width, r.height); }
        c.font = `${s.fontStyle} ${s.fontWeight} ${parseFloat(s.fontSize) * scale}px ${s.fontFamily}`;
        c.fillStyle = s.color; c.textAlign = 'left'; c.textBaseline = 'middle';
        for (const node of Array.from(el.childNodes)) {
            if (node instanceof HTMLElement) { this.paint(node, alpha, scale); continue; }
            if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
            const text = node.textContent;
            // Range geometry preserves inline colors, wrapping and alignment.
            for (const match of text.matchAll(/\S+/g)) {
                const start = match.index!; this.range.setStart(node, start); this.range.setEnd(node, start + match[0].length);
                const rects = Array.from(this.range.getClientRects()).filter(r => r.width > 0.1 && r.height > 0.1);
                if (!rects.length) continue;
                if (rects.length === 1) {
                    const rect = rects[0];
                    c.fillText(match[0], rect.x, rect.y + rect.height / 2);
                } else {
                    // A hyphenated or long word can span multiple DOM lines.
                    // Draw each line fragment, not the union of their rectangles.
                    let fragmentStart = start;
                    let previousTop: number | undefined;
                    const draw = (end: number) => {
                        if (end <= fragmentStart) return;
                        this.range.setStart(node, fragmentStart); this.range.setEnd(node, end);
                        const rect = Array.from(this.range.getClientRects()).filter(r => r.width > 0.1 && r.height > 0.1).sort((a, b) => b.width - a.width)[0];
                        if (rect) c.fillText(text.slice(fragmentStart, end), rect.x, rect.y + rect.height / 2);
                    };
                    for (let i = start; i < start + match[0].length;) {
                        const next = i + (text.codePointAt(i)! > 0xffff ? 2 : 1);
                        this.range.setStart(node, i); this.range.setEnd(node, next);
                        const glyphRects = Array.from(this.range.getClientRects()).filter(r => r.width > 0.1 && r.height > 0.1);
                        const glyph = glyphRects.sort((a, b) => b.width - a.width)[0];
                        if (!glyph) { i = next; continue; }
                        const top = glyph.top;
                        if (previousTop !== undefined && Math.abs(top - previousTop) > 1) {
                            draw(i); fragmentStart = i;
                        }
                        previousTop = top; i = next;
                    }
                    draw(start + match[0].length);
                }
            }
        }
        c.restore();
    }
}
