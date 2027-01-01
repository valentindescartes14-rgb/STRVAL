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
};
const TRAIN_TIME = { citoyen: 5, milicien: 6, soldat: 9 };

const BUILDING_DEFS = {
  hq: { name: 'Siège', hp: 600, radius: 34, cost: null },
  caserne: { name: 'Caserne', hp: 250, radius: 26, cost: { stone: 30 } },
  transformateur: { name: 'Transformateur alimentaire', hp: 220, radius: 24, cost: { stone: 30, metal: 20 } },
  atelier: { name: 'Atelier de recherche', hp: 200, radius: 24, cost: { stone: 40, metal: 30 } },
};
const BUILD_TIME = 4;

const RESEARCH_COST = { metal: 60 };
const RESEARCH_TIME = 20;

const UNIT_DEFS = {
  citoyen: { hp: 40, speed: 65, radius: 8, color: '#8a6f4d' },
  milicien: { hp: 70, speed: 75, radius: 8, color: '#7a2e2e', damage: 6, range: 90, cooldown: 1.0, aggro: 320 },
  soldat: { hp: 140, speed: 70, radius: 9, color: '#3a3f44', damage: 14, range: 140, cooldown: 1.2, aggro: 360 },
};
const ENEMY_DEF = { hp: 50, speed: 55, radius: 8, damage: 6, cooldown: 1.0, color: '#5a1f1f' };

const CARRY = 10;
const GATHER_TIME = 2;
const GATHER_TIME_UPGRADED = 1.2;

const MENU_TEXT = `Objectif : développe ta base, teste tes unités.
Clic gauche : sélectionner — glisser : sélection multiple — double-clic : tout un type.
Clic droit : ordre (récolter, déplacer, attaquer, rentrer dans la caserne).
Construis un Transformateur pour un bonus de nourriture, un Atelier pour la recherche.
Bouton « Vague de test » pour envoyer des pillards.`;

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
  selection: [],
  buildPlacement: null,
  waveCount: 0,
  research: { tools: false },
  nextId: 1,
  mouse: { x: W / 2, y: H / 2 },
  drag: null,
  lastClick: null,
};

const elCache = {};
function byId(id) {
  if (!elCache[id]) elCache[id] = document.getElementById(id);
  return elCache[id];
}

const canvas = byId('game');
const ctx = canvas.getContext('2d');
const ui = { commandKey: null, buttons: [], digits: [], colon: null };
let bgCanvas = null;

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function makeUnit(type, x, y) {
  const d = UNIT_DEFS[type];
  return {
    id: state.nextId++, kind: 'unit', type, x, y,
    hp: d.hp, maxHp: d.hp, radius: d.radius, speed: d.speed,
    order: null, task: null, carry: null, cooldown: 0,
    face: 0, moving: false, anim: 0,
  };
}

function makeBuilding(type, x, y) {
  const d = BUILDING_DEFS[type];
  return {
    id: state.nextId++, kind: 'building', type, x, y,
    hp: d.hp, maxHp: d.hp, radius: d.radius,
    queue: [], progress: 0,
    garrison: { citoyen: 0, milicien: 0, soldat: 0 },
  };
}

function makeEnemy(x, y, wave) {
  const hp = ENEMY_DEF.hp + wave * 15;
  return {
    id: state.nextId++, kind: 'enemy', x, y,
    hp, maxHp: hp, radius: ENEMY_DEF.radius, speed: ENEMY_DEF.speed,
    cooldown: 0, target: null, wave, face: 0, moving: false, anim: 0,
  };
}

function makeNode(type, x, y, amount) {
  return { id: state.nextId++, kind: 'node', type, x, y, amount, maxAmount: amount, radius: 14 };
}

