"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;
const REGION_WIDTH = 4800;
const WORLD_W = REGION_WIDTH * 16;
const GROUND = 622;
const keys = Object.create(null);
const pressed = new Set();
const mouse = { x: W / 2, y: H / 2, down: false };

const ui = {
  overlay: document.getElementById("overlay"),
  title: document.getElementById("title-card"),
  dialogue: document.getElementById("dialogue-card"),
  speaker: document.getElementById("speaker"),
  speakerMark: document.getElementById("speaker-mark"),
  dialogueText: document.getElementById("dialogue-text"),
  map: document.getElementById("map-card"),
  fullMap: document.getElementById("full-map"),
  pause: document.getElementById("pause-card"),
  ending: document.getElementById("ending-card"),
  hud: document.getElementById("hud"),
  health: document.getElementById("health"),
  abilities: document.getElementById("ability-list"),
  region: document.getElementById("region-name"),
  regionSub: document.getElementById("region-subtitle"),
  mapStrip: document.getElementById("map-strip"),
  prompt: document.getElementById("prompt"),
  bossHud: document.getElementById("boss-hud"),
  bossName: document.getElementById("boss-name"),
  bossHealth: document.getElementById("boss-health"),
  quest: document.getElementById("quest-text"),
  questNote: document.getElementById("quest-note"),
  toast: document.getElementById("toast"),
};

const regions = [
  { name: "THE SALT-MEADOW", subtitle: "THE WESTERN SHORE", sky: ["#7da7a3", "#bed0bd", "#e7d3a8"], far: "#557a79", near: "#385d60", ground: "#233f47", light: "#edce8f", flower: "#e5aa88" },
  { name: "GLASSROOT WOOD", subtitle: "WHERE THE TREES KEEP SECRETS", sky: ["#344f57", "#70877b", "#c5b98b"], far: "#405d59", near: "#304c4d", ground: "#213b3d", light: "#d8d69c", flower: "#c89bba" },
  { name: "THE DROWNED ARCHIVE", subtitle: "A LIBRARY BENEATH THE TIDE", sky: ["#263b53", "#647585", "#9eb3aa"], far: "#374c60", near: "#283e50", ground: "#1d3140", light: "#a9d8dc", flower: "#d3b881" },
  { name: "THISTLEDOWN CANOPY", subtitle: "A FOREST ABOVE THE CLOUDS", sky: ["#526a68", "#96a890", "#e4d3a2"], far: "#586c61", near: "#354f49", ground: "#253f3c", light: "#f0d99c", flower: "#d99cae" },
  { name: "THE STARFALL SCAR", subtitle: "WHERE THE NIGHT LEFT ITS SHARDS", sky: ["#343e5c", "#747c9c", "#c4afaa"], far: "#4b526d", near: "#343d59", ground: "#222d44", light: "#b9d4eb", flower: "#e4a9a0" },
  { name: "MIRROR FEN", subtitle: "THE WATER THAT REMEMBERS FACES", sky: ["#354e53", "#7d9990", "#c8c8a9"], far: "#415e5b", near: "#2c4a4b", ground: "#1d383d", light: "#c2e0c3", flower: "#ccb0d8" },
  { name: "THE QUIET CATHEDRAL", subtitle: "A PLACE BUILT TO HOLD A BREATH", sky: ["#38374d", "#79748e", "#c7a6a4"], far: "#504b66", near: "#39384f", ground: "#25283c", light: "#e3d3b4", flower: "#bd9eb6" },
  { name: "THE MOON-MILL", subtitle: "THE ENGINE THAT STOLE THE NIGHT", sky: ["#3c344d", "#8b6975", "#d0a783"], far: "#57475e", near: "#40354f", ground: "#282a3e", light: "#f1d290", flower: "#f0a77e" },
  { name: "THE MOURNING QUARTER", subtitle: "A CITY THAT LEFT ITS WINDOWS LIT", sky: ["#49505b", "#9b8e88", "#dbc2a0"], far: "#5c6262", near: "#41494d", ground: "#2b373d", light: "#edd39d", flower: "#c9978e" },
  { name: "CANDLEFEN", subtitle: "WARM LIGHTS, DEEP WATER", sky: ["#304e50", "#77928a", "#c9c19a"], far: "#3d625c", near: "#294b49", ground: "#1d393d", light: "#efcf83", flower: "#aecc9b" },
  { name: "REDGLASS CRAG", subtitle: "THE MOUNTAIN THAT COOLED TOO SOON", sky: ["#493c4d", "#a46d68", "#e0a981"], far: "#6d4e55", near: "#4b3749", ground: "#322c3c", light: "#f0ba7a", flower: "#df8d73" },
  { name: "THE LONG BALCONY", subtitle: "A WALK ABOVE THE WEATHER", sky: ["#627f8b", "#b1c8c0", "#efe0ba"], far: "#6b8990", near: "#46636c", ground: "#2c4854", light: "#fff0bd", flower: "#dfb7cd" },
  { name: "THE ASH ORCHARD", subtitle: "EVERY SEED A SMALL GOODBYE", sky: ["#51474d", "#9a8072", "#d2b399"], far: "#67554e", near: "#494044", ground: "#302d35", light: "#e8c794", flower: "#b8949d" },
  { name: "THE LISTENING DEEPS", subtitle: "THE SEA HAS A SECOND SKY", sky: ["#1e344e", "#466a7a", "#8aafb0"], far: "#2e4e67", near: "#203f53", ground: "#192f40", light: "#a9e3e1", flower: "#8bb8d1" },
  { name: "THE CLOCKLESS REACH", subtitle: "WHERE HOURS WANDER OFF", sky: ["#414052", "#8d8092", "#d4b8aa"], far: "#5d5268", near: "#403d53", ground: "#2c2e43", light: "#f2d5a5", flower: "#c9a9c5" },
  { name: "THE DAWN FURNACE", subtitle: "THE FIRST LIGHT, KEPT IN ASH", sky: ["#564054", "#b36c76", "#f0b879"], far: "#774d5d", near: "#51394e", ground: "#352d43", light: "#ffe2a0", flower: "#ef9f7d" },
];

const regionBounds = Array.from({ length: regions.length + 1 }, (_, index) => index * REGION_WIDTH);
const bosses = [
  { x: 4300, name: "THE SAND-SWORN", title: "Keeper of the First Note", hue: "#d4a47b", shape: "shell", unlock: "TIDE STEP", ability: "dash" },
  { x: 9100, name: "THE VELVET GALE", title: "The Wind That Would Not Leave", hue: "#c5a8d7", shape: "moth", unlock: "LUMEN LEAP", ability: "double" },
  { x: 13900, name: "THE BELL-EATER", title: "A Choir With No Voices", hue: "#8fc6c9", shape: "bell", unlock: "HUSH PULSE", ability: "pulse" },
  { x: 18700, name: "THE ROOTBOUND MASON", title: "Gardener of the High Road", hue: "#a9bd83", shape: "roots", unlock: "WALL BLOOM", ability: "wall" },
  { x: 23500, name: "THE GLASS WHALE", title: "Dreamer Beneath the Falling Stars", hue: "#9bc6df", shape: "whale", unlock: "MOONHOOK", ability: "hook" },
  { x: 28300, name: "THE PALE CARTOGRAPHER", title: "Who Drew the World Too Small", hue: "#d7b7cc", shape: "chart", unlock: "LANTERN VEIL", ability: "veil" },
  { x: 33100, name: "THE GLOAM MATRON", title: "Keeper of Unsent Letters", hue: "#c9a1a1", shape: "matron", unlock: "REFRAIN", ability: "refrain" },
  { x: 37900, name: "THE LANTERNLESS PRINCE", title: "Heir to a Borrowed Dawn", hue: "#d6c39b", shape: "prince", unlock: "SONGLINE", ability: "travel" },
  { x: 42700, name: "THE SALT-TOOTH", title: "The Shore's Last Appetite", hue: "#d9a080", shape: "crab", unlock: "EMBER FAMILIAR", ability: "orbit" },
  { x: 47500, name: "THE FROST LANTERN", title: "A Light That Learned to Sleep", hue: "#a4cedc", shape: "wraith", unlock: "MOONFIRE", ability: "moonfire" },
  { x: 52300, name: "THE BRASS PILGRIM", title: "A Clock With No Hand for Home", hue: "#d4b36f", shape: "clock", unlock: "HEARTH MEND", ability: "mend" },
  { x: 57100, name: "THE WINGLESS HERALD", title: "Courier of the High Storm", hue: "#c5a5d0", shape: "bird", unlock: "WINDSTEP", ability: "windstep" },
  { x: 61900, name: "THE MIRROR COLLECTOR", title: "Keeper of Every Almost-Self", hue: "#9accc7", shape: "mirror", unlock: "DEEP HUSH", ability: "deepHush" },
  { x: 66700, name: "THE HOLLOW TIDE", title: "A Current With No Sea", hue: "#8bb6ce", shape: "serpent", unlock: "FAR SIGHT", ability: "sight" },
  { x: 71500, name: "THE ASHEN GARDENER", title: "Who Planted the First Ember", hue: "#e0a47e", shape: "tree", unlock: "HEARTSONG", ability: "heartsong" },
  { x: 76300, name: "THE QUIET KING", title: "Last Light of the Moon-Mill", hue: "#f1d191", shape: "crown", unlock: "THE LAST NOTE", ability: "ending" },
];

const platforms = [];
const spikes = [];
const wallSurfaces = [];
const hookAnchors = [
  { x: 24060, y: 380 }, { x: 24810, y: 285 }, { x: 25520, y: 355 },
  { x: 27370, y: 300 }, { x: 28150, y: 355 }, { x: 28930, y: 295 },
  { x: 31510, y: 360 }, { x: 32320, y: 315 }, { x: 33020, y: 275 },
  { x: 35010, y: 360 }, { x: 36420, y: 315 }, { x: 37620, y: 275 },
  { x: 39810, y: 325 }, { x: 42150, y: 290 }, { x: 44760, y: 355 },
  { x: 47010, y: 305 }, { x: 49620, y: 350 }, { x: 52010, y: 290 },
  { x: 54210, y: 365 }, { x: 56680, y: 295 }, { x: 59010, y: 345 },
  { x: 61410, y: 280 }, { x: 63840, y: 340 }, { x: 66320, y: 295 },
  { x: 68610, y: 340 }, { x: 71020, y: 300 }, { x: 73510, y: 350 },
  { x: 75840, y: 280 },
];
const scenery = [];
const collectibles = [
  { x: 1010, y: 440, taken: false, note: "The first note: a tide counting time against the stones." },
  { x: 6970, y: 388, taken: false, note: "The second note: leaves remembering a wind that is gone." },
  { x: 11660, y: 388, taken: false, note: "The third note: a lullaby, kept dry beneath the sea." },
  { x: 16470, y: 425, taken: false, note: "A letter from the canopy: 'The roots know another way up.'" },
  { x: 21210, y: 398, taken: false, note: "A shard from the starfall: the whale dreamed the sky into being." },
  { x: 26020, y: 248, taken: false, note: "A mirror-scrap: Morrow's flame has a face, after all." },
  { x: 30820, y: 330, taken: false, note: "A folded letter: the Matron never sent her goodbyes." },
  { x: 35620, y: 390, taken: false, note: "The Prince's note: a map is a promise to find the way back." },
  { x: 40480, y: 420, taken: false, note: "A shell's echo: every appetite began as a need to be held." },
  { x: 45240, y: 355, taken: false, note: "A frost-note: even the smallest flame is allowed to rest." },
  { x: 50060, y: 320, taken: false, note: "The Pilgrim's tally: all clocks count the people we miss." },
  { x: 54860, y: 380, taken: false, note: "A feather-letter: the storm was carrying someone home." },
  { x: 59660, y: 345, taken: false, note: "A mirror fragment remembers a face that chose to be kind." },
  { x: 64460, y: 365, taken: false, note: "The tide's secret: deep water keeps no footprints." },
  { x: 69260, y: 335, taken: false, note: "One ash-seed: a goodbye can be the beginning of a garden." },
  { x: 74060, y: 400, taken: false, note: "The last note: the moon speaking to the water." },
];

