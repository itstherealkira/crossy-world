// Maggs · character configuration.
// Everything that defines her look and the intro pacing lives here so it can be tuned without touching the code.
export const MAGGS_CONFIG = {
  // "procedural" = the model is built in code (assets/maggs/maggs-character.js).
  // A Meshy GLB can replace it later, see assets/maggs/MAGGS-README.md ("Upgrading to a Meshy model").
  assetMode: 'procedural',
  heightMeters: 1.68,
  colors: {
    skin: 0xffd6c2,
    skinShade: 0xf0a998,
    hair: 0xb71f40,
    hairDark: 0x7d1230,
    hairLight: 0xd8405c,
    eyeIris: 0xd8306e,
    eyeIrisDark: 0x7a1038,
    outline: 0x2a0a1c,
    turquoise: 0x1f93a8,
    turquoiseDark: 0x14707f,
    pink: 0xff5c93,
    sleeve: 0x2f2640,
    headset: 0x7a3a8c,
    headsetDark: 0x4a1f5a,
    shoe: 0x22b3c4,
    sole: 0xff7fa8,
    rim: 0xffa6d2,
  },
  intro: {
    playOncePerPageLoad: true, // ?maggs=always replays on every PLAY, ?maggs=off disables
    characterHeightOfViewport: 0.86,
    sfx: true,
  },
};
