// Project catalog: add an entry, artwork and optional links. No room code changes.
export interface ProjectLink { label: string; url: string }
export interface ProjectInfo {
    id: number;
    title: string;
    release: string;
    description: string;
    role?: string;
    technologies?: string;
    artwork: string;
    icon?: string;
    displayOrder?: number;
    links?: ProjectLink[];
}

// Omit links until public URLs are available. Use absolute HTTPS URLs.
export const ProjectData: Record<number, ProjectInfo> = {
    1: {
        id: 1,
        displayOrder: 1,
        title: 'Aurelia',
        role: 'Game Developer & Programmer',
        release: 'November 2026 – Present | In Development',
        description: 'Developing a fantasy RPG prototype under Reckless Entertainment Studios centered around a chaotic and magical game development club known as the Guild. Responsible for gameplay programming, combat systems and enemy encounters, with plans to compose and implement an original interactive soundtrack. Stay tuned for updates!',
        technologies: 'Unity, C#, FMOD',
        artwork: 'Icons6_1.png',
        icon: 'Icons6.png',
    },
    2: {
        id: 2,
        displayOrder: 2,
        title: 'Lancer Animatic',
        role: 'Composer',
        release: 'October 2026 – December 2026 | Unreleased',
        description: 'Composed an original science-fiction score for an animatic created by Jessica Lu (Maq), recreating a moment from a tabletop role-playing campaign. Scored directly to picture, synchronizing musical development with the narrative and visual pacing. Stay tuned for its official release!',
        artwork: 'Icons6_1.png',
        icon: 'Icons6.png',
    },
    3: {
        id: 3,
        displayOrder: 3,
        title: '60 Seconds Till Midnight',
        role: 'Composer, Audio Implementer & Game Developer',
        release: 'January 2026 – Present | In Development',
        description: 'Composing and implementing an original soundtrack for a narrative-driven independent game following a young girl navigating everyday life against the threat of nuclear warfare. The soundtrack draws from Mexican, Latin American and urban musical influences. Also contributing to the programming and implementation of core gameplay systems. Stay tuned for updates!',
        artwork: 'Icons6_1.png',
        icon: 'Icons6.png',
    },
    4: {
        id: 4,
        displayOrder: 4,
        title: 'Maskimum Overdrive',
        role: 'Composer',
        release: 'January 2026 | Released',
        description: "Contributed an original electronic composition and previously composed tracks to the game's in-game radio soundtrack. Developed collaboratively during Global Game Jam 2026 in Austin, Texas.",
        technologies: 'Unity',
        artwork: 'Icons6_1.png',
        icon: 'Icons6.png',
        links: [{ "label": "Play now", "url": "https://crab-milk.itch.io/maskimum-overdrive" }, { "label": "Listen to Musky Overdrive", "url": "https://zaganblack.bandcamp.com/track/musky-overdrive" }],
    },
    5: {
        id: 5,
        displayOrder: 5,
        title: 'The Wok-ing Dead',
        role: 'Composer',
        release: 'September 2025 | Released',
        description: 'Composed original electronic music for an independent game developed collaboratively during Texas Game Jam 2025.',
        technologies: 'Unity',
        artwork: 'Icons6_1.png',
        icon: 'Icons6.png',
        links: [{ "label": "Play now", "url": "https://crab-milk.itch.io/the-wok-ing-dead" }],
    },
    8: {
        id: 8,
        displayOrder: 6,
        title: 'Eukarya',
        role: 'Composer, Sound Designer & Game Programmer',
        release: 'January 2025 – Present | In Development',
        description: 'Developing a microscopic survival game in collaboration with Ltrlynick, in which players navigate the world as a eukaryotic organism. Responsible for composing an original electronic soundtrack, designing sound effects, programming gameplay mechanics and implementing audio. Stay tuned for updates!',
        technologies: 'GameMaker, GML, GameMaker Native Audio',
        artwork: 'Icons6_1.png',
        icon: 'Icons6.png',
        links: [{ "label": "Play demo", "url": "https://recklessentertainment.itch.io/eukarya" }, { "label": "Listen to soundtrack", "url": "https://zaganblack.bandcamp.com/album/eukarya" }],
    },
    9: {
        id: 9,
        displayOrder: 7,
        title: 'Zagan’s Universe',
        role: 'Composer, Sound Designer & Developer',
        release: 'April 2024 – Present',
        description: 'Designed and developed an interactive portfolio inspired by video game interfaces, featuring original music and sound effects. Initially developed in GameMaker before transitioning to web-based technologies to improve functionality and mobile support.',
        technologies: 'GameMaker, GML, HTML, CSS, JavaScript',
        artwork: 'Icons6_1.png',
        icon: 'Icons6.png',
        links: [{ "label": "Listen to soundtrack", "url": "https://zaganblack.bandcamp.com/album/zagans-universe" }],
    },
    7: {
        id: 7,
        displayOrder: 8,
        title: 'Zero Force',
        role: 'Composer, Sound Designer & Audio Implementer',
        release: 'September 2023 – March 2024 | Released',
        description: 'Composed a modern 8-bit soundtrack for an arcade-style space shooter developed by Ltrlynick. Designed original sound effects and implemented game audio using FMOD.',
        technologies: 'GameMaker, FMOD',
        artwork: 'Icons386_1.png',
        icon: 'Icons386.png',
        links: [{ "label": "Play now", "url": "https://ltrlynick.itch.io/zero-force" }, { "label": "1.0 soundtrack", "url": "https://zaganblack.bandcamp.com/album/zero-force-original-game-soundtrack" }, { "label": "2.0 soundtrack", "url": "https://zaganblack.bandcamp.com/album/zero-force-20-update-original-game-soundtrack" }],
    },
    6: {
        id: 6,
        displayOrder: 9,
        title: 'Totality',
        role: 'Commissioned Composer',
        release: 'October 2023',
        description: 'Commissioned by the South Texas Astronomical Society to compose an original musical work for the October 2023 annular solar eclipse. Performed the composition live during a public eclipse viewing event.',
        artwork: 'Icons487_1.png',
        icon: 'Icons487.png',
        links: [{ "label": "Listen now", "url": "https://zaganblack.bandcamp.com/track/totality" }],
    },
};