[
  [[280, 520, 160], [535, 458, 130], [840, 492, 170], [1170, 415, 150], [1490, 505, 170], [1780, 432, 150], [2150, 510, 165], [2460, 445, 150], [2770, 385, 175], [3090, 475, 160], [3450, 415, 170], [3820, 490, 165], [4070, 435, 170]],
  [[250, 520, 170], [555, 455, 145], [880, 398, 145], [1160, 482, 180], [1505, 420, 160], [1785, 510, 170], [2150, 430, 160], [2470, 500, 175], [2790, 420, 165], [3120, 375, 180], [3500, 475, 175], [3840, 420, 160], [4090, 500, 170]],
  [[260, 500, 160], [570, 420, 160], [900, 478, 180], [1210, 398, 170], [1510, 478, 150], [1780, 420, 170], [2140, 485, 170], [2460, 400, 170], [2780, 470, 180], [3110, 365, 165], [3460, 465, 170], [3790, 405, 180], [4090, 485, 170]],
  [[240, 512, 165], [535, 440, 150], [850, 375, 155], [1170, 475, 170], [1500, 410, 170], [1800, 495, 165], [2160, 440, 170], [2480, 380, 160], [2810, 490, 180], [3140, 405, 170], [3490, 470, 160], [3820, 390, 175], [4100, 480, 165]],
  [[250, 525, 175], [590, 445, 160], [920, 390, 175], [1240, 485, 175], [1540, 415, 165], [1810, 500, 175], [2160, 430, 175], [2480, 490, 165], [2810, 380, 170], [3140, 455, 175], [3500, 395, 180], [3820, 475, 170], [4100, 420, 165]],
  [[245, 500, 175], [560, 420, 165], [900, 465, 180], [1220, 380, 165], [1510, 470, 175], [1790, 405, 180], [2160, 480, 180], [2480, 415, 160], [2810, 470, 175], [3140, 375, 175], [3490, 475, 170], [3820, 395, 165], [4100, 490, 170]],
  [[240, 525, 160], [540, 450, 160], [845, 400, 180], [1170, 490, 170], [1480, 420, 160], [1780, 485, 175], [2160, 425, 170], [2480, 490, 170], [2810, 390, 180], [3140, 460, 160], [3500, 400, 175], [3820, 475, 175], [4100, 420, 170]],
  [[250, 510, 170], [570, 430, 155], [900, 375, 170], [1210, 465, 175], [1510, 400, 180], [1800, 480, 170], [2160, 420, 165], [2480, 480, 170], [2810, 380, 170], [3140, 465, 180], [3500, 400, 175], [3820, 470, 175], [4100, 420, 180]],
  [[250, 525, 170], [570, 455, 165], [900, 390, 180], [1210, 485, 170], [1510, 420, 175], [1810, 500, 165], [2160, 435, 170], [2480, 485, 170], [2810, 380, 175], [3140, 465, 170], [3500, 410, 180], [3820, 480, 170], [4100, 420, 175]],
  [[250, 515, 175], [570, 445, 170], [900, 380, 175], [1210, 470, 180], [1510, 410, 170], [1810, 495, 175], [2160, 430, 175], [2480, 485, 175], [2810, 385, 180], [3140, 460, 175], [3500, 400, 180], [3820, 470, 175], [4100, 415, 180]],
  [[250, 520, 175], [570, 450, 170], [900, 385, 175], [1210, 480, 170], [1510, 420, 180], [1810, 500, 170], [2160, 435, 175], [2480, 485, 170], [2810, 390, 180], [3140, 465, 170], [3500, 405, 175], [3820, 475, 170], [4100, 420, 175]],
  [[250, 510, 170], [570, 440, 175], [900, 380, 180], [1210, 470, 170], [1510, 410, 180], [1810, 495, 170], [2160, 425, 175], [2480, 480, 170], [2810, 390, 175], [3140, 460, 180], [3500, 400, 170], [3820, 470, 180], [4100, 415, 170]],
  [[250, 525, 175], [570, 455, 170], [900, 390, 180], [1210, 480, 175], [1510, 420, 180], [1810, 500, 175], [2160, 435, 170], [2480, 485, 180], [2810, 390, 170], [3140, 465, 180], [3500, 410, 170], [3820, 475, 180], [4100, 420, 170]],
  [[250, 515, 170], [570, 445, 180], [900, 380, 170], [1210, 470, 180], [1510, 410, 175], [1810, 495, 180], [2160, 430, 170], [2480, 480, 180], [2810, 390, 170], [3140, 460, 175], [3500, 400, 180], [3820, 470, 170], [4100, 415, 180]],
  [[250, 520, 170], [570, 450, 180], [900, 385, 170], [1210, 475, 175], [1510, 415, 180], [1810, 500, 170], [2160, 430, 180], [2480, 485, 170], [2810, 390, 175], [3140, 460, 180], [3500, 405, 170], [3820, 475, 180], [4100, 420, 170]],
  [[250, 515, 175], [570, 445, 170], [900, 380, 180], [1210, 470, 175], [1510, 410, 180], [1810, 495, 170], [2160, 430, 175], [2480, 485, 180], [2810, 390, 170], [3140, 460, 180], [3500, 400, 175], [3820, 475, 180], [4100, 415, 175]],
  [[250, 520, 175], [570, 450, 170], [900, 385, 180], [1210, 475, 170], [1510, 415, 175], [1810, 495, 180], [2160, 430, 175], [2480, 480, 170], [2810, 390, 180], [3140, 460, 175], [3500, 405, 180], [3820, 470, 170], [4100, 420, 180]],
  [[250, 515, 170], [570, 445, 180], [900, 380, 175], [1210, 470, 180], [1510, 410, 170], [1810, 495, 175], [2160, 430, 180], [2480, 485, 170], [2810, 385, 180], [3140, 460, 170], [3500, 400, 180], [3820, 475, 170], [4100, 415, 180]],
  [[250, 520, 180], [570, 450, 175], [900, 380, 180], [1210, 475, 175], [1510, 415, 180], [1810, 500, 175], [2160, 435, 180], [2480, 485, 175], [2810, 390, 180], [3140, 460, 175], [3500, 405, 180], [3820, 475, 175], [4100, 420, 180]],
  [[250, 515, 175], [570, 445, 180], [900, 380, 175], [1210, 470, 180], [1510, 410, 175], [1810, 495, 180], [2160, 430, 175], [2480, 485, 180], [2810, 390, 175], [3140, 460, 180], [3500, 400, 175], [3820, 470, 180], [4100, 415, 175]],
  [[250, 520, 175], [570, 450, 180], [900, 385, 175], [1210, 475, 180], [1510, 415, 175], [1810, 500, 180], [2160, 435, 175], [2480, 485, 180], [2810, 390, 175], [3140, 465, 180], [3500, 405, 175], [3820, 475, 180], [4100, 420, 175]],
  [[250, 515, 180], [570, 445, 175], [900, 380, 180], [1210, 470, 175], [1510, 410, 180], [1810, 495, 175], [2160, 430, 180], [2480, 485, 175], [2810, 390, 180], [3140, 460, 175], [3500, 400, 180], [3820, 470, 175], [4100, 415, 180]],
].slice(0, regions.length).forEach((list, regionIndex) => {
  const offset = regionIndex * REGION_WIDTH;
  list.forEach(([x, y, w]) => platforms.push({ x: x + offset, y, w, h: 22 }));
  wallSurfaces.push(
    { x: offset + 760, top: 338, bottom: GROUND },
    { x: offset + 1660, top: 305, bottom: GROUND },
    { x: offset + 2860, top: 325, bottom: GROUND },
    { x: offset + 3660, top: 300, bottom: GROUND },
  );
});

for (let region = 0; region < regions.length; region++) {
  const offset = region * REGION_WIDTH;
  [690, 1390, 1725, 2580, 3310, 4020].forEach(x => spikes.push({ x1: offset + x, x2: offset + x + 65 }));
}

for (let x = 130; x < WORLD_W; x += 95) {
  const seed = Math.sin(x * 12.9898) * 43758.5453;
  const fraction = seed - Math.floor(seed);
  scenery.push({ x, height: 13 + fraction * 38, lean: fraction > 0.5 ? 1 : -1, kind: Math.floor(fraction * 4) });
}

const npcs = [
  { x: 340, name: "NERAL", mark: "◉", lines: [
    "Morrow? The last harbor-lantern. I wondered if your little flame had gone out.",
    "I'm Neral. I keep the old road's stories, though the road itself has gone quiet.",
    "The wardens took the moon's sixteen notes. They don't remember why. Follow them east.",
  ] },
  { x: 2110, name: "PIP THE FERRYMAN", mark: "⌁", lines: [
    "No boats today. The sea won't rise, and the moon won't answer.",
    "I ferried the King's daughter, Lilt, on her last night. The bell called her home. If you hear it, tell it Pip is still waiting.",
  ] },
  { x: 5140, name: "MOSS", mark: "❋", lines: [
    "The trees sing through their roots. Lately, every song ends at the same missing note.",
    "I planted a whole grove for the moon once. Only this stubborn sprout came back.",
    "The King stopped the tide after Lilt was gone. He thought still water could keep a memory safe.",
    "Take the high path, Morrow. The wind has forgotten how to lift you.",
  ] },
  { x: 10020, name: "SISTER INK", mark: "✧", lines: [
    "Welcome to the Archive. Please return any memories you borrow.",
    "There used to be a bedtime song here. I keep the words; perhaps you can find its voice.",
    "A memory held too tightly becomes a locked room. The King has been alone in his for years.",
  ] },
  { x: 14660, name: "THIMBLE", mark: "✿", lines: [
    "I used to weave nests for the little cloud-moths. Now the wind forgets where to carry them.",
    "The Mason built a stairway into the canopy. It grows if you ask it kindly.",
  ] },
  { x: 19500, name: "FERRY OF ASH", mark: "⌁", lines: [
    "I carry fallen stars back to the sky. This one has been dreaming for a hundred years.",
    "The Glass Whale swallowed a whole constellation to keep one small night warm.",
  ] },
  { x: 24260, name: "SABLE", mark: "◌", lines: [
    "Don't trust the reflections. One of them has been waving at me for three days.",
    "The Cartographer erased the paths home. The hook points to places the map forgot.",
  ] },
  { x: 29070, name: "LYRIC", mark: "♫", lines: [
    "Every room here is full of letters no one sent.",
    "The Gloam Matron kept all her goodbyes. I think she wanted someone to ask.",
  ] },
  { x: 33900, name: "OLD TICK", mark: "◷", lines: [
    "I have wound this mill every night for one hundred years.",
    "No moon. No tide. No reason to turn. Still, the gears ask me to try.",
    "If you reach the top, ask the King what he was afraid to hear.",
  ] },
  { x: 38700, name: "MARA OF THE WINDOWS", mark: "▣", lines: [
    "I leave every window lit. Someone always comes home late.",
    "The Prince says every road is a promise. I hope he remembers who made it.",
  ] },
  { x: 43500, name: "CINDER", mark: "♨", lines: [
    "The fen boils when it rains. The old frogs say the earth is trying to remember summer.",
    "The Salt-Tooth isn't hungry. It's afraid nobody will come back.",
  ] },
  { x: 48300, name: "POLLEN", mark: "❀", lines: [
    "I plant one seed for every name I forget. The crag is almost a forest.",
    "If the Brass Pilgrim asks, I never saw it stop to rest.",
  ] },
  { x: 53100, name: "WREN", mark: "⌁", lines: [
    "The balcony is long enough to walk away from any weather.",
    "The Herald carries letters up there. None of them have addresses.",
  ] },
  { x: 57900, name: "MOURN", mark: "♧", lines: [
    "Everything in this orchard used to be someone's favorite tree.",
    "The ash doesn't mean the end. I saw green under it this morning.",
  ] },
  { x: 62700, name: "DEEP DIVER", mark: "≈", lines: [
    "Down here, the stars are fish. They don't mind being called either.",
    "The Mirror Collector keeps the selves we nearly became. Some are very lonely.",
  ] },
  { x: 67500, name: "SECOND HAND", mark: "◴", lines: [
    "I arrived yesterday. I think. The reach keeps moving the beginning.",
    "The Ashen Gardener planted the first ember here. It still hasn't gone out.",
  ] },
  { x: 72300, name: "EVA AT THE LAST LAMP", mark: "✦", lines: [
    "The King isn't waiting for you to forgive him. He's waiting to hear the song again.",
    "When the moon comes back, I want to be awake for it.",
  ] },
];

