import { GameConfig } from '../../config/GameConfig';
/** Bind an HTML room overlay to the letterboxed game canvas. Disconnect on room destruction. */
export function bindRoomViewport(canvas: HTMLCanvasElement, overlay: HTMLElement, viewport: HTMLElement): ResizeObserver {
    const resize = () => {
        const b = canvas.getBoundingClientRect();
        Object.assign(overlay.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
        viewport.style.transform = `scale(${b.width / GameConfig.display.width})`;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    return observer;
}
