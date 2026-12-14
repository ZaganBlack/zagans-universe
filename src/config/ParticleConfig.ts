import type { ParticleEmitterConfig } from '../systems/ParticleEmitter';

/** Original GameMaker Door_Particles preset, converted from 60 FPS step units.
 * Pixel size is an approximation of GameMaker's built-in particle texture.
 * Override x/y in each room to place the emitter at its exit.
 */
export const DoorParticles: ParticleEmitterConfig = {
    x: 0, y: 0, width: 570, height: .125,
    interval: [0, .1], lifetime: [1, 10], speed: [1.2, 18],
    direction: [90, 100], size: [3, 5],
    colors: [0xe5e5e5, 0xcecee5, 0x0affe2],
    opacity: [175 / 255, 120 / 255, 61 / 255],
};
