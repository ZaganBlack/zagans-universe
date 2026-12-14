import { bindPanelViewport } from '../shared/PanelViewport';
import { TextBox } from './TextBox';
import type { Game } from '../../core/Game';
import { ProjectData } from '../../data/ProjectData';
import { ProjectPanelConfig as config } from '../../config/ProjectPanelConfig';

const panelAnimation = config.animation;

type PanelState = 'closed' | 'opening' | 'open' | 'closing';

export class ProjectPanel {
    private closeButton = document.createElement('button');
    private content = document.createElement('div');
    private details = document.createElement('div');
    private links = document.createElement('div');
    private root = document.createElement('div');
    private viewport = document.createElement('div');
    private background = document.createElement('img');
    private artwork = document.createElement('img');
    private titleText = document.createElement('div');
    private releaseText = document.createElement('div');
    private descriptionText = document.createElement('div');
    private game: Game;
    private observer: ResizeObserver | null = null;
    private state: PanelState = 'closed';
    private timing = 0;
    private backgroundAlpha = 0;
    private statusAlpha = 0;
    private contentAlpha = 0;
    constructor(game: Game) { this.game = game; }
    private url(file: string): string {
        return `${import.meta.env.BASE_URL}assets/${config.assetPath}${file}`;
    }
    public async initialize(): Promise<void> {
        const files = new Set([config.background.artwork, ...Object.values(ProjectData).map(p => p.artwork)]);
        await Promise.all([...files].map(async file => {
            const img = new Image(); img.src = this.url(file); await img.decode();
        }));
        this.root.className = 'project-overlay project-modal';
        this.root.hidden = true;
        this.viewport.className = 'project-viewport';
        this.viewport.setAttribute('role', 'dialog');
        this.viewport.setAttribute('aria-label', 'Project information');
        this.background.src = this.url(config.background.artwork);
        this.background.alt = '';
        this.artwork.alt = '';
        this.background.className = 'project-image';
        this.artwork.className = 'project-image project-artwork';
        this.position(this.background, config.background.x, config.background.y);
        this.position(this.artwork, config.artwork.x, config.artwork.y);
        for (const [element, spec] of [[this.titleText, config.title], [this.releaseText, config.release], [this.descriptionText, config.description]] as const) {
            element.className = 'project-text';
            TextBox.configureHTML(element, { fontSize: spec.fontSize, fontFamily: config.text.fontFamily, align: 'left' }, element === this.titleText ? Math.ceil(spec.fontSize * 1.2) : config.text.lineHeight);
            element.style.fontWeight = element === this.titleText ? '600' : '400';
        }
        // Scrollable details keep long descriptions and links inside the frame.
        this.details.className = 'project-details';
        this.links.className = 'project-links';
        // One scroll region for the entire information block. Auto margins center short content.
        this.content.className = 'project-content';
        this.position(this.content, config.contentBounds.x, config.contentBounds.y);
        this.content.style.width = `${config.contentBounds.width}px`;
        this.content.style.height = `${config.contentBounds.height}px`;
        this.details.append(this.descriptionText, this.links);
        const stack = document.createElement('div');
        stack.className = 'project-content-stack';
        stack.append(this.titleText, this.releaseText, this.details);
        this.content.append(stack);
        this.closeButton.className = 'mobile-panel-close';
        this.closeButton.type = 'button';
        this.closeButton.textContent = 'close';
        this.closeButton.onclick = () => this.close();
        this.viewport.append(this.background, this.artwork, this.content, this.closeButton);
        this.root.append(this.viewport);
        document.body.append(this.root);
        this.observer = bindPanelViewport(this.game.display.app.canvas, this.root, this.viewport);
        this.resize(); this.applyAlpha();
    }
    private position(element: HTMLElement, x: number, y: number): void {
        element.style.left = `${x}px`; element.style.top = `${y}px`;
    }
    private resize = (): void => { this.root.dispatchEvent(new Event('panelresize')); };
    public get isActive(): boolean { return this.state !== 'closed'; }
    public get isOpen(): boolean { return this.state === 'open'; }
    public show(projectID: number): boolean {
        const project = ProjectData[projectID];
        if (this.isActive || !project) return false;
        this.root.hidden = false;
        this.renderProject(projectID);
        this.timing = this.backgroundAlpha = this.statusAlpha = this.contentAlpha = 0;
        this.applyAlpha();
        this.resize();
        this.state = 'opening';
        return true;
    }
    private renderProject(projectID: number): void {
        const project = ProjectData[projectID];
        this.titleText.textContent = project.title;
        this.releaseText.textContent = [project.role, project.release].filter(Boolean).join("\n");
        this.descriptionText.textContent = project.description + (project.technologies ? `\n\nTechnologies: ${project.technologies}` : '');
        this.links.replaceChildren();
        for (const link of project.links ?? []) {
            // Only HTTP(S) destinations are permitted; placeholders are not clickable.
            let valid = false;
            try { valid = ['https:', 'http:'].includes(new URL(link.url).protocol); } catch { /* Placeholder */ }
            if (valid) {
                const anchor = document.createElement('a');
                anchor.textContent = link.label + ' ↗';
                anchor.href = link.url;
                anchor.target = '_blank';
                anchor.rel = 'noopener noreferrer';
                this.links.append(anchor);
            } else {
                const pending = document.createElement('span');
                pending.textContent = link.label + ' (coming soon)';
                this.links.append(pending);
            }
        }
        this.links.hidden = !this.links.childElementCount;
        this.content.scrollTop = 0;
        this.artwork.src = this.url(project.artwork);

    }
    public destroy(): void {
        this.observer?.disconnect();

        this.root.remove();
    }

