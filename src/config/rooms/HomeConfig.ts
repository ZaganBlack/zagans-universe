// Edit terminal positions, spawn and soundtrack here.
// Collision geometry is in HubCollision.ts.

const homeOffset = 80;

export const HomeConfig = {

    // Background layers
    sprites: [
        { name: 'hub_background', x: 0, y: 0 },
        { name: 'hub_base', x: 0, y: 0 },
    ],

    music: 'the_hub.mp3',

    spawn: { x: 960, y: 832 },

    assets: {
        hub_background: 'sprites/hub/background.png',
        hub_base: 'sprites/hub/base.png',
        hub_terminal: 'sprites/hub/terminal.png',
    },

    terminals: [
        {
            name: 'music',
            x: 478,
            y: 672,
            prompt: {
                label: 'go to ',
                highlight: 'music room',
                offsetX: 0,
                offsetY: homeOffset,
                fontSize: 28,
            },
        },
        {
            name: 'about',
            x: 320,
            y: 896,
            prompt: {
                label: 'go to ',
                highlight: 'about room',
                offsetX: 0,
                offsetY: homeOffset,
                fontSize: 28,
            },
        },
        {
            name: 'project',
            x: 1408,
            y: 672,
            prompt: {
                label: 'go to ',
                highlight: 'project room',
                offsetX: 0,
                offsetY: homeOffset,
                fontSize: 28,
            },
        },
        {
            name: 'contact',
            x: 1568,
            y: 896,
            prompt: {
                label: 'go to ',
                highlight: 'contact room',
                offsetX: 0,
                offsetY: homeOffset,
                fontSize: 28,
            },
        },
    ],

    // Holographic welcome text area
    welcome: {
        x: 642,
        y: 67,
        width: 620,
        height: 266,

        fontSize: 30,
        minFontSize: 18,
        align: 'center',

        highlights: {
            Zagan: 0x5140ff,
            music: 0x5140ff,
            about: 0x5140ff,
            projects: 0x5140ff,
            contact: 0x5140ff,
        },
    },

} as const;
