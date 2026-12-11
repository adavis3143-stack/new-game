"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const ui = {
  overlay: document.getElementById("overlay"),
  menu: document.getElementById("menu-card"),
  upgrades: document.getElementById("upgrade-card"),
  upgradeOptions: document.getElementById("upgrade-options"),
  pause: document.getElementById("pause-card"),
  end: document.getElementById("end-card"),
  hud: document.getElementById("hud"),
  rewind: document.getElementById("rewind-ui"),
  rewindPips: document.getElementById("rewind-pips"),
  healthFill: document.getElementById("health-fill"),
  healthValue: document.getElementById("health-value"),
  xpFill: document.getElementById("xp-fill"),
  level: document.getElementById("level-label"),
  timer: document.getElementById("timer"),
  enemyCount: document.getElementById("enemy-count"),
};

const W = canvas.width;
const H = canvas.height;
const keys = {};
const mouse = { x: W / 2, y: H / 2, down: false };

let state = "menu";
let lastTime = 0;
let elapsed = 0;
let kills = 0;
let spawnTimer = 0;
let recoil = 0;
let shake = 0;
let player;
let bullets = [];
let enemies = [];
let shards = [];
let particles = [];
let textEffects = [];
let stars = [];

const rand = (min, max) => Math.random() * (max - min) + min;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

for (let i = 0; i < 130; i++) {
  stars.push({
    x: rand(0, W),
    y: rand(0, H),
    r: rand(0.4, 1.5),
    a: rand(0.08, 0.38),
  });
}

const augmentPool = [
  { name: "Pulse Overclock", icon: ">", text: "Fire 18% faster.", apply: p => p.fireRate *= 0.82 },
  { name: "Splitter Core", icon: "+", text: "Projectiles split across targets.", apply: p => p.multishot += 1 },
  { name: "Phase Armor", icon: "[]", text: "Gain 25 maximum integrity.", apply: p => { p.maxHp += 25; p.hp += 25; } },
  { name: "Vector Rifling", icon: ">>", text: "Projectiles deal 20% more damage.", apply: p => p.damage *= 1.2 },
  { name: "Reversal Coil", icon: "<", text: "Gain an extra rewind charge.", apply: p => p.maxCharges++ },
  { name: "Glide System", icon: "/", text: "Move 12% faster.", apply: p => p.speed *= 1.12 },
  { name: "Magnetic Array", icon: "O", text: "Fragments are pulled in farther.", apply: p => p.magnet *= 1.35 },
  { name: "Critical Echo", icon: "*", text: "Shots have a 20% critical chance.", apply: p => p.crit += 0.2 },
  { name: "Glass Lance", icon: "^", text: "Critical hits deal 45% more damage.", apply: p => p.critDamage += 0.45 },
];

function createPlayer() {
  return {
    x: W / 2,
    y: H / 2,
    r: 13,
    speed: 230,
    hp: 100,
    maxHp: 100,
    fireRate: 0.22,
    fireTimer: 0,
    damage: 18,
    multishot: 0,
    magnet: 105,
    crit: 0.08,
    critDamage: 1,
    xp: 0,
    nextXp: 22,
    level: 1,
    invulnerable: 0,
    rewindTimer: 0,
    charges: 3,
    maxCharges: 3,
    chargeTimer: 0,
    history: [],
    rewindEffect: 0,
  };
}

function resetRun() {
  elapsed = 0;
  kills = 0;
  spawnTimer = 0;
  recoil = 0;
  shake = 0;
  bullets = [];
  enemies = [];
  shards = [];
  particles = [];
  textEffects = [];
  player = createPlayer();
  updateRewindPips();
  state = "playing";
  ui.menu.classList.add("hidden");
  ui.upgrades.classList.add("hidden");
  ui.pause.classList.add("hidden");
  ui.end.classList.add("hidden");
  ui.overlay.classList.add("hidden");
  ui.hud.classList.remove("hidden");
  ui.rewind.classList.remove("hidden");
}

