'use strict';

const W = 960;
const H = 600;
const RES = ['food', 'metal', 'stone'];
const RES_LABEL = { food: 'Nourriture', metal: 'Métal', stone: 'Pierre' };
const RES_COLORS = { food: '#8a9a3a', metal: '#b0bec5', stone: '#7d838a' };
const LABELS = { citoyen: 'Citoyen', milicien: 'Milicien', soldat: 'Soldat' };

const COSTS = {
  citoyen: { food: 30 },
  milicien: { food: 50, metal: 25 },
  soldat: { food: 80, metal: 50, stone: 30 },
  caserne: { stone: 30 },
};
const TRAIN_TIME = { citoyen: 5, milicien: 6, soldat: 9 };

const UNIT_DEFS = {
  citoyen: { hp: 40, speed: 65, radius: 8, color: '#8a6f4d' },
  milicien: { hp: 70, speed: 75, radius: 8, color: '#7a2e2e', damage: 6, range: 90, cooldown: 1.0, aggro: 320 },
  soldat: { hp: 140, speed: 70, radius: 9, color: '#3a3f44', damage: 14, range: 140, cooldown: 1.2, aggro: 360 },
};
const ENEMY_DEF = { hp: 50, speed: 55, radius: 8, damage: 6, range: 24, cooldown: 1.0, color: '#5a1f1f' };

const CARRY = 10;
const GATHER_TIME = 2;
const BUILD_TIME = 4;
const WAVES = [90, 150, 210];

const MENU_TEXT = `Objectif : survivre à 3 vagues de pillards.
Clic gauche : sélectionner une unité ou un bâtiment.
Clic droit : donner un ordre (récolter, déplacer, attaquer).
Sélectionne un Citoyen puis « Bâtir une caserne ».
Sélectionne la caserne pour recruter Miliciens et Soldats.`;

const state = {
  mode: 'menu',
  time: 0,
  resources: { food: 100, metal: 60, stone: 80 },
  units: [],
  buildings: [],
  enemies: [],
  nodes: [],
  effects: [],
  decor: [],
  rocks: [],
  selected: null,
  buildPlacement: false,
  waveIndex: 0,
  nextId: 1,
  mouse: { x: W / 2, y: H / 2 },
};

const elCache = {};
function byId(id) {
  if (!elCache[id]) elCache[id] = document.getElementById(id);
  return elCache[id];
}

const canvas = byId('game');
const ctx = canvas.getContext('2d');
const ui = { commandKey: null, buttons: [], digits: [], colon: null };

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function makeUnit(type, x, y) {
  const d = UNIT_DEFS[type];
  return {
    id: state.nextId++, kind: 'unit', type, x, y,
    hp: d.hp, maxHp: d.hp, radius: d.radius, speed: d.speed,
    order: null, task: null, carry: null, cooldown: 0,
  };
}

function makeBuilding(type, x, y) {
  const hp = type === 'hq' ? 600 : 250;
  return {
    id: state.nextId++, kind: 'building', type, x, y,
    hp, maxHp: hp, radius: type === 'hq' ? 34 : 26,
    queue: [], progress: 0,
  };
}

function makeEnemy(x, y, wave) {
  const hp = ENEMY_DEF.hp + wave * 15;
  return {
    id: state.nextId++, kind: 'enemy', x, y,
    hp, maxHp: hp, radius: ENEMY_DEF.radius, speed: ENEMY_DEF.speed,
    cooldown: 0, target: null, wave,
  };
}

function makeNode(type, x, y, amount) {
  return { id: state.nextId++, kind: 'node', type, x, y, amount, maxAmount: amount, radius: 14 };
}

