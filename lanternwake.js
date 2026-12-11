"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;
const WORLD_W = 9600;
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
  { name: "THE MOON-MILL", subtitle: "THE ENGINE THAT STOLE THE NIGHT", sky: ["#3c344d", "#8b6975", "#d0a783"], far: "#57475e", near: "#40354f", ground: "#282a3e", light: "#f1d290", flower: "#f0a77e" },
];

const regionBounds = [0, 2400, 4800, 7200, WORLD_W];
const bosses = [
  { x: 2080, name: "THE SAND-SWORN", title: "Keeper of the First Note", hue: "#d4a47b", shape: "shell", unlock: "TIDE STEP", ability: "dash" },
  { x: 4480, name: "THE VELVET GALE", title: "The Wind That Would Not Leave", hue: "#c5a8d7", shape: "moth", unlock: "LUMEN LEAP", ability: "double" },
  { x: 6880, name: "THE BELL-EATER", title: "A Choir With No Voices", hue: "#8fc6c9", shape: "bell", unlock: "HUSH PULSE", ability: "pulse" },
  { x: 9280, name: "THE QUIET KING", title: "Last Light of the Moon-Mill", hue: "#e9c77f", shape: "crown", unlock: "THE LAST NOTE", ability: "ending" },
];

const platforms = [];
const spikes = [];
const scenery = [];
const collectibles = [
  { x: 1010, y: 440, taken: false, note: "The first note: a tide counting time against the stones." },
  { x: 3270, y: 388, taken: false, note: "The second note: leaves remembering a wind that is gone." },
  { x: 5660, y: 388, taken: false, note: "The third note: a lullaby, kept dry beneath the sea." },
  { x: 8040, y: 425, taken: false, note: "The last note: the moon speaking to the water." },
];

[
  [[280, 520, 160], [535, 458, 130], [840, 492, 170], [1170, 415, 150], [1490, 505, 170], [1780, 432, 150]],
  [[250, 520, 170], [555, 455, 145], [880, 398, 145], [1160, 482, 180], [1505, 420, 160], [1785, 510, 170]],
  [[260, 500, 160], [570, 420, 160], [900, 478, 180], [1210, 398, 170], [1510, 478, 150], [1780, 420, 170]],
  [[240, 512, 165], [535, 440, 150], [850, 375, 155], [1170, 475, 170], [1500, 410, 170], [1800, 495, 165]],
].forEach((list, regionIndex) => {
  const offset = regionIndex * 2400;
  list.forEach(([x, y, w]) => platforms.push({ x: x + offset, y, w, h: 22 }));
});

[
  [690, 760], [1390, 1450], [1725, 1770],
  [2640, 2700], [3470, 3540], [4050, 4110],
  [5070, 5140], [5900, 5960], [6500, 6560],
  [7480, 7540], [8320, 8370], [8860, 8920],
].forEach(([x1, x2]) => spikes.push({ x1, x2 }));

for (let x = 130; x < WORLD_W; x += 95) {
  const seed = Math.sin(x * 12.9898) * 43758.5453;
  const fraction = seed - Math.floor(seed);
  scenery.push({ x, height: 13 + fraction * 38, lean: fraction > 0.5 ? 1 : -1, kind: Math.floor(fraction * 4) });
}

const npcs = [
  { x: 340, name: "NERAL", mark: "◉", lines: [
    "Morrow? The last harbor-lantern. I wondered if your little flame had gone out.",
    "I'm Neral. I keep the old road's stories, though the road itself has gone quiet.",
    "The wardens took the moon's four notes. They don't remember why. Follow them east.",
  ] },
  { x: 1110, name: "PIP THE FERRYMAN", mark: "⌁", lines: [
    "No boats today. The sea won't rise, and the moon won't answer.",
    "I ferried the King's daughter, Lilt, on her last night. The bell called her home. If you hear it, tell it Pip is still waiting.",
  ] },
  { x: 2740, name: "MOSS", mark: "❋", lines: [
    "The trees sing through their roots. Lately, every song ends at the same missing note.",
    "I planted a whole grove for the moon once. Only this stubborn sprout came back.",
    "The King stopped the tide after Lilt was gone. He thought still water could keep a memory safe.",
    "Take the high path, Morrow. The wind has forgotten how to lift you.",
  ] },
  { x: 5180, name: "SISTER INK", mark: "✧", lines: [
    "Welcome to the Archive. Please return any memories you borrow.",
    "There used to be a bedtime song here. I keep the words; perhaps you can find its voice.",
    "A memory held too tightly becomes a locked room. The King has been alone in his for years.",
  ] },
  { x: 7540, name: "OLD TICK", mark: "◷", lines: [
    "I have wound this mill every night for one hundred years.",
    "No moon. No tide. No reason to turn. Still, the gears ask me to try.",
    "If you reach the top, ask the King what he was afraid to hear.",
  ] },
];

