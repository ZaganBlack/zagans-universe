// Room geometry in game pixels. Wall tuples are original GameMaker transforms:
// x, y, horizontal scale, vertical scale, rotation in degrees.
import type { ProximityPromptOptions } from '../InteractionConfig';

export const ProjectsConfig = {
    // Background layers: top-left coordinates, in game pixels.
    sprites: [
        { name: 'Background.png', x: 0, y: 0 },
        { name: 'Base.png', x: 0, y: 0 },
    ],
    music: 'listen_and_flow.mp3',
    spawn: { x: 960, y: 960 },
    exit: { id: 'hub', x: 672, y: 1088, width: 576, height: 320, enabled: true },
    exitParticles: { x: 960, y: 1088 },
    pedestal: { radius: 115, iconOffset: -78, amplitude: 5, speed: 6.6, prompt: { label: 'view ', highlight: 'project', offsetX: 0, offsetY: 175, fontSize: 28 } },
    // Safe exhibit rows, from back to front. Each row has a maximum capacity.
    // Keep the bottom center clear for Henry and the exit.
    rows: [
        { y: 390, left: 620, right: 1300, capacity: 3 },
        { y: 590, left: 410, right: 1510, capacity: 4 },
        { y: 790, left: 340, right: 1580, capacity: 4 },
    ],
    // Optional per-project center positions, keyed by numeric ProjectData id.
    // Example: 1: { x: 600, y: 390 }. Keep clear of walls and other exhibits.
    promptOverrides: {} as Record<number, ProximityPromptOptions>,
    positions: {} as Record<number, { x: number; y: number }>,
    walls: [[1248.0, 1088.0, 10.5, 1.0, 0.0], [0.0, 1088.0, 10.5, 1.0, 0.0], [1920.0, 0.0, 1.0, 17.0, 0.0], [-64.0, 0.0, 1.0, 17.0, 0.0], [0.0, -64.0, 30.0, 1.0, 0.0], [149.17886, 675.60583, 1.0, 8.0, -19.324621], [273.56516, 444.55933, 1.0, 4.0, -27.787968], [544.0, 256.0, 1.0, 5.5, -55.778564], [1407.9998, 256.5259, 1.0, 13.5, -90.04956], [1344.0, 320.0, 1.0, 5.5, 56.52507], [1600.0, 480.0, 1.0, 4.5, 26.81359], [1728.0, 736.0, 1.0, 8.0, 19.32462]],
} as const;
