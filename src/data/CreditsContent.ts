// Credits rows: [vertical center, font size, trusted local HTML].
const accent = (s: string) => `<span style="color:#5140ff">${s}</span>`;
export const CreditsLines: [number, number, string][] = [
    [128, 42, 'CREDITS'],
    [225, 28, `creative direction, programming and music by ${accent('zagan black')}`],
    [305, 28, `additional guidance, programming and zagan portrait by<br>${accent('litlynick')}`],
    [395, 28, `artwork, animation and UI artwork by ${accent('gustavo tajima')}`],
    [465, 28, `writing credits for sentiments: ${accent('oliver snook')}`],
    [550, 28, `original bktGlitch shader by ${accent('jan vorisek')}<br>adapted for HTML5 and TypeScript`],
    [665, 28, `special thanks to ${accent('grant steller')}, ${accent('tarik maljanovic')}<br>and ${accent('jose rodriguez')} for playtesting and their continuous support!`],
    [1040, 20, `© 2026 Reckless Entertainment. All rights reserved.`]
];