const mobSeeds = [];
for (let region = 0; region < regions.length; region++) {
  const base = region * REGION_WIDTH;
  mobSeeds.push(
    { x: base + 720, min: base + 620, max: base + 860, color: regions[region].flower, kind: "skitter" },
    { x: base + 1480, min: base + 1390, max: base + 1650, color: regions[region].light, kind: "wisp" },
    { x: base + 2570, min: base + 2460, max: base + 2770, color: regions[region].flower, kind: "skitter" },
    { x: base + 3520, min: base + 3410, max: base + 3720, color: regions[region].light, kind: "wisp" },
  );
}

let state = "title";
let lastTime = 0;
let elapsed = 0;
let camera = { x: 0, y: 0 };
let shownRegion = 0;
let player;
let mobs = [];
let particles = [];
let motes = [];
let shockwaves = [];
let moonBolts = [];
let boss = null;
let stage = 0;
let collectedNotes = 0;
let nearbyNpc = null;
let dialogueLines = [];
let dialogueIndex = 0;
let toastLife = 0;
let attackCooldown = 0;
let pulseCooldown = 0;
let musicTimer = null;
let audio = null;
let songBeat = 0;
let bossMusic = false;
let musicRegion = -1;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const rand = (min, max) => Math.random() * (max - min) + min;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function createPlayer() {
  return {
    x: 125, y: GROUND, vx: 0, vy: 0, w: 26, h: 47,
    facing: 1, grounded: true, coyote: 0, jumpBuffer: 0,
    airJumps: 0, hp: 5, maxHp: 5, invulnerable: 0,
    dash: false, dashTime: 0, dashCooldown: 0, hookCooldown: 0,
    hookTarget: null, hookTime: 0, veilTime: 0, veilCooldown: 0, climbing: false,
    attackTime: 0, attackHit: false, pulseTime: 0,
    orbitTimer: 0, mendCooldown: 0, moonfireCooldown: 0,
    abilities: {
      dash: false, double: false, pulse: false, wall: false, hook: false, veil: false,
      refrain: false, travel: false, orbit: false, moonfire: false, mend: false,
      windstep: false, deepHush: false, sight: false, heartsong: false,
    },
    checkpoint: 125, glow: 0,
  };
}

function resetWorld() {
  state = "playing";
  elapsed = 0;
  stage = 0;
  shownRegion = 0;
  collectedNotes = 0;
  boss = null;
  moonBolts = [];
  mobs = mobSeeds.map((seed, index) => ({ ...seed, y: GROUND, hp: 2, alive: true, phase: index * 1.7 }));
  particles = [];
  shockwaves = [];
  collectibles.forEach(item => { item.taken = false; });
  player = createPlayer();
  attackCooldown = 0;
  pulseCooldown = 0;
  ui.title.classList.add("hidden");
  ui.dialogue.classList.add("hidden");
  ui.map.classList.add("hidden");
  ui.pause.classList.add("hidden");
  ui.ending.classList.add("hidden");
  ui.overlay.classList.add("hidden");
  ui.hud.classList.remove("hidden");
  ui.questNote.classList.remove("hidden");
  updateQuest();
  updateHealth();
  updateAbilities();
  setBossMusic(false);
  showToast("THE SALT-MEADOW — NERAL'S OLD ROAD", 3);
}

function updateQuest() {
  const quests = [
    "Find the wardens. Bring the stolen songs home.",
    "Tide Step found. Climb into Glassroot Wood.",
    "Lumen Leap found. The drowned Archive waits.",
    "Hush Pulse found. Find the path into Thistledown Canopy.",
    "Wall Bloom found. Follow the falling stars.",
    "Moonhook found. The Mirror Fen has no true reflection.",
    "Lantern Veil found. Carry the lost letters to the Cathedral.",
    "Refrain found. The Lanternless Prince guards the road to the last half of the sea.",
    "Songline found. The Mourning Quarter is waiting beyond the coast.",
    "Ember Familiar found. Carry its light into Candlefen.",
    "Moonfire found. The Redglass Crag hides another old song.",
    "Hearth Mend found. Climb toward the Long Balcony.",
    "Windstep found. Cross the ash-dark orchard.",
    "Deep Hush found. Descend into the Listening Deeps.",
    "Far Sight found. The Clockless Reach bends around you.",
    "Heartsong found. The Dawn Furnace is almost quiet.",
    "The Quiet King waits. Let the last note be heard.",
  ];
  ui.quest.textContent = quests[Math.min(stage, quests.length - 1)];
}

function updateHealth() {
  ui.health.innerHTML = "";
  for (let i = 0; i < player.maxHp; i++) {
    const heart = document.createElement("span");
    heart.className = `heart${i >= player.hp ? " empty" : ""}`;
    heart.textContent = "♥";
    ui.health.appendChild(heart);
  }
}

function drawHookAnchors(region) {
  hookAnchors.forEach((anchor, index) => {
    if (anchor.x < camera.x - 35 || anchor.x > camera.x + W + 35) return;
    const pulse = 0.7 + Math.sin(performance.now() * 0.003 + index) * 0.18;
    ctx.save();
    ctx.translate(anchor.x, anchor.y);
    ctx.rotate(performance.now() * 0.0007);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = region.light;
    ctx.lineWidth = 2;
    ctx.shadowColor = region.light;
    ctx.shadowBlur = 17;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });
}

function updateAbilities() {
  const icons = [
    { id: "dash", icon: "↠", label: "Tide Step (K)" },
    { id: "double", icon: "↑", label: "Lumen Leap (Space in air)" },
    { id: "pulse", icon: "✧", label: "Hush Pulse (Q)" },
    { id: "wall", icon: "⌁", label: "Wall Bloom (hold Up at a wall)" },
    { id: "hook", icon: "⌖", label: "Moonhook (L)" },
    { id: "veil", icon: "◉", label: "Lantern Veil (R)" },
    { id: "refrain", icon: "♥", label: "Refrain (extra heart)" },
    { id: "travel", icon: "⌂", label: "Songline (M, fast travel)" },
    { id: "orbit", icon: "✦", label: "Ember Familiar (orbiting guardian)" },
    { id: "moonfire", icon: "☄", label: "Moonfire (C)" },
    { id: "mend", icon: "✚", label: "Hearth Mend (V)" },
    { id: "windstep", icon: "»", label: "Windstep (faster dash)" },
    { id: "deepHush", icon: "◎", label: "Deep Hush (stronger pulse)" },
    { id: "sight", icon: "⌕", label: "Far Sight (wider collection range)" },
    { id: "heartsong", icon: "♡", label: "Heartsong (extra heart)" },
  ];
  ui.abilities.innerHTML = "";
  icons.forEach(item => {
    const pip = document.createElement("span");
    pip.className = `ability-pip${player.abilities[item.id] ? "" : " locked"}`;
    pip.title = player.abilities[item.id] ? item.label : "A song yet to be found";
    pip.textContent = item.icon;
    ui.abilities.appendChild(pip);
  });
}

function updateMap() {
  const pct = clamp(player.x / WORLD_W * 100, 2, 98);
  ui.mapStrip.style.setProperty("--map-progress", `${pct}%`);
}

function showToast(message, duration = 3.2) {
  ui.toast.textContent = message;
  ui.toast.classList.remove("hidden");
  toastLife = duration;
}

function currentRegionIndex(x = player.x) {
  for (let i = 0; i < regions.length; i++) {
    if (x < regionBounds[i + 1]) return i;
  }
  return regions.length - 1;
}

function openMap() {
  if (state !== "playing") return;
  state = "map";
  ui.fullMap.innerHTML = "";
  regions.forEach((region, index) => {
    const section = document.createElement("div");
    const accessible = player.abilities.travel && stage > index;
    section.className = `map-region${player.x >= regionBounds[index] ? " visited" : ""}${index === currentRegionIndex() ? " current" : ""}${accessible ? " travelable" : ""}`;
    section.innerHTML = `<span>${region.name.replace("THE ", "")}</span><small>${stage > index ? "SONG RESTORED" : "UNCHARTED SONG"}${accessible ? " · TRAVEL" : ""}</small>`;
    if (accessible) {
      section.tabIndex = 0;
      section.setAttribute("role", "button");
      section.setAttribute("aria-label", `Travel to ${region.name}`);
      section.addEventListener("click", () => travelToRegion(index));
      section.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          travelToRegion(index);
        }
      });
    }
    ui.fullMap.appendChild(section);
  });
  ui.overlay.classList.remove("hidden");
  ui.map.classList.remove("hidden");
}

function travelToRegion(index) {
  if (state !== "map" || !player.abilities.travel || stage <= index) return;
  player.x = regionBounds[index] + 240;
  player.y = GROUND;
  player.vx = 0;
  player.vy = 0;
  player.grounded = true;
  player.dash = false;
  player.hookTarget = null;
  camera.x = clamp(player.x - W * 0.43, 0, WORLD_W - W);
  shownRegion = currentRegionIndex();
  ui.map.classList.add("hidden");
  ui.overlay.classList.add("hidden");
  state = "playing";
  showToast(`SONGLINE — ${regions[index].name}`, 2.5);
}

function closeMap() {
  if (state !== "map") return;
  ui.map.classList.add("hidden");
  ui.overlay.classList.add("hidden");
  state = "playing";
}

function openDialogue(npc) {
  if (state !== "playing") return;
  state = "dialogue";
  nearbyNpc = npc;
  dialogueLines = [...npc.lines];
  if (npc.name === "NERAL" && stage > 0) {
    dialogueLines = ["The notes are moving again. I can hear the sea trying to remember.", "Keep walking, little lantern. The moon's still listening."];
  }
  dialogueIndex = 0;
  ui.speaker.textContent = npc.name;
  ui.speakerMark.textContent = npc.mark;
  ui.dialogueText.textContent = dialogueLines[dialogueIndex];
  ui.overlay.classList.remove("hidden");
  ui.dialogue.classList.remove("hidden");
}

function advanceDialogue() {
  if (state !== "dialogue") return;
  dialogueIndex++;
  if (dialogueIndex < dialogueLines.length) {
    ui.dialogueText.textContent = dialogueLines[dialogueIndex];
  } else {
    ui.dialogue.classList.add("hidden");
    ui.overlay.classList.add("hidden");
    state = "playing";
    nearbyNpc = null;
  }
}

function pauseGame() {
  if (state === "playing") {
    state = "paused";
    ui.overlay.classList.remove("hidden");
    ui.pause.classList.remove("hidden");
  } else if (state === "paused") resumeGame();
}

function resumeGame() {
  ui.pause.classList.add("hidden");
  ui.overlay.classList.add("hidden");
  state = "playing";
  lastTime = performance.now();
}

function startMusic() {
  if (audio) {
    audio.resume();
    return;
  }
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audio = new AudioContext();
  audio.resume();
  setBossMusic(false);
}