    public close(): void {
        if (
            this.state === 'closed' ||
            this.state === 'closing'
        ) {
            return;
        }

        this.state = 'closing';
    }

    // ========================================
    // ANIMATION UPDATE
    // ========================================

    public update(deltaTime: number): void {
        switch (this.state) {
            case 'closed':
            case 'open':
                return;

            case 'opening':
                this.updateOpening(deltaTime);
                break;

            case 'closing':
                this.updateClosing(deltaTime);
                break;
        }

        this.applyAlpha();
    }

    private updateOpening(
        deltaTime: number
    ): void {
        const config =
            panelAnimation;

        this.timing = Math.min(
            config.timingMaximum,
            this.timing +
            config.openingSpeed * deltaTime
        );

        const fade =
            config.fadeInSpeed * deltaTime;

        if (
            this.timing >
            config.backgroundThreshold
        ) {
            this.backgroundAlpha = Math.min(
                1,
                this.backgroundAlpha + fade
            );
        }

        if (
            this.timing >
            config.statusThreshold
        ) {
            this.statusAlpha = Math.min(
                1,
                this.statusAlpha + fade
            );
        }

        if (
            this.timing >
            config.contentThreshold
        ) {
            this.contentAlpha = Math.min(
                1,
                this.contentAlpha + fade
            );
        }

        if (
            this.backgroundAlpha >= 1 &&
            this.statusAlpha >= 1 &&
            this.contentAlpha >= 1
        ) {
            this.state = 'open';
        }
    }

    private updateClosing(
        deltaTime: number
    ): void {
        const config =
            panelAnimation;

        this.timing = Math.max(
            0,
            this.timing -
            config.closingSpeed * deltaTime
        );

        const fade =
            config.fadeOutSpeed * deltaTime;

        if (
            this.timing <
            config.contentThreshold
        ) {
            this.contentAlpha = Math.max(
                0,
                this.contentAlpha - fade
            );
        }

        if (
            this.timing <
            config.statusThreshold
        ) {
            this.statusAlpha = Math.max(
                0,
                this.statusAlpha - fade
            );
        }

        if (
            this.timing <
            config.backgroundThreshold
        ) {
            this.backgroundAlpha = Math.max(
                0,
                this.backgroundAlpha - fade
            );
        }

        if (
            this.backgroundAlpha <= 0 &&
            this.statusAlpha <= 0 &&
            this.contentAlpha <= 0
        ) {
            this.state = 'closed';

            this.root.hidden = true;
        }
    }

    private applyAlpha(): void {
        this.background.style.opacity = String(this.backgroundAlpha);

        this.titleText.style.opacity = String(this.statusAlpha);

        this.releaseText.style.opacity = String(this.statusAlpha);

        this.details.style.opacity = String(this.contentAlpha);
        this.content.inert = !this.isOpen;
        this.closeButton.disabled = !this.isOpen;
        this.closeButton.style.opacity = String(this.contentAlpha);

        this.artwork.style.opacity = String(this.contentAlpha);
    }
}