function formatTime(seconds) {
  const remaining = Math.max(0, 300 - Math.floor(seconds));
  const m = String(Math.floor(remaining / 60)).padStart(2, "0");
  const s = String(remaining % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function formatElapsed(seconds) {
  const elapsedSeconds = Math.max(0, Math.floor(seconds));
  const m = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
  const s = String(elapsedSeconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function updateRewindPips() {
  ui.rewindPips.innerHTML = "";
  for (let i = 0; i < player.maxCharges; i++) {
    const pip = document.createElement("span");
    pip.className = `rewind-pip${i < player.charges ? " ready" : ""}`;
    ui.rewindPips.appendChild(pip);
  }
}

function spawnEnemy() {
  const edge = Math.floor(rand(0, 4));
  let x, y;
  if (edge === 0) { x = rand(-20, W + 20); y = -30; }
  if (edge === 1) { x = W + 30; y = rand(-20, H + 20); }
  if (edge === 2) { x = rand(-20, W + 20); y = H + 30; }
  if (edge === 3) { x = -30; y = rand(-20, H + 20); }

  const roll = Math.random();
  const boss = elapsed > 210 && elapsed < 213 && !enemies.some(e => e.boss);
  let type = roll < 0.68 ? "drifter" : roll < 0.91 ? "brute" : "gunner";
  if (boss) type = "boss";

  const stats = {
    drifter: { r: 12, hp: 32, speed: 82, damage: 10, color: "#ff5ca8" },
    brute: { r: 19, hp: 72, speed: 48, damage: 18, color: "#9b79ff" },
    gunner: { r: 14, hp: 45, speed: 58, damage: 12, color: "#58f4ff" },
    boss: { r: 38, hp: 1100, speed: 38, damage: 24, color: "#f4e56b" },
  }[type];

  const scaling = 1 + elapsed / 150;
  enemies.push({
    x, y, type,
    r: stats.r,
    hp: stats.hp * scaling,
    maxHp: stats.hp * scaling,
    speed: stats.speed * (1 + elapsed / 600),
    damage: stats.damage,
    color: stats.color,
    angle: 0,
    shootTimer: rand(0.5, 1.8),
    hitFlash: 0,
  });
}

function shoot() {
  if (player.fireTimer > 0) return;
  const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  const count = 1 + player.multishot;
  for (let i = 0; i < count; i++) {
    const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.16;
    const a = angle + spread;
    const critical = Math.random() < player.crit;
    bullets.push({
      x: player.x + Math.cos(a) * 18,
      y: player.y + Math.sin(a) * 18,
      vx: Math.cos(a) * 680,
      vy: Math.sin(a) * 680,
      r: critical ? 5 : 3,
      damage: player.damage * (critical ? 2 * player.critDamage : 1),
      life: 1.35,
      critical,
    });
  }
  recoil = 3;
  player.fireTimer = player.fireRate;
}

function rewind() {
  if (state !== "playing" || player.charges <= 0 || player.rewindEffect > 0) return;
  player.charges--;
  player.chargeTimer = 0;
  const target = player.history[Math.max(0, player.history.length - 150)];
  if (target) {
    player.x = target.x;
    player.y = target.y;
  }
  player.invulnerable = 2;
  player.rewindEffect = 0.55;
  shake = 12;
  burst(player.x, player.y, "#ff5ca8", 28);
  textEffects.push({ x: player.x, y: player.y - 25, text: "REWIND", life: 0.8, color: "#ff5ca8" });
  updateRewindPips();
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = rand(0, Math.PI * 2);
    const s = rand(35, 180);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rand(1, 4), life: rand(0.25, 0.7), color });
  }
}

function damagePlayer(amount) {
  if (player.invulnerable > 0) return;
  player.hp -= amount;
  player.invulnerable = 0.55;
  shake = 8;
  burst(player.x, player.y, "#58f4ff", 12);
  if (player.hp <= 0) endRun(false);
}

function gainXp(amount) {
  player.xp += amount;
  while (player.xp >= player.nextXp) {
    player.xp -= player.nextXp;
    player.level++;
    player.nextXp = Math.floor(player.nextXp * 1.28 + 8);
    openUpgrades();
  }
}

function openUpgrades() {
  state = "upgrade";
  ui.menu.classList.add("hidden");
  ui.pause.classList.add("hidden");
  ui.overlay.classList.remove("hidden");
  ui.upgrades.classList.remove("hidden");
  ui.upgradeOptions.innerHTML = "";
  const choices = [...augmentPool].sort(() => Math.random() - 0.5).slice(0, 3);
  choices.forEach(augment => {
    const button = document.createElement("button");
    button.className = "upgrade";
    button.innerHTML = `<div class="upgrade-icon">${augment.icon}</div><strong>${augment.name}</strong><p>${augment.text}</p>`;
    button.addEventListener("click", () => {
      augment.apply(player);
      ui.upgrades.classList.add("hidden");
      ui.overlay.classList.add("hidden");
      state = "playing";
      player.hp = Math.min(player.maxHp, player.hp + 8);
      updateRewindPips();
    });
    ui.upgradeOptions.appendChild(button);
  });
}

function endRun(won) {
  if (state !== "playing") return;
  state = "ended";
  ui.menu.classList.add("hidden");
  ui.upgrades.classList.add("hidden");
  ui.pause.classList.add("hidden");
  ui.overlay.classList.remove("hidden");
  ui.end.classList.remove("hidden");
  ui.hud.classList.add("hidden");
  ui.rewind.classList.add("hidden");
  document.getElementById("end-eyebrow").textContent = won ? "TRACE COMPLETE" : "TRACE TERMINATED";
  document.getElementById("end-title").textContent = won ? "MEMORY SECURED" : "SIGNAL LOST";
  document.getElementById("stat-time").textContent = formatElapsed(elapsed);
  document.getElementById("stat-kills").textContent = kills;
  document.getElementById("stat-level").textContent = player.level;
}

function pauseGame() {
  if (state === "playing") {
    state = "paused";
    ui.overlay.classList.remove("hidden");
    ui.pause.classList.remove("hidden");
  } else if (state === "paused") {
    resumeGame();
  }
}

function resumeGame() {
  ui.pause.classList.add("hidden");
  ui.overlay.classList.add("hidden");
  state = "playing";
  lastTime = performance.now();
}

function update(dt) {
  elapsed += dt;
  spawnTimer -= dt;
  recoil = Math.max(0, recoil - dt * 15);
  shake = Math.max(0, shake - dt * 30);
  player.fireTimer -= dt;
  player.invulnerable -= dt;
  player.rewindEffect -= dt;

  player.chargeTimer += dt;
  if (player.chargeTimer >= 7 && player.charges < player.maxCharges) {
    player.charges++;
    player.chargeTimer = 0;
    updateRewindPips();
  }

  let dx = 0;
  let dy = 0;
  if (keys.KeyW || keys.ArrowUp) dy -= 1;
  if (keys.KeyS || keys.ArrowDown) dy += 1;
  if (keys.KeyA || keys.ArrowLeft) dx -= 1;
  if (keys.KeyD || keys.ArrowRight) dx += 1;
  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
  }
  player.x = Math.max(player.r, Math.min(W - player.r, player.x + dx * player.speed * dt));
  player.y = Math.max(player.r, Math.min(H - player.r, player.y + dy * player.speed * dt));

  player.history.push({ x: player.x, y: player.y });
  if (player.history.length > 180) player.history.shift();
  if (mouse.down) shoot();

  const spawnRate = Math.max(0.22, 0.92 - elapsed / 180);
  if (spawnTimer <= 0 && elapsed < 300) {
    spawnEnemy();
    if (elapsed > 90 && Math.random() < 0.18) spawnEnemy();
    spawnTimer = spawnRate;
  }

  if (elapsed >= 300) endRun(true);

  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) {
      bullets.splice(i, 1);
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.hitFlash -= dt;
    e.shootTimer -= dt;
    const a = Math.atan2(player.y - e.y, player.x - e.x);
    e.angle = a;

    if (e.type === "gunner" && dist(e, player) < 280) {
      if (e.shootTimer <= 0) {
        for (let n = -1; n <= 1; n++) {
          const shotAngle = a + n * 0.14;
          bullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(shotAngle) * 270,
            vy: Math.sin(shotAngle) * 270,
            r: 5, damage: e.damage, life: 3, enemy: true, critical: false,
          });
        }
        e.shootTimer = rand(1.2, 2);
      }
    } else if (dist(e, player) > (e.type === "gunner" ? 150 : 20)) {
      e.x += Math.cos(a) * e.speed * dt;
      e.y += Math.sin(a) * e.speed * dt;
    }

    if (dist(e, player) < e.r + player.r) damagePlayer(e.damage * dt * 4);

    for (let j = bullets.length - 1; j >= 0; j--) {
      const b = bullets[j];
      if (b.enemy) continue;
      if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
        e.hp -= b.damage;
        e.hitFlash = 0.08;
        bullets.splice(j, 1);
        burst(b.x, b.y, b.critical ? "#f4e56b" : e.color, b.critical ? 8 : 3);
        if (b.critical) textEffects.push({ x: b.x, y: b.y - 8, text: "CRIT", life: 0.45, color: "#f4e56b" });
        if (e.hp <= 0) {
          burst(e.x, e.y, e.color, e.boss ? 70 : 16);
          const shardCount = e.type === "boss" ? 18 : e.type === "brute" ? 4 : 2;
          for (let n = 0; n < shardCount; n++) {
            shards.push({ x: e.x + rand(-10, 10), y: e.y + rand(-10, 10), value: e.type === "boss" ? 2 : e.type === "brute" ? 3 : 1, r: rand(3, 5) });
          }
          kills++;
          if (e.type === "boss") endRun(true);
          enemies.splice(i, 1);
          break;
        }
      }
    }

    for (let j = bullets.length - 1; j >= 0; j--) {
      const b = bullets[j];
      if (!b.enemy) continue;
      if (Math.hypot(player.x - b.x, player.y - b.y) < player.r + b.r) {
        damagePlayer(b.damage);
        bullets.splice(j, 1);
      }
    }
  }

  for (let i = shards.length - 1; i >= 0; i--) {
    const s = shards[i];
    const d = dist(s, player);
    if (d < player.magnet) {
      const a = Math.atan2(player.y - s.y, player.x - s.x);
      s.x += Math.cos(a) * (420 - d) * dt;
      s.y += Math.sin(a) * (420 - d) * dt;
    }
    if (d < player.r + s.r) {
      gainXp(s.value);
      burst(s.x, s.y, "#9b79ff", 3);
      shards.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = textEffects.length - 1; i >= 0; i--) {
    textEffects[i].life -= dt;
    textEffects[i].y -= 24 * dt;
    if (textEffects[i].life <= 0) textEffects.splice(i, 1);
  }

  ui.healthFill.style.width = `${Math.max(0, player.hp / player.maxHp * 100)}%`;
  ui.healthValue.textContent = Math.ceil(Math.max(0, player.hp));
  ui.xpFill.style.width = `${Math.min(100, player.xp / player.nextXp * 100)}%`;
  ui.level.textContent = `LEVEL ${player.level}`;
  ui.timer.textContent = formatTime(elapsed);
  ui.enemyCount.textContent = `THREAT ${enemies.length}`;
}

