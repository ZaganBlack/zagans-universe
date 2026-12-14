// All About room placement and typography settings, in game pixels.
export const AboutConfig = {
    music: 'zagans_theme.mp3', spawn: { x: 960, y: 864 },
    // Return beside the secret terminal, clear of its collision footprint.
    resumeReturnSpawn: { x: 1510, y: 940 },
    // Top-left sprite positions. Smaller x moves left; smaller y moves up.
    // Background art and collision walls are independent; move both if needed.
    sprites: [
        { name: 'Screen3BackgroundCity', x: 0, y: 0 },
        { name: 'BaseScreen3', x: 0, y: 0 },
        { name: 'Panel2Screen3', x: 32, y: 0 },
        { name: 'Panel1Screen3', x: 47, y: 0 },
        { name: 'zagan_portrait', x: 1200, y: 96, scaleX: 1.0941176, scaleY: 1.1538461 },
    ],
    biography: { x: 397, y: 92, width: 550, height: 500, fontSize: 30, minFontSize: 18,
        align: 'center', highlights: { Zagan: 0x5140ff } },
    terminal: { id: 'resume', x: 1650, y: 940, texture: 'about_Altar4', prompt: { label: 'access ', highlight: 'secret room', offsetX: 0, offsetY: 90, fontSize: 28 }, depthOffset: 60 },
    // Original Door_Particles asset placement, just below the viewport.
    exitParticles: { x: 960, y: 1088 },
    exit: { id: 'hub', x: 672, y: 1088, width: 576, height: 352, enabled: true },
} as const;