function playTone(frequency, duration, volume, type = "sine", delay = 0) {
  if (!audio) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const start = audio.currentTime + delay;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), start + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function setBossMusic(active, regionIndex = currentRegionIndex()) {
  if (bossMusic === active && (active || musicRegion === regionIndex) && musicTimer) return;
  bossMusic = active;
  musicRegion = regionIndex;
  if (musicTimer) clearInterval(musicTimer);
  if (!audio || state === "title") return;
  songBeat = 0;
  const roots = [196, 174.61, 220, 246.94, 164.81, 185, 233.08, 261.63, 207.65, 155.56, 196, 220, 174.61, 207.65, 233.08, 261.63];
  const root = roots[regionIndex] || roots[0];
  const ambientPatterns = [
    [1, 1.5, 1.25, 1.68, 0.9, 1.34, 1.25, 1.5],
    [1, 1.2, 1.5, 1.25, 1.68, 1.2, 1.34, 1.5],
  ];
  const ambient = ambientPatterns[regionIndex % ambientPatterns.length].map(multiplier => root * multiplier);
  const battle = [root * 0.75, root * 0.75, root * 1.25, root * 0.89, root * 0.75, root * 1.5, root * 1.25, root * 0.84];
  const motif = active ? battle : ambient;
  const beatLength = active ? 360 : 1160;
  musicTimer = setInterval(() => {
    if (!audio || audio.state !== "running") return;
    const note = motif[songBeat % motif.length];
    if (active) {
      playTone(note / 2, 0.48, 0.055, "triangle");
      playTone(note, 0.22, 0.025, "sawtooth", 0.06);
      if (songBeat % 4 === 2) playTone(note * 1.5, 0.32, 0.035, "triangle", 0.08);
    } else {
      playTone(note / 2, 1.5, 0.034, "sine");
      playTone(note * 2, 1.1, 0.012, "triangle", 0.12);
      if (songBeat % 4 === 0) playTone(note * 3, 0.85, 0.012, "sine", 0.35);
    }
    songBeat++;
  }, beatLength);
}

function beginBoss(index) {
  if (boss || index !== stage) return;
  const data = bosses[index];
  boss = {
    ...data,
    index,
    y: GROUND,
    hp: index === bosses.length - 1 ? 22 : 8 + Math.floor(index * 0.65),
    maxHp: index === bosses.length - 1 ? 22 : 8 + Math.floor(index * 0.65),
    state: "approach",
    timer: 1.2,
    attack: 0,
    direction: -1,
    flash: 0,
    phase: 0,
    defeated: false,
  };
  ui.bossName.textContent = `${boss.name} · ${boss.title}`;
  ui.bossHealth.style.width = "100%";
  ui.bossHud.classList.remove("hidden");
  setBossMusic(true);
  showToast(`${boss.name} stirs beneath the road`, 2.8);
}

function defeatBoss() {
  const defeatedIndex = boss.index;
  const data = bosses[defeatedIndex];
  const defeatedX = boss.x;
  burst(defeatedX, GROUND - 68, data.hue, 70);
  boss = null;
  ui.bossHud.classList.add("hidden");
  setBossMusic(false);

  if (data.ability === "ending") {
    state = "ending";
    ui.overlay.classList.remove("hidden");
    ui.ending.classList.remove("hidden");
    return;
  }

  stage++;
  if (data.ability === "refrain" || data.ability === "heartsong") {
    player.abilities[data.ability] = true;
    player.maxHp++;
    player.hp++;
  } else {
    player.abilities[data.ability] = true;
  }
  player.checkpoint = Math.min(WORLD_W - 180, defeatedX + 400);
  player.x = player.checkpoint;
  player.y = GROUND;
  player.hp = player.maxHp;
  updateHealth();
  updateAbilities();
  updateQuest();
  playTone(523.25, 0.9, 0.05, "sine");
  playTone(659.25, 1.1, 0.04, "sine", 0.15);
  showToast(`${data.unlock} — A NEW WAY THROUGH THE WORLD`, 4);
}

function respawn() {
  player.x = player.checkpoint;
  player.y = GROUND;
  player.vx = 0;
  player.vy = 0;
  player.hp = player.maxHp;
  player.invulnerable = 2;
  if (boss) {
    boss.hp = boss.maxHp;
    boss.state = "approach";
    boss.timer = 1.1;
    ui.bossHealth.style.width = "100%";
  }
  updateHealth();
  showToast("The shore remembers you. The fight begins anew.", 3.2);
}

function performAttack() {
  if (attackCooldown > 0 || state !== "playing") return;
  attackCooldown = 0.38;
  player.attackTime = 0.22;
  player.attackHit = false;
  playTone(420, 0.12, 0.025, "triangle");
}

function useDash() {
  if (!player.abilities.dash || player.dashCooldown > 0 || state !== "playing") return;
  player.hookTarget = null;
  player.dash = true;
  player.dashTime = 0.18;
  player.dashCooldown = player.abilities.windstep ? 0.58 : 0.95;
  player.vx = player.facing * 760;
  player.vy = 0;
  player.invulnerable = Math.max(player.invulnerable, 0.22);
  player.hookTarget = null;
  for (let i = 0; i < 7; i++) {
    particles.push({ x: player.x, y: player.y - 23, vx: -player.facing * rand(70, 260), vy: rand(-70, 70), life: rand(0.18, 0.42), color: "#f3d695", r: rand(2, 5) });
  }
}

function useHook() {
  if (!player.abilities.hook || player.hookCooldown > 0 || state !== "playing") return;
  const anchor = hookAnchors
    .map(item => ({ ...item, distance: Math.hypot(item.x - player.x, item.y + 24 - player.y) }))
    .filter(item => item.distance < 540)
    .sort((a, b) => a.distance - b.distance)[0];
  if (!anchor) {
    showToast("No moon-anchor answers from here.", 1.7);
    return;
  }
  const dx = anchor.x - player.x;
  const dy = anchor.y + 24 - player.y;
  const angle = Math.atan2(dy, dx);
  player.facing = dx >= 0 ? 1 : -1;
  player.dash = true;
  player.dashTime = 0.36;
  player.hookTime = 0.36;
  player.hookTarget = anchor;
  player.hookCooldown = 1.1;
  player.vx = Math.cos(angle) * 820;
  player.vy = Math.sin(angle) * 820;
  player.invulnerable = Math.max(player.invulnerable, 0.16);
  playTone(261.63, 0.32, 0.045, "triangle");
}

function useVeil() {
  if (!player.abilities.veil || player.veilCooldown > 0 || state !== "playing") return;
  player.veilTime = 1.65;
  player.veilCooldown = 8;
  playTone(659.25, 0.32, 0.04, "sine");
  burst(player.x, player.y - 22, "#e0e9d8", 18);
}

function useMoonfire() {
  if (!player.abilities.moonfire || player.moonfireCooldown > 0 || state !== "playing") return;
  player.moonfireCooldown = 0.42;
  moonBolts.push({
    x: player.x + player.facing * 22,
    y: player.y - 27,
    vx: player.facing * 660,
    life: 1.2,
    hue: regions[currentRegionIndex()].light,
  });
  playTone(587.33, 0.16, 0.035, "triangle");
}

function useMend() {
  if (!player.abilities.mend || player.mendCooldown > 0 || player.hp >= player.maxHp || state !== "playing") return;
  player.mendCooldown = 14;
  player.hp++;
  updateHealth();
  burst(player.x, player.y - 24, "#f1d696", 20);
  playTone(659.25, 0.5, 0.04, "sine");
}

function usePulse() {
  if (!player.abilities.pulse || pulseCooldown > 0 || state !== "playing") return;
  pulseCooldown = 3.3;
  const radius = player.abilities.deepHush ? 760 : 520;
  const life = radius / 1000;
  player.pulseTime = life;
  shockwaves.push({ x: player.x, y: player.y - 25, radius: 5, maxRadius: radius, damage: player.abilities.deepHush ? 2 : 1, life, color: "#d8ecda", hit: false });
  playTone(110, 0.45, 0.07, "sine");
  playTone(329.63, 0.4, 0.045, "triangle", 0.05);
  mobs.forEach(mob => {
    if (mob.alive && Math.abs(mob.x - player.x) < radius * 0.8) {
      mob.hp -= player.abilities.deepHush ? 2 : 1;
      if (mob.hp <= 0) {
        mob.alive = false;
        burst(mob.x, GROUND - 25, mob.color, 14);
      }
    }
  });
}

function openNearbyInteraction() {
  const npc = npcs.find(person => Math.abs(person.x - player.x) < (player.abilities.sight ? 96 : 68));
  if (npc) {
    openDialogue(npc);
    return;
  }
  const lantern = collectibles.find(item => !item.taken && Math.abs(item.x - player.x) < (player.abilities.sight ? 92 : 58) && Math.abs(item.y - (player.y - 40)) < 110);
  if (lantern) collectNote(lantern);
}

function collectNote(item) {
  item.taken = true;
  collectedNotes++;
  showToast(item.note, 5);
  playTone(783.99, 0.3, 0.035, "sine");
  playTone(987.77, 0.8, 0.027, "sine", 0.18);
  burst(item.x, item.y, "#f1d696", 24);
}

