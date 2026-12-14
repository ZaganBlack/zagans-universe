import { clamp01 } from '../utils/math';
import { GameConfig } from '../config/GameConfig';

export type InputDevice =
    | 'keyboard'
    | 'controller'
    | 'touch';

export type ControllerFamily = 'xbox' | 'playstation' | 'generic';

export type InputAction =
    | 'interact'
    | 'back'
    | 'pause'
    | 'collectionPrevious' | 'collectionNext'
    | 'startupBack' | 'radioPrevious' | 'radioNext' | 'radioShuffle' | 'radioPause';

export interface MovementInput {
    x: number;
    y: number;
}

export class InputManager {
    public activeDevice: InputDevice = 'keyboard';

    public controllerFamily: ControllerFamily = 'generic';
    private activePadIndex: number | null = null;
    private fallbackDevice: 'keyboard' | 'touch' = 'keyboard';
    private padStates = new Map<number, { id: string; buttons: boolean[]; x: number; y: number; seek: number; armed: boolean }>();

    private useController(pad: Gamepad): void {
        if (this.activeDevice !== 'controller') this.fallbackDevice = this.activeDevice;
        this.activeDevice = 'controller';
        this.activePadIndex = pad.index;
        this.controllerFamily = /playstation|dualshock|dualsense|sony|054c/i.test(pad.id) ? 'playstation'
            : /xbox|xinput|microsoft|045e/i.test(pad.id) ? 'xbox' : 'generic';
    }

    private forgetPad(index: number): void {
        this.padStates.delete(index);
        if (this.activePadIndex !== index) return;
        this.activePadIndex = null;
        this.controllerFamily = 'generic';
        if (this.activeDevice === 'controller') this.activeDevice = this.fallbackDevice;
    }

    private keys = new Set<string>();
    private previousActions = new Set<InputAction>();
    private currentActions = new Set<InputAction>();
    private touchActions = new Set<InputAction>();

    private touchMovement: MovementInput = {
        x: 0,
        y: 0,
    };

    public movement: MovementInput = {
        x: 0,
        y: 0,
    };

    constructor() {
        window.addEventListener('keydown', (event) => {
            this.keys.add(event.code);
            this.activeDevice = 'keyboard';

            if (
                [
                    'ArrowUp',
                    'ArrowDown',
                    'ArrowLeft',
                    'ArrowRight',
                    'Space',
                    'Backspace',
                ].includes(event.code)
            ) {
                event.preventDefault();
            }
        });

        window.addEventListener('pointerdown', (event) => {
            this.activeDevice = event.pointerType === 'touch' ? 'touch' : 'keyboard';
        });

        window.addEventListener('keyup', (event) => {
            this.keys.delete(event.code);
        });

        window.addEventListener('blur', () => {
            this.keys.clear();
            this.touchActions.clear();
            this.touchMovement = { x: 0, y: 0 };
        });

        window.addEventListener(
            'gamepadconnected',
            (event) => {
                if (import.meta.env.DEV) {
                    console.log('Controller connected:', event.gamepad.id);
                }
            }
        );

        window.addEventListener(
            'gamepaddisconnected',
            (event) => {
                this.forgetPad(event.gamepad.index);
                if (import.meta.env.DEV) {
                    console.log('Controller disconnected:', event.gamepad.id);
                }
            }
        );
    }

    public rightStickX = 0;
    public dpad = { x: 0, y: 0 };

