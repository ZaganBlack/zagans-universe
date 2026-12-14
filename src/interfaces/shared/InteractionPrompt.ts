import { clamp01 } from '../../utils/math';
import { Container, Graphics, Text } from 'pixi.js';

import { InteractionConfig, type ProximityPromptOptions } from '../../config/InteractionConfig';
import { GameConfig } from '../../config/GameConfig';

import type { InputDevice } from '../../managers/InputManager';

export class InteractionPrompt {
    public readonly container = new Container();

    private background = new Graphics();

    private label = new Text({
        text: '',
        style: {
            fontFamily: 'monospace',
            fontSize: InteractionConfig.prompt.fontSize,
            fill: InteractionConfig.prompt.textColor,
        },
    });

    private currentText = '';

    constructor() {
        this.label.anchor.set(0.5);

        this.container.addChild(
            this.background,
            this.label
        );

        this.container.visible = false;
    }

    /** Create an original-style colored proximity label; no input prefix. */
    public static proximity(label: string, highlight: string, x: number, y: number, options: ProximityPromptOptions = {}): Container {
        const view = new Container();
        const config = { ...InteractionConfig.proximity, ...options };
        let width = 0;
        for (const [text, fill] of [[options.label ?? label, config.color], [options.highlight ?? highlight, config.highlightColor]] as const) {
            const item = new Text({ text, style: { fontFamily: config.fontFamily, fontSize: config.fontSize, fill } });
            item.anchor.set(0, 0.5);
            item.x = width;
            width += item.width;
            view.addChild(item);
        }
        for (const item of view.children) item.x -= width / 2;
        view.position.set(x + config.offsetX, y - config.offsetY);
        view.alpha = 0;
        return view;
    }

    /** Fade in alpha units per second, independent of frame rate. */
    public static updateProximity(view: Container, active: boolean, dt: number, fadeSpeed: number = InteractionConfig.proximity.fadeSpeed): void {
        view.alpha = clamp01(view.alpha + (active ? 1 : -1) * dt * fadeSpeed);
    }

    public show(
        prompt: string,
        device: InputDevice,
        x: number,
        y: number
    ): void {
        const prefix = InteractionConfig.labels[device];

        const text = `${prefix} ${prompt}`;

        if (this.currentText !== text) {
            this.currentText = text;
            this.label.text = text;

            this.drawBackground();
        }

        const config = InteractionConfig.prompt;

        const halfWidth =
            this.label.width / 2 + config.paddingX;

        const halfHeight =
            this.label.height / 2 + config.paddingY;

        const targetX = Math.max(
            halfWidth,
            Math.min(
                GameConfig.display.width - halfWidth,
                x
            )
        );

        const targetY = Math.max(
            halfHeight,
            Math.min(
                GameConfig.display.height - halfHeight,
                y - config.offsetY
            )
        );

        this.container.position.set(
            targetX,
            targetY
        );

        this.container.visible = true;
    }

    public hide(): void {
        this.container.visible = false;
    }

    private drawBackground(): void {
        const config = InteractionConfig.prompt;

        const width =
            this.label.width + config.paddingX * 2;

        const height =
            this.label.height + config.paddingY * 2;

        this.background.clear();

        this.background
            .roundRect(
                -width / 2,
                -height / 2,
                width,
                height,
                config.cornerRadius
            )
            .fill({
                color: config.backgroundColor,
                alpha: config.backgroundAlpha,
            });
    }
}