function buildBackground() {
  bgCanvas = document.createElement('canvas');
  bgCanvas.width = W;
  bgCanvas.height = H;
  const g = bgCanvas.getContext('2d');
  g.fillStyle = '#b9c4cc';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 220; i++) {
    g.fillStyle = `rgba(255, 255, 255, ${0.05 + Math.random() * 0.08})`;
    g.beginPath();
    g.arc(Math.random() * W, Math.random() * H, 2 + Math.random() * 10, 0, Math.PI * 2);
    g.fill();
  }
  for (const d of state.decor) {
    g.fillStyle = '#7d8892';
    g.fillRect(d.x, d.y, d.w, d.h);
    if (d.win) {
      g.fillStyle = '#ffb64d';
      g.fillRect(d.x + d.w / 2 - 2, d.y + 6, 4, 5);
    }
  }
  g.fillStyle = 'rgba(125, 131, 138, 0.5)';
  for (const r of state.rocks) {
    g.beginPath();
    g.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    g.fill();
  }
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
  state.selection = [];
  state.buildPlacement = null;
  state.waveCount = 0;
  state.research = { tools: false };
  state.nextId = 1;
  state.mouse = { x: W / 2, y: H / 2 };
  state.drag = null;
  state.lastClick = null;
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
  buildBackground();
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
  toast('Développe ta base. Bouton « Vague de test » pour envoyer des pillards.');
}

function lose() {
  state.mode = 'lost';
  showOverlay('Défaite', 'Ton Siège a été détruit.\nLa civilisation s’effondre...', 'Rejouer', startGame);
}

function moveToward(e, x, y, dt, stopDist) {
  const dx = x - e.x;
  const dy = y - e.y;
  const d = Math.hypot(dx, dy);
  if (d <= stopDist || d === 0) { e.moving = false; return false; }
  e.face = Math.atan2(dy, dx);
  const step = Math.min(e.speed * dt, d);
  e.x = clamp(e.x + (dx / d) * step, 10, W - 10);
  e.y = clamp(e.y + (dy / d) * step, 10, H - 10);
  e.moving = true;
  e.anim += dt;
  return true;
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

function gatherTime() { return state.research.tools ? GATHER_TIME_UPGRADED : GATHER_TIME; }

function pickDropoff(carryType, x, y) {
  let best = null;
  let bd = Infinity;
  for (const b of state.buildings) {
    if (b.type === 'hq' || (b.type === 'transformateur' && carryType === 'food')) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < bd) { bd = d; best = b; }
    }
  }
  return best;
}

function updateGarrison(u, dt) {
  const b = state.buildings.find(b => b.id === u.order.targetId);
  if (!b) { u.order = null; return; }
  moveToward(u, b.x, b.y, dt, b.radius + 6);
  if (dist(u, b) < b.radius + 12) {
    b.garrison[u.type] = (b.garrison[u.type] || 0) + 1;
    u.hp = 0;
    state.selection = state.selection.filter(e => e !== u);
  }
}

