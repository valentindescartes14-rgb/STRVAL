'use strict';

const W = 1920;
const H = 1200;
const CANVAS_W = 1200;
const CANVAS_H = 700;
const ISO_S = 0.36;
const ISO_OX = 462;
const ISO_OY = 30;

const RES = ['food', 'metal', 'stone'];
const RES_LABEL = { food: 'Nourriture', metal: 'Métal', stone: 'Pierre' };
const RES_COLORS = { food: '#8a9a3a', metal: '#b0bec5', stone: '#7d838a' };
const PALETTE = {
  charbon: '#252522',
  metalSombre: '#45433D',
  brunCuir: '#493529',
  cuivreVieilli: '#785536',
  rougeImperial: '#702E29',
  neigeSale: '#A9ADB0',
  ambre: '#FFB45C',
};
const LABELS = { citoyen: 'Citoyen', milicien: 'Milicien', soldat: 'Soldat', berserk: 'Berserk' };

const AGES = ['Âge du Cuivre', 'Âge du Laiton', 'Âge de la Vapeur', 'Âge des Ions', 'Âge du Plasma'];
const ADVANCE_COST = [
  { stone: 100, metal: 50 },
  { stone: 200, metal: 150 },
  { stone: 300, metal: 250, food: 200 },
  { stone: 400, metal: 400, food: 300 },
];

const COSTS = {
  citoyen: { food: 30 },
  milicien: { food: 50, metal: 25 },
  soldat: { food: 80, metal: 50, stone: 30 },
  berserk: { food: 200, metal: 150, stone: 100 },
};
const TRAIN_TIME = { citoyen: 5, milicien: 6, soldat: 9, berserk: 15 };

const BUILDING_DEFS = {
  hq: { name: 'Siège', hp: 600, radius: 51, cost: null, h: 46, color: '#4a4f55' },
  caserne: { name: 'Caserne', hp: 250, radius: 39, cost: { stone: 30 }, h: 34, color: '#7a2e2e' },
  transformateur: { name: 'Transformateur', hp: 220, radius: 36, cost: { stone: 30, metal: 20 }, h: 30, color: '#6b4f2a' },
  atelier: { name: 'Atelier de recherche', hp: 200, radius: 36, cost: { stone: 40, metal: 30 }, h: 32, color: '#3a3f44' },
  ferme: { name: 'Ferme', hp: 180, radius: 33, cost: { stone: 20 }, h: 26, color: '#7a8c3a', produce: { res: 'food', rate: 1.2 }, workers: 1 },
  mine: { name: 'Mine', hp: 220, radius: 33, cost: { stone: 30, metal: 20 }, h: 30, color: '#7d838a', produce: { res: 'metal', rate: 0.8 }, workers: 2 },
  carriere: { name: 'Carrière', hp: 200, radius: 33, cost: { metal: 20 }, h: 26, color: '#8a8f96', produce: { res: 'stone', rate: 0.8 }, workers: 2 },
  tesla: { name: 'Tour Tesla', hp: 240, radius: 30, cost: { metal: 50, stone: 30 }, h: 44, color: '#ffb64d', tower: { range: 180, damage: 10, cooldown: 1.5 }, minAge: 2 },
  mur: { name: 'Mur', hp: 400, radius: 14, cost: { stone: 10 }, h: 14, color: '#45433D' },
};
const BUILD_ORDER = ['caserne', 'transformateur', 'atelier', 'ferme', 'mine', 'carriere', 'tesla', 'mur'];
const BUILD_TIME = 4;

const RESEARCH_COST = { metal: 60 };
const RESEARCH_TIME = 20;
const UPGRADE_TIME = 10;
const CONVERT_COOLDOWN = 3;
const MAX_LEVEL = 3;
const ENTRAINEMENT_COST = { food: 100, metal: 80 };
const ENTRAINEMENT_TIME = 15;
const MAX_MILITARY_LEVEL = 3;
const GAME_SPEED = 1.5;
const AGE_ACCENTS = ['#b87333', '#a07830', '#9aa4ad', '#7fd4ff', '#c77dff'];
const TESLA_UPGRADES = {
  damage: { label: 'Dégâts', cost: { metal: 40, stone: 20 }, time: 8, max: 3 },
  range: { label: 'Portée', cost: { metal: 30, stone: 30 }, time: 8, max: 3 },
};

const RECIPES = [
  { from: 'food', to: 'metal', fromAmt: 20, toAmt: 10, label: '20 Nourriture → 10 Métal' },
  { from: 'metal', to: 'stone', fromAmt: 20, toAmt: 10, label: '20 Métal → 10 Pierre' },
  { from: 'stone', to: 'food', fromAmt: 20, toAmt: 10, label: '20 Pierre → 10 Nourriture' },
];

const UNIT_DEFS = {
  citoyen: { hp: 40, speed: 65, radius: 8, color: '#8a6f4d' },
  milicien: { hp: 70, speed: 75, radius: 8, color: '#7a2e2e', damage: 6, range: 90, cooldown: 1.0, aggro: 320 },
  soldat: { hp: 140, speed: 70, radius: 9, color: '#3a3f44', damage: 14, range: 140, cooldown: 1.2, aggro: 360 },
  berserk: { hp: 400, speed: 55, radius: 11, color: '#2c2113', damage: 30, range: 60, cooldown: 1.5, aggro: 300 },
};
const ENEMY_DEF = { hp: 50, speed: 55, radius: 8, damage: 6, cooldown: 1.0, color: '#5a1f1f' };

const CARRY = 10;
const GATHER_TIME = 2;
const GATHER_TIME_UPGRADED = 1.2;

const MENU_TEXT = `Objectif : développe ta base, fais évoluer ta civilisation.
Clic gauche : sélectionner — glisser : sélection multiple — double-clic : tout un type.
Clic droit : ordre (récolter, déplacer, attaquer, affecter des ouvriers aux bâtiments).
Les bâtiments productifs ne tournent que avec des ouvriers affectés.
Fais évoluer les Âges depuis le Siège. Bouton « Vague de test » pour les pillards.`;

const state = {
  mode: 'menu',
  time: 0,
  resources: { food: 100, metal: 60, stone: 80 },
  units: [],
  buildings: [],
  enemies: [],
  nodes: [],
  effects: [],
  sites: [],
  rocks: [],
  selection: [],
  buildPlacement: null,
  waveCount: 0,
  research: { tools: false },
  age: 1,
  militaryLevel: 0,
  convertMult: 1,
  nextId: 1,
  mouse: { x: CANVAS_W / 2, y: CANVAS_H / 2 },
  mouseWorld: { x: W / 2, y: H / 2 },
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
const ui = { commandKey: null, buttons: [], digits: [], colon: null, prodVisible: false, prodButtons: [] };
let bgCanvas = null;
let prodSignature = '';

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}

