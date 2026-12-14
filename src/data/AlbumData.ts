// Album order controls browsing order. Empty albums can be hidden by the UI.
export const AlbumData: Record<string, { title: string; artwork: string }> = {
    "eclipse": {
        "title": "2023 Annular Eclipse",
        "artwork": "sprites/music/alb_eclipse.png"
    },
    "collection-1": {
        "title": "Zagan Black Collection Vol. 1",
        "artwork": "sprites/music/alb_1.png"
    },
    "collection-2": {
        "title": "Zagan Black Collection Vol. 2",
        "artwork": "sprites/music/alb_2.png"
    },
    "collection-3": {
        "title": "Zagan Black Collection Vol. 3",
        "artwork": "sprites/music/alb_3.png"
    },
    "igniting-curiosity": {
        "title": "Igniting Curiosity",
        "artwork": "sprites/music/alb_victor.png"
    },
    "zero-force": {
        "title": "Zero Force",
        "artwork": "sprites/music/alb_nick.png"
    },
    "out-of-this-world": {
        "title": "Out of this World",
        "artwork": "sprites/music/alb_space.png"
    },
    "miscellaneous": {
        "title": "Miscellaneous",
        "artwork": "sprites/music/alb_silence.png"
    }
} as const;
export type AlbumId = string;