function updateCitoyen(u, dt) {
  u.moving = false;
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
        const b = makeBuilding(o.buildType, o.x, o.y);
        state.buildings.push(b);
        u.hp = 0;
        state.selection = state.selection.filter(e => e !== u);
        toast(`${BUILDING_DEFS[o.buildType].name} construite !`);
      }
    }
    return;
  }
  if (o.type === 'gather') {
    const node = state.nodes.find(n => n.id === o.nodeId);
    if (u.carry && u.carry.amount > 0) {
      const target = pickDropoff(u.carry.type, u.x, u.y);
      if (!target) { u.carry = null; u.order = null; return; }
      moveToward(u, target.x, target.y, dt, target.radius + 10);
      if (dist(u, target) < target.radius + 14) {
        let amt = u.carry.amount;
        if (target.type === 'transformateur') amt = Math.ceil(amt * 1.5);
        state.resources[u.carry.type] += amt;
        u.carry = null;
        u.task = null;
      }
      return;
    }
    if (!node || node.amount <= 0) { u.order = null; u.task = null; return; }
    if (u.task && u.task.phase === 'gathering') {
      u.task.timer += dt;
      if (u.task.timer >= gatherTime()) {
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
  u.moving = false;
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
    u.face = Math.atan2(target.y - u.y, target.x - u.x);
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
  e.moving = false;
  e.cooldown = Math.max(0, e.cooldown - dt);
  if (!e.target || e.target.hp <= 0) e.target = nearestTarget(e);
  const t = e.target;
  if (!t) return;
  const stop = (t.radius || 8) + 12;
  if (dist(e, t) > stop) moveToward(e, t.x, t.y, dt, stop);
  else if (e.cooldown <= 0) {
    e.face = Math.atan2(t.y - e.y, t.x - e.x);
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
    if (item.type === 'recherche_outils') {
      state.research.tools = true;
      toast('Outils améliorés : récolte plus rapide !');
      return;
    }
    const x = clamp(b.x + b.radius + 18, 20, W - 20);
    const y = clamp(b.y + 10, 20, H - 20);
    state.units.push(makeUnit(item.type, x, y));
    toast(`${LABELS[item.type]} recruté`);
  }
}

function spawnWave(n) {
  const count = Math.min(2 + n * 2, 24);
  for (let i = 0; i < count; i++) {
    const side = Math.floor(Math.random() * 3);
    let x;
    let y;
    if (side === 0) { x = W - 20; y = 40 + Math.random() * (H - 80); }
    else if (side === 1) { x = 40 + Math.random() * (W - 80); y = 20; }
    else { x = 40 + Math.random() * (W - 80); y = H - 20; }
    state.enemies.push(makeEnemy(x, y, n));
  }
  toast(`Vague de test ${n} : ${count} pillards arrivent !`);
}

function sendTestWave() {
  if (state.mode !== 'playing') return;
  state.waveCount++;
  spawnWave(state.waveCount);
}

function update(dt) {
  if (state.mode !== 'playing') return;
  state.time += dt;
  for (const u of state.units) {
    if (u.order && u.order.type === 'garrison') { updateGarrison(u, dt); continue; }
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
  state.selection = state.selection.filter(e => e.hp > 0);
  if (!state.buildings.some(b => b.type === 'hq')) lose();
}

function unitAt(x, y) {
  let found = null;
  for (const u of state.units) {
    if (Math.hypot(u.x - x, u.y - y) <= u.radius + 5) found = u;
  }
  return found;
}

function buildingAt(x, y) {
  let found = null;
  for (const b of state.buildings) {
    if (Math.hypot(b.x - x, b.y - y) <= b.radius) found = b;
  }
  return found;
}

function boxSelect(drag) {
  const x1 = Math.min(drag.x1, drag.x2);
  const x2 = Math.max(drag.x1, drag.x2);
  const y1 = Math.min(drag.y1, drag.y2);
  const y2 = Math.max(drag.y1, drag.y2);
  state.selection = state.units.filter(u => u.x >= x1 && u.x <= x2 && u.y >= y1 && u.y <= y2);
}

function selectedUnits() {
  return state.selection.filter(e => e.kind === 'unit');
}

function rightClick(x, y) {
  if (state.buildPlacement) { state.buildPlacement = null; return; }
  const units = selectedUnits();
  if (!units.length) return;
  const enemy = state.enemies.find(e => Math.hypot(e.x - x, e.y - y) <= e.radius + 6);
  const node = state.nodes.find(n => n.amount > 0 && Math.hypot(n.x - x, n.y - y) <= n.radius + 6);
  const building = buildingAt(x, y);
  const n = units.length;
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  units.forEach((u, i) => {
    const ox = ((i % cols) - (cols - 1) / 2) * 22;
    const oy = (Math.floor(i / cols) - (rows - 1) / 2) * 22;
    if (building && building.type === 'caserne' && !u.carry) {
      u.order = { type: 'garrison', targetId: building.id };
      u.task = null;
    } else if (u.type === 'citoyen') {
      if (node) { u.order = { type: 'gather', nodeId: node.id }; u.task = null; }
      else { u.order = { type: 'move', x: clamp(x + ox, 10, W - 10), y: clamp(y + oy, 10, H - 10) }; u.task = null; }
    } else if (enemy) {
      u.order = { type: 'attack', targetId: enemy.id };
    } else {
      u.order = { type: 'move', x: clamp(x + ox, 10, W - 10), y: clamp(y + oy, 10, H - 10) };
    }
  });
}

function tryPlaceBuilding(x, y, type) {
  const s = state.selection;
  if (s.length !== 1 || s[0].kind !== 'unit' || s[0].type !== 'citoyen') { state.buildPlacement = null; return; }
  const def = BUILDING_DEFS[type];
  if (x < 30 || x > W - 30 || y < 30 || y > H - 30) { toast('Emplacement invalide'); return; }
  for (const b of state.buildings) {
    if (dist(b, { x, y }) < b.radius + def.radius + 10) { toast('Trop proche d’un bâtiment'); return; }
  }
  if (!canAfford(def.cost)) { toast('Ressources insuffisantes'); state.buildPlacement = null; return; }
  pay(def.cost);
  const u = s[0];
  u.order = { type: 'build', buildType: type, x, y };
  u.task = null;
  state.buildPlacement = null;
}

function train(b, type) {
  if (!b || b.kind !== 'building') return;
  if (b.type === 'hq' && type !== 'citoyen') return;
  if (b.type === 'caserne' && type === 'citoyen') return;
  if (b.queue.length >= 5) { toast('File d’attente pleine'); return; }
  if (type === 'soldat' && (b.garrison.citoyen || 0) < 1) {
    toast('Il faut un Citoyen dans la garnison de la caserne');
    return;
  }
  const cost = COSTS[type];
  if (!canAfford(cost)) { toast('Ressources insuffisantes'); return; }
  pay(cost);
  if (type === 'soldat') b.garrison.citoyen--;
  b.queue.push({ type, time: TRAIN_TIME[type] });
}

function research(b) {
  if (!b || b.type !== 'atelier') return;
  if (state.research.tools) { toast('Recherche déjà terminée'); return; }
  if (b.queue.some(q => q.type === 'recherche_outils')) { toast('Recherche en cours'); return; }
  if (!canAfford(RESEARCH_COST)) { toast('Ressources insuffisantes'); return; }
  pay(RESEARCH_COST);
  b.queue.push({ type: 'recherche_outils', time: RESEARCH_TIME });
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}

let dragStart = null;

canvas.addEventListener('mousedown', (e) => {
  if (state.mode !== 'playing') return;
  const p = canvasPos(e);
  if (e.button === 0) {
    if (state.buildPlacement) { tryPlaceBuilding(p.x, p.y, state.buildPlacement); return; }
    dragStart = p;
    state.drag = { x1: p.x, y1: p.y, x2: p.x, y2: p.y };
  } else if (e.button === 2) {
    rightClick(p.x, p.y);
  }
});
canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  state.mouse.x = p.x;
  state.mouse.y = p.y;
  if (state.drag) { state.drag.x2 = p.x; state.drag.y2 = p.y; }
});
canvas.addEventListener('mouseup', (e) => {
  if (e.button !== 0 || !dragStart || state.mode !== 'playing') { dragStart = null; state.drag = null; return; }
  const drag = state.drag;
  dragStart = null;
  state.drag = null;
  if (!drag) return;
  const w = Math.abs(drag.x2 - drag.x1);
  const h = Math.abs(drag.y2 - drag.y1);
  if (w > 8 || h > 8) { boxSelect(drag); return; }
  const u = unitAt(drag.x1, drag.y1);
  if (u) {
    const now = Date.now();
    if (state.lastClick && state.lastClick.id === u.id && now - state.lastClick.time < 350) {
      state.selection = state.units.filter(x => x.type === u.type);
    } else {
      state.selection = [u];
    }
    state.lastClick = { id: u.id, time: now };
  } else {
    const b = buildingAt(drag.x1, drag.y1);
    state.selection = b ? [b] : [];
  }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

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

function addCommand(label, onClick, cost, extra) {
  const b = document.createElement('button');
  b.textContent = label;
  b.addEventListener('click', onClick);
  byId('commands').appendChild(b);
  ui.buttons.push({ el: b, cost, extra });
}

function startPlacement(type) {
  if (canAfford(BUILDING_DEFS[type].cost)) {
    state.buildPlacement = type;
    toast(`Clique sur la carte pour placer : ${BUILDING_DEFS[type].name} (clic droit pour annuler).`);
  }
}

function rebuildCommands() {
  const s = state.selection;
  const commands = byId('commands');
  commands.innerHTML = '';
  ui.buttons = [];
  if (s.length !== 1) return;
  const e = s[0];
  if (e.kind === 'unit') {
    if (e.type === 'citoyen') {
      for (const type of ['caserne', 'transformateur', 'atelier']) {
        const def = BUILDING_DEFS[type];
        const costTxt = RES.filter(r => def.cost[r]).map(r => `${def.cost[r]} ${RES_LABEL[r].toLowerCase()}`).join(' / ');
        addCommand(`Bâtir : ${def.name} (${costTxt})`, () => startPlacement(type), def.cost);
      }
    }
    return;
  }
  if (e.type === 'hq') {
    addCommand(`Recruter un Citoyen (${COSTS.citoyen.food} nourriture)`, () => train(e, 'citoyen'), COSTS.citoyen);
  } else if (e.type === 'caserne') {
    addCommand(
      `Recruter un Milicien (${COSTS.milicien.food}N / ${COSTS.milicien.metal}M)`,
      () => train(e, 'milicien'),
      COSTS.milicien
    );
    addCommand(
      `Recruter un Soldat (1 Citoyen + ${COSTS.soldat.food}N / ${COSTS.soldat.metal}M / ${COSTS.soldat.stone}P)`,
      () => train(e, 'soldat'),
      COSTS.soldat,
      () => (e.garrison.citoyen || 0) > 0
    );
  } else if (e.type === 'atelier') {
    addCommand(
      `Rechercher : outils améliorés (${RESEARCH_COST.metal} métal)`,
      () => research(e),
      RESEARCH_COST,
      () => !state.research.tools && !e.queue.some(q => q.type === 'recherche_outils')
    );
  }
}

function garrisonTotal(b) {
  return (b.garrison.citoyen || 0) + (b.garrison.milicien || 0) + (b.garrison.soldat || 0);
}

function computeInfo() {
  const s = state.selection;
  if (!s.length) return 'Aucune sélection — clic gauche : sélectionner, glisser : sélection multiple.';
  if (s.length > 1) {
    const counts = {};
    for (const e of s) {
      const k = e.kind === 'unit' ? LABELS[e.type] : BUILDING_DEFS[e.type].name;
      counts[k] = (counts[k] || 0) + 1;
    }
    const txt = Object.entries(counts).map(([k, v]) => `${v} ${k}${v > 1 ? 's' : ''}`).join(', ');
    return `${s.length} éléments sélectionnés (${txt}) — clic droit pour ordonner le groupe`;
  }
  const e = s[0];
  if (e.kind === 'unit') {
    const base = `${LABELS[e.type]} — PV ${Math.ceil(e.hp)}/${e.maxHp} — `;
    if (e.type === 'citoyen') {
      if (e.carry) return base + `transport ${e.carry.amount} ${RES_LABEL[e.carry.type].toLowerCase()}`;
      if (e.order && e.order.type === 'gather') return base + 'récolte en cours';
      if (e.order && e.order.type === 'build') return base + 'construction en cours';
      if (e.order && e.order.type === 'garrison') return base + 'rentre dans la caserne';
      return base + 'clic droit sur une ressource pour récolter';
    }
    return base + (e.order && e.order.type === 'attack' ? 'attaque en cours' : 'clic droit sur un ennemi pour attaquer');
  }
  const def = BUILDING_DEFS[e.type];
  let txt = `${def.name} — PV ${Math.ceil(e.hp)}/${e.maxHp}`;
  if (e.type === 'caserne') {
    txt += ` — Garnison : ${garrisonTotal(e)} (${e.garrison.citoyen || 0} citoyens)`;
  }
  if (e.type === 'atelier') {
    txt += state.research.tools ? ' — Outils améliorés : recherche terminée' : ' — Aucune recherche terminée';
  }
  if (e.queue.length) {
    const item = e.queue[0];
    const label = item.type === 'recherche_outils' ? 'Recherche outils' : LABELS[item.type];
    txt += ` — file : ${label} ${Math.floor(e.progress || 0)}/${item.time}s`;
    if (e.queue.length > 1) txt += ` (+${e.queue.length - 1} en attente)`;
  }
  return txt;
}

function updateCommandState() {
  const s = state.selection;
  const key = s.length === 1 ? s[0].id + '|' + s[0].kind : 'group|' + s.length;
  if (key !== ui.commandKey) {
    ui.commandKey = key;
    rebuildCommands();
  }
  byId('selection-info').textContent = computeInfo();
  for (const b of ui.buttons) {
    b.el.disabled = (b.cost && !canAfford(b.cost)) || (b.extra && !b.extra());
  }
}

function updateUI() {
  byId('res-food').textContent = Math.floor(state.resources.food);
  byId('res-metal').textContent = Math.floor(state.resources.metal);
  byId('res-stone').textContent = Math.floor(state.resources.stone);
  byId('pop').textContent = state.units.length;
  byId('wave-info').textContent = `Vagues de test : ${state.waveCount} — ${state.enemies.length} pillards`;
  updateClock();
  updateCommandState();
}

function healthBar(e) {
  if (e.hp >= e.maxHp) return;
  const w = 24;
  const f = Math.max(0, e.hp / e.maxHp);
  const x = e.x - w / 2;
  const y = e.y - (e.radius || 10) - 12;
  ctx.fillStyle = '#2c2113';
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = f > 0.5 ? '#7aa85a' : f > 0.25 ? '#d0a040' : '#a04040';
  ctx.fillRect(x, y, w * f, 4);
}

function drawShadow(x, y, r) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, r + 2, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawLegs(e) {
  if (!e.moving) return;
  const swing = Math.sin(e.anim * 10) * 3;
  ctx.strokeStyle = '#2c2113';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(e.x - 2, e.y + 2);
  ctx.lineTo(e.x - 2 + swing, e.y + 9);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(e.x + 2, e.y + 2);
  ctx.lineTo(e.x + 2 - swing, e.y + 9);
  ctx.stroke();
}

function drawGear(x, y, r, teeth, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  for (let i = 0; i < teeth; i++) {
    ctx.rotate((Math.PI * 2) / teeth);
    ctx.fillRect(r - 2, -2, 6, 4);
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2113';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSmoke(x, y) {
  for (let i = 0; i < 3; i++) {
    const t = (state.time * 0.5 + i / 3) % 1;
    ctx.fillStyle = `rgba(210, 210, 210, ${0.35 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(x + Math.sin(t * 6 + i) * 4, y - t * 30, 3 + t * 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNode(n) {
  drawShadow(n.x, n.y, n.radius - 4);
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
  drawShadow(b.x, b.y + b.radius * 0.5, b.radius);
  if (b.type === 'hq') {
    ctx.fillStyle = '#4a4f55';
    ctx.fillRect(b.x - 34, b.y - 30, 68, 60);
    ctx.strokeStyle = '#a07830';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x - 34, b.y - 30, 68, 60);
    drawGear(b.x, b.y, 12, 8, state.time * 0.3, '#ffb64d');
    ctx.fillStyle = '#ffb64d';
    ctx.fillRect(b.x - 28, b.y + 18, 8, 8);
    ctx.fillRect(b.x + 20, b.y + 18, 8, 8);
    ctx.fillStyle = '#2c2113';
    ctx.fillRect(b.x + 18, b.y - 46, 10, 20);
    drawSmoke(b.x + 23, b.y - 46);
  } else if (b.type === 'caserne') {
    ctx.fillStyle = '#4a3b2a';
    ctx.fillRect(b.x - 26, b.y - 22, 52, 44);
    ctx.strokeStyle = '#a07830';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x - 26, b.y - 22, 52, 44);
    ctx.fillStyle = '#7a2e2e';
    ctx.fillRect(b.x - 26, b.y - 22, 52, 8);
    ctx.fillStyle = '#2c2113';
    ctx.fillRect(b.x - 6, b.y + 10, 12, 12);
    ctx.strokeStyle = '#9aa4ad';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x + 12, b.y - 10);
    ctx.lineTo(b.x + 22, b.y + 2);
    ctx.moveTo(b.x + 22, b.y - 10);
    ctx.lineTo(b.x + 12, b.y + 2);
    ctx.stroke();
    ctx.fillStyle = '#ffb64d';
    ctx.font = '10px monospace';
    ctx.fillText(`G${garrisonTotal(b)}`, b.x - 26, b.y - 26);
  } else if (b.type === 'transformateur') {
    ctx.fillStyle = '#6b4f2a';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a07830';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#3a2c18';
    ctx.fillRect(b.x + 16, b.y - 6, 16, 8);
    ctx.fillStyle = '#ffb64d';
    ctx.beginPath();
    ctx.arc(b.x - 6, b.y - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c2113';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.x - 6, b.y - 4);
    ctx.lineTo(b.x - 6 + Math.cos(state.time) * 4, b.y - 4 + Math.sin(state.time) * 4);
    ctx.stroke();
    ctx.fillStyle = '#2c2113';
    ctx.fillRect(b.x - 4, b.y - 30, 8, 12);
    drawSmoke(b.x, b.y - 30);
  } else if (b.type === 'atelier') {
    ctx.fillStyle = '#3a3f44';
    ctx.fillRect(b.x - 24, b.y - 20, 48, 40);
    ctx.strokeStyle = '#a07830';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x - 24, b.y - 20, 48, 40);
    drawGear(b.x, b.y, 12, 10, -state.time * 0.5, '#9aa4ad');
    ctx.fillStyle = '#ffb64d';
    ctx.fillRect(b.x - 20, b.y + 12, 6, 6);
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
  drawShadow(u.x, u.y, d.radius);
  if (state.selection.includes(u)) {
    ctx.strokeStyle = '#ffb64d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(u.x, u.y, d.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawLegs(u);
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.arc(u.x, u.y, d.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (u.type === 'milicien') {
    ctx.fillStyle = '#c04040';
    ctx.fillRect(u.x - d.radius, u.y - 2, 4, 4);
  }
  const hx = u.x + Math.cos(u.face) * 3;
  const hy = u.y + Math.sin(u.face) * 3 - 2;
  ctx.fillStyle = '#d8b08a';
  ctx.beginPath();
  ctx.arc(hx, hy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1712';
  ctx.beginPath();
  ctx.ellipse(hx, hy - 2, 5, 2.5, u.face, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = u.type === 'citoyen' ? '#6b4f2a' : '#2c2113';
  ctx.lineWidth = 2;
  const len = u.type === 'soldat' ? d.radius + 12 : d.radius + 7;
  ctx.beginPath();
  ctx.moveTo(u.x, u.y);
  ctx.lineTo(u.x + Math.cos(u.face) * len, u.y + Math.sin(u.face) * len);
  ctx.stroke();
  if (u.carry) {
    ctx.fillStyle = RES_COLORS[u.carry.type];
    ctx.beginPath();
    ctx.arc(u.x, u.y - d.radius - 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  healthBar(u);
}

function drawEnemy(e) {
  drawShadow(e.x, e.y, e.radius);
  drawLegs(e);
  ctx.fillStyle = ENEMY_DEF.color;
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#141010';
  ctx.beginPath();
  ctx.ellipse(e.x, e.y - 2, 5, 2.5, e.face, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#141010';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(e.x, e.y);
  ctx.lineTo(e.x + Math.cos(e.face) * (e.radius + 8), e.y + Math.sin(e.face) * (e.radius + 8));
  ctx.stroke();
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
  const def = BUILDING_DEFS[state.buildPlacement];
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#4a3b2a';
  ctx.fillRect(state.mouse.x - def.radius, state.mouse.y - def.radius * 0.8, def.radius * 2, def.radius * 1.6);
  ctx.globalAlpha = 1;
}

function drawSelectionBox() {
  const d = state.drag;
  if (!d) return;
  const x = Math.min(d.x1, d.x2);
  const y = Math.min(d.y1, d.y2);
  const w = Math.abs(d.x2 - d.x1);
  const h = Math.abs(d.y2 - d.y1);
  if (w < 4 && h < 4) return;
  ctx.fillStyle = 'rgba(255, 182, 77, 0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffb64d';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function render() {
  if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0);
  for (const n of state.nodes) if (n.amount > 0) drawNode(n);
  const drawables = [...state.buildings, ...state.units, ...state.enemies].sort((a, b) => a.y - b.y);
  for (const d of drawables) {
    if (d.kind === 'building') drawBuilding(d);
    else if (d.kind === 'unit') drawUnit(d);
    else drawEnemy(d);
  }
  drawEffects();
  if (state.buildPlacement) drawGhost();
  drawSelectionBox();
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
byId('btn-wave').addEventListener('click', sendTestWave);
showOverlay('STRVAL — Prototype V0.1', MENU_TEXT, 'Lancer la partie', startGame);
updateUI();
requestAnimationFrame(frame);

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    state, init, startGame, update, render, updateUI, train, research,
    tryPlaceBuilding, rightClick, boxSelect, sendTestWave, canAfford, pay,
    BUILDING_DEFS, UNIT_DEFS, COSTS, TRAIN_TIME, RESEARCH_COST,
  };
}
