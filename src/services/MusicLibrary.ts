import { sanityClient } from './SanityClient';
import type { RadioTrack } from '../data/MusicData';
import { MusicCategories } from '../data/MusicCategories';

interface LibraryAlbum {
    id: string;
    title: string;
    artwork: string;
}

interface Library {
    albums: LibraryAlbum[];
    tracks: RadioTrack[];
}

const query = `{
    "albums": *[_type == "album"]
        | order(order asc, _id asc) {
        "id": id.current,
        title,
        "artwork": artwork.asset->url
    },
    "tracks": *[_type == "track"]
        | order(order asc, _id asc) {
        "id": id.current,
        title,
        "albumId": album->id.current,
        "album": album->title,
        "artwork": album->artwork.asset->url,
        "file": file.asset->url,
        categories
    }
}`;

export async function fetchMusicLibrary(): Promise<Library | null> {
    if (!sanityClient) return null;

    try {
        const library = await sanityClient.fetch<Library>(
            query,
            {},
            { signal: AbortSignal.timeout(5000) }
        );

        if (!library.albums?.length || !library.tracks?.length) {
            throw new Error('Empty music library');
        }

        const albumIds = new Set(library.albums.map(a => a.id));
        const trackIds = new Set(library.tracks.map(t => t.id));

        if (
            albumIds.size !== library.albums.length ||
            trackIds.size !== library.tracks.length ||
            library.albums.some(a =>
                !a.id || !a.title || !a.artwork
            ) ||
            library.tracks.some(t =>
                !t.id || !t.title || !t.file ||
                !t.artwork || !t.album ||
                !albumIds.has(t.albumId) ||
                !Array.isArray(t.categories) ||
                t.categories.some(c =>
                    !Object.hasOwn(MusicCategories, c)
                )
            )
        ) {
            throw new Error('Invalid music library metadata');
        }

        console.info(
            `[Sanity] Loaded ${library.albums.length} albums ` +
            `and ${library.tracks.length} tracks.`
        );

        return library;
    } catch (error) {
        console.warn('[Sanity] Using local music library:', error);
        return null;
    }
}
