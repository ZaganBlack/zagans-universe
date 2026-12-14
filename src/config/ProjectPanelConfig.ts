
export const ProjectPanelConfig = {
    background: {
        x: 160,
        y: 80,
        artwork: 'pause_background.png',
    },

    artwork: {
        x: 640,
        y: 525,
    },

    title: {
        x: 890,
        y: 200,
        fontSize: 48,
    },

    release: {
        x: 890,
        y: 265,
        fontSize: 26,
    },

    description: {
        x: 890,
        y: 475,
        fontSize: 26,
    },

    text: {
        fontFamily: 'Chakra Petch',
        lineHeight: 34,
        color: 0xffffff,
        wrapWidth: 600,
    },

    // Interior of the right column, in game pixels.
    contentBounds: { x: 890, y: 190, width: 650, height: 660 },

    interactionRadius: 115,

    animation: {
        timingMaximum: 1.6,

        openingSpeed: 1.8,
        closingSpeed: 1.2,

        fadeInSpeed: 1.2,
        fadeOutSpeed: 1.8,

        backgroundThreshold: 0.4,
        statusThreshold: 0.8,
        contentThreshold: 1.2,
    },

    assetPath: 'sprites/projects/',
} as const;