function init() {
  state.mode = 'menu';
  state.time = 0;
  state.resources = { food: 100, metal: 60, stone: 80 };
  state.units = [];
  state.buildings = [];
  state.enemies = [];
  state.nodes = [];
  state.effects = [];
  state.decor = [];
  state.rocks = [];
  state.selected = null;
  state.buildPlacement = false;
  state.waveIndex = 0;
  state.nextId = 1;
  state.mouse = { x: W / 2, y: H / 2 };
  state.buildings.push(makeBuilding('hq', 300, 300));
  for (const [x, y] of [[400, 280], [440, 280], [400, 320], [440, 320]]) {
    state.units.push(makeUnit('citoyen', x, y));
  }
  const nodeLayout = [
    ['food', 720, 110], ['food', 840, 320], ['food', 700, 500],
    ['metal', 120, 110], ['metal', 110, 480], ['metal', 240, 550],
    ['stone', 520, 80], ['stone', 880, 530], ['stone', 520, 540],
  ];
  for (const [t, x, y] of nodeLayout) state.nodes.push(makeNode(t, x, y, 400));
  for (let i = 0; i < 16; i++) {
    state.decor.push({
      x: Math.random() * W, y: Math.random() * 50,
      w: 24 + Math.random() * 46, h: 24 + Math.random() * 50,
      win: Math.random() < 0.7,
    });
  }
  for (let i = 0; i < 12; i++) {
    state.rocks.push({ x: Math.random() * W, y: 80 + Math.random() * (H - 100), r: 3 + Math.random() * 5 });
  }
}

function canAfford(cost) {
  return RES.every(r => (state.resources[r] || 0) >= (cost[r] || 0));
}

function pay(cost) {
  for (const r of RES) state.resources[r] -= cost[r] || 0;
}

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  byId('toasts').appendChild(t);
  setTimeout(() => byId('toasts').removeChild(t), 4000);
}

function showOverlay(title, text, btn, onClick) {
  byId('overlay-title').textContent = title;
  byId('overlay-text').textContent = text;
  const b = byId('overlay-button');
  b.textContent = btn;
  b.onclick = onClick;
  byId('overlay').classList.remove('hidden');
}

function hideOverlay() { byId('overlay').classList.add('hidden'); }

function startGame() {
  init();
  state.mode = 'playing';
  hideOverlay();
  toast('Récolte, bâtis une caserne, recrute ton armée. Survis à 3 vagues !');
}

function win() {
  state.mode = 'won';
  showOverlay('Victoire !', 'Tu as survécu aux 3 vagues de pillards.\nLa civilisation tient encore.', 'Rejouer', startGame);
}

function lose() {
  state.mode = 'lost';
  showOverlay('Défaite', 'Ton Siège a été détruit.\nLa civilisation s’effondre...', 'Rejouer', startGame);
}

function moveToward(e, x, y, dt, stopDist) {
  const dx = x - e.x;
  const dy = y - e.y;
  const d = Math.hypot(dx, dy);
  if (d <= stopDist || d === 0) return;
  const step = Math.min(e.speed * dt, d);
  e.x = clamp(e.x + (dx / d) * step, 10, W - 10);
  e.y = clamp(e.y + (dy / d) * step, 10, H - 10);
}

function getEnemy(id) { return state.enemies.find(e => e.id === id); }

function nearestEnemy(u, range) {
  let best = null;
  let bd = range;
  for (const e of state.enemies) {
    const d = dist(u, e);
    if (d <= bd) { bd = d; best = e; }
  }
  return best;
}