const mobSeeds = [];
for (let region = 0; region < 4; region++) {
  const base = region * 2400;
  mobSeeds.push(
    { x: base + 720, min: base + 620, max: base + 860, color: regions[region].flower, kind: "skitter" },
    { x: base + 1480, min: base + 1390, max: base + 1650, color: regions[region].light, kind: "wisp" },
  );
}

let state = "title";
let lastTime = 0;
let elapsed = 0;
let camera = { x: 0, y: 0 };
let player;
let mobs = [];
let particles = [];
let motes = [];
let shockwaves = [];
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

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const rand = (min, max) => Math.random() * (max - min) + min;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function createPlayer() {
  return {
    x: 125, y: GROUND, vx: 0, vy: 0, w: 26, h: 47,
    facing: 1, grounded: true, coyote: 0, jumpBuffer: 0,
    airJumps: 0, hp: 5, maxHp: 5, invulnerable: 0,
    dash: false, dashTime: 0, dashCooldown: 0,
    attackTime: 0, attackHit: false, pulseTime: 0,
    abilities: { dash: false, double: false, pulse: false },
    checkpoint: 125, glow: 0,
  };
}

function resetWorld() {
  state = "playing";
  elapsed = 0;
  stage = 0;
  collectedNotes = 0;
  boss = null;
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
    "Hush Pulse found. Follow the gears to the Moon-Mill.",
    "Face the Quiet King. Let the last note be heard.",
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

function updateAbilities() {
  const icons = [
    { id: "dash", icon: "↠", label: "Tide Step (K)" },
    { id: "double", icon: "↑", label: "Lumen Leap (Space in air)" },
    { id: "pulse", icon: "✧", label: "Hush Pulse (Q)" },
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
  for (let i = 0; i < 4; i++) {
    if (x < regionBounds[i + 1]) return i;
  }
  return 3;
}

function openMap() {
  if (state !== "playing") return;
  state = "map";
  ui.fullMap.innerHTML = "";
  regions.forEach((region, index) => {
    const section = document.createElement("div");
    section.className = `map-region${player.x >= regionBounds[index] ? " visited" : ""}`;
    section.innerHTML = `${region.name.replace("THE ", "")}<small>${stage > index ? "SONG RESTORED" : "UNCHARTED SONG"}</small>`;
    ui.fullMap.appendChild(section);
  });
  ui.overlay.classList.remove("hidden");
  ui.map.classList.remove("hidden");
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

function setBossMusic(active) {
  if (bossMusic === active && musicTimer) return;
  bossMusic = active;
  if (musicTimer) clearInterval(musicTimer);
  if (!audio || state === "title") return;
  songBeat = 0;
  const ambient = [196, 293.66, 220, 329.63, 174.61, 261.63, 220, 293.66];
  const battle = [146.83, 146.83, 220, 174.61, 146.83, 261.63, 220, 164.81];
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
    hp: index === 3 ? 11 : 8,
    maxHp: index === 3 ? 11 : 8,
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
  player.abilities[data.ability] = true;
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
  player.dash = true;
  player.dashTime = 0.18;
  player.dashCooldown = 0.95;
  player.vx = player.facing * 760;
  player.vy = 0;
  player.invulnerable = Math.max(player.invulnerable, 0.22);
  for (let i = 0; i < 7; i++) {
    particles.push({ x: player.x, y: player.y - 23, vx: -player.facing * rand(70, 260), vy: rand(-70, 70), life: rand(0.18, 0.42), color: "#f3d695", r: rand(2, 5) });
  }
}

function usePulse() {
  if (!player.abilities.pulse || pulseCooldown > 0 || state !== "playing") return;
  pulseCooldown = 3.3;
  player.pulseTime = 0.52;
  shockwaves.push({ x: player.x, y: player.y - 25, radius: 5, life: 0.5, color: "#d8ecda", hit: false });
  playTone(110, 0.45, 0.07, "sine");
  playTone(329.63, 0.4, 0.045, "triangle", 0.05);
  mobs.forEach(mob => {
    if (mob.alive && Math.abs(mob.x - player.x) < 420) {
      mob.hp = 0;
      mob.alive = false;
      burst(mob.x, GROUND - 25, mob.color, 14);
    }
  });
}

function openNearbyInteraction() {
  const npc = npcs.find(person => Math.abs(person.x - player.x) < 68 && Math.abs(person.x - player.x) < 80);
  if (npc) {
    openDialogue(npc);
    return;
  }
  const lantern = collectibles.find(item => !item.taken && Math.abs(item.x - player.x) < 58 && Math.abs(item.y - (player.y - 40)) < 100);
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
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.dashTime -= dt;
  if (player.dash && player.dashTime <= 0) {
    player.dash = false;
    player.vx = player.facing * 120;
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
  updateHazards(dt);
  updateParticles(dt);
  collectNearbyNotes();

  const regionIndex = currentRegionIndex();
  const region = regions[regionIndex];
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
      boss.timer = boss.index === 3 ? 0.62 : 0.78;
      boss.attack = boss.phase % 3;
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
    } else {
      const direction = player.x > boss.x ? 1 : -1;
      boss.x += direction * 105;
      if (Math.abs(player.x - boss.x) < 125) hurtPlayer(1);
    }
    boss.x = clamp(boss.x, bosses[boss.index].x - 205, bosses[boss.index].x + 205);
  } else if (boss.state === "strike" && boss.timer <= 0) {
    boss.state = "recover";
    boss.timer = 0.75;
    boss.phase++;
  } else if (boss.state === "recover" && boss.timer <= 0) {
    boss.state = "tell";
    boss.timer = boss.index === 3 ? 0.58 : 0.74;
    boss.attack = boss.phase % 3;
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
      if (!wave.hit && boss && Math.abs(wave.x - boss.x) < wave.radius + 36) {
        wave.hit = true;
        boss.hp--;
        boss.flash = 0.2;
        ui.bossHealth.style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`;
        if (boss.hp <= 0) defeatBoss();
      }
      if (wave.life <= 0) shockwaves.splice(i, 1);
    }
  }
}

function hurtPlayer(amount) {
  if (player.invulnerable > 0 || state !== "playing") return;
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
    if (!item.taken && Math.hypot(item.x - player.x, item.y - (player.y - 25)) < 36) collectNote(item);
  }
}

function findNearbyObject() {
  nearbyNpc = npcs.find(person => Math.abs(person.x - player.x) < 70 && Math.abs(person.x - player.x) < 82) || null;
  if (nearbyNpc) return nearbyNpc;
  return collectibles.find(item => !item.taken && Math.abs(item.x - player.x) < 62 && Math.abs(item.y - (player.y - 30)) < 100) || null;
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
  for (let i = 0; i < 4; i++) {
    const x = i * 2400 + 1120;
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
  if (currentRegionIndex() === 2 || camera.x > 4300 && camera.x < 7300) {
    for (let i = 0; i < 6; i++) {
      const x = 4920 + i * 330;
      ctx.fillStyle = "rgba(201,226,217,0.12)";
      ctx.fillRect(x, 245 + (i % 3) * 70, 15, 170);
      ctx.fillStyle = "rgba(201,226,217,0.08)";
      ctx.fillRect(x - 24, 245 + (i % 3) * 70, 63, 8);
    }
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
  const size = boss.index === 3 ? 1.4 : 1;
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
    ctx.strokeStyle = "#d8ecda";
    ctx.lineWidth = 2;
    ctx.globalAlpha = player.pulseTime * 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 45 + (0.52 - player.pulseTime) * 300, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEffects() {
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
