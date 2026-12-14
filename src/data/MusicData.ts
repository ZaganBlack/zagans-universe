import { AlbumData } from './AlbumData';
import { fetchMusicLibrary } from '../services/MusicLibrary';
import type { AlbumId } from './AlbumData';
import type { MusicCategoryId } from './MusicCategories';

interface TrackMetadata {
    id: string;
    title: string;
    albumId: AlbumId;
    file: string;
    categories: readonly MusicCategoryId[];
}

export interface RadioTrack extends TrackMetadata {
    album: string;
    artwork: string;
}

// Array order preserves the existing radio playlist.
// Category assignments reviewed with the composer.
const tracks: readonly TrackMetadata[] = [
    {
        id: "eclipse",
        title: "totality",
        albumId: "eclipse",
        file: "Eclipse.mp3",
        categories: ["ambient", "cinematic"]
    },
    {
        id: "endless-echoes",
        title: "Endless Echoes",
        albumId: "collection-1",
        file: "Endless_Echoes.mp3",
        categories: ["ambient"]
    },
    {
        id: "ghost-chase",
        title: "Ghost Chase",
        albumId: "collection-1",
        file: "Ghost_Chase.mp3",
        categories: ["tension", "arcade"]
    },
    {
        id: "igniting-curiosity-1",
        title: "Igniting Curiosity var. 1",
        albumId: "igniting-curiosity",
        file: "Igniting_Curiosity_1.mp3",
        categories: ["ambient", "cinematic"]
    },
    {
        id: "igniting-curiosity-2",
        title: "Igniting Curiosity var. 2",
        albumId: "igniting-curiosity",
        file: "Igniting_Curiosity_2.mp3",
        categories: ["cinematic", "arcade"]
    },
    {
        id: "in-the-clutchs-grasp",
        title: "In the Clutch's Grasp",
        albumId: "collection-3",
        file: "In_The_Clutchs_Grasp.mp3",
        categories: ["boss", "battle"]
    },
    {
        id: "our-beloved-captain",
        title: "Our Beloved Captain",
        albumId: "collection-3",
        file: "Our_Beloved_Captain.mp3",
        categories: ["boss", "battle"]
    },
    {
        id: "jorge-s-shanty",
        title: "Jorge's Shanty",
        albumId: "collection-1",
        file: "Jorge_s_Shanty.mp3",
        categories: ["battle"]
    },
    {
        id: "red-rex-final",
        title: "Red Rex",
        albumId: "collection-1",
        file: "Red_Rex_Final.mp3",
        categories: ["arcade"]
    },
    {
        id: "romance-project",
        title: "Romance Project",
        albumId: "collection-1",
        file: "Romance_Project.mp3",
        categories: ["emotional"]
    },
    {
        id: "sin-tiempo",
        title: "Sin Tiempo",
        albumId: "collection-1",
        file: "Sin_Tiempo.mp3",
        categories: ["exploration", "ambient"]
    },
    {
        id: "la-tierra-amada",
        title: "La Tierra Amada",
        albumId: "collection-3",
        file: "La_Tierra_Amada.mp3",
        categories: ["cinematic"]
    },
    {
        id: "star-void",
        title: "Star Void",
        albumId: "zero-force",
        file: "Star_Void.mp3",
        categories: ["menus-ui"]
    },
    {
        id: "earth-update-3-0-alpha",
        title: "Earth Update 3.0 alpha",
        albumId: "zero-force",
        file: "Earth_Update_3_0_Alpha.mp3",
        categories: ["arcade"]
    },
    {
        id: "mercury-s-methodology",
        title: "Mercury's Methodology",
        albumId: "zero-force",
        file: "Mercury_s_Methodology.mp3",
        categories: ["arcade", "battle"]
    },
    {
        id: "space-invaders-suck",
        title: "Space Invaders Suck",
        albumId: "zero-force",
        file: "Space_Invaders_Suck.mp3",
        categories: ["arcade", "battle"]
    },
    {
        id: "space-jam",
        title: "Space Jam",
        albumId: "zero-force",
        file: "Space_Jam.mp3",
        categories: ["arcade"]
    },
    {
        id: "liftoff",
        title: "Liftoff",
        albumId: "out-of-this-world",
        file: "Liftoff.mp3",
        categories: ["main-themes", "menus-ui"]
    },
    {
        id: "bossanova",
        title: "Bossanova",
        albumId: "out-of-this-world",
        file: "Bossanova.mp3",
        categories: ["menus-ui"]
    },
    {
        id: "dont-give-up",
        title: "Don't Give Up",
        albumId: "out-of-this-world",
        file: "Dont_Give_Up.mp3",
        categories: ["emotional", "menus-ui"]
    },
    {
        id: "silence-official-inst",
        title: "Silence",
        albumId: "miscellaneous",
        file: "Silence_Official_Inst.mp3",
        categories: ["arcade"]
    }
];

// Preserve the existing RadioManager and MusicRoom contract.
export let MusicData: readonly RadioTrack[] = tracks.map(track => ({
    ...track,
    album: AlbumData[track.albumId].title,
    artwork: AlbumData[track.albumId].artwork,
}));


export async function initializeMusicLibrary(): Promise<void> {
    const library = await fetchMusicLibrary();
    if (!library) return;

    for (const id of Object.keys(AlbumData)) {
        delete AlbumData[id];
    }

    for (const album of library.albums) {
        AlbumData[album.id] = {
            title: album.title,
            artwork: album.artwork,
        };
    }

    MusicData = library.tracks;
}