function update(dt) {
  elapsed += dt;
  if (toastLife > 0) {
    toastLife -= dt;
    if (toastLife <= 0) ui.toast.classList.add("hidden");
  }

  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.attackTime = Math.max(0, player.attackTime - dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.hookCooldown = Math.max(0, player.hookCooldown - dt);
  player.veilTime = Math.max(0, player.veilTime - dt);
  player.veilCooldown = Math.max(0, player.veilCooldown - dt);
  player.mendCooldown = Math.max(0, player.mendCooldown - dt);
  player.moonfireCooldown = Math.max(0, player.moonfireCooldown - dt);
  player.orbitTimer = Math.max(0, player.orbitTimer - dt);
  attackCooldown = Math.max(0, attackCooldown - dt);
  pulseCooldown = Math.max(0, pulseCooldown - dt);
  if (player.pulseTime > 0) player.pulseTime -= dt;

  const move = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const speed = player.dash ? 760 : 265;
  if (!player.dash) {
    if (move) {
      player.vx += move * 2100 * dt;
      player.vx = clamp(player.vx, -speed, speed);
      player.facing = move;
    } else {
      player.vx *= Math.pow(0.0008, dt);
      if (Math.abs(player.vx) < 6) player.vx = 0;
    }
  }

  if (pressed.has("Space") || pressed.has("ArrowUp") || pressed.has("KeyW")) player.jumpBuffer = 0.14;
  player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
  player.coyote = player.grounded ? 0.12 : Math.max(0, player.coyote - dt);
  if (player.jumpBuffer > 0) {
    if (player.grounded || player.coyote > 0) {
      player.vy = -640;
      player.grounded = false;
      player.coyote = 0;
      player.jumpBuffer = 0;
      playTone(392, 0.12, 0.02, "sine");
    } else if (player.abilities.double && player.airJumps < 1) {
      player.vy = -590;
      player.airJumps++;
      player.jumpBuffer = 0;
      burst(player.x, player.y - 15, "#e5d7a4", 12);
      playTone(587.33, 0.2, 0.03, "triangle");
    }
  }

  if (!player.grounded && !player.dash) player.vy = Math.min(780, player.vy + 1720 * dt);
  const oldY = player.y;
  const oldX = player.x;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.dashTime -= dt;
  if (player.dash && player.dashTime <= 0) {
    player.dash = false;
    player.hookTime = 0;
    player.hookTarget = null;
    player.vx = player.facing * 120;
  }

  for (const wall of wallSurfaces) {
    if (!player.abilities.wall) continue;
    if (player.y < wall.top || player.y > wall.bottom) continue;
    if (oldX + 13 <= wall.x && player.x + 13 > wall.x) {
      player.x = wall.x - 13;
      player.vx = 0;
    } else if (oldX - 13 >= wall.x && player.x - 13 < wall.x) {
      player.x = wall.x + 13;
      player.vx = 0;
    }
  }

  let landed = false;
  for (const platform of platforms) {
    if (player.x + 10 < platform.x || player.x - 10 > platform.x + platform.w) continue;
    if (oldY <= platform.y && player.y >= platform.y && player.vy >= 0) {
      player.y = platform.y;
      player.vy = 0;
      landed = true;
    }
  }
  if (player.y >= GROUND) {
    player.y = GROUND;
    player.vy = 0;
    landed = true;
  }
  player.climbing = false;
  if (player.abilities.wall && (keys.KeyW || keys.ArrowUp)) {
    const surface = wallSurfaces.find(wall =>
      Math.abs(player.x - wall.x) <= 16 &&
      player.y > wall.top &&
      player.y <= wall.bottom
    );
    if (surface) {
      player.x = player.x < surface.x ? surface.x - 13 : surface.x + 13;
      player.y = Math.max(surface.top + 24, player.y - 245 * dt);
      player.vy = 0;
      player.airJumps = 0;
      player.climbing = true;
      landed = false;
    }
  }
  if (landed) {
    player.grounded = true;
    player.airJumps = 0;
  } else {
    player.grounded = false;
  }

  if (stage < bosses.length && !boss && player.x >= bosses[stage].x - 470) beginBoss(stage);
  if (boss) {
    const minX = boss.x - 455;
    const maxX = boss.x + 330;
    player.x = clamp(player.x, minX, maxX);
    if (player.x === minX && player.vx < 0 || player.x === maxX && player.vx > 0) player.vx = 0;
  } else {
    player.x = clamp(player.x, 18, WORLD_W - 18);
  }

  if (player.attackTime > 0 && !player.attackHit) {
    const hitPoint = player.x + player.facing * 47;
    if (boss && Math.abs(boss.x - hitPoint) < 86 && Math.abs(boss.y - player.y) < 105) {
      boss.hp--;
      boss.flash = 0.18;
      player.attackHit = true;
      burst(boss.x - player.facing * 25, GROUND - 82, boss.hue, 10);
      playTone(180, 0.12, 0.04, "triangle");
      ui.bossHealth.style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`;
      if (boss.hp <= 0) defeatBoss();
    }
    for (const mob of mobs) {
      if (mob.alive && Math.abs(mob.x - hitPoint) < 58 && Math.abs(mob.x - player.x) < 100) {
        mob.hp--;
        if (mob.hp <= 0) {
          mob.alive = false;
          burst(mob.x, GROUND - 28, mob.color, 18);
        }
        player.attackHit = true;
        break;
      }
    }
  }

  if (boss) updateBoss(dt);
  updateMobs(dt);
  updateMoonBolts(dt);
  updateOrbit();
  updateHazards(dt);
  updateParticles(dt);
  collectNearbyNotes();

  const regionIndex = currentRegionIndex();
  const region = regions[regionIndex];
  if (regionIndex !== shownRegion) {
    shownRegion = regionIndex;
    showToast(`${region.name} — ${region.subtitle}`, 3);
    if (!boss) setBossMusic(false, regionIndex);
  }
  ui.region.textContent = region.name;
  ui.regionSub.textContent = region.subtitle;
  ui.prompt.classList.toggle("hidden", !findNearbyObject());
  if (!ui.prompt.classList.contains("hidden")) ui.prompt.textContent = nearbyNpc ? "E  LISTEN" : "E  REMEMBER";
  ui.bossHud.classList.toggle("hidden", !boss);
  updateMap();

  camera.x = clamp(player.x - W * 0.43, 0, WORLD_W - W);
  camera.y = clamp(player.y - H * 0.67, 0, 530);
}

function updateBoss(dt) {
  boss.flash = Math.max(0, boss.flash - dt);
  boss.timer -= dt;
  if (boss.state === "approach") {
    const direction = player.x > boss.x ? 1 : -1;
    boss.direction = direction;
    boss.x += direction * (boss.index === 3 ? 62 : 46) * dt;
    if (Math.abs(player.x - boss.x) < 285) {
      boss.state = "tell";
      boss.timer = boss.index === bosses.length - 1 ? 0.58 : 0.78;
      boss.attack = boss.phase % (boss.index >= 8 ? 5 : boss.index >= 4 ? 4 : 3);
    }
  } else if (boss.state === "tell" && boss.timer <= 0) {
    boss.state = "strike";
    boss.timer = 0.48;
    boss.direction = player.x >= boss.x ? 1 : -1;
    if (boss.attack === 0) {
      boss.x += boss.direction * 190;
      if (Math.abs(player.x - boss.x) < 92 && Math.abs(player.y - GROUND) < 80) hurtPlayer(1);
    } else if (boss.attack === 1) {
      for (let i = -1; i <= 1; i++) {
        shockwaves.push({ x: boss.x + i * 58, y: GROUND - 14, vx: i === 0 ? boss.direction * 330 : i * 270, radius: 25, life: 2.1, color: boss.hue, damaging: true });
      }
    } else if (boss.attack === 2) {
      const direction = player.x > boss.x ? 1 : -1;
      boss.x += direction * 105;
      if (Math.abs(player.x - boss.x) < 125) hurtPlayer(1);
    } else if (boss.attack === 3) {
      for (const direction of [-1, 1]) {
        shockwaves.push({ x: boss.x, y: GROUND - 14, vx: direction * 390, radius: 34, life: 2.4, color: boss.hue, damaging: true });
      }
    } else {
      for (const direction of [-1, 1]) {
        shockwaves.push({ x: boss.x, y: GROUND - 14, vx: direction * 300, radius: 27, life: 2.2, color: boss.hue, damaging: true });
      }
      if (Math.abs(player.x - boss.x) < 360 && player.y < GROUND - 90) hurtPlayer(1);
    }
    boss.x = clamp(boss.x, bosses[boss.index].x - 205, bosses[boss.index].x + 205);
  } else if (boss.state === "strike" && boss.timer <= 0) {
    boss.state = "recover";
    boss.timer = 0.75;
    boss.phase++;
  } else if (boss.state === "recover" && boss.timer <= 0) {
    boss.state = "tell";
    boss.timer = boss.index === bosses.length - 1 ? 0.54 : 0.74;
    boss.attack = boss.phase % (boss.index >= 8 ? 5 : boss.index >= 4 ? 4 : 3);
  }
  if (boss.state === "tell" && boss.attack === 0 && Math.random() < dt * 0.8) {
    particles.push({ x: boss.x + rand(-35, 35), y: GROUND - 150, vx: 0, vy: 55, life: 0.65, color: boss.hue, r: 4 });
  }
}

function updateMobs(dt) {
  for (const mob of mobs) {
    if (!mob.alive || boss && Math.abs(mob.x - boss.x) < 600) continue;
    mob.phase += dt;
    if (mob.kind === "skitter") mob.x += Math.sin(mob.phase * 1.5) * 34 * dt;
    else mob.y = GROUND - 90 + Math.sin(mob.phase * 2) * 28;
    mob.x = clamp(mob.x, mob.min, mob.max);
    if (Math.abs(mob.x - player.x) < 26 && Math.abs(mob.y - (player.y - 22)) < 42) hurtPlayer(1);
  }
}

function updateMoonBolts(dt) {
  for (let i = moonBolts.length - 1; i >= 0; i--) {
    const bolt = moonBolts[i];
    bolt.x += bolt.vx * dt;
    bolt.life -= dt;
    let hit = false;
    if (boss && Math.abs(boss.x - bolt.x) < 52 && Math.abs(boss.y - bolt.y) < 105) {
      boss.hp = Math.max(0, boss.hp - 2);
      boss.flash = 0.2;
      ui.bossHealth.style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`;
      burst(bolt.x, bolt.y, bolt.hue, 12);
      if (boss.hp <= 0) defeatBoss();
      hit = true;
    } else {
      const mob = mobs.find(item => item.alive && Math.abs(item.x - bolt.x) < 35 && Math.abs(item.y - bolt.y) < 70);
      if (mob) {
        mob.hp -= 2;
        if (mob.hp <= 0) {
          mob.alive = false;
          burst(mob.x, mob.y - 20, mob.color, 18);
        }
        burst(bolt.x, bolt.y, bolt.hue, 8);
        hit = true;
      }
    }
    if (hit || bolt.life <= 0 || bolt.x < 0 || bolt.x > WORLD_W) moonBolts.splice(i, 1);
  }
}

function updateOrbit() {
  if (!player.abilities.orbit || player.orbitTimer > 0) return;
  player.orbitTimer = 1.35;
  const target = mobs.find(mob => mob.alive && Math.hypot(mob.x - player.x, mob.y - (player.y - 24)) < 112);
  if (target) {
    target.hp--;
    if (target.hp <= 0) {
      target.alive = false;
      burst(target.x, target.y - 20, target.color, 15);
    }
    return;
  }
  if (boss && Math.hypot(boss.x - player.x, boss.y - (player.y - 24)) < 150) {
    boss.hp = Math.max(0, boss.hp - 1);
    boss.flash = 0.16;
    ui.bossHealth.style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`;
    burst(boss.x, boss.y - 26, "#ffd88b", 7);
    if (boss.hp <= 0) defeatBoss();
  }
}

function updateHazards(dt) {
  for (const spike of spikes) {
    if (player.x + 10 > spike.x1 && player.x - 10 < spike.x2 && player.y > GROUND - 22) {
      hurtPlayer(1);
    }
  }

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const wave = shockwaves[i];
    if (wave.damaging) {
      wave.x += wave.vx * dt;
      wave.life -= dt;
      if (Math.abs(wave.x - player.x) < wave.radius + 13 && player.y > GROUND - 70) hurtPlayer(1);
      if (wave.life <= 0 || wave.x < camera.x - 100 || wave.x > camera.x + W + 100) shockwaves.splice(i, 1);
    } else {
      wave.radius += 1000 * dt;
      wave.life -= dt;
      if (!wave.hit && boss && Math.abs(wave.x - boss.x) < Math.min(wave.radius, wave.maxRadius || wave.radius) + 36) {
        wave.hit = true;
        boss.hp = Math.max(0, boss.hp - (wave.damage || 1));
        boss.flash = 0.2;
        ui.bossHealth.style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`;
        if (boss.hp <= 0) defeatBoss();
      }
      if (wave.life <= 0) shockwaves.splice(i, 1);
    }
  }
}

function hurtPlayer(amount) {
  if (player.invulnerable > 0 || player.veilTime > 0 || state !== "playing") return;
  player.hp -= amount;
  player.invulnerable = 0.88;
  player.vy = -300;
  player.vx = player.x < (boss ? boss.x : player.x + 1) ? -260 : 260;
  updateHealth();
  burst(player.x, player.y - 22, "#f3d5a2", 12);
  playTone(92, 0.19, 0.06, "sawtooth");
  if (player.hp <= 0) respawn();
}

function collectNearbyNotes() {
  for (const item of collectibles) {
    const range = player.abilities.sight ? 74 : 36;
    if (!item.taken && Math.hypot(item.x - player.x, item.y - (player.y - 25)) < range) collectNote(item);
  }
}

function findNearbyObject() {
  const interactionRange = player.abilities.sight ? 96 : 70;
  nearbyNpc = npcs.find(person => Math.abs(person.x - player.x) < interactionRange) || null;
  if (nearbyNpc) return nearbyNpc;
  return collectibles.find(item => !item.taken && Math.abs(item.x - player.x) < (player.abilities.sight ? 98 : 62) && Math.abs(item.y - (player.y - 30)) < 110) || null;
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.2, dt);
    p.vy += 100 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (const mote of motes) {
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
    if (mote.x < camera.x - 10) mote.x = camera.x + W + 10;
    if (mote.x > camera.x + W + 10) mote.x = camera.x - 10;
    if (mote.y < camera.y + 30 || mote.y > camera.y + H - 25) mote.vy *= -1;
  }
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(35, 190);
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: rand(0.25, 0.8), color, r: rand(2, 5) });
  }
}

for (let i = 0; i < 90; i++) {
  motes.push({ x: rand(0, W), y: rand(35, H - 40), vx: rand(-8, 8), vy: rand(-5, 5), size: rand(1, 3), phase: rand(0, 6) });
}