function nearestTarget(e) {
  let best = null;
  let bd = Infinity;
  for (const u of state.units) {
    const d = dist(e, u);
    if (d < bd) { bd = d; best = u; }
  }
  for (const b of state.buildings) {
    const d = dist(e, b);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}

function dealDamage(t, amount) {
  t.hp -= amount;
  if (t.hp <= 0) state.effects.push({ type: 'burst', x: t.x, y: t.y, ttl: 0.4, max: 0.4 });
}

function updateCitoyen(u, dt) {
  const o = u.order;
  if (!o) { u.task = null; return; }
  if (o.type === 'move') {
    moveToward(u, o.x, o.y, dt, 6);
    if (dist(u, o) < 10) u.order = null;
    return;
  }
  if (o.type === 'build') {
    moveToward(u, o.x, o.y, dt, 6);
    if (dist(u, o) < 12) {
      if (!u.task) u.task = { timer: 0 };
      u.task.timer += dt;
      if (u.task.timer >= BUILD_TIME) {
        const b = makeBuilding('caserne', o.x, o.y);
        state.buildings.push(b);
        u.hp = 0;
        if (state.selected === u) state.selected = b;
        toast('Caserne construite !');
      }
    }
    return;
  }
  if (o.type === 'gather') {
    const hq = state.buildings.find(b => b.type === 'hq');
    const node = state.nodes.find(n => n.id === o.nodeId);
    if (u.carry && u.carry.amount > 0) {
      if (!hq) { u.carry = null; u.order = null; return; }
      moveToward(u, hq.x, hq.y, dt, hq.radius + 10);
      if (dist(u, hq) < hq.radius + 14) {
        state.resources[u.carry.type] += u.carry.amount;
        u.carry = null;
        u.task = null;
      }
      return;
    }
    if (!node || node.amount <= 0) { u.order = null; u.task = null; return; }
    if (u.task && u.task.phase === 'gathering') {
      u.task.timer += dt;
      if (u.task.timer >= GATHER_TIME) {
        const amt = Math.min(CARRY, node.amount);
        node.amount -= amt;
        u.carry = { type: node.type, amount: amt };
        u.task = null;
      }
      return;
    }
    moveToward(u, node.x, node.y, dt, node.radius + 8);
    if (dist(u, node) < node.radius + 12) u.task = { phase: 'gathering', timer: 0 };
  }
}

function updateMilitary(u, dt) {
  const d = UNIT_DEFS[u.type];
  u.cooldown = Math.max(0, u.cooldown - dt);
  let target = null;
  if (u.order && u.order.type === 'attack') {
    target = getEnemy(u.order.targetId);
    if (!target) u.order = null;
  }
  if (!target && u.order && u.order.type === 'move') {
    moveToward(u, u.order.x, u.order.y, dt, 6);
    if (dist(u, u.order) < 10) u.order = null;
  }
  if (!target && !u.order) target = nearestEnemy(u, d.aggro);
  if (target) {
    const dd = dist(u, target);
    if (dd <= d.range) {
      if (u.cooldown <= 0) {
        dealDamage(target, d.damage);
        state.effects.push({ type: 'tracer', x1: u.x, y1: u.y, x2: target.x, y2: target.y, ttl: 0.15, max: 0.15 });
        u.cooldown = d.cooldown;
      }
    } else {
      moveToward(u, target.x, target.y, dt, Math.max(12, d.range - 12));
    }
  }
}

function updateEnemy(e, dt) {
  e.cooldown = Math.max(0, e.cooldown - dt);
  if (!e.target || e.target.hp <= 0) e.target = nearestTarget(e);
  const t = e.target;
  if (!t) return;
  const stop = (t.radius || 8) + 12;
  if (dist(e, t) > stop) moveToward(e, t.x, t.y, dt, stop);
  else if (e.cooldown <= 0) {
    dealDamage(t, ENEMY_DEF.damage);
    e.cooldown = ENEMY_DEF.cooldown;
  }
}

function updateProduction(b, dt) {
  if (!b.queue.length) { b.progress = 0; return; }
  const item = b.queue[0];
  b.progress += dt;
  if (b.progress >= item.time) {
    b.progress = 0;
    b.queue.shift();
    const x = clamp(b.x + b.radius + 18, 20, W - 20);
    const y = clamp(b.y + 10, 20, H - 20);
    state.units.push(makeUnit(item.type, x, y));
    toast(`${LABELS[item.type]} recruté`);
  }
}

function spawnWave(n) {
  const count = 2 + n * 2;
  for (let i = 0; i < count; i++) {
    const side = Math.floor(Math.random() * 3);
    let x;
    let y;
    if (side === 0) { x = W - 20; y = 40 + Math.random() * (H - 80); }
    else if (side === 1) { x = 40 + Math.random() * (W - 80); y = 20; }
    else { x = 40 + Math.random() * (W - 80); y = H - 20; }
    state.enemies.push(makeEnemy(x, y, n));
  }
  toast(`Vague ${n} : ${count} pillards arrivent !`);
}

function update(dt) {
  if (state.mode !== 'playing') return;
  state.time += dt;
  while (state.waveIndex < WAVES.length && state.time >= WAVES[state.waveIndex]) {
    spawnWave(state.waveIndex + 1);
    state.waveIndex++;
  }
  for (const u of state.units) {
    if (u.type === 'citoyen') updateCitoyen(u, dt);
    else updateMilitary(u, dt);
  }
  for (const e of state.enemies) updateEnemy(e, dt);
  for (const b of state.buildings) updateProduction(b, dt);
  for (const f of state.effects) f.ttl -= dt;
  state.units = state.units.filter(u => u.hp > 0);
  state.enemies = state.enemies.filter(e => e.hp > 0);
  state.buildings = state.buildings.filter(b => b.hp > 0);
  state.effects = state.effects.filter(f => f.ttl > 0);
  if (state.selected && state.selected.hp <= 0) state.selected = null;
  if (!state.buildings.some(b => b.type === 'hq')) { lose(); return; }
  if (state.waveIndex >= WAVES.length && state.enemies.length === 0) win();
}

function selectAt(x, y) {
  let found = null;
  for (const u of state.units) {
    if (Math.hypot(u.x - x, u.y - y) <= u.radius + 5) found = u;
  }
  if (!found) {
    for (const b of state.buildings) {
      if (Math.hypot(b.x - x, b.y - y) <= b.radius) found = b;
    }
  }
  state.selected = found;
}

function rightClick(x, y) {
  const s = state.selected;
  if (!s || s.kind !== 'unit') return;
  const enemy = state.enemies.find(e => Math.hypot(e.x - x, e.y - y) <= e.radius + 6);
  const node = state.nodes.find(n => n.amount > 0 && Math.hypot(n.x - x, n.y - y) <= n.radius + 6);
  if (s.type === 'citoyen') {
    if (node) { s.order = { type: 'gather', nodeId: node.id }; s.task = null; }
    else { s.order = { type: 'move', x, y }; s.task = null; }
  } else if (enemy) {
    s.order = { type: 'attack', targetId: enemy.id };
  } else {
    s.order = { type: 'move', x, y };
  }
}

function tryPlaceBuilding(x, y) {
  const s = state.selected;
  if (!s || s.kind !== 'unit' || s.type !== 'citoyen') { state.buildPlacement = false; return; }
  if (x < 30 || x > W - 30 || y < 30 || y > H - 30) { toast('Emplacement invalide'); return; }
  for (const b of state.buildings) {
    if (dist(b, { x, y }) < b.radius + 34) { toast('Trop proche d’un bâtiment'); return; }
  }
  if (!canAfford(COSTS.caserne)) { toast('Ressources insuffisantes'); state.buildPlacement = false; return; }
  pay(COSTS.caserne);
  s.order = { type: 'build', x, y };
  s.task = null;
  state.buildPlacement = false;
}

function train(b, type) {
  if (!b || b.kind !== 'building') return;
  if (b.type === 'hq' && type !== 'citoyen') return;
  if (b.type === 'caserne' && type === 'citoyen') return;
  if (b.queue.length >= 5) { toast('File d’attente pleine'); return; }
  const cost = COSTS[type];
  if (!canAfford(cost)) { toast('Ressources insuffisantes'); return; }
  pay(cost);
  b.queue.push({ type, time: TRAIN_TIME[type] });
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}

canvas.addEventListener('mousedown', (e) => {
  if (state.mode !== 'playing') return;
  const p = canvasPos(e);
  if (e.button === 0) {
    if (state.buildPlacement) { tryPlaceBuilding(p.x, p.y); return; }
    selectAt(p.x, p.y);
  } else if (e.button === 2) {
    if (state.buildPlacement) { state.buildPlacement = false; return; }
    rightClick(p.x, p.y);
  }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  state.mouse.x = p.x;
  state.mouse.y = p.y;
});

const SEG_MAP = {
  0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc',
  5: 'afgcd', 6: 'afgecd', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd',
};

function buildClock() {
  const clock = byId('clock');
  ui.digits = [];
  for (let i = 0; i < 4; i++) {
    if (i === 2) {
      const c = document.createElement('span');
      c.className = 'colon';
      clock.appendChild(c);
      ui.colon = c;
    }
    const d = document.createElement('span');
    d.className = 'digit';
    const segs = {};
    for (const s of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      const seg = document.createElement('span');
      seg.className = 'seg seg-' + s;
      d.appendChild(seg);
      segs[s] = seg;
    }
    clock.appendChild(d);
    ui.digits.push(segs);
  }
}

function setDigit(segs, num) {
  const on = SEG_MAP[num] || '';
  for (const s of 'abcdefg') segs[s].classList.toggle('on', on.includes(s));
}

function updateClock() {
  const t = Math.floor(state.time);
  const mm = Math.floor(t / 60);
  const ss = t % 60;
  const nums = [Math.floor(mm / 10) % 10, mm % 10, Math.floor(ss / 10), ss % 10];
  ui.digits.forEach((segs, i) => setDigit(segs, nums[i]));
  if (ui.colon) ui.colon.classList.toggle('on', Math.floor(state.time * 2) % 2 === 0);
}

function addCommand(label, onClick, cost) {
  const b = document.createElement('button');
  b.textContent = label;
  b.addEventListener('click', onClick);
  byId('commands').appendChild(b);
  ui.buttons.push({ el: b, cost });
}

function rebuildCommands() {
  const s = state.selected;
  const commands = byId('commands');
  commands.innerHTML = '';
  ui.buttons = [];
  if (!s) return;
  if (s.kind === 'unit') {
    if (s.type === 'citoyen') {
      addCommand(
        `Bâtir une caserne (${COSTS.caserne.stone} pierre)`,
        () => {
          if (canAfford(COSTS.caserne)) {
            state.buildPlacement = true;
            toast('Clique sur la carte pour placer la caserne (clic droit pour annuler).');
          }
        },
        COSTS.caserne
      );
    }
    return;
  }
  if (s.type === 'hq') {
    addCommand(`Recruter un Citoyen (${COSTS.citoyen.food} nourriture)`, () => train(s, 'citoyen'), COSTS.citoyen);
  } else {
    addCommand(
      `Recruter un Milicien (${COSTS.milicien.food}N / ${COSTS.milicien.metal}M)`,
      () => train(s, 'milicien'),
      COSTS.milicien
    );
    addCommand(
      `Recruter un Soldat (${COSTS.soldat.food}N / ${COSTS.soldat.metal}M / ${COSTS.soldat.stone}P)`,
      () => train(s, 'soldat'),
      COSTS.soldat
    );
  }
}

function computeInfo(s) {
  if (!s) return 'Aucune sélection — clique sur une unité ou un bâtiment.';
  if (s.kind === 'unit') {
    const base = `${LABELS[s.type]} — PV ${Math.ceil(s.hp)}/${s.maxHp} — `;
    if (s.type === 'citoyen') {
      if (s.carry) return base + `transport ${s.carry.amount} ${RES_LABEL[s.carry.type].toLowerCase()}`;
      if (s.order && s.order.type === 'gather') return base + 'récolte en cours';
      if (s.order && s.order.type === 'build') return base + 'construction en cours';
      return base + 'clic droit sur une ressource pour récolter';
    }
    return base + (s.order && s.order.type === 'attack' ? 'attaque en cours' : 'clic droit sur un ennemi pour attaquer');
  }
  const name = s.type === 'hq' ? 'Siège' : 'Caserne';
  let txt = `${name} — PV ${Math.ceil(s.hp)}/${s.maxHp}`;
  if (s.queue.length) {
    const item = s.queue[0];
    txt += ` — file : ${LABELS[item.type]} ${Math.floor(s.progress || 0)}/${item.time}s`;
    if (s.queue.length > 1) txt += ` (+${s.queue.length - 1} en attente)`;
  }
  return txt;
}

function updateCommandState() {
  const s = state.selected;
  const key = s ? s.id + '|' + s.kind : 'none';
  if (key !== ui.commandKey) {
    ui.commandKey = key;
    rebuildCommands();
  }
  byId('selection-info').textContent = computeInfo(s);
  for (const b of ui.buttons) b.el.disabled = b.cost ? !canAfford(b.cost) : false;
}

function updateUI() {
  byId('res-food').textContent = Math.floor(state.resources.food);
  byId('res-metal').textContent = Math.floor(state.resources.metal);
  byId('res-stone').textContent = Math.floor(state.resources.stone);
  byId('pop').textContent = state.units.length;
  const wi = byId('wave-info');
  if (state.waveIndex < WAVES.length) {
    wi.textContent = `Vague ${state.waveIndex + 1}/${WAVES.length} dans ${Math.max(0, Math.ceil(WAVES[state.waveIndex] - state.time))}s`;
  } else {
    wi.textContent = `Vagues ${WAVES.length}/${WAVES.length} — élimine les pillards`;
  }
  updateClock();
  updateCommandState();
}

function healthBar(e) {
  if (e.hp >= e.maxHp) return;
  const w = 24;
  const f = Math.max(0, e.hp / e.maxHp);
  const x = e.x - w / 2;
  const y = e.y - (e.radius || 10) - 10;
  ctx.fillStyle = '#2c2113';
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = f > 0.5 ? '#7aa85a' : f > 0.25 ? '#d0a040' : '#a04040';
  ctx.fillRect(x, y, w * f, 4);
}

function drawDecor() {
  ctx.fillStyle = '#7d8892';
  for (const d of state.decor) {
    ctx.fillRect(d.x, d.y, d.w, d.h);
    if (d.win) {
      ctx.fillStyle = '#ffb64d';
      ctx.fillRect(d.x + d.w / 2 - 2, d.y + 6, 4, 5);
      ctx.fillStyle = '#7d8892';
    }
  }
  ctx.fillStyle = 'rgba(125, 131, 138, 0.5)';
  for (const r of state.rocks) {
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNode(n) {
  if (n.type === 'food') {
    ctx.fillStyle = '#5d6b3a';
    for (const [dx, dy] of [[-6, 2], [6, 2], [0, -6]]) {
      ctx.beginPath();
      ctx.arc(n.x + dx, n.y + dy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (n.type === 'metal') {
    ctx.fillStyle = '#7d838a';
    ctx.fillRect(n.x - 10, n.y - 6, 12, 12);
    ctx.fillRect(n.x + 2, n.y - 2, 10, 10);
  } else {
    ctx.fillStyle = '#8a8f96';
    ctx.beginPath();
    ctx.arc(n.x, n.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5f646b';
    ctx.stroke();
  }
  const w = 26;
  const f = n.amount / n.maxAmount;
  ctx.fillStyle = '#2c2113';
  ctx.fillRect(n.x - w / 2, n.y + n.radius + 6, w, 3);
  ctx.fillStyle = RES_COLORS[n.type];
  ctx.fillRect(n.x - w / 2, n.y + n.radius + 6, w * f, 3);
}

function drawBuilding(b) {
  if (b.type === 'hq') {
    ctx.fillStyle = '#3a3f44';
    ctx.fillRect(b.x - 34, b.y - 30, 68, 60);
    ctx.strokeStyle = '#a07830';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x - 34, b.y - 30, 68, 60);
    ctx.fillStyle = '#ffb64d';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2c18';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c2113';
    ctx.fillRect(b.x + 18, b.y - 46, 10, 20);
    ctx.fillStyle = '#ffb64d';
    ctx.fillRect(b.x + 20, b.y - 44, 6, 6);
  } else {
    ctx.fillStyle = '#4a3b2a';
    ctx.fillRect(b.x - 26, b.y - 22, 52, 44);
    ctx.strokeStyle = '#a07830';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x - 26, b.y - 22, 52, 44);
    ctx.fillStyle = '#7a2e2e';
    ctx.fillRect(b.x - 26, b.y - 22, 52, 8);
    ctx.fillStyle = '#ffb64d';
    ctx.fillRect(b.x - 6, b.y + 4, 12, 10);
    ctx.fillStyle = '#2c2113';
    ctx.fillRect(b.x + 14, b.y - 36, 8, 16);
  }
  if (b.queue.length) {
    const w = 40;
    const f = Math.min(1, (b.progress || 0) / b.queue[0].time);
    ctx.fillStyle = '#2c2113';
    ctx.fillRect(b.x - w / 2, b.y + b.radius + 6, w, 4);
    ctx.fillStyle = '#ffb64d';
    ctx.fillRect(b.x - w / 2, b.y + b.radius + 6, w * f, 4);
  }
  healthBar(b);
}

function drawUnit(u) {
  const d = UNIT_DEFS[u.type];
  if (state.selected === u) {
    ctx.strokeStyle = '#ffb64d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(u.x, u.y, d.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.arc(u.x, u.y, d.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1712';
  ctx.fillRect(u.x - d.radius, u.y - d.radius - 4, d.radius * 2, 4);
  if (u.carry) {
    ctx.fillStyle = RES_COLORS[u.carry.type];
    ctx.beginPath();
    ctx.arc(u.x, u.y - d.radius - 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  healthBar(u);
}

function drawEnemy(e) {
  ctx.fillStyle = ENEMY_DEF.color;
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#141010';
  ctx.fillRect(e.x - e.radius, e.y - e.radius - 4, e.radius * 2, 4);
  healthBar(e);
}

function drawEffects() {
  for (const f of state.effects) {
    const a = Math.max(0, f.ttl / f.max);
    ctx.globalAlpha = a;
    if (f.type === 'tracer') {
      ctx.strokeStyle = '#ffd9a0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(f.x1, f.y1);
      ctx.lineTo(f.x2, f.y2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#a04040';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, (1 - a) * 20 + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawGhost() {
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#4a3b2a';
  ctx.fillRect(state.mouse.x - 26, state.mouse.y - 22, 52, 44);
  ctx.globalAlpha = 1;
}

function render() {
  ctx.fillStyle = '#b9c4cc';
  ctx.fillRect(0, 0, W, H);
  drawDecor();
  for (const n of state.nodes) if (n.amount > 0) drawNode(n);
  for (const b of state.buildings) drawBuilding(b);
  for (const u of state.units) drawUnit(u);
  for (const e of state.enemies) drawEnemy(e);
  drawEffects();
  if (state.buildPlacement) drawGhost();
}

let lastTs = 0;
function frame(ts) {
  const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
  lastTs = ts;
  update(dt);
  render();
  updateUI();
  requestAnimationFrame(frame);
}

buildClock();
init();
showOverlay('STRVAL — Prototype V0', MENU_TEXT, 'Lancer la partie', startGame);
updateUI();
requestAnimationFrame(frame);

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    state, init, startGame, update, render, updateUI, train, tryPlaceBuilding,
    selectAt, rightClick, canAfford, pay, makeUnit, makeBuilding, makeEnemy,
    COSTS, WAVES, UNIT_DEFS, TRAIN_TIME,
  };
}
