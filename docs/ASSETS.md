# Assets and music catalog

Static assets are served from `public`. AssetManager loads textures relative to `BASE_URL + assets/`, using stable names and deduplicating concurrent requests. Declare room texture mappings in room configuration. Use exact filename casing for deployment to case-sensitive hosts. Do not reuse a texture key for a different file.

## Music library

Sanity is the primary catalog. The separate `zagan-cms` project manages two document types: Album and Track. The migrated baseline is eight albums and 21 tracks; these counts are not limits.

| Document | Fields |
|---|---|
| Album | `title`, `id.current`, `artwork`, `order` |
| Track | `title`, `id.current`, `album` reference, `file`, `categories`, `order` |

Create and publish an album before publishing its tracks. Upload artwork once per album; upload audio and assign categories on each track. Keep IDs stable and use numeric order for album browsing and the radio playlist. Publish changes and reload the website; no website build is needed, subject to CDN caching. Empty albums may be hidden by the UI.

`MusicCategories.ts` defines the supported taxonomy: `main-themes`, `exploration`, `battle`, `boss`, `ambient`, `tension`, `emotional`, `menus-ui`, `cinematic`, `arcade`. Categories may overlap. Coordinate any taxonomy changes with the CMS schema and website validation.

### Bundled fallback

`src/data/MusicData.ts` and `AlbumData.ts` retain the original local catalog and asset paths. Do not delete these assets while fallback is enabled. New CMS content does not automatically update the fallback. Maintain local IDs and references when intentionally refreshing the fallback snapshot.

Test All Tracks, Categories, Albums, queue progression, shuffle, artwork, audio and the unified shader. Verify remote artwork and audio use anonymous CORS.

## Asset maintenance

Preserve original artwork proportions, pixel-art appearance, audio loop behavior and attribution. Before deleting assets, search configuration, data, CSS, runtime path construction and static portfolio HTML. Check browser network requests in the production preview. Update copyright and third-party notices when adding external assets or dependencies; confirm licensing before commercial reuse.

## Project catalog

`src/data/ProjectData.ts` defines project metadata, artwork references and display order. Entries use unique numeric IDs. Project artwork is stored in `public/assets/sprites/projects`; icons use 128 × 128 pixels and panel artwork uses 320 × 320 pixels. Project geometry and animation settings are defined in `ProjectsConfig.ts`.