function draw() {
  const region = regions[currentRegionIndex(player ? player.x : 0)];
  ctx.clearRect(0, 0, W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, region.sky[0]);
  sky.addColorStop(0.58, region.sky[1]);
  sky.addColorStop(1, region.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  drawSky(region);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawFarland(region);
  drawArchitecture(region);
  drawGround(region);
  drawPlatforms(region);
  drawHookAnchors(region);
  drawCollectibles(region);
  drawNpcs(region);
  drawMobs();
  drawBoss();
  drawPlayer();
  drawEffects();
  ctx.restore();
  drawVignette();
}

function drawSky(region) {
  ctx.save();
  for (let i = 0; i < motes.length; i++) {
    const mote = motes[i];
    const alpha = 0.14 + (Math.sin(performance.now() * 0.0015 + mote.phase) + 1) * 0.12;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#fff2c4";
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  const regionIndex = currentRegionIndex();
  const moonX = 860 - camera.x * 0.05 + regionIndex * 58;
  const moonY = 155 - camera.y * 0.06;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = region.light;
  ctx.shadowColor = region.light;
  ctx.shadowBlur = 45;
  ctx.beginPath();
  ctx.arc(moonX, moonY, regionIndex === 3 ? 36 : 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarland(region) {
  const xStart = Math.floor(camera.x / 900) * 900 - 900;
  for (let i = 0; i < 6; i++) {
    const x = xStart + i * 900;
    const parallax = camera.x * 0.28;
    ctx.fillStyle = region.far;
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    ctx.moveTo(x + parallax, 630);
    ctx.bezierCurveTo(x + 170 + parallax, 370 + Math.sin(i * 5) * 40, x + 430 + parallax, 480, x + 900 + parallax, 620);
    ctx.lineTo(x + 900 + parallax, 720);
    ctx.lineTo(x + parallax, 720);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const parallax = camera.x * 0.52;
  ctx.fillStyle = region.near;
  for (let i = 0; i < 18; i++) {
    const x = Math.floor(camera.x / 520) * 520 + i * 520 - parallax;
    const height = 90 + ((i * 73) % 120);
    if (region === regions[1]) {
      ctx.beginPath();
      ctx.moveTo(x, 650);
      ctx.quadraticCurveTo(x + 18, 650 - height, x + 40, 650);
      ctx.lineTo(x + 85, 650);
      ctx.lineTo(x + 85, 720);
      ctx.lineTo(x, 720);
      ctx.fill();
      ctx.strokeStyle = region.light;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 40, 650 - height + 12);
      ctx.lineTo(x + 40, 650);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.beginPath();
      ctx.moveTo(x, 670);
      ctx.lineTo(x + 40, 650 - height);
      ctx.lineTo(x + 100, 670);
      ctx.lineTo(x + 150, 670);
      ctx.lineTo(x + 150, 720);
      ctx.lineTo(x, 720);
      ctx.fill();
    }
  }

  for (let i = 0; i < 9; i++) {
    const x = Math.floor(camera.x / 1100) * 1100 + i * 1100 + 500;
    const y = 480 + Math.sin(i * 13) * 35;
    ctx.globalAlpha = 0.17;
    ctx.strokeStyle = region.light;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 55, y - 80, x + 110, y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawArchitecture(region) {
  for (let i = 0; i < regions.length; i++) {
    const x = i * REGION_WIDTH + 1120;
    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.strokeStyle = region.light;
    ctx.fillStyle = region.near;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(x - 100, GROUND);
    ctx.lineTo(x - 70, 275);
    ctx.quadraticCurveTo(x, 180, x + 70, 275);
    ctx.lineTo(x + 100, GROUND);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, 330, 54, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }
  const regionIndex = currentRegionIndex();
  const landmark = regionIndex * REGION_WIDTH + REGION_WIDTH / 2;
  if (regionIndex === 2) {
    for (let i = 0; i < 6; i++) {
      const x = regionBounds[2] + 540 + i * 520;
      ctx.fillStyle = "rgba(201,226,217,0.12)";
      ctx.fillRect(x, 245 + (i % 3) * 70, 15, 170);
      ctx.fillStyle = "rgba(201,226,217,0.08)";
      ctx.fillRect(x - 24, 245 + (i % 3) * 70, 63, 8);
    }
  } else if (regionIndex === 3) {
    ctx.strokeStyle = "rgba(224,222,174,0.3)";
    ctx.lineWidth = 19;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(landmark + i * 80, GROUND);
      ctx.bezierCurveTo(landmark + i * 110, 465, landmark + i * 240, 350, landmark + i * 210, 250);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(226,213,154,0.28)";
    for (let i = 0; i < 11; i++) {
      ctx.beginPath();
      ctx.arc(landmark - 270 + i * 55, 247 + Math.sin(i) * 22, 7 + i % 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (regionIndex === 4) {
    ctx.fillStyle = "rgba(185,212,235,0.22)";
    for (let i = 0; i < 7; i++) {
      const x = landmark - 300 + i * 100;
      ctx.beginPath();
      ctx.moveTo(x, GROUND);
      ctx.lineTo(x + 25, 300 + (i % 3) * 44);
      ctx.lineTo(x + 55, GROUND);
      ctx.closePath();
      ctx.fill();
    }
  } else if (regionIndex === 5) {
    ctx.strokeStyle = "rgba(201,230,206,0.25)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(landmark - 200 + i * 130, 580, 40 + i * 7, 86, Math.PI * 0.1, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (regionIndex === 6) {
    for (let i = -2; i <= 2; i++) {
      const x = landmark + i * 110;
      ctx.fillStyle = "rgba(224,211,228,0.16)";
      ctx.fillRect(x - 14, 190, 28, GROUND - 190);
      ctx.strokeStyle = "rgba(238,220,192,0.3)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 70, 355);
      ctx.lineTo(x, 245);
      ctx.lineTo(x + 70, 355);
      ctx.stroke();
    }
  } else if (regionIndex === 7) {
    ctx.strokeStyle = "rgba(244,211,149,0.23)";
    ctx.lineWidth = 14;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(landmark - 180 + i * 180, 400, 90 + i * 15, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (regionIndex === 8) {
    ctx.fillStyle = "rgba(230,213,181,0.14)";
    for (let i = 0; i < 9; i++) {
      const x = landmark - 360 + i * 90;
      ctx.fillRect(x, 245 + (i % 3) * 28, 54, GROUND - 245);
      ctx.fillStyle = "rgba(245,219,159,0.3)";
      ctx.fillRect(x + 13, 270 + (i % 3) * 28, 5, 23);
      ctx.fillStyle = "rgba(230,213,181,0.14)";
    }
  } else if (regionIndex === 9) {
    ctx.strokeStyle = "rgba(223,205,142,0.3)";
    ctx.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      const x = landmark - 330 + i * 95;
      ctx.beginPath();
      ctx.moveTo(x, GROUND);
      ctx.quadraticCurveTo(x + 22, 380, x + Math.sin(i) * 20, 310 + (i % 3) * 35);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(163,202,162,0.22)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(landmark - 190 + i * 90, 585, 42, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (regionIndex === 10) {
    ctx.fillStyle = "rgba(221,135,118,0.18)";
    for (let i = 0; i < 8; i++) {
      const x = landmark - 390 + i * 105;
      ctx.beginPath();
      ctx.moveTo(x, GROUND);
      ctx.lineTo(x + 30, 245 + (i % 3) * 45);
      ctx.lineTo(x + 70, GROUND);
      ctx.closePath();
      ctx.fill();
    }
  } else if (regionIndex === 11) {
    ctx.strokeStyle = "rgba(233,238,218,0.26)";
    ctx.lineWidth = 10;
    for (let i = 0; i < 5; i++) {
      const x = landmark - 360 + i * 180;
      ctx.beginPath();
      ctx.moveTo(x - 70, GROUND);
      ctx.lineTo(x - 70, 355);
      ctx.quadraticCurveTo(x, 250 - (i % 2) * 45, x + 70, 355);
      ctx.lineTo(x + 70, GROUND);
      ctx.stroke();
    }
  } else if (regionIndex === 12) {
    ctx.strokeStyle = "rgba(213,183,153,0.32)";
    ctx.lineWidth = 12;
    for (let i = 0; i < 5; i++) {
      const x = landmark - 320 + i * 160;
      ctx.beginPath();
      ctx.moveTo(x, GROUND);
      ctx.lineTo(x + Math.sin(i) * 18, 350);
      ctx.lineTo(x - 45, 295 + (i % 2) * 35);
      ctx.moveTo(x + Math.sin(i) * 18, 350);
      ctx.lineTo(x + 54, 280 + (i % 3) * 25);
      ctx.stroke();
      ctx.fillStyle = "rgba(198,151,142,0.28)";
      ctx.beginPath();
      ctx.arc(x - 45, 295 + (i % 2) * 35, 18, 0, Math.PI * 2);
      ctx.arc(x + 54, 280 + (i % 3) * 25, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (regionIndex === 13) {
    ctx.strokeStyle = "rgba(178,224,225,0.28)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(landmark - 320 + i * 100, 370 + (i % 3) * 42, 28 + i % 4 * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(173,219,224,0.24)";
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc(landmark - 350 + i * 40, 565 - (i % 4) * 48, 3 + i % 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (regionIndex === 14) {
    ctx.strokeStyle = "rgba(229,212,176,0.3)";
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const x = landmark - 250 + i * 170;
      ctx.beginPath();
      ctx.arc(x, 410, 62, 0, Math.PI * 2);
      ctx.moveTo(x, 410);
      ctx.lineTo(x + Math.cos(i * 1.4) * 44, 410 + Math.sin(i * 1.4) * 44);
      ctx.moveTo(x, 410);
      ctx.lineTo(x + Math.sin(i + 1) * 28, 410 - Math.cos(i + 1) * 28);
      ctx.stroke();
    }
  } else if (regionIndex === 15) {
    ctx.fillStyle = "rgba(243,155,113,0.2)";
    for (let i = 0; i < 6; i++) {
      const x = landmark - 300 + i * 120;
      ctx.fillRect(x, 275 + (i % 2) * 45, 28, GROUND - 275);
      ctx.fillStyle = "rgba(246,205,136,0.22)";
      ctx.fillRect(x - 8, 265 + (i % 2) * 45, 44, 8);
      ctx.fillStyle = "rgba(243,155,113,0.2)";
    }
    ctx.strokeStyle = "rgba(255,215,145,0.3)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(landmark, 380, 160, Math.PI, 0);
    ctx.stroke();
  }
}

function drawGround(region) {
  const left = Math.max(0, Math.floor(camera.x / 480) * 480 - 480);
  const right = Math.min(WORLD_W, camera.x + W + 500);
  ctx.fillStyle = region.ground;
  ctx.fillRect(left, GROUND, right - left, WORLD_W);
  ctx.fillStyle = region.light;
  ctx.globalAlpha = 0.32;
  ctx.fillRect(left, GROUND, right - left, 3);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(6,19,27,0.24)";
  for (let x = left; x < right; x += 62) {
    const gap = Math.sin(x * 0.05) * 4;
    ctx.fillRect(x, GROUND + 28 + gap, 25 + (x % 3) * 5, 2);
    ctx.fillRect(x + 20, GROUND + 64, 18, 2);
  }
  for (const plant of scenery) {
    if (plant.x < camera.x - 40 || plant.x > camera.x + W + 40) continue;
    const y = GROUND;
    ctx.strokeStyle = region.flower;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = plant.kind === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(plant.x, y);
    ctx.quadraticCurveTo(plant.x + plant.lean * 13, y - plant.height * 0.5, plant.x + plant.lean * 9, y - plant.height);
    ctx.stroke();
    if (plant.kind === 0 || plant.kind === 2) {
      ctx.fillStyle = region.light;
      ctx.beginPath();
      ctx.arc(plant.x + plant.lean * 9, y - plant.height, 3 + plant.kind, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  spikes.forEach(spike => {
    if (spike.x2 < camera.x || spike.x1 > camera.x + W) return;
    ctx.fillStyle = "#394a4e";
    const count = Math.floor((spike.x2 - spike.x1) / 14);
    for (let i = 0; i <= count; i++) {
      const x = spike.x1 + i * 14;
      ctx.beginPath();
      ctx.moveTo(x, GROUND + 1);
      ctx.lineTo(x + 7, GROUND - 19);
      ctx.lineTo(x + 14, GROUND + 1);
      ctx.fill();
    }
  });
}

function drawPlatforms(region) {
  for (const platform of platforms) {
    if (platform.x + platform.w < camera.x - 30 || platform.x > camera.x + W + 30) continue;
    ctx.fillStyle = "#263f47";
    ctx.beginPath();
    ctx.roundRect(platform.x, platform.y, platform.w, platform.h, [4, 4, 0, 0]);
    ctx.fill();
    ctx.fillStyle = region.light;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(platform.x + 5, platform.y, platform.w - 10, 2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(7,18,26,0.35)";
    for (let x = platform.x + 18; x < platform.x + platform.w - 8; x += 31) {
      ctx.fillRect(x, platform.y + 9, 5, 2);
    }
    ctx.strokeStyle = "rgba(224,211,172,0.24)";
    ctx.beginPath();
    ctx.moveTo(platform.x + 18, platform.y + platform.h);
    ctx.lineTo(platform.x + 8, platform.y + platform.h + 12);
    ctx.moveTo(platform.x + platform.w - 24, platform.y + platform.h);
    ctx.lineTo(platform.x + platform.w - 15, platform.y + platform.h + 10);
    ctx.stroke();
  }
  wallSurfaces.forEach(wall => {
    if (wall.x < camera.x - 25 || wall.x > camera.x + W + 25) return;
    ctx.fillStyle = "rgba(12,28,34,0.72)";
    ctx.fillRect(wall.x - 8, wall.top, 16, wall.bottom - wall.top);
    ctx.fillStyle = region.light;
    ctx.globalAlpha = 0.62;
    ctx.fillRect(wall.x - 8, wall.top, 3, wall.bottom - wall.top);
    ctx.globalAlpha = 1;
    for (let y = wall.top + 18; y < wall.bottom - 8; y += 30) {
      ctx.fillStyle = region.flower;
      ctx.beginPath();
      ctx.arc(wall.x + (Math.sin(y) > 0 ? 8 : -8), y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawCollectibles(region) {
  collectibles.forEach((item, index) => {
    if (item.taken || item.x < camera.x - 50 || item.x > camera.x + W + 50) return;
    const bob = Math.sin(performance.now() * 0.002 + index) * 5;
    ctx.save();
    ctx.translate(item.x, item.y + bob);
    ctx.rotate(performance.now() * 0.0005 + index);
    ctx.fillStyle = region.light;
    ctx.shadowColor = region.light;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
}

function drawNpcs(region) {
  for (const npc of npcs) {
    if (npc.x < camera.x - 100 || npc.x > camera.x + W + 100) continue;
    const bob = Math.sin(performance.now() * 0.002 + npc.x) * 2;
    const y = GROUND - 31 + bob;
    ctx.save();
    ctx.translate(npc.x, y);
    ctx.fillStyle = "#293d42";
    ctx.beginPath();
    ctx.ellipse(0, 23, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = npc.name === "NERAL" ? "#d0b680" : region.flower;
    ctx.beginPath();
    ctx.moveTo(-14, 20);
    ctx.quadraticCurveTo(-15, -3, 0, -17);
    ctx.quadraticCurveTo(15, -3, 14, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#efe8d5";
    ctx.beginPath();
    ctx.ellipse(0, -6, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#30454a";
    ctx.beginPath();
    ctx.arc(-3, -6, 1.4, 0, Math.PI * 2);
    ctx.arc(3, -6, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e9d59f";
    ctx.shadowColor = "#e9d59f";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(npc.name === "PIP THE FERRYMAN" ? 14 : -14, 4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (Math.abs(npc.x - player.x) < 74) {
      ctx.textAlign = "center";
      ctx.font = "10px Georgia";
      ctx.fillStyle = "#f3e8c9";
      ctx.fillText(npc.name, npc.x, y - 31);
    }
  }
}

function drawMobs() {
  for (const mob of mobs) {
    if (!mob.alive || mob.x < camera.x - 60 || mob.x > camera.x + W + 60) continue;
    const bob = mob.kind === "wisp" ? Math.sin(mob.phase * 2) * 5 : 0;
    ctx.save();
    ctx.translate(mob.x, mob.y - 22 + bob);
    ctx.fillStyle = mob.color;
    ctx.shadowColor = mob.color;
    ctx.shadowBlur = 17;
    if (mob.kind === "wisp") {
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 16, Math.sin(mob.phase) * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#344650";
      ctx.fillRect(-4, -2, 2, 3);
      ctx.fillRect(3, -2, 2, 3);
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 1, 17, 10, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-15, 1, 30, 8);
      ctx.fillStyle = "#384a4d";
      ctx.fillRect(-10, 6, 2, 8);
      ctx.fillRect(8, 6, 2, 8);
    }
    ctx.restore();
  }
}

function drawBoss() {
  if (!boss) return;
  const bob = Math.sin(performance.now() * 0.003) * (boss.shape === "moth" ? 11 : 4);
  const y = GROUND - 71 + bob;
  const size = boss.index === 3 || boss.index === bosses.length - 1 ? 1.4 : 1;
  ctx.save();
  ctx.translate(boss.x, y);
  ctx.scale(size, size);
  ctx.globalAlpha = boss.flash > 0 ? 0.5 + boss.flash : 1;
  ctx.fillStyle = boss.hue;
  ctx.shadowColor = boss.hue;
  ctx.shadowBlur = boss.state === "tell" ? 34 : 18;

  if (boss.shape === "shell") {
    ctx.beginPath();
    ctx.ellipse(0, 3, 59, 52, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(59, 26);
    ctx.quadraticCurveTo(0, 46, -59, 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#443f3d";
    ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(0, -47);
      ctx.lineTo(i * 21, 33);
      ctx.stroke();
    }
    ctx.fillStyle = "#f1e7d2";
    ctx.beginPath();
    ctx.ellipse(0, 19, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (boss.shape === "moth") {
    ctx.beginPath();
    ctx.ellipse(-46, -5, 40, 56, -0.5, 0, Math.PI * 2);
    ctx.ellipse(46, -5, 40, 56, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e9e1d5";
    ctx.beginPath();
    ctx.ellipse(0, 4, 20, 47, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = boss.hue;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, -38);
    ctx.quadraticCurveTo(-45, -86, -50, -67);
    ctx.moveTo(8, -38);
    ctx.quadraticCurveTo(45, -86, 50, -67);
    ctx.stroke();
  } else if (boss.shape === "bell") {
    ctx.beginPath();
    ctx.moveTo(-48, -39);
    ctx.quadraticCurveTo(-38, -57, 0, -50);
    ctx.quadraticCurveTo(38, -57, 48, -39);
    ctx.lineTo(57, 32);
    ctx.quadraticCurveTo(0, 55, -57, 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#293e4b";
    ctx.beginPath();
    ctx.ellipse(0, 15, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4e3bf";
    ctx.beginPath();
    ctx.arc(-21, -17, 4, 0, Math.PI * 2);
    ctx.arc(21, -17, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (boss.shape === "roots") {
    ctx.beginPath();
    ctx.ellipse(0, 3, 43, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#455844";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-26, -38); ctx.quadraticCurveTo(-75, -87, -83, -45);
    ctx.moveTo(-12, -48); ctx.quadraticCurveTo(-32, -105, -54, -91);
    ctx.moveTo(20, -45); ctx.quadraticCurveTo(51, -105, 72, -76);
    ctx.moveTo(34, -28); ctx.quadraticCurveTo(93, -76, 96, -29);
    ctx.stroke();
    ctx.fillStyle = "#f4e3bf";
    ctx.beginPath();
    ctx.arc(-15, -12, 5, 0, Math.PI * 2);
    ctx.arc(15, -12, 5, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? "#d3d991" : boss.hue;
      ctx.beginPath();
      ctx.ellipse(-46 + i * 15, 25 + Math.sin(i) * 5, 6, 11, i * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (boss.shape === "whale") {
    ctx.beginPath();
    ctx.moveTo(-72, 0);
    ctx.bezierCurveTo(-42, -55, 37, -61, 76, -7);
    ctx.bezierCurveTo(52, 48, -15, 58, -72, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-62, -3);
    ctx.lineTo(-101, -32);
    ctx.lineTo(-88, 2);
    ctx.lineTo(-101, 34);
    ctx.lineTo(-59, 14);
    ctx.fill();
    ctx.strokeStyle = "#e3e3d3";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(32, -29); ctx.quadraticCurveTo(64, -62, 85, -44);
    ctx.moveTo(37, -22); ctx.quadraticCurveTo(79, -46, 99, -25);
    ctx.stroke();
    ctx.fillStyle = "#f4efd9";
    ctx.beginPath();
    ctx.arc(45, -5, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (boss.shape === "chart") {
    ctx.fillRect(-45, -45, 90, 86);
    ctx.fillStyle = "#e6dac8";
    ctx.fillRect(-31, -30, 62, 48);
    ctx.strokeStyle = "#9c7d9d";
    ctx.lineWidth = 2;
    for (let i = -22; i <= 22; i += 11) {
      ctx.beginPath();
      ctx.moveTo(i, -28); ctx.lineTo(i, 17);
      ctx.moveTo(-29, i - 4); ctx.lineTo(29, i - 4);
      ctx.stroke();
    }
    ctx.fillStyle = "#f4e3bf";
    ctx.beginPath();
    ctx.arc(-15, 27, 4, 0, Math.PI * 2);
    ctx.arc(15, 27, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = boss.hue;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -53, 17 + Math.sin(performance.now() * 0.01) * 3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (boss.shape === "matron") {
    ctx.beginPath();
    ctx.ellipse(0, -4, 43, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = boss.hue;
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const yOffset = -20 + Math.floor(i / 2) * 35;
      ctx.beginPath();
      ctx.moveTo(side * 28, yOffset);
      ctx.quadraticCurveTo(side * 65, yOffset - 10, side * (76 + i * 6), yOffset + 25);
      ctx.lineTo(side * (82 + i * 6), yOffset + 42);
      ctx.stroke();
    }
    ctx.fillStyle = "#f4e3bf";
    ctx.beginPath();
    ctx.arc(-14, -17, 4, 0, Math.PI * 2);
    ctx.arc(14, -17, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f2ddd0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, 8); ctx.quadraticCurveTo(0, 18, 18, 8);
    ctx.stroke();
  } else if (boss.shape === "prince") {
    ctx.fillStyle = "#493f44";
    ctx.beginPath();
    ctx.moveTo(-44, 37);
    ctx.lineTo(-34, -26);
    ctx.lineTo(-22, -45);
    ctx.lineTo(22, -45);
    ctx.lineTo(38, -20);
    ctx.lineTo(48, 37);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f0e5cf";
    ctx.beginPath();
    ctx.arc(0, -31, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = boss.hue;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-17, -48); ctx.lineTo(-7, -67); ctx.lineTo(2, -49);
    ctx.lineTo(13, -71); ctx.lineTo(22, -46);
    ctx.stroke();
    ctx.fillStyle = "#fff0bd";
    ctx.beginPath();
    ctx.arc(0, 4, 9 + Math.sin(performance.now() * 0.008) * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (boss.shape === "crab") {
    ctx.beginPath();
    ctx.ellipse(0, 6, 50, 37, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(50, 21);
    ctx.quadraticCurveTo(0, 56, -50, 21);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = boss.hue;
    ctx.lineWidth = 7;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(side * 28, 16 + i * 5);
        ctx.lineTo(side * (63 + i * 8), 27 + i * 14);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(side * 38, -9);
      ctx.lineTo(side * 71, -38);
      ctx.lineTo(side * 86, -26);
      ctx.lineTo(side * 78, -8);
      ctx.stroke();
    }
    ctx.fillStyle = "#f4e3bf";
    ctx.beginPath();
    ctx.arc(-17, -16, 5, 0, Math.PI * 2);
    ctx.arc(17, -16, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (boss.shape === "wraith") {
    ctx.beginPath();
    ctx.moveTo(-36, 36);
    ctx.bezierCurveTo(-68, -5, -46, -47, -20, -43);
    ctx.bezierCurveTo(-20, -90, 43, -76, 36, -30);
    ctx.bezierCurveTo(68, 0, 47, 34, 24, 42);
    ctx.lineTo(10, 25); ctx.lineTo(-5, 44); ctx.lineTo(-19, 25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#edf2e8";
    ctx.beginPath();
    ctx.arc(-13, -16, 5, 0, Math.PI * 2);
    ctx.arc(13, -16, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#eff8f1";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 6, 13, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (boss.shape === "clock") {
    ctx.beginPath();
    ctx.arc(0, 0, 47, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#604d3b";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = "#f2dfb6";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-5, -30);
    ctx.moveTo(0, 0); ctx.lineTo(25, 12);
    ctx.stroke();
    ctx.fillStyle = "#493c40";
    ctx.beginPath();
    ctx.arc(-16, -9, 4, 0, Math.PI * 2);
    ctx.arc(16, -9, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (boss.shape === "bird") {
    ctx.beginPath();
    ctx.ellipse(0, 4, 27, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 13, -3);
      ctx.quadraticCurveTo(side * 67, -82, side * 99, -39);
      ctx.quadraticCurveTo(side * 72, 10, side * 15, 23);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#f1dfca";
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(side * (33 + i * 13), -21 + i * 10);
        ctx.lineTo(side * (71 + i * 8), -42 + i * 13);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#f4e3bf";
    ctx.beginPath();
    ctx.arc(-9, -17, 4, 0, Math.PI * 2);
    ctx.arc(9, -17, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#edc785";
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(18, 1); ctx.lineTo(0, 6); ctx.closePath();
    ctx.fill();
  } else if (boss.shape === "mirror") {
    ctx.beginPath();
    ctx.roundRect(-42, -58, 84, 112, 32);
    ctx.fill();
    ctx.strokeStyle = "#e7f2e7";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "rgba(228,245,236,0.42)";
    ctx.beginPath();
    ctx.ellipse(0, -3, 26, 42, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#39464d";
    ctx.beginPath();
    ctx.arc(-10, -14, 4, 0, Math.PI * 2);
    ctx.arc(10, -14, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (boss.shape === "serpent") {
    for (let i = 6; i >= 0; i--) {
      const x = -i * 23 + Math.sin(performance.now() * 0.003 + i) * 7;
      const yOffset = Math.sin(i * 0.8) * 12;
      ctx.beginPath();
      ctx.ellipse(x, yOffset, 28 - i * 1.5, 19 - i, i * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#f4e3bf";
    ctx.beginPath();
    ctx.arc(6, -8, 4, 0, Math.PI * 2);
    ctx.arc(28, -8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#eaf1df";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, 8); ctx.lineTo(28, 6);
    ctx.stroke();
  } else if (boss.shape === "tree") {
    ctx.fillStyle = "#704c47";
    ctx.beginPath();
    ctx.moveTo(-24, 46); ctx.lineTo(-13, -28); ctx.lineTo(14, -28); ctx.lineTo(28, 46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#80554a";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-8, -8); ctx.lineTo(-60, -48);
    ctx.moveTo(7, -18); ctx.lineTo(59, -61);
    ctx.moveTo(0, -30); ctx.lineTo(0, -78);
    ctx.stroke();
    ctx.fillStyle = boss.hue;
    for (const [x, y, r] of [[-60, -52, 23], [-2, -82, 27], [60, -64, 24], [-34, -26, 24], [35, -30, 25]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff0c1";
    ctx.beginPath();
    ctx.arc(-10, -14, 4, 0, Math.PI * 2);
    ctx.arc(10, -14, 4, 0, Math.PI * 2);
    ctx.fill();

  } else {
    ctx.beginPath();
    ctx.moveTo(-54, 35);
    ctx.lineTo(-43, -30);
    ctx.lineTo(-22, -48);
    ctx.lineTo(-11, -84);
    ctx.lineTo(0, -56);
    ctx.lineTo(17, -97);
    ctx.lineTo(28, -52);
    ctx.lineTo(50, -40);
    ctx.lineTo(57, 35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f3e6c6";
    ctx.beginPath();
    ctx.arc(-20, -8, 5, 0, Math.PI * 2);
    ctx.arc(20, -8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#dac38f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-62, 18); ctx.lineTo(-91, 43);
    ctx.moveTo(62, 18); ctx.lineTo(91, 43);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = "rgba(11,24,31,0.5)";
  ctx.fillRect(boss.x - 65, y - 78, 130, 3);
  ctx.fillStyle = boss.state === "tell" ? "#f5e3a9" : boss.hue;
  ctx.fillRect(boss.x - 65, y - 78, 130 * (boss.hp / boss.maxHp), 3);
  if (boss.state === "tell") {
    ctx.globalAlpha = 0.65 + Math.sin(performance.now() * 0.02) * 0.3;
    ctx.strokeStyle = boss.hue;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(boss.x, y, 76 + Math.sin(performance.now() * 0.01) * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawPlayer() {
  if (!player) return;
  if (player.hookTarget) {
    ctx.save();
    ctx.strokeStyle = "#f1d89b";
    ctx.globalAlpha = 0.84;
    ctx.lineWidth = 2;
    ctx.shadowColor = "#fff0bc";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - 24);
    ctx.lineTo(player.hookTarget.x, player.hookTarget.y);
    ctx.stroke();
    ctx.restore();
  }
  const y = player.y - 24 + Math.sin(performance.now() * 0.008) * (player.grounded ? 1 : 0);
  ctx.save();
  ctx.translate(player.x, y);
  ctx.scale(player.facing, 1);
  if (player.invulnerable > 0 && Math.floor(player.invulnerable * 16) % 2) ctx.globalAlpha = 0.45;
  ctx.fillStyle = "#182d39";
  ctx.beginPath();
  ctx.moveTo(-11, -1);
  ctx.quadraticCurveTo(0, -13, 11, -1);
  ctx.lineTo(17, 23);
  ctx.quadraticCurveTo(0, 32, -16, 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e4d7b6";
  ctx.beginPath();
  ctx.ellipse(0, -6, 10, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#253c43";
  ctx.beginPath();
  ctx.arc(-3, -7, 1.5, 0, Math.PI * 2);
  ctx.arc(3, -7, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e8d39b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, 1); ctx.quadraticCurveTo(0, 6, 7, 1);
  ctx.stroke();
  ctx.fillStyle = "#f1d08a";
  ctx.shadowColor = "#ffe4a0";
  ctx.shadowBlur = 23 + Math.sin(performance.now() * 0.006) * 4;
  ctx.beginPath();
  ctx.moveTo(-14, 5);
  ctx.lineTo(-23, 11);
  ctx.lineTo(-14, 19);
  ctx.lineTo(-6, 12);
  ctx.closePath();
  ctx.fill();

  if (player.veilTime > 0) {
    ctx.globalAlpha = 0.45 + Math.sin(performance.now() * 0.018) * 0.12;
    ctx.strokeStyle = "#e1ecdc";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#e1ecdc";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (player.climbing) {
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = "#d3d991";
    ctx.beginPath();
    ctx.ellipse(-16, -10, 4, 9, -0.5, 0, Math.PI * 2);
    ctx.ellipse(15, 5, 4, 9, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (player.attackTime > 0) {
    ctx.strokeStyle = "#f6e8bd";
    ctx.lineWidth = 4;
    ctx.globalAlpha = Math.min(1, player.attackTime * 5);
    ctx.shadowColor = "#fff0bc";
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(22, 0, 50, -0.9, 0.8);
    ctx.stroke();
  }
  if (player.pulseTime > 0) {
    const pulseRadius = (player.abilities.deepHush ? 760 : 520) - player.pulseTime * 1000;
    ctx.strokeStyle = "#d8ecda";
    ctx.lineWidth = 2;
    ctx.globalAlpha = player.pulseTime * 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, pulseRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (player.abilities.orbit) {
    const angle = performance.now() * 0.003;
    ctx.fillStyle = "#ffd98e";
    ctx.shadowColor = "#ffe4a0";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 37, Math.sin(angle) * 19, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEffects() {
  moonBolts.forEach(bolt => {
    ctx.globalAlpha = clamp(bolt.life * 2, 0, 1);
    ctx.fillStyle = bolt.hue;
    ctx.shadowColor = bolt.hue;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.ellipse(bolt.x, bolt.y, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  shockwaves.forEach(wave => {
    ctx.globalAlpha = Math.max(0, wave.life);
    ctx.strokeStyle = wave.color;
    ctx.lineWidth = wave.damaging ? 4 : 3;
    ctx.shadowColor = wave.color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(wave.x, wave.y, wave.radius, wave.damaging ? 10 : wave.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
  particles.forEach(p => {
    ctx.globalAlpha = clamp(p.life * 2, 0, 1);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawVignette() {
  const gradient = ctx.createRadialGradient(W / 2, H * 0.44, H * 0.2, W / 2, H * 0.52, H * 0.85);
  gradient.addColorStop(0, "rgba(7,15,23,0)");
  gradient.addColorStop(1, "rgba(6,14,22,0.34)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  const light = ctx.createRadialGradient(W * 0.5, H * 0.68, 0, W * 0.5, H * 0.68, 350);
  light.addColorStop(0, "rgba(244,215,155,0.06)");
  light.addColorStop(1, "rgba(244,215,155,0)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, W, H);
}

function loop(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000 || 0);
  lastTime = now;
  if (state === "playing") update(dt);
  draw();
  pressed.clear();
  requestAnimationFrame(loop);
}

function handleKeyDown(event) {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
  if (!keys[event.code]) pressed.add(event.code);
  keys[event.code] = true;

  if (state === "title" && (event.code === "Enter" || event.code === "Space")) startGame();
  else if (state === "dialogue" && (event.code === "KeyE" || event.code === "Space" || event.code === "Enter")) advanceDialogue();
  else if (state === "map" && event.code === "KeyM") closeMap();
  else if (state === "paused" && event.code === "Escape") resumeGame();
  else if (state === "playing") {
    if (event.code === "Escape") pauseGame();
    else if (event.code === "KeyM") openMap();
    else if (event.code === "KeyE") openNearbyInteraction();
    else if (event.code === "KeyJ" || event.code === "KeyZ" || event.code === "KeyX") performAttack();
    else if (event.code === "KeyK" || event.code === "ShiftLeft" || event.code === "ShiftRight") useDash();
    else if (event.code === "KeyQ") usePulse();
    else if (event.code === "KeyL") useHook();
    else if (event.code === "KeyR") useVeil();
    else if (event.code === "KeyC") useMoonfire();
    else if (event.code === "KeyV") useMend();
  }
}

function startGame() {
  startMusic();
  resetWorld();
}

window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", event => { keys[event.code] = false; });
canvas.addEventListener("mousemove", event => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) * W / rect.width;
  mouse.y = (event.clientY - rect.top) * H / rect.height;
});
canvas.addEventListener("mousedown", event => {
  if (event.button === 0) {
    mouse.down = true;
    if (state === "playing") performAttack();
  }
});
window.addEventListener("mouseup", () => { mouse.down = false; });

document.getElementById("start-button").addEventListener("click", startGame);
document.getElementById("map-button").addEventListener("click", openMap);
document.getElementById("close-map").addEventListener("click", closeMap);
document.getElementById("resume-button").addEventListener("click", resumeGame);
document.getElementById("again-button").addEventListener("click", () => {
  ui.ending.classList.add("hidden");
  startGame();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "playing") pauseGame();
});

player = createPlayer();
requestAnimationFrame(loop);
