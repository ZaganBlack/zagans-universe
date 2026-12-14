// All positions are in 1920 × 1080 game pixels. Smaller x = left; smaller y = up.
// Artwork and switch use center anchors; text coordinates are top-center.
export const MusicConfig = {
    spawn: { x: 960, y: 864 },
    artwork: { x: 960, y: 256, size: 300 },
    previous: { x: 510, y: 280 },
    next: { x: 1410, y: 280 },
    current: { x: 960, y: 450 },
    text: { width: 560, height: 80, fontSize: 30, align: 'center' as const },
    labelGap: 100,
    switch: { x: 960, y: 640, radius: 120, texture: 'sprites/music/Sprite3.png', prompt: { label: 'toggle ', highlight: 'playback', offsetX: 0, offsetY: 50, fontSize: 28 } },
    mobileControls: { offsetY: 64, gap: 8 },
    // Move the information terminal here; its collision and prompt follow it.
    information: { id: 'radioInfo', x: 1380, y: 850, texture: 'radioInfo', asset: 'sprites/about/Altar4.png', prompt: { label: 'view ', highlight: 'radio controls', offsetX: 0, offsetY: 90, fontSize: 28 }, depthOffset: 60 },
    informationPanel: { x: 160, y: 80, textX: 400, textY: 210, width: 1120, height: 650, fontSize: 34 },
    controllerSeekRate: 20, // seconds of playback per second at full stick tilt
    randomStart: true,
    fadeSeconds: 0.25,
    exit: { id: 'hub', x: 672, y: 1088, width: 576, height: 320, enabled: true },
    exitParticles: { x: 960, y: 1088 },
    walls: [
        { x: -64, y: 0, width: 64, height: 1408 },
        { x: 1920, y: 0, width: 64, height: 1408 },
        { x: 0, y: 0, width: 1920, height: 755 },
        { x: 0, y: 1088, width: 672, height: 64 },
        { x: 1248, y: 1088, width: 672, height: 64 },
    ],
};
