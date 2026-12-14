import { controllerLabels } from './ControllerLabels';
import type { ControllerFamily, InputDevice } from '../managers/InputManager';
// Device-specific instructions. Local HTML is used for the existing color highlights.
export function navigationContent(device: InputDevice, family: ControllerFamily = 'generic'): string[] {
    const orange = '#ffa500';
    const mark = (s: string) => `<span style="color:${orange}">${s}</span>`;
    const content = device === 'controller' ? [
        `use the ${mark('left stick')} to navigate`,
        `press ${mark(controllerLabels[family].confirm)} to interact`,
        `press ${mark(controllerLabels[family].pause)} to toggle pause menu`,
        `use ${mark('d-pad up/down')} to select music or SFX`,
        `use ${mark('d-pad left/right')} to adjust volume`,
        `press ${controllerLabels[family].confirm} to continue`
    ] : device === 'touch' ? [
        `use the ${mark('joystick')} to navigate`,
        `tap ${mark('interact')} to interact and ${mark('back')} to close panels`,
        `tap ${mark('pause')} to toggle pause menu`,
        'tap to continue'
    ] : [
        `press ${mark('arrow keys')} or ${mark('wasd')} to navigate`,
        `press ${mark('enter')} to interact`,
        `press ${mark('p')} to toggle pause menu`,
        'click to continue'
    ];
    return content;
}
