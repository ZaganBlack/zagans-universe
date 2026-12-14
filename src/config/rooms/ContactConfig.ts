// All positions are game pixels (1920 × 1080). Smaller x = left, smaller y = up.
// Cards use top-left anchors; radar, terminal and Henry use center anchors.
export const ContactConfig = {
    music: 'search.mp3',
    spawn: { x: 960, y: 864 },
    heading: { x: 580, y: 289, width: 760, height: 48, fontSize: 34 },
    personnel: { x: 560, y: 273, width: 800, height: 420 },
    radarCard: { x: 90, y: 273, width: 426, height: 420 },
    radar: { x: 303, y: 488, degreesPerSecond: 60, dotFadePerSecond: 1.2 },
    links: { x: 1404, y: 273, width: 426, height: 420, iconX: 1617, iconY: 488, iconSize: 128, cycleSeconds: 3, hoverFadeSpeed: 3.6 },
    terminal: { id: 'contactForm', x: 1593, y: 840, texture: 'contactTerminal', prompt: { label: 'access ', highlight: 'communications', offsetX: 0, offsetY: 90, fontSize: 28 }, depthOffset: 60 },
    panel: { x: 160, y: 80, textX: 400, textY: 210, width: 1120, height: 650, fontSize: 34 },
    exit: { id: 'hub', x: 672, y: 1088, width: 576, height: 320, enabled: true },
    exitParticles: { x: 960, y: 1088 },
    walls: [
        { x: -64, y: 0, width: 64, height: 1408 },
        { x: 1920, y: 0, width: 64, height: 1408 },
        { x: 0, y: 650, width: 1920, height: 64 },
        { x: 0, y: 1088, width: 672, height: 64 },
        { x: 1248, y: 1088, width: 672, height: 64 },
    ],
};
