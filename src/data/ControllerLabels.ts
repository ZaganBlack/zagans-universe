import type { ControllerFamily } from '../managers/InputManager';

export const controllerLabels = {
    xbox: { confirm: 'A', back: 'B', pause: 'menu', collectionPrevious: 'LT', collectionNext: 'RT', previous: 'LB', next: 'RB', playback: 'X', shuffle: 'Y' },
    playstation: { confirm: 'cross', back: 'circle', pause: 'options', collectionPrevious: 'L2', collectionNext: 'R2', previous: 'L1', next: 'R1', playback: 'square', shuffle: 'triangle' },
    generic: { confirm: 'A / cross', back: 'B / circle', pause: 'menu / options', collectionPrevious: 'LT / L2', collectionNext: 'RT / R2', previous: 'LB / L1', next: 'RB / R1', playback: 'X / square', shuffle: 'Y / triangle' },
} as const satisfies Record<ControllerFamily, Record<string, string>>;