function draw() {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#090a13";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(88, 244, 255, 0.035)";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  stars.forEach(s => {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = "#b9d5e2";
    ctx.fillRect(s.x, s.y, s.r, s.r);
  });
  ctx.globalAlpha = 1;

  if (state === "menu") {
    ctx.restore();
    drawAmbient();
    return;
  }

  const sx = shake ? rand(-shake, shake) : 0;
  const sy = shake ? rand(-shake, shake) : 0;
  ctx.translate(sx, sy);

  if (player.rewindEffect > 0) {
    ctx.strokeStyle = `rgba(255,92,168,${player.rewindEffect})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 55 + (0.55 - player.rewindEffect) * 180, 0, Math.PI * 2);
    ctx.stroke();
  }

  shards.forEach(s => {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(performance.now() * 0.002);
    ctx.fillStyle = "#9b79ff";
    ctx.shadowColor = "#9b79ff";
    ctx.shadowBlur = 12;
    ctx.fillRect(-s.r, -s.r, s.r * 2, s.r * 2);
    ctx.restore();
  });

  bullets.forEach(b => {
    ctx.save();
    ctx.fillStyle = b.enemy ? "#ff5ca8" : b.critical ? "#f4e56b" : "#58f4ff";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = b.enemy ? 8 : 14;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  enemies.forEach(e => {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);
    ctx.fillStyle = e.hitFlash > 0 ? "#ffffff" : e.color;
    ctx.shadowColor = e.color;
    ctx.shadowBlur = e.type === "boss" ? 24 : 10;
    if (e.type === "drifter") {
      ctx.beginPath();
      ctx.moveTo(e.r, 0);
      ctx.lineTo(-e.r * 0.7, e.r * 0.75);
      ctx.lineTo(-e.r * 0.45, 0);
      ctx.lineTo(-e.r * 0.7, -e.r * 0.75);
      ctx.closePath();
      ctx.fill();
    } else if (e.type === "gunner") {
      ctx.fillRect(-e.r, -e.r, e.r * 2, e.r * 2);
      ctx.fillStyle = "#090a13";
      ctx.fillRect(2, -3, e.r + 8, 6);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (e.type === "boss" || e.hp < e.maxHp) {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(e.x - e.r, e.y - e.r - 10, e.r * 2, 4);
      ctx.fillStyle = e.color;
      ctx.fillRect(e.x - e.r, e.y - e.r - 10, e.r * 2 * Math.max(0, e.hp / e.maxHp), 4);
    }
  });

  if (player) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(Math.atan2(mouse.y - player.y, mouse.x - player.x));
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 18) % 2) ctx.globalAlpha = 0.45;
    ctx.fillStyle = "#effcff";
    ctx.shadowColor = "#58f4ff";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(player.r + recoil, 0);
    ctx.lineTo(-9, 10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-9, -10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.r, p.r);
  });
  ctx.globalAlpha = 1;

  ctx.textAlign = "center";
  ctx.font = "900 12px Inter, sans-serif";
  textEffects.forEach(t => {
    ctx.globalAlpha = Math.min(1, t.life * 2);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  });
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawAmbient() {
  const time = performance.now() * 0.001;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.strokeStyle = "rgba(88,244,255,0.09)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, 140 + i * 48 + Math.sin(time + i) * 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function loop(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000 || 0);
  lastTime = now;
  if (state === "playing") update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", e => {
  keys[e.code] = true;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.prevented = true;
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") rewind();
  if (e.code === "Escape") pauseGame();
});
window.addEventListener("keyup", e => { keys[e.code] = false; });
canvas.addEventListener("mousemove", e => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left) * W / rect.width;
  mouse.y = (e.clientY - rect.top) * H / rect.height;
});
canvas.addEventListener("mousedown", e => { if (e.button === 0) mouse.down = true; });
window.addEventListener("mouseup", () => { mouse.down = false; });

document.getElementById("start-button").addEventListener("click", resetRun);
document.getElementById("again-button").addEventListener("click", () => {
  ui.end.classList.add("hidden");
  resetRun();
});
document.getElementById("resume-button").addEventListener("click", resumeGame);
document.getElementById("restart-button").addEventListener("click", () => {
  ui.pause.classList.add("hidden");
  resetRun();
});

player = createPlayer();
updateRewindPips();
requestAnimationFrame(loop);
