export class PerformanceHUD {
    private readonly element = document.createElement('pre');
    constructor() {
        this.element.setAttribute('aria-hidden', 'true');
        Object.assign(this.element.style, {
            position: 'fixed', top: 'max(8px, env(safe-area-inset-top))',
            left: 'max(8px, env(safe-area-inset-left))', zIndex: '3000',
            margin: '0', padding: '8px', background: 'rgba(0,0,0,.88)',
            color: '#fff', font: '11px/1.4 monospace', pointerEvents: 'none',
            maxWidth: 'calc(100vw - 16px)', whiteSpace: 'pre-wrap',
        });
        document.body.append(this.element);
    }
    update(text: string): void { this.element.textContent = text; }
}
