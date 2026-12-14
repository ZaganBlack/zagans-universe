export const CameraConfig = {
    enabled: true,
    rooms: ['homePage', 'aboutPage', 'projectPage', 'musicPage', 'contactPage'] as readonly string[],
    // Multipliers relative to the minimum scale that fills the screen.
    portraitZoom: 1.15,
    landscapeZoom: 1.5,
    followSpeed: 9,
    panSpeed: 420,
} as const;
