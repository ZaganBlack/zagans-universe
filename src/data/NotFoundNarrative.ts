// Shortened 404 narrative. Distance gates are in game-space pixels.
export const notFoundNarrative = [
    { act: 1, distance: 0, text: "Oh... a visitor." },
    { act: 1, distance: 0, text: "I almost mistook your footsteps for my own." },
    { act: 1, distance: 0, text: "Would you walk with me?" },
    { act: 2, distance: 120, text: "Do you ever think about them?\nThe lonely ones..." },
    { act: 2, distance: 120, text: "Those who leave a light on for nobody in particular." },
    { act: 2, distance: 120, text: "I was lonely once.\nPerhaps I still am." },
    { act: 3, distance: 350, text: "Look beneath your feet.\nEven here, something remembers the shape of you." },
    { act: 3, distance: 350, text: "And yet, here you are.\nLeaving footsteps in a place that keeps no history." },
    { act: 4, distance: 650, text: "Come. A little further.\nI think I remember the way." },
    { act: 4, distance: 650, text: "Thank you for making this place a somewhere." },
    { act: 5, distance: 0, text: "I'll leave the light on." },
] as const;
export const doorRevealIndex = 10;
export const farewellIndex = 10;

// Dialogue for returning visitors.
export const returningNarrative = [
    { act: 1, distance: 0, text: "Oh...\nIt's you." },
    { act: 1, distance: 0, text: "I kept the light on, you know." },
    { act: 2, distance: 150, text: "Did you lose your way again?\nOr did you come looking for me?" },
    { act: 2, distance: 150, text: "Either way...\nIt's nice to have company." },
    { act: 5, distance: 0, text: "You know the way." },
] as const;

export const returningDoorRevealIndex = 4;
