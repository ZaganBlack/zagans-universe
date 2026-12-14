// Room soundtrack and timing settings (seconds; scrolling in pixels/second).
export const StartupConfig = { music: 'start_up.mp3', skylineSpeed: 30, yesMusicFade: 0.5, creditsMusicFade: 0.3, hoverSpeed: 8,
    // Top-left positions and dimensions of clickable sprites, in game pixels.
    buttons: { yes: [540,380,250,149], no: [1160,380,200,136], credits: [40,960,160,80], settings: [240,960,80,80] },
    socials: { x: 1400, y: 960, spacing: 100, width: 80, height: 80 } } as const;
