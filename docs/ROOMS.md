# Room architecture

The experience uses two room types: explorable environments with character movement and fixed-screen interfaces. Public-facing environments include the home, about, projects, music and contact rooms. Other interfaces support navigation and presentation. Discovery-oriented content is intentionally not cataloged here.

## Room types

`ExplorableRoom` provides shared movement, collision, interaction and depth behavior. `FixedRoom` provides shared overlay mounting, viewport alignment and cleanup for fixed-screen interfaces.

## Lifecycle

`enter()` prepares resources asynchronously. `onActivated()` runs after activation. `update(dt)` handles per-frame work; `onCameraUpdated()` aligns world-anchored DOM. Transition hooks are `onTransitionStart`, `onTransitionCovered`, `onTransitionEnd`. `exit()` handles departure; `destroy()` releases room resources. Preserve base cleanup by calling `super.destroy()` when overriding it. Do not destroy globally cached textures during room cleanup.

## Routing

The route catalog in `src/config/RouteConfig.json` is shared by runtime routing and static entry generation. RouteManager updates browser history after successful room activation and handles back/forward navigation. RoomManager owns room lifecycle and TransitionManager handles visual transitions. Browser history restores rooms rather than exact player or playback state.
