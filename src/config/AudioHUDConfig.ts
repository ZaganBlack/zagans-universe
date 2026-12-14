
export const AudioHUDConfig = {
    assets: {
        path: 'sprites/audio-hud/',
        bar: 'menu_bar.png',
        knob: 'menu_knob.png',
        knobHover: 'menu_knob50.png',
    },

    slider: {
        width: 250,
        height: 16,

        knobWidth: 64,
        knobHeight: 64,

        labelOffsetY: 40,
        fontSize: 28,

        positionLerpSpeed: 8,
        hoverLerpSpeed: 8,

        positionSnapThreshold: 0.05,
        hoverSnapThreshold: 0.001,
    },

    positions: {
        music: {
            x: 1632,
            y: 64,
        },

        sound: {
            x: 1632,
            y: 164,
        },

        listening: {
            x: 40,
            y: 40,
        },
    },

    listening: {
        headingFontSize: 30,
        trackFontSize: 28,
        trackOffsetY: 45,
        wrapWidth: 600,
    },

    text: {
        fontFamily: 'Chakra Petch',
        color: 0xffffff,
    },

    trackNames: {
        'the_hub.mp3': 'the hub',
        'zagans_theme.mp3': "zagan's theme",
        'listen_and_flow.mp3': 'listen and flow',
        'search.mp3': 'search',
        'in_remembrance.mp3': 'in remembrance',
        'start_up.mp3': 'start up...',
        'music_box.mp3': 'music box',
        'sentiments.mp3': 'sentiments',
    } as Record<string, string>,
} as const;
