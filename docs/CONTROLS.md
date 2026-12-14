# Controls and interfaces

InputManager is the central input action source. Keep device-specific mapping there and use semantic actions in rooms. Keyboard movement supports WASD and arrow keys; Q/E select previous/next radio track, Z toggles shuffle, P pauses. TouchControls provides mobile input. Controller labels are maintained in `data/ControllerLabels.ts`.

Music Room controller behavior: left stick moves or navigates; A/Cross enters player mode or selects; B/Circle exits; LT/RT change library tabs; LB/RB navigate the active playback queue; right stick seeks; X/Square toggles playback; Y/Triangle toggles shuffle; D-pad adjusts volume in player mode. Verify context-sensitive controls against the in-game help when changing mappings.

Contact uses a native form and a controller virtual keyboard. Preserve keyboard focus, native mobile text entry and controller navigation. Controller keyboard actions include A/Cross select, B/Circle cancel, X/Square backspace, Y/Triangle confirm, LB case and RB symbols.

Use RoomViewport for fixed-screen overlay scaling and PanelViewport for responsive panels. World-anchored DOM must update after camera movement. Keep modal, pause and transition movement locks intact. Test keyboard, controller and touch separately, including switching devices mid-session, mobile portrait/landscape, and focus restoration after closing panels.