    public update(reserveDpad = false): void {
        this.rightStickX = 0;
        this.dpad = { x: 0, y: 0 };
        this.previousActions = new Set(
            this.currentActions
        );

        this.currentActions.clear();

        let x = 0;
        let y = 0;

        // Keyboard movement
        if (this.keyDown('KeyA', 'ArrowLeft')) x--;
        if (this.keyDown('KeyD', 'ArrowRight')) x++;
        if (this.keyDown('KeyW', 'ArrowUp')) y--;
        if (this.keyDown('KeyS', 'ArrowDown')) y++;

        if (this.keyDown('KeyQ')) this.currentActions.add('radioPrevious');
        if (this.keyDown('KeyE')) this.currentActions.add('radioNext');
        if (this.keyDown('KeyZ')) this.currentActions.add('radioShuffle');
        if (this.keyDown('Space')) this.currentActions.add('radioPause');
        // Keyboard actions
        if (this.keyDown('Enter')) {
            this.currentActions.add('interact');
        }

        if (this.keyDown('Escape')) {
            this.currentActions.add('back');
        }

        if (this.keyDown('Backspace')) {
            this.currentActions.add('startupBack');
        }

        if (this.keyDown('KeyP')) {
            this.currentActions.add('pause');
        }

        // Controller input
        const gamepads = navigator.getGamepads?.() ?? [];

        const present = new Set<number>();
        const candidates: { pad: Gamepad; x: number; y: number; buttons: boolean[]; seek: number; fresh: boolean }[] = [];
        for (const pad of gamepads) {
            if (!pad || !pad.connected || pad.mapping !== 'standard') continue;
            present.add(pad.index);
            const deadzone = GameConfig.input.controllerDeadzone;
            let padX = pad.axes[0] ?? 0;
            let padY = pad.axes[1] ?? 0;
            const magnitude = Math.hypot(padX, padY);
            if (magnitude <= deadzone) { padX = 0; padY = 0; }
            else {
                const strength = Math.min(1, (magnitude - deadzone) / (1 - deadzone));
                padX = padX / magnitude * strength;
                padY = padY / magnitude * strength;
            }
            const buttons = Array.from(pad.buttons, (button, index) => index === 6 || index === 7 ? button.value >= 0.5 || button.pressed : button.pressed);
            const rawSeek = pad.axes[2] ?? 0;
            const seek = Math.sign(rawSeek) * clamp01((Math.abs(rawSeek) - deadzone) / (1 - deadzone));
            const neutral = !buttons.some(Boolean) && padX === 0 && padY === 0 && seek === 0;
            const previous = this.padStates.get(pad.index);
            const same = previous?.id === pad.id;
            const armed = (same && previous.armed) || neutral;
            const fresh = armed && !!same && (buttons.some((pressed, i) => pressed && !previous.buttons[i])
                || Math.abs(seek - previous.seek) > 0.12
                || (previous.seek === 0 && seek !== 0)
                || Math.hypot(padX - previous.x, padY - previous.y) > 0.12
                || ((previous.x === 0 && previous.y === 0) && (padX !== 0 || padY !== 0)));
            this.padStates.set(pad.index, { id: pad.id, buttons, x: padX, y: padY, seek, armed });
            if (armed) candidates.push({ pad, x: padX, y: padY, buttons, seek, fresh });
        }
        for (const index of this.padStates.keys()) if (!present.has(index)) this.forgetPad(index);
        const fresh = candidates.find(c => c.fresh && c.pad.index === this.activePadIndex)
            ?? candidates.find(c => c.fresh);
        if (fresh) this.useController(fresh.pad);
        const selected = this.activeDevice === 'controller'
            ? candidates.find(c => c.pad.index === this.activePadIndex) : undefined;
        if (selected) {
            this.rightStickX = selected.seek;
            this.dpad = { x: Number(!!selected.buttons[15]) - Number(!!selected.buttons[14]), y: Number(!!selected.buttons[13]) - Number(!!selected.buttons[12]) };
            let padX = selected.x;
            let padY = selected.y;
            if (!reserveDpad) {
                if (selected.buttons[12]) padY = -1;
                if (selected.buttons[13]) padY = 1;
                if (selected.buttons[14]) padX = -1;
                if (selected.buttons[15]) padX = 1;
            }
            if (padX !== 0 || padY !== 0) { x = padX; y = padY; }
            const mapping: [number, InputAction][] = [[0, 'interact'], [1, 'back'], [9, 'pause'], [4, 'radioPrevious'], [5, 'radioNext'], [6, 'collectionPrevious'], [7, 'collectionNext'], [2, 'radioPause'], [3, 'radioShuffle']];
            for (const [index, action] of mapping) if (selected.buttons[index]) this.currentActions.add(action);
        }

        // Touch input
        if (
            this.touchMovement.x !== 0 ||
            this.touchMovement.y !== 0
        ) {
            x = this.touchMovement.x;
            y = this.touchMovement.y;
            this.activeDevice = 'touch';
        }

        for (const action of this.touchActions) {
            this.currentActions.add(action);
            this.activeDevice = 'touch';
        }

        // Prevent faster diagonal movement
        const length = Math.hypot(x, y);

        if (length > 1) {
            x /= length;
            y /= length;
        }

        this.movement = { x, y };
    }

    private keyDown(...codes: string[]): boolean {
        return codes.some((code) => this.keys.has(code));
    }

    public isDown(action: InputAction): boolean {
        return this.currentActions.has(action);
    }

    public justPressed(action: InputAction): boolean {
        return (
            this.currentActions.has(action) &&
            !this.previousActions.has(action)
        );
    }

    public justReleased(action: InputAction): boolean {
        return (
            !this.currentActions.has(action) &&
            this.previousActions.has(action)
        );
    }

    public setTouchMovement(x: number, y: number): void {
        this.touchMovement = { x, y };
        this.activeDevice = 'touch';
    }

    public setTouchAction(
        action: InputAction,
        pressed: boolean
    ): void {
        if (pressed) {
            this.touchActions.add(action);
            this.activeDevice = 'touch';
        } else {
            this.touchActions.delete(action);
        }
    }
}
