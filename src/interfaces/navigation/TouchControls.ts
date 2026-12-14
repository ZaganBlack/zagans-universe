
import { MobileConfig } from '../../config/MobileConfig';
import { InputManager } from '../../managers/InputManager';
import type { InputAction } from '../../managers/InputManager';

export class TouchControls {
    private input: InputManager;

    constructor(input: InputManager) {
        this.input = input;
        const controls = document.createElement('div');
        controls.className = 'touch-controls';

        const config = MobileConfig;
        controls.style.setProperty('--joystick-size', `${config.joystickSize}px`);
        controls.style.setProperty('--knob-size', `${config.knobSize}px`);
        controls.style.setProperty('--action-width', `${config.actionWidth}px`);
        controls.style.setProperty('--action-height', `${config.actionHeight}px`);
        controls.style.setProperty('--edge-gap', `${config.edgeGap}px`);
        const dpad = document.createElement('div');
        dpad.className = 'touch-joystick';
        dpad.setAttribute('aria-label', 'Movement joystick');
        const knob = document.createElement('div');
        knob.className = 'touch-knob';
        dpad.append(knob);
        let pointer: number | null = null;
        const reset = () => {
            pointer = null;
            knob.style.transform = 'translate(-50%, -50%)';
            this.input.setTouchMovement(0, 0);
        };
        const move = (event: PointerEvent) => {
            if (pointer !== event.pointerId) return;
            const rect = dpad.getBoundingClientRect();
            const radius = Math.max(1, (rect.width - knob.offsetWidth) / 2);
            const x = (event.clientX - rect.left - rect.width / 2) / radius;
            const y = (event.clientY - rect.top - rect.height / 2) / radius;
            const length = Math.hypot(x, y);
            const scale = Math.max(1, length);
            knob.style.transform = `translate(calc(-50% + ${x / scale * radius}px), calc(-50% + ${y / scale * radius}px))`;
            const strength = Math.max(0, (Math.min(1, length) - config.deadzone) / (1 - config.deadzone));
            this.input.setTouchMovement(length ? x / length * strength : 0, length ? y / length * strength : 0);
        };
        dpad.addEventListener('pointerdown', event => {
            if (pointer !== null) return;
            event.preventDefault();
            pointer = event.pointerId;
            dpad.setPointerCapture(pointer);
            move(event);
        });
        dpad.addEventListener('pointermove', move);
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
            dpad.addEventListener(type, event => { if (pointer === event.pointerId) reset(); });
        }
        window.addEventListener('blur', reset);
        document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });

        const actions = document.createElement('div');
        actions.className = 'touch-actions';

        actions.append(
            this.actionButton('Interact', 'interact'),
            this.actionButton('Back', 'back'),
            this.actionButton('Pause', 'pause')
        );

        controls.append(dpad, actions);
        document.body.appendChild(controls);

    }

    private actionButton(
        label: string,
        action: InputAction
    ): HTMLButtonElement {
        const button = document.createElement('button');

        button.textContent = label;

        button.addEventListener('pointerdown', (event) => {
            event.preventDefault();
            button.setPointerCapture(event.pointerId);
            this.input.setTouchAction(action, true);
        });

        const release = () => {
            this.input.setTouchAction(action, false);
        };

        window.addEventListener('blur', release);
        document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
        button.addEventListener('pointerup', release);
        button.addEventListener('pointercancel', release);
        button.addEventListener('lostpointercapture', release);

        return button;
    }
}
