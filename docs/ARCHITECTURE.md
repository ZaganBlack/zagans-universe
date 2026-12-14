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
| services | Contact email integration |
| shaders | WebGL visual effects |
| styles | Global, room and interface CSS |
| systems | Collision, depth, exits, interactions and particles |
| utils | Shared math helpers |

`main.ts` starts the application. `Game.initialize()` initializes display, transitions, shaders and performance monitoring, waits for the startup audio-unlock interaction, loads the interface font, installs touch controls and global UI, then initializes routing and the update loop.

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
