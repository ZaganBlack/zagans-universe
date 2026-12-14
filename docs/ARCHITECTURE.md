# Architecture

## Source ownership

| Directory | Responsibility |
|---|---|
| core | Game orchestration and Room, ExplorableRoom, FixedRoom base classes |
| config | Shared settings, route catalog, room settings and collision geometry |
| data | Creative content, tracks, albums, categories and labels |
| entities | Henry player entity |
| interfaces | Audio, contact, navigation, panels and shared UI |
| managers | Application-level services and orchestration |
| rooms | Concrete room implementations |
| services | Contact email integration and Sanity music retrieval |
| shaders | WebGL visual effects |
| styles | Global, room and interface CSS |
| systems | Collision, depth, exits, interactions and particles |
| utils | Shared math helpers |

`main.ts` starts the application by awaiting `initializeMusicLibrary()` before constructing `Game`. `Game.initialize()` initializes display, transitions, shaders and performance monitoring, waits for the startup audio-unlock interaction, loads the interface font, installs touch controls and global UI, then initializes routing and the update loop.

## Manager boundaries

- AssetManager: named texture cache and in-flight load deduplication.
- AudioManager: playback, volume and music transitions; RadioManager: music-library playback and queue state.
- CameraManager and DisplayManager: camera and viewport/rendering concerns.
- InputManager: keyboard, controller and touch action state.
- LayerManager: ordered Pixi containers per room.
- RoomManager: room ownership and lifecycle; TransitionManager: fades; RouteManager: browser history and route factories.
- PauseManager: pause state and menu; ShaderManager: visual surface effects; PerformanceManager: diagnostics.

Room layers are ordered background, environment, entities, foreground, effects, UI, debug. Entities are sortable; DepthSystem manages depth registration. Keep shared mechanics out of individual rooms unless behavior is genuinely unique.

## Rendering and configuration

GameConfig defines 1920 × 1080 logical display dimensions, artwork scale 4, target 60 FPS and controller deadzone 0.2. These are logical coordinates, not device pixels. Use the shared viewport helpers for DOM alignment. Fixed-screen and world-anchored UI have different positioning requirements. The unified shader surface has rendering constraints; test HTML controls and CSS changes in the actual experience.

## Implementation conventions

Room-to-room imports form cycles; room instances are created at runtime rather than at module scope. Shared numeric bounds use `utils/math.ts`. Configuration, content and rendering responsibilities are separated from room lifecycle logic.

## Audio architecture

AudioManager combines HTML audio elements with Web Audio gain nodes for music playback, sound effects, volume control and transitions. RadioManager manages library playback and queue state. Audio initialization follows a user interaction to accommodate browser autoplay restrictions.

## Music content pipeline

`SanityClient.ts` configures a public, published-only CDN client. `MusicLibrary.ts` fetches albums and tracks in one GROQ query, resolves album references and validates IDs, asset URLs/presence and category membership (asset values are checked for presence, not URL validity). A five-second request timeout or invalid/empty response retains the bundled catalog. `initializeMusicLibrary()` replaces the exported track list and updates the album map before game construction. RadioManager and MusicRoom retain their existing data contract.

Remote audio and artwork must use anonymous CORS before assigning the source. Drawing an image loaded without CORS onto the unified shader canvas can cause WebGL `texSubImage2D` to fail with a tainted-canvas SecurityError. Do not disable the shader to work around this. The fallback is for catalog retrieval failures, not individual asset playback failures.
