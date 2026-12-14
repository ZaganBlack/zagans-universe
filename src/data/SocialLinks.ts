// Sprite, hover sprite, destination URL. Edit links here.
export const SocialLinks = [['bandcamp', 'bandcamp41', 'https://zaganblack.bandcamp.com'], ['insta', 'insta43', 'https://www.instagram.com/moonwreck.wav/'], ['youtube', 'youtube45', 'https://www.youtube.com/channel/UCu0r46aWioA4SZMg7cWY7hQ'], ['discord', 'discord42', 'https://discord.gg/Pf7QwEWbsZ'], ['newgrounds', 'newgrounds61', 'https://www.newgrounds.com']];

// Music-only destinations do not require new Startup or Contact sprites.
export const MusicPlatformLinks = [
    { label: 'Spotify', url: 'https://open.spotify.com/artist/53vPnTU63Qe0CRJmOm5E8U?si=g_yTWdcXSbCZaUeQgu5CCA' },
    { label: 'Apple Music', url: 'https://music.apple.com/us/artist/zagan-black/1516397513' },
    ...SocialLinks.filter(([key]) => key === 'bandcamp' || key === 'youtube').map(([key, , url]) => ({ label: key === 'bandcamp' ? 'Bandcamp' : 'YouTube', url })),
];
