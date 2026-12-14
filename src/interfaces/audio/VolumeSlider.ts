import { clamp01 } from '../../utils/math';
import { AudioHUDConfig } from '../../config/AudioHUDConfig';

export class VolumeSlider {
    public readonly element: HTMLDivElement;

    private input: HTMLInputElement;
    private label: HTMLLabelElement;

    private bar: HTMLDivElement;
    private knob: HTMLDivElement;
    private knobHover: HTMLDivElement;

    private name: string;

    private targetX = 0;
    private currentX = 0;

    private hoverAlpha = 0;
    private hoverTarget = 0;

    private pointerX: number | null = null;
    private pointerY: number | null = null;

    private dragging = false;
    private focused = false;
    public controllerSelected = false;

    constructor(
        name: string,
        value: number,
        onChange: (value: number) => void
    ) {
        this.name = name;

        this.element = document.createElement('div');
        this.element.className = 'audio-hud-slider';

        // Visible bar.

        this.bar = document.createElement('div');
        this.bar.className = 'audio-hud-bar';

        // Normal knob sprite.

        this.knob = document.createElement('div');
        this.knob.className = 'audio-hud-knob';

        // Hover sprite layered over normal knob.

        this.knobHover = document.createElement('div');
        this.knobHover.className = 'audio-hud-knob-hover';

        this.knob.append(this.knobHover);

        // Invisible native range input.

        this.input = document.createElement('input');

        this.input.type = 'range';
        this.input.min = '0';
        this.input.max = '100';
        this.input.step = '1';

        this.input.id =
            `audio-volume-${name.toLowerCase()}`;

        this.input.className = 'audio-hud-range';

        this.input.setAttribute(
            'aria-label',
            `${name} volume`
        );

        // Volume label.

        this.label = document.createElement('label');

        this.label.htmlFor = this.input.id;
        this.label.className = 'audio-hud-label';

        this.element.append(
            this.bar,
            this.knob,
            this.input,
            this.label
        );

        // Initialize without an animation.

        this.setValue(value);

        this.currentX = this.targetX;

        this.render();

        // Audio responds immediately.

        this.input.addEventListener('input', () => {
            const volume =
                Number(this.input.value) / 100;

            this.setValue(volume);

            onChange(volume);
        });

        // Pointer interaction.

        this.input.addEventListener(
            'pointermove',
            event => {
                this.pointerX = event.clientX;
                this.pointerY = event.clientY;
            }
        );

        this.input.addEventListener(
            'pointerenter',
            event => {
                this.pointerX = event.clientX;
                this.pointerY = event.clientY;
            }
        );

        this.input.addEventListener(
            'pointerleave',
            () => {
                this.pointerX = null;
                this.pointerY = null;
            }
        );

        this.input.addEventListener(
            'pointerdown',
            () => {
                this.dragging = true;
            }
        );

        window.addEventListener(
            'pointerup',
            this.releasePointer
        );

        window.addEventListener(
            'pointercancel',
            this.releasePointer
        );

        window.addEventListener(
            'blur',
            this.resetPointer
        );

        // Keyboard accessibility.

        this.input.addEventListener('focus', () => {
            this.focused = true;
        });

        this.input.addEventListener('blur', () => {
            this.focused = false;
        });

        this.input.addEventListener(
            'keydown',
            event => {
                if (event.key === 'Escape') {
                    this.input.blur();
                }

                if (event.key !== 'Tab') {
                    event.stopPropagation();
                }
            }
        );

        this.input.addEventListener(
            'keyup',
            event => {
                event.stopPropagation();
            }
        );
    }

    // ========================================
    // VOLUME
    // ========================================

    public setValue(value: number): void {
        const volume = clamp01(value);

        const percentage = Math.round(volume * 100);

        const config = AudioHUDConfig.slider;

        this.targetX = volume * config.width;

        this.input.value = String(percentage);

        this.label.textContent =
            `${this.name}: ${percentage}`;

        this.input.setAttribute(
            'aria-valuetext',
            `${percentage} percent`
        );
    }

    // ========================================
    // ANIMATION
    // ========================================

    public update(deltaTime: number): void {
        const config = AudioHUDConfig.slider;

        // Smooth horizontal knob movement.

        this.currentX = this.lerp(
            this.currentX,
            this.targetX,
            config.positionLerpSpeed,
            deltaTime
        );

        if (
            Math.abs(this.targetX - this.currentX)
            < config.positionSnapThreshold
        ) {
            this.currentX = this.targetX;
        }

        this.knob.style.transform =
            `translateX(${this.currentX}px)`;

        // Hover detection uses the actual
        // animated knob position.

        this.hoverTarget = (
            this.controllerSelected ||
            this.dragging ||
            this.focused ||
            this.isPointerOnKnob()
        ) ? 1 : 0;

        // Smooth hover sprite opacity.

        this.hoverAlpha = this.lerp(
            this.hoverAlpha,
            this.hoverTarget,
            config.hoverLerpSpeed,
            deltaTime
        );

        if (
            Math.abs(this.hoverTarget - this.hoverAlpha)
            < config.hoverSnapThreshold
        ) {
            this.hoverAlpha = this.hoverTarget;
        }

        this.knobHover.style.opacity =
            String(this.hoverAlpha);
    }

    private lerp(
        current: number,
        target: number,
        speed: number,
        deltaTime: number
    ): number {
        const factor =
            1 - Math.exp(-speed * deltaTime);

        return current + (target - current) * factor;
    }

    private render(): void {
        this.knob.style.transform =
            `translateX(${this.currentX}px)`;

        this.knobHover.style.opacity =
            String(this.hoverAlpha);
    }

    // ========================================
    // HOVER DETECTION
    // ========================================

    private isPointerOnKnob(): boolean {
        if (
            this.pointerX === null ||
            this.pointerY === null
        ) {
            return false;
        }

        const bounds =
            this.knob.getBoundingClientRect();

        return (
            this.pointerX >= bounds.left &&
            this.pointerX <= bounds.right &&
            this.pointerY >= bounds.top &&
            this.pointerY <= bounds.bottom
        );
    }

    private releasePointer = (): void => {
        if (this.dragging) {
            this.dragging = false;
            this.input.blur();
        }
    };

    private resetPointer = (): void => {
        this.dragging = false;
        this.focused = false;

        this.pointerX = null;
        this.pointerY = null;
    };

    // ========================================
    // POSITION AND VISIBILITY
    // ========================================

    public setPosition(
        x: number,
        y: number
    ): void {
        const config = AudioHUDConfig.slider;

        this.element.style.left =
            `${x - config.knobWidth / 2}px`;

        this.element.style.top =
            `${y - (config.knobHeight - config.height) / 2}px`;
    }

    public setVisible(visible: boolean): void {
        this.element.hidden = !visible;

        if (!visible) {
            this.resetPointer();
        }
    }

    public destroy(): void {
        window.removeEventListener(
            'pointerup',
            this.releasePointer
        );

        window.removeEventListener(
            'pointercancel',
            this.releasePointer
        );

        window.removeEventListener(
            'blur',
            this.resetPointer
        );

        this.element.remove();
    }
}
