# Assets and music catalog

Static assets are served from `public`. AssetManager loads textures relative to `BASE_URL + assets/`, using stable names and deduplicating concurrent requests. Declare room texture mappings in room configuration. Use exact filename casing for deployment to case-sensitive hosts. Do not reuse a texture key for a different file.

## Music library

`src/data/MusicData.ts` defines stable track IDs, titles, album IDs, audio filenames and category arrays. `AlbumData.ts` supplies album titles and artwork. `MusicCategories.ts` defines valid category IDs and display names. The exported MusicData enriches each track with album title and artwork. Array order preserves the default radio playlist.

To add a track, add its audio file to the existing music asset location, register album metadata if necessary, and add a unique track ID with valid album and category references. Keep existing IDs stable. Categories can overlap; use the established taxonomy rather than adding new categories casually. Test All Tracks, Categories and Albums, selection, shuffle, queue progression and artwork.

The music catalog contains 21 tracks across 10 populated categories.

## Asset maintenance

Preserve original artwork proportions, pixel-art appearance, audio loop behavior and attribution. Before deleting assets, search configuration, data, CSS, runtime path construction and static portfolio HTML. Check browser network requests in the production preview. Update copyright and third-party notices when adding external assets or dependencies; confirm licensing before commercial reuse.

## Project catalog

`src/data/ProjectData.ts` defines project metadata, artwork references and display order. Entries use unique numeric IDs. Project artwork is stored in `public/assets/sprites/projects`; icons use 128 × 128 pixels and panel artwork uses 320 × 320 pixels. Project geometry and animation settings are defined in `ProjectsConfig.ts`.