function project(x, y) {
  return { sx: (x - y) * ISO_S + ISO_OX, sy: (x + y) * 0.5 * ISO_S + ISO_OY };
}

function unproject(sx, sy) {
  const a = (sx - ISO_OX) / ISO_S;
  const b = (sy - ISO_OY) / (0.5 * ISO_S);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

function screenFacing(face) {
  const dx = Math.cos(face);
  const dy = Math.sin(face);
  return Math.atan2((dx + dy) * 0.5, dx - dy);
}

function ageMultiplier() { return 1 + 0.25 * (state.age - 1); }
function ageAccent() { return AGE_ACCENTS[Math.min(state.age, AGE_ACCENTS.length) - 1]; }
function maxBuildings() { return 8 + state.age * 2; }
function workerCap(b) {
  const def = BUILDING_DEFS[b.type];
  if (!def.produce) return 0;
  return def.workers + (b.level - 1);
}

function makeUnit(type, x, y) {
  const d = UNIT_DEFS[type];
  const mil = type === 'soldat' ? state.militaryLevel : 0;
  const maxHp = Math.round(d.hp * (1 + 0.25 * mil));
  const speed = d.speed * (1 + 0.15 * mil);
  return {
    id: state.nextId++, kind: 'unit', type, x, y,
    hp: maxHp, maxHp, radius: d.radius, speed,
    order: null, task: null, carry: null, cooldown: 0,
    face: 0, moving: false, anim: 0,
  };
}

function makeBuilding(type, x, y) {
  const d = BUILDING_DEFS[type];
  return {
    id: state.nextId++, kind: 'building', type, x, y,
    hp: d.hp, maxHp: d.hp, radius: d.radius,
    queue: [], progress: 0, cooldown: 0, level: 1,
    tesla: { damage: 0, range: 0 },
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
  bgCanvas.width = CANVAS_W;
  bgCanvas.height = CANVAS_H;
  const g = bgCanvas.getContext('2d');
  g.fillStyle = '#9fadb8';
  g.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const ts = 60;
  for (let tx = 0; tx < W; tx += ts) {
    for (let ty = 0; ty < H; ty += ts) {
      const p1 = project(tx, ty);
      const p2 = project(tx + ts, ty);
      const p3 = project(tx + ts, ty + ts);
      const p4 = project(tx, ty + ts);
      g.fillStyle = (tx / ts + ty / ts) % 2 === 0 ? '#b9c4cc' : '#b2bec7';
      g.beginPath();
      g.moveTo(p1.sx, p1.sy);
      g.lineTo(p2.sx, p2.sy);
      g.lineTo(p3.sx, p3.sy);
      g.lineTo(p4.sx, p4.sy);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(140, 155, 168, 0.35)';
      g.stroke();
    }
  }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(255, 255, 255, ${0.05 + Math.random() * 0.08})`;
    g.beginPath();
    g.arc(Math.random() * CANVAS_W, Math.random() * CANVAS_H, 2 + Math.random() * 8, 0, Math.PI * 2);
    g.fill();
  }
  for (const r of state.rocks) {
    const p = project(r.x, r.y);
    g.fillStyle = 'rgba(125, 131, 138, 0.6)';
    g.beginPath();
    g.ellipse(p.sx, p.sy, r.r * 1.4, r.r * 0.7, 0, 0, Math.PI * 2);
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
  state.sites = [];
  state.rocks = [];
  state.selection = [];
  state.buildPlacement = null;
  state.waveCount = 0;
  state.research = { tools: false };
  state.age = 1;
  state.militaryLevel = 0;
  state.convertMult = 1;
  state.nextId = 1;
  state.mouse = { x: CANVAS_W / 2, y: CANVAS_H / 2 };
  state.mouseWorld = { x: W / 2, y: H / 2 };
  state.drag = null;
  state.lastClick = null;
  state.buildings.push(makeBuilding('hq', 600, 600));
  for (const [x, y] of [[800, 560], [840, 560], [800, 640], [840, 640]]) {
    state.units.push(makeUnit('citoyen', x, y));
  }
  const nodeLayout = [
    ['food', 1440, 220], ['food', 1680, 640], ['food', 1400, 1000], ['food', 1000, 200],
    ['metal', 240, 220], ['metal', 220, 960], ['metal', 480, 1100], ['metal', 1800, 200],
    ['stone', 1040, 160], ['stone', 1760, 1060], ['stone', 1040, 1080], ['stone', 600, 1100],
  ];
  for (const [t, x, y] of nodeLayout) state.nodes.push(makeNode(t, x, y, 400));
  for (let i = 0; i < 24; i++) {
    state.rocks.push({ x: Math.random() * W, y: Math.random() * H, r: 3 + Math.random() * 5 });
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

function separateUnits() {
  const all = state.units.concat(state.enemies);
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minD = a.radius + b.radius + 2;
      if (d > 0 && d < minD) {
        const push = (minD - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x = clamp(a.x - nx * push, 10, W - 10);
        a.y = clamp(a.y - ny * push, 10, H - 10);
        b.x = clamp(b.x + nx * push, 10, W - 10);
        b.y = clamp(b.y + ny * push, 10, H - 10);
      }
    }
  }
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

function garrisonTotal(b) {
  return (b.garrison.citoyen || 0) + (b.garrison.milicien || 0) + (b.garrison.soldat || 0);
}

function productionRate(b) {
  const def = BUILDING_DEFS[b.type];
  if (!def.produce) return 0;
  const workers = garrisonTotal(b);
  if (!workers) return 0;
  return def.produce.rate * workers * (1 + 0.5 * (b.level - 1)) * ageMultiplier();
}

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
    const def = BUILDING_DEFS[b.type];
    if (def.produce && garrisonTotal(b) >= workerCap(b)) { u.order = null; return; }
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
    const site = state.sites.find(s => s.id === o.siteId);
    if (!site) { u.order = null; return; }
    moveToward(u, site.x, site.y, dt, 10);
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

function updateSites(dt) {
  for (const site of state.sites) {
    const builders = state.units.filter(u => u.order && u.order.type === 'build' && u.order.siteId === site.id && dist(u, site) < 26);
    if (!builders.length) continue;
    site.progress += dt * builders.length;
    if (site.progress >= BUILD_TIME) {
      const b = makeBuilding(site.type, site.x, site.y);
      state.buildings.push(b);
      for (const u of builders) {
        u.hp = 0;
        state.selection = state.selection.filter(e => e !== u);
      }
      toast(`${BUILDING_DEFS[site.type].name} construit !`);
      site.done = true;
    }
  }
  state.sites = state.sites.filter(s => !s.done);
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
        const dmg = u.type === 'soldat' ? d.damage * (1 + 0.25 * state.militaryLevel) : d.damage;
        dealDamage(target, dmg);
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
  let speedMul = 1;
  for (const b of state.buildings) {
    if (b.type === 'mur' && dist(e, b) < 70) { speedMul = 0.5; break; }
  }
  e.speed = ENEMY_DEF.speed * speedMul;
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

function updateTower(b, dt) {
  const def = BUILDING_DEFS[b.type];
  if (b.cooldown > 0) return;
  const range = def.tower.range * (1 + 0.2 * b.tesla.range);
  const damage = def.tower.damage * (1 + 0.3 * b.tesla.damage);
  let best = null;
  let bd = range;
  for (const e of state.enemies) {
    const d = dist(b, e);
    if (d < bd) { bd = d; best = e; }
  }
  if (best) {
    dealDamage(best, damage);
    state.effects.push({ type: 'beam', x1: b.x, y1: b.y, x2: best.x, y2: best.y, ttl: 0.25, max: 0.25 });
    b.cooldown = def.tower.cooldown;
  }
}

function updateProduction(b, dt) {
  b.cooldown = Math.max(0, b.cooldown - dt);
  const def = BUILDING_DEFS[b.type];
  const rate = productionRate(b);
  if (rate > 0) state.resources[def.produce.res] += rate * dt;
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
    if (item.type === 'upgrade') {
      b.level++;
      toast(`${def.name} passe au niveau ${b.level} !`);
      return;
    }
    if (item.type === 'tesla_damage' || item.type === 'tesla_range') {
      const kind = item.type === 'tesla_damage' ? 'damage' : 'range';
      b.tesla[kind]++;
      toast(`Tour Tesla ${kind === 'damage' ? 'dégâts' : 'portée'} niveau ${b.tesla[kind]} !`);
      return;
    }
    if (item.type === 'entrainement') {
      state.militaryLevel++;
      for (const u of state.units) {
        if (u.type !== 'soldat') continue;
        const base = UNIT_DEFS.soldat;
        const newMax = Math.round(base.hp * (1 + 0.25 * state.militaryLevel));
        u.hp += newMax - u.maxHp;
        u.maxHp = newMax;
        u.speed = base.speed * (1 + 0.15 * state.militaryLevel);
      }
      toast(`Entraînement Soldat niveau ${state.militaryLevel} !`);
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
  updateSites(dt);
  for (const e of state.enemies) updateEnemy(e, dt);
  separateUnits();
  for (const b of state.buildings) {
    updateProduction(b, dt);
    if (BUILDING_DEFS[b.type].tower) updateTower(b, dt);
  }
  for (const f of state.effects) f.ttl -= dt;
  state.units = state.units.filter(u => u.hp > 0);
  state.enemies = state.enemies.filter(e => e.hp > 0);
  state.buildings = state.buildings.filter(b => b.hp > 0);
  state.effects = state.effects.filter(f => f.ttl > 0);
  state.selection = state.selection.filter(e => e.hp > 0);
  if (!state.buildings.some(b => b.type === 'hq')) lose();
}

function unitAtScreen(sx, sy) {
  let found = null;
  for (const u of state.units) {
    const p = project(u.x, u.y);
    if (Math.abs(sx - p.sx) < 12 && sy >= p.sy - 26 && sy <= p.sy + 6) found = u;
  }
  return found;
}

function buildingAtScreen(sx, sy) {
  let found = null;
  for (const b of state.buildings) {
    const def = BUILDING_DEFS[b.type];
    const p = project(b.x, b.y);
    const growth = 1 + 0.12 * (b.level - 1);
    const hw = 2 * b.radius * ISO_S * growth;
    const vv = b.radius * ISO_S * growth;
    const hh = def.h * growth;
    if (Math.abs(sx - p.sx) < hw && sy > p.sy - hh - vv && sy < p.sy + vv) found = b;
  }
  return found;
}

function enemyAtScreen(sx, sy) {
  return state.enemies.find(e => {
    const p = project(e.x, e.y);
    return Math.abs(sx - p.sx) < 12 && sy >= p.sy - 26 && sy <= p.sy + 6;
  });
}

function nodeAtScreen(sx, sy) {
  return state.nodes.find(n => {
    if (n.amount <= 0) return false;
    const p = project(n.x, n.y);
    return Math.hypot(sx - p.sx, sy - p.sy) < 16;
  });
}

function boxSelect(drag) {
  const x1 = Math.min(drag.x1, drag.x2);
  const x2 = Math.max(drag.x1, drag.x2);
  const y1 = Math.min(drag.y1, drag.y2);
  const y2 = Math.max(drag.y1, drag.y2);
  const inRect = e => {
    const p = project(e.x, e.y);
    return p.sx >= x1 && p.sx <= x2 && p.sy >= y1 && p.sy <= y2;
  };
  state.selection = [...state.units.filter(inRect), ...state.buildings.filter(inRect)];
}

function selectedUnits() {
  return state.selection.filter(e => e.kind === 'unit');
}

function rightClick(sx, sy) {
  if (state.buildPlacement) { state.buildPlacement = null; return; }
  const units = selectedUnits();
  if (!units.length) return;
  const enemy = enemyAtScreen(sx, sy);
  const node = nodeAtScreen(sx, sy);
  const building = buildingAtScreen(sx, sy);
  const world = unproject(sx, sy);
  const n = units.length;
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  units.forEach((u, i) => {
    const ox = ((i % cols) - (cols - 1) / 2) * 22;
    const oy = (Math.floor(i / cols) - (rows - 1) / 2) * 22;
    const acceptsWorkers = building && (building.type === 'caserne' || BUILDING_DEFS[building.type].produce);
    if (acceptsWorkers && !u.carry) {
      const bdef = BUILDING_DEFS[building.type];
      const cap = bdef.produce ? workerCap(building) : Infinity;
      const pending = state.units.filter(x => x.order && x.order.type === 'garrison' && x.order.targetId === building.id).length;
      if (garrisonTotal(building) + pending >= cap) {
        toast(`${bdef.name} : nombre d’ouvriers maximum atteint`);
      } else {
        u.order = { type: 'garrison', targetId: building.id };
        u.task = null;
      }
    } else if (u.type === 'citoyen') {
      if (node) { u.order = { type: 'gather', nodeId: node.id }; u.task = null; }
      else { u.order = { type: 'move', x: clamp(world.x + ox, 10, W - 10), y: clamp(world.y + oy, 10, H - 10) }; u.task = null; }
    } else if (enemy) {
      u.order = { type: 'attack', targetId: enemy.id };
    } else {
      u.order = { type: 'move', x: clamp(world.x + ox, 10, W - 10), y: clamp(world.y + oy, 10, H - 10) };
    }
  });
}

function tryPlaceBuilding(x, y, type) {
  const builders = selectedUnits().filter(u => u.type === 'citoyen');
  if (!builders.length) { state.buildPlacement = null; return; }
  const def = BUILDING_DEFS[type];
  if (def.minAge && state.age < def.minAge) { toast(`${def.name} nécessite ${AGES[def.minAge - 1]}`); state.buildPlacement = null; return; }
  if (x < 30 || x > W - 30 || y < 30 || y > H - 30) { toast('Emplacement invalide'); return; }
  for (const b of state.buildings) {
    if (dist(b, { x, y }) < b.radius + def.radius + 10) { toast('Trop proche d’un bâtiment'); return; }
  }
  for (const s of state.sites) {
    if (dist(s, { x, y }) < s.radius + def.radius + 10) { toast('Chantier trop proche'); return; }
  }
  if (state.buildings.length + state.sites.length >= maxBuildings()) { toast(`Limite de bâtiments atteinte (${maxBuildings()})`); state.buildPlacement = null; return; }
  if (!canAfford(def.cost)) { toast('Ressources insuffisantes'); state.buildPlacement = null; return; }
  pay(def.cost);
  const site = { id: state.nextId++, kind: 'site', type, x, y, progress: 0, radius: 24 };
  state.sites.push(site);
  for (const u of builders) {
    u.order = { type: 'build', siteId: site.id };
    u.task = null;
  }
  state.buildPlacement = null;
  toast(`${builders.length} ouvrier(s) affecté(s) au chantier : ${def.name}`);
}

function train(b, type) {
  if (!b || b.kind !== 'building') return;
  if (b.type === 'hq' && type !== 'citoyen') return;
  if (b.type === 'caserne' && type === 'citoyen') return;
  if (b.queue.length >= 5) { toast('File d’attente pleine'); return; }
  if (type === 'soldat' && state.age < 2) { toast(`Les Soldats sont accessibles à partir de ${AGES[1]}`); return; }
  if (type === 'soldat' && (b.garrison.citoyen || 0) < 1) {
    toast('Il faut un Citoyen dans la garnison de la caserne');
    return;
  }
  if (type === 'berserk') {
    if (b.type !== 'caserne') return;
    if (state.age < 3) { toast(`Le Berserk est accessible à partir de ${AGES[2]}`); return; }
    if ((b.garrison.soldat || 0) < 1) { toast('Il faut un Soldat dans la garnison pour créer un Berserk'); return; }
  }
  const cost = COSTS[type];
  if (!canAfford(cost)) { toast('Ressources insuffisantes'); return; }
  pay(cost);
  if (type === 'soldat') b.garrison.citoyen--;
  if (type === 'berserk') b.garrison.soldat--;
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

function upgradeCost(b) {
  const def = BUILDING_DEFS[b.type];
  const cost = {};
  for (const r of RES) {
    if (def.cost[r]) cost[r] = def.cost[r] * b.level * 2;
  }
  return cost;
}

function upgradeBlockedReason(b) {
  if (!BUILDING_DEFS[b.type].produce) return 'Pas améliorable';
  if (b.level >= MAX_LEVEL) return 'Niveau maximum';
  if (b.queue.length) return 'File occupée';
  const next = b.level + 1;
  if (next === 2 && state.age < 2) return `Niv. 2 nécessite ${AGES[1]}`;
  if (next === 3 && state.age < 3) return `Niv. 3 nécessite ${AGES[2]}`;
  if (!canAfford(upgradeCost(b))) return 'Ressources insuffisantes';
  return null;
}

function upgrade(b) {
  const reason = upgradeBlockedReason(b);
  if (reason) { toast(reason); return; }
  pay(upgradeCost(b));
  b.queue.push({ type: 'upgrade', time: UPGRADE_TIME });
}

function entrainementCost() {
  const mul = state.militaryLevel + 1;
  return { food: ENTRAINEMENT_COST.food * mul, metal: ENTRAINEMENT_COST.metal * mul };
}

function entrainementBlockedReason(b) {
  if (!b || b.type !== 'atelier') return 'Pas disponible';
  if (state.militaryLevel >= MAX_MILITARY_LEVEL) return 'Entraînement maximum';
  if (b.queue.length) return 'File occupée';
  if (!canAfford(entrainementCost())) return 'Ressources insuffisantes';
  return null;
}

function entrainement(b) {
  const reason = entrainementBlockedReason(b);
  if (reason) { toast(reason); return; }
  pay(entrainementCost());
  b.queue.push({ type: 'entrainement', time: ENTRAINEMENT_TIME });
}

function teslaUpgradeCost(b, kind) {
  const u = TESLA_UPGRADES[kind];
  const mul = b.tesla[kind] + 1;
  const cost = {};
  for (const r of RES) if (u.cost[r]) cost[r] = u.cost[r] * mul;
  return cost;
}

function teslaBlockedReason(b, kind) {
  const u = TESLA_UPGRADES[kind];
  if (b.tesla[kind] >= u.max) return 'Maximum';
  if (b.queue.length) return 'File occupée';
  if (!canAfford(teslaUpgradeCost(b, kind))) return 'Ressources insuffisantes';
  return null;
}

function upgradeTesla(b, kind) {
  if (!b || b.type !== 'tesla') return;
  const reason = teslaBlockedReason(b, kind);
  if (reason) { toast(reason); return; }
  pay(teslaUpgradeCost(b, kind));
  b.queue.push({ type: 'tesla_' + kind, time: TESLA_UPGRADES[kind].time });
}

function convert(b, index) {
  if (!b || b.type !== 'transformateur') return;
  if (b.cooldown > 0) { toast('Transformation en cours...'); return; }
  const r = RECIPES[index];
  const mult = state.convertMult;
  const fromAmt = r.fromAmt * mult;
  const toAmt = r.toAmt * mult;
  if (state.resources[r.from] < fromAmt) { toast('Ressources insuffisantes'); return; }
  state.resources[r.from] -= fromAmt;
  state.resources[r.to] += toAmt;
  b.cooldown = CONVERT_COOLDOWN;
  toast(`Conversion x${mult} : ${r.label}`);
}

function advanceAge(b) {
  if (!b || b.type !== 'hq') return;
  if (state.age >= AGES.length) { toast('Âge maximum atteint'); return; }
  const cost = ADVANCE_COST[state.age - 1];
  if (!canAfford(cost)) { toast('Ressources insuffisantes'); return; }
  pay(cost);
  state.age++;
  toast(`Bienvenue : ${AGES[state.age - 1]} ! Production +25 %.`);
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
}

let dragStart = null;

canvas.addEventListener('mousedown', (e) => {
  if (state.mode !== 'playing') return;
  const p = canvasPos(e);
  if (e.button === 0) {
    if (state.buildPlacement) {
      const w = unproject(p.x, p.y);
      tryPlaceBuilding(w.x, w.y, state.buildPlacement);
      return;
    }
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
  state.mouseWorld = unproject(p.x, p.y);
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
  const u = unitAtScreen(drag.x1, drag.y1);
  if (u) {
    const now = Date.now();
    if (state.lastClick && state.lastClick.id === u.id && now - state.lastClick.time < 350) {
      state.selection = state.units.filter(x => x.type === u.type);
    } else {
      state.selection = [u];
    }
    state.lastClick = { id: u.id, time: now };
  } else {
    const b = buildingAtScreen(drag.x1, drag.y1);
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

function addCard(type, onClick) {
  const def = BUILDING_DEFS[type];
  const b = document.createElement('button');
  b.className = 'card';
  const gem = document.createElement('span');
  gem.className = 'gem';
  gem.style.background = def.color;
  const name = document.createElement('span');
  name.className = 'card-name';
  name.textContent = def.name;
  const costTxt = RES.filter(r => def.cost[r]).map(r => `${def.cost[r]} ${RES_LABEL[r].toLowerCase()}`).join(' / ');
  const c = document.createElement('span');
  c.className = 'card-cost';
  c.textContent = costTxt;
  b.appendChild(gem);
  b.appendChild(name);
  b.appendChild(c);
  b.addEventListener('click', onClick);
  byId('commands').appendChild(b);
  ui.buttons.push({ el: b, cost: def.cost, extra: def.minAge ? () => state.age >= def.minAge : null });
}

function startPlacement(type) {
  const def = BUILDING_DEFS[type];
  if (def.minAge && state.age < def.minAge) { toast(`${def.name} nécessite ${AGES[def.minAge - 1]}`); return; }
  if (canAfford(def.cost)) {
    state.buildPlacement = type;
    toast(`Clique sur la carte pour placer : ${def.name} (clic droit pour annuler).`);
  }
}

function addBuildingCommands(e, targets) {
  const each = fn => { for (const t of targets) fn(t); };
  if (e.type === 'hq') {
    addCommand(`Recruter un Citoyen (${COSTS.citoyen.food} nourriture)`, () => each(t => train(t, 'citoyen')), COSTS.citoyen);
    if (state.age < AGES.length) {
      const next = AGES[state.age];
      const cost = ADVANCE_COST[state.age - 1];
      const costTxt = RES.filter(r => cost[r]).map(r => `${cost[r]} ${RES_LABEL[r].toLowerCase()}`).join(' / ');
      addCommand(`Passer à ${next} (${costTxt})`, () => each(t => advanceAge(t)), cost);
    }
  } else if (e.type === 'caserne') {
    addCommand(
      `Recruter un Milicien (${COSTS.milicien.food}N / ${COSTS.milicien.metal}M)`,
      () => each(t => train(t, 'milicien')),
      COSTS.milicien
    );
    addCommand(
      `Recruter un Soldat (1 Citoyen + ${COSTS.soldat.food}N / ${COSTS.soldat.metal}M / ${COSTS.soldat.stone}P)`,
      () => each(t => train(t, 'soldat')),
      COSTS.soldat,
      () => targets.every(t => (t.garrison.citoyen || 0) > 0)
    );
    addCommand(
      `Recruter un Berserk (1 Soldat + ${COSTS.berserk.food}N / ${COSTS.berserk.metal}M / ${COSTS.berserk.stone}P)`,
      () => each(t => train(t, 'berserk')),
      COSTS.berserk,
      () => targets.every(t => (t.garrison.soldat || 0) > 0 && state.age >= 3)
    );
  } else if (e.type === 'atelier') {
    addCommand(
      `Rechercher : outils améliorés (${RESEARCH_COST.metal} métal)`,
      () => each(t => research(t)),
      RESEARCH_COST,
      () => targets.every(t => !state.research.tools && !t.queue.some(q => q.type === 'recherche_outils'))
    );
    const ecost = entrainementCost();
    const ecostTxt = RES.filter(r => ecost[r]).map(r => `${ecost[r]} ${RES_LABEL[r].toLowerCase()}`).join(' / ');
    addCommand(
      state.militaryLevel >= MAX_MILITARY_LEVEL ? 'Entraînement maximum' : `Entraînement Soldat niv. ${state.militaryLevel + 1} (${ecostTxt})`,
      () => each(t => entrainement(t)),
      state.militaryLevel >= MAX_MILITARY_LEVEL ? null : ecost,
      () => targets.every(t => !entrainementBlockedReason(t))
    );
  } else if (e.type === 'transformateur') {
    addCommand(
      `Multiplicateur : x${state.convertMult} (clic pour changer)`,
      () => { state.convertMult = state.convertMult === 1 ? 2 : state.convertMult === 2 ? 5 : 1; ui.commandKey = null; },
      null,
      null
    );
    RECIPES.forEach((r, i) => {
      const mult = state.convertMult;
      addCommand(
        `${r.label} x${mult} (${r.fromAmt * mult} → ${r.toAmt * mult})`,
        () => each(t => convert(t, i)),
        null,
        () => targets.every(t => state.resources[r.from] >= r.fromAmt * mult && t.cooldown <= 0)
      );
    });
  } else if (e.type === 'tesla') {
    for (const kind of ['damage', 'range']) {
      const u = TESLA_UPGRADES[kind];
      const lvl = e.tesla[kind];
      const cost = teslaUpgradeCost(e, kind);
      const costTxt = RES.filter(r => cost[r]).map(r => `${cost[r]} ${RES_LABEL[r].toLowerCase()}`).join(' / ');
      addCommand(
        lvl >= u.max ? `Tesla ${u.label} : max` : `Tesla ${u.label} niv. ${lvl + 1} (${costTxt})`,
        () => each(t => upgradeTesla(t, kind)),
        lvl >= u.max ? null : cost,
        () => targets.every(t => !teslaBlockedReason(t, kind))
      );
    }
  }
  if (BUILDING_DEFS[e.type].produce) {
    const next = e.level + 1;
    const cost = upgradeCost(e);
    const costTxt = RES.filter(r => cost[r]).map(r => `${cost[r]} ${RES_LABEL[r].toLowerCase()}`).join(' / ');
    addCommand(
      e.level >= MAX_LEVEL ? 'Niveau maximum' : `Améliorer niv. ${next} (${costTxt})`,
      () => each(t => upgrade(t)),
      e.level >= MAX_LEVEL ? null : cost,
      () => targets.every(t => !upgradeBlockedReason(t))
    );
  }
}

function rebuildCommands() {
  const s = state.selection;
  const commands = byId('commands');
  commands.innerHTML = '';
  ui.buttons = [];
  const allCitoyens = s.length > 0 && s.every(e => e.kind === 'unit' && e.type === 'citoyen');
  if (allCitoyens) {
    for (const type of BUILD_ORDER) addCard(type, () => startPlacement(type));
    return;
  }
  if (s.length === 1 && s[0].kind === 'building') {
    addBuildingCommands(s[0], [s[0]]);
    return;
  }
  if (s.length > 1 && s.every(e => e.kind === 'building')) {
    const types = new Set(s.map(b => b.type));
    if (types.size === 1) addBuildingCommands(s[0], s);
  }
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
      if (e.order && e.order.type === 'garrison') return base + 'rejoint son poste de travail';
      return base + 'clic droit sur une ressource ou un bâtiment pour travailler';
    }
    return base + (e.order && e.order.type === 'attack' ? 'attaque en cours' : 'clic droit sur un ennemi pour attaquer');
  }
  const def = BUILDING_DEFS[e.type];
  let txt = `${def.name} — PV ${Math.ceil(e.hp)}/${e.maxHp}`;
  if (def.produce) {
    txt += ` — niv. ${e.level} — Ouvriers : ${garrisonTotal(e)}/${workerCap(e)} — Production : ${productionRate(e).toFixed(1)}/s ${RES_LABEL[def.produce.res].toLowerCase()}`;
  }
  if (def.tower) txt += ` — Défense : rayon ${def.tower.range}, ${def.tower.damage} dégâts`;
  if (e.type === 'caserne') txt += ` — Garnison : ${garrisonTotal(e)} (${e.garrison.citoyen || 0} citoyens)`;
  if (e.type === 'atelier') txt += state.research.tools ? ' — Outils améliorés : recherche terminée' : ' — Aucune recherche terminée';
  if (e.type === 'atelier') txt += ` — Entraînement Soldat : niv. ${state.militaryLevel}/${MAX_MILITARY_LEVEL}`;
  if (e.type === 'tesla') txt += ` — Dégâts niv. ${e.tesla.damage} — Portée niv. ${e.tesla.range}`;
  if (e.type === 'transformateur') txt += ` — Multiplicateur x${state.convertMult}` + (e.cooldown > 0 ? ` — Transformation : ${e.cooldown.toFixed(1)}s` : ' — Conversion des ressources via les boutons ci-dessous');
  if (e.type === 'hq') txt += ` — ${AGES[state.age - 1]} (${state.age}/${AGES.length}) — Bâtiments : ${state.buildings.length}/${maxBuildings()}`;
  if (e.queue.length) {
    const item = e.queue[0];
    const label = item.type === 'recherche_outils' ? 'Recherche outils' : item.type === 'upgrade' ? `Amélioration niv. ${e.level + 1}` : item.type === 'entrainement' ? 'Entraînement Soldat' : LABELS[item.type];
    txt += ` — file : ${label} ${Math.floor(e.progress || 0)}/${item.time}s`;
    if (e.queue.length > 1) txt += ` (+${e.queue.length - 1} en attente)`;
  }
  return txt;
}

function updateCommandState() {
  const s = state.selection;
  const key = s.length === 1 ? s[0].id + '|' + s[0].kind + '|' + s[0].level + '|' + state.age : 'group|' + s.map(e => e.id).join(',') + '|' + state.age;
  if (key !== ui.commandKey) {
    ui.commandKey = key;
    rebuildCommands();
  }
  byId('selection-info').textContent = computeInfo();
  for (const b of ui.buttons) {
    b.el.disabled = (b.cost && !canAfford(b.cost)) || (b.extra && !b.extra());
  }
}

function updateProdPanel() {
  if (!ui.prodVisible) return;
  const prods = state.buildings.filter(b => BUILDING_DEFS[b.type].produce);
  const sig = prods.map(b => `${b.id}:${b.level}:${garrisonTotal(b)}:${b.queue.length}`).join('|') + '|' + state.age;
  if (sig !== prodSignature) {
    prodSignature = sig;
    ui.prodButtons = [];
    const rows = byId('prod-rows');
    rows.innerHTML = '';
    for (const b of prods) {
      const def = BUILDING_DEFS[b.type];
      const row = document.createElement('div');
      row.className = 'prod-row';
      const label = document.createElement('span');
      label.textContent = `${def.name} niv.${b.level} — ${garrisonTotal(b)} ouvrier(s) — ${productionRate(b).toFixed(1)}/s`;
      const btn = document.createElement('button');
      btn.textContent = b.level >= MAX_LEVEL ? 'Niv. max' : 'Améliorer';
      btn.addEventListener('click', () => upgrade(b));
      row.appendChild(label);
      row.appendChild(btn);
      rows.appendChild(row);
      ui.prodButtons.push({ el: btn, b });
    }
  }
  for (const pb of ui.prodButtons) pb.el.disabled = !!upgradeBlockedReason(pb.b);
}

function updateUI() {
  byId('res-food').textContent = Math.floor(state.resources.food);
  byId('res-metal').textContent = Math.floor(state.resources.metal);
  byId('res-stone').textContent = Math.floor(state.resources.stone);
  byId('pop').textContent = state.units.length;
  byId('age-info').textContent = `${AGES[state.age - 1]} (${state.age}/${AGES.length})`;
  byId('wave-info').textContent = `Vagues de test : ${state.waveCount} — ${state.enemies.length} pillards`;
  updateClock();
  updateCommandState();
  updateProdPanel();
}

function drawBar(e, sx, sy) {
  if (e.hp >= e.maxHp) return;
  const f = Math.max(0, e.hp / e.maxHp);
  ctx.fillStyle = '#2c2113';
  ctx.fillRect(sx - 12, sy, 24, 4);
  ctx.fillStyle = f > 0.5 ? '#7aa85a' : f > 0.25 ? '#d0a040' : '#a04040';
  ctx.fillRect(sx - 12, sy, 24 * f, 4);
}

function isoBox(cx, cy, hw, vv, h, color) {
  const dark = 'rgba(0, 0, 0, 0.35)';
  const light = 'rgba(255, 255, 255, 0.12)';
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy);
  ctx.lineTo(cx, cy + vv);
  ctx.lineTo(cx, cy + vv - h);
  ctx.lineTo(cx - hw, cy - h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx + hw, cy);
  ctx.lineTo(cx, cy + vv);
  ctx.lineTo(cx, cy + vv - h);
  ctx.lineTo(cx + hw, cy - h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light;
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h - vv);
  ctx.lineTo(cx + hw, cy - h);
  ctx.lineTo(cx, cy - h + vv);
  ctx.lineTo(cx - hw, cy - h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light;
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 14, 8, 0.6)';
  ctx.lineWidth = 1;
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
  const p = project(n.x, n.y);
  const sx = p.sx;
  const sy = p.sy;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (n.type === 'food') {
    ctx.fillStyle = '#5d6b3a';
    for (const [dx, dy] of [[-6, 0], [6, 0], [0, -8]]) {
      ctx.beginPath();
      ctx.arc(sx + dx, sy + dy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (n.type === 'metal') {
    ctx.fillStyle = '#7d838a';
    ctx.fillRect(sx - 10, sy - 10, 12, 10);
    ctx.fillRect(sx + 2, sy - 6, 10, 8);
  } else {
    ctx.fillStyle = '#8a8f96';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 4, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5f646b';
    ctx.stroke();
  }
  const w = 26;
  const f = n.amount / n.maxAmount;
  ctx.fillStyle = '#2c2113';
  ctx.fillRect(sx - w / 2, sy + 8, w, 3);
  ctx.fillStyle = RES_COLORS[n.type];
  ctx.fillRect(sx - w / 2, sy + 8, w * f, 3);
}

function drawBuilding(b) {
  const def = BUILDING_DEFS[b.type];
  const p = project(b.x, b.y);
  const cx = p.sx;
  const cy = p.sy;
  const growth = 1 + 0.12 * (b.level - 1);
  const hw = 2 * b.radius * ISO_S * growth;
  const vv = b.radius * ISO_S * growth;
  const h = def.h * growth;
  const ageT = Math.min(0.5, (state.age - 1) * 0.12);
  const bodyColor = mixHex(def.color, PALETTE.metalSombre, ageT);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, hw, vv, 0, 0, Math.PI * 2);
  ctx.fill();
  isoBox(cx, cy, hw, vv, h, bodyColor);
  for (let i = 0; i < state.age - 1; i++) {
    ctx.fillStyle = ageAccent();
    ctx.fillRect(cx + hw * 0.2 + i * 8, cy - 8, 4, 5);
  }
  if (def.produce && b.level >= 2) {
    const ax = cx - hw * 0.9;
    const ay = cy + vv * 0.4;
    isoBox(ax, ay, hw * 0.45, vv * 0.45, h * 0.6, bodyColor);
    ctx.strokeStyle = PALETTE.cuivreVieilli;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.4, cy - h * 0.4);
    ctx.lineTo(ax + hw * 0.45, ay - h * 0.3);
    ctx.stroke();
  }
  const topY = cy - h;
  if (b.type === 'hq') {
    drawGear(cx, topY, 12, 8, state.time * 0.3, '#ffb64d');
    ctx.fillStyle = '#ffb64d';
    ctx.fillRect(cx + hw * 0.4, cy - 12, 6, 8);
    ctx.fillRect(cx - hw * 0.6, cy - 12, 6, 8);
    ctx.fillStyle = '#2c2113';
    ctx.fillRect(cx + 8, topY - 24, 8, 16);
    drawSmoke(cx + 12, topY - 24);
  } else if (b.type === 'caserne') {
    ctx.fillStyle = '#7a2e2e';
    ctx.fillRect(cx - hw * 0.7, cy - h * 0.6, hw * 1.4, 6);
    ctx.strokeStyle = '#9aa4ad';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, topY - 4);
    ctx.lineTo(cx + 8, topY + 4);
    ctx.moveTo(cx + 8, topY - 4);
    ctx.lineTo(cx - 8, topY + 4);
    ctx.stroke();
    ctx.fillStyle = '#ffb64d';
    ctx.font = '10px monospace';
    ctx.fillText(`G${garrisonTotal(b)}`, cx - hw, cy - h - vv - 6);
  } else if (b.type === 'transformateur') {
    ctx.fillStyle = '#3a2c18';
    ctx.beginPath();
    ctx.arc(cx, topY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a07830';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffb64d';
    ctx.beginPath();
    ctx.arc(cx - 3, topY - 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c2113';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 3, topY - 2);
    ctx.lineTo(cx - 3 + Math.cos(state.time) * 3, topY - 2 + Math.sin(state.time) * 3);
    ctx.stroke();
    drawSmoke(cx + 10, topY - 6);
  } else if (b.type === 'atelier') {
    drawGear(cx, topY, 11, 10, -state.time * 0.5, '#9aa4ad');
    ctx.fillStyle = '#ffb64d';
    ctx.fillRect(cx + hw * 0.4, cy - 10, 5, 6);
  } else if (b.type === 'ferme') {
    ctx.strokeStyle = '#5d6b3a';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.6, topY + i * 6);
      ctx.lineTo(cx + hw * 0.6, topY + i * 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a6f4d';
    ctx.fillRect(cx + hw * 0.3, topY - 16, 8, 14);
  } else if (b.type === 'mine') {
    ctx.fillStyle = '#141010';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 6, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b4f2a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#7d838a';
    ctx.beginPath();
    ctx.arc(cx - 10, topY, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.type === 'carriere') {
    ctx.fillStyle = '#6f757c';
    for (const [dx, dy, r] of [[-8, 0, 6], [6, -4, 7], [10, 4, 4]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, topY + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.type === 'mur') {
    ctx.fillStyle = '#2c2113';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(cx + i * 8 - 1, topY - 8, 3, 8);
    }
  } else if (b.type === 'tesla') {
    ctx.strokeStyle = '#b87333';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, topY - 6 - i * 6, 10 - i * 2, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 4);
    ctx.fillStyle = `rgba(255, 182, 77, ${pulse})`;
    ctx.beginPath();
    ctx.arc(cx, topY - 26, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 217, 160, ${pulse * 0.4})`;
    ctx.beginPath();
    ctx.arc(cx, topY - 26, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  if (def.produce) {
    ctx.fillStyle = '#ffb64d';
    ctx.font = '10px monospace';
    ctx.fillText(`N${b.level} · ${garrisonTotal(b)}ouv.`, cx - hw, cy - h - vv - 6);
  }
  if (b.queue.length) {
    const w = 40;
    const f = Math.min(1, (b.progress || 0) / b.queue[0].time);
    ctx.fillStyle = '#2c2113';
    ctx.fillRect(cx - w / 2, cy + vv + 6, w, 4);
    ctx.fillStyle = '#ffb64d';
    ctx.fillRect(cx - w / 2, cy + vv + 6, w * f, 4);
  }
  drawBar(b, cx, cy - h - vv - 14);
}

function drawUnit(u) {
  const d = UNIT_DEFS[u.type];
  const p = project(u.x, u.y);
  const sx = p.sx;
  const sy = p.sy;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (state.selection.includes(u)) {
    ctx.strokeStyle = PALETTE.ambre;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 12, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const sang = screenFacing(u.face);
  if (u.moving) {
    const swing = Math.sin(u.anim * 10) * 2.5;
    ctx.strokeStyle = '#2c2113';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - 2, sy - 8);
    ctx.lineTo(sx - 2 + swing, sy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy - 8);
    ctx.lineTo(sx + 2 - swing, sy);
    ctx.stroke();
  }
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.ellipse(sx, sy - 12, 6, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (u.type === 'milicien') {
    ctx.fillStyle = '#c04040';
    ctx.fillRect(sx - 6, sy - 14, 3, 4);
  }
  if (u.type === 'soldat') {
    ctx.fillStyle = ageAccent();
    ctx.beginPath();
    ctx.arc(sx + 5, sy - 10, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (u.type === 'berserk') {
    ctx.fillStyle = '#702E29';
    ctx.fillRect(sx - 7, sy - 16, 14, 4);
  }
  const hx = sx + Math.cos(sang) * 2;
  ctx.fillStyle = '#d8b08a';
  ctx.beginPath();
  ctx.arc(hx, sy - 20, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1712';
  ctx.beginPath();
  ctx.ellipse(hx, sy - 22, 5, 2.5, sang, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = u.type === 'citoyen' ? '#6b4f2a' : '#2c2113';
  ctx.lineWidth = u.type === 'berserk' ? 3 : 2;
  const len = u.type === 'soldat' ? 16 : u.type === 'berserk' ? 18 : 11;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 12);
  ctx.lineTo(sx + Math.cos(sang) * len, sy - 12 + Math.sin(sang) * len);
  ctx.stroke();
  if (u.carry) {
    ctx.fillStyle = RES_COLORS[u.carry.type];
    ctx.beginPath();
    ctx.arc(sx, sy - 30, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  drawBar(u, sx, sy - 34);
}

function drawEnemy(e) {
  const p = project(e.x, e.y);
  const sx = p.sx;
  const sy = p.sy;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const sang = screenFacing(e.face);
  if (e.moving) {
    const swing = Math.sin(e.anim * 10) * 2.5;
    ctx.strokeStyle = '#141010';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - 2, sy - 8);
    ctx.lineTo(sx - 2 + swing, sy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy - 8);
    ctx.lineTo(sx + 2 - swing, sy);
    ctx.stroke();
  }
  ctx.fillStyle = ENEMY_DEF.color;
  ctx.beginPath();
  ctx.ellipse(sx, sy - 12, 6, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#141010';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 21, 5, 2.5, sang, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#141010';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 12);
  ctx.lineTo(sx + Math.cos(sang) * 12, sy - 12 + Math.sin(sang) * 12);
  ctx.stroke();
  drawBar(e, sx, sy - 32);
}

function drawEffects() {
  for (const f of state.effects) {
    const a = Math.max(0, f.ttl / f.max);
    ctx.globalAlpha = a;
    if (f.type === 'tracer' || f.type === 'beam') {
      const p1 = project(f.x1, f.y1);
      const p2 = project(f.x2, f.y2);
      if (f.type === 'beam') {
        ctx.strokeStyle = '#ffb64d';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy - 30);
        ctx.lineTo(p2.sx, p2.sy - 10);
        ctx.stroke();
        ctx.strokeStyle = '#fff3d6';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#ffd9a0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy - 12);
        ctx.lineTo(p2.sx, p2.sy - 12);
        ctx.stroke();
      }
    } else {
      const p = project(f.x, f.y);
      ctx.strokeStyle = '#a04040';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, (1 - a) * 20 + 4, ((1 - a) * 20 + 4) * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawSite(site) {
  const p = project(site.x, site.y);
  const def = BUILDING_DEFS[site.type];
  const hw = 2 * def.radius * ISO_S;
  const vv = def.radius * ISO_S;
  ctx.globalAlpha = 0.35;
  isoBox(p.sx, p.sy, hw, vv, def.h, def.color);
  ctx.globalAlpha = 1;
  const w = 40;
  const f = Math.min(1, site.progress / BUILD_TIME);
  ctx.fillStyle = '#2c2113';
  ctx.fillRect(p.sx - w / 2, p.sy + vv + 6, w, 4);
  ctx.fillStyle = PALETTE.ambre;
  ctx.fillRect(p.sx - w / 2, p.sy + vv + 6, w * f, 4);
}

function drawGhost() {
  const def = BUILDING_DEFS[state.buildPlacement];
  const p = project(state.mouseWorld.x, state.mouseWorld.y);
  ctx.globalAlpha = 0.4;
  isoBox(p.sx, p.sy, 2 * def.radius * ISO_S, def.radius * ISO_S, def.h, def.color);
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
  ctx.fillStyle = 'rgba(255, 180, 92, 0.10)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.ambre;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function render() {
  if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0);
  for (const n of state.nodes) if (n.amount > 0) drawNode(n);
  const drawables = [...state.buildings, ...state.units, ...state.enemies, ...state.sites]
    .sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (const d of drawables) {
    if (d.kind === 'site') drawSite(d);
    else if (d.kind === 'building') drawBuilding(d);
    else if (d.kind === 'unit') drawUnit(d);
    else drawEnemy(d);
  }
  drawEffects();
  if (state.buildPlacement) drawGhost();
  drawSelectionBox();
}

let lastTs = 0;
function frame(ts) {
  const rawDt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
  lastTs = ts;
  update(rawDt * GAME_SPEED);
  render();
  updateUI();
  requestAnimationFrame(frame);
}

buildClock();
init();
byId('btn-wave').addEventListener('click', sendTestWave);
byId('btn-prod').addEventListener('click', () => {
  ui.prodVisible = !ui.prodVisible;
  byId('prod-panel').classList.toggle('hidden', !ui.prodVisible);
  prodSignature = '';
});
showOverlay('STRVAL — Prototype V0.3', MENU_TEXT, 'Lancer la partie', startGame);
updateUI();
requestAnimationFrame(frame);

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    state, init, startGame, update, render, updateUI, train, research, convert, entrainement, upgradeTesla,
    tryPlaceBuilding, rightClick, boxSelect, sendTestWave, canAfford, pay,
    project, unproject, makeUnit, makeBuilding, makeEnemy, upgrade, advanceAge, productionRate,
    BUILDING_DEFS, UNIT_DEFS, COSTS, TRAIN_TIME, RESEARCH_COST, RECIPES, AGES, PALETTE, W, H,
  };
}
