import { GameConfig } from '../../config/GameConfig';
import '../../styles/interfaces/responsive-panels.css';

/** Keep mobile modals in screen space; desktop retains canvas-relative layout. */
export function bindPanelViewport(canvas: HTMLCanvasElement, root: HTMLElement, viewport: HTMLElement): ResizeObserver {
    const mobile = window.matchMedia('(any-pointer: coarse)');
    const resize = () => {
        root.classList.toggle('panel-mobile', mobile.matches);
        if (mobile.matches) {
            for (const key of ['left', 'top', 'width', 'height']) root.style.removeProperty(key);
            viewport.style.removeProperty('transform');
        } else {
            const r = canvas.getBoundingClientRect();
            Object.assign(root.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
            viewport.style.transform = `scale(${Math.min(r.width / GameConfig.display.width, r.height / GameConfig.display.height)})`;
        }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    observer.observe(document.documentElement);
    root.addEventListener('panelresize', resize);
    resize();
    return observer;
}
