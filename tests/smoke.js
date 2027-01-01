'use strict';

const assert = require('assert');

function makeCtx() {
  return new Proxy({}, {
    get(t, p) {
      if (!(p in t)) t[p] = () => {};
      return t[p];
    },
    set(t, p, v) { t[p] = v; return true; },
  });
}

function makeEl(id) {
  const el = {
    id,
    children: [],
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {},
    removeEventListener() {},
    appendChild(c) { el.children.push(c); return c; },
    removeChild() {},
    setAttribute() {},
    remove() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 1200, height: 700 }; },
    getContext() { return makeCtx(); },
  };
  return new Proxy(el, {
    get(t, p) { return p in t ? t[p] : undefined; },
    set(t, p, v) { t[p] = v; return true; },
  });
}

const elements = {};
global.document = {
  getElementById(id) {
    if (!elements[id]) elements[id] = makeEl(id);
    return elements[id];
  },
  createElement(tag) { return makeEl(tag); },
};
global.requestAnimationFrame = () => 1;

const game = require('../game.js');
const { state } = game;

function run(seconds, dt = 0.1) {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    game.update(dt);
    if (i % 30 === 0) game.render();
  }
}

function clearOrders() {
  for (const u of state.units) { u.order = null; u.task = null; u.carry = null; }
}

function screenOf(e) {
  return game.project(e.x, e.y);
}

game.startGame();
assert.strictEqual(state.mode, 'playing');
assert.strictEqual(state.units.filter(u => u.type === 'citoyen').length, 4);
run(5);
game.render();

for (const [x, y] of [[0, 0], [960, 600], [300, 300], [720, 110], [123, 456]]) {
  const p = game.project(x, y);
  const w = game.unproject(p.sx, p.sy);
  assert.ok(Math.abs(w.x - x) < 1e-6 && Math.abs(w.y - y) < 1e-6, 'roundtrip isometrique');
}

const c1 = game.project(0, 0);
const c2 = game.project(960, 600);
game.boxSelect({
  x1: Math.min(c1.sx, c2.sx), y1: Math.min(c1.sy, c2.sy),
  x2: Math.max(c1.sx, c2.sx), y2: Math.max(c1.sy, c2.sy),
});
assert.strictEqual(state.selection.length, 4, 'la selection multiple doit prendre les 4 citoyens');

const sepA = game.makeUnit('citoyen', 500, 300);
const sepB = game.makeUnit('citoyen', 501, 300);
state.units.push(sepA, sepB);
game.update(0.1);
assert.ok(Math.hypot(sepA.x - sepB.x, sepA.y - sepB.y) > 10, 'les unites se repoussent');
state.units = state.units.filter(u => u !== sepA && u !== sepB);

const citizen = state.units.find(u => u.type === 'citoyen');
state.selection = [citizen];
const node = state.nodes.find(n => n.type === 'food');
const np = screenOf(node);
game.rightClick(np.sx, np.sy);
assert.strictEqual(citizen.order.type, 'gather');
run(20);
assert.ok(node.amount < node.maxAmount, 'le noeud de nourriture doit etre depressé');

state.resources = { food: 500, metal: 500, stone: 500 };
clearOrders();
const builder = state.units.find(u => u.type === 'citoyen' && u !== citizen);
state.selection = [builder];
game.tryPlaceBuilding(560, 300, 'caserne');
run(15);
const caserne = state.buildings.find(b => b.type === 'caserne');
assert.ok(caserne, 'la caserne doit etre construite');

game.train(caserne, 'soldat');
assert.strictEqual(caserne.queue.length, 0, 'le soldat exige un citoyen en garnison');

clearOrders();
const recrue = state.units.find(u => u.type === 'citoyen');
state.selection = [recrue];
const cp = screenOf(caserne);
game.rightClick(cp.sx, cp.sy);
run(15);
assert.strictEqual(caserne.garrison.citoyen, 1, 'le citoyen doit etre rentre en garnison');
assert.ok(!state.units.includes(recrue), 'le citoyen garni ne doit plus etre sur la carte');

game.train(caserne, 'soldat');
assert.strictEqual(caserne.garrison.citoyen, 0, 'le soldat consomme le citoyen de la garnison');
assert.strictEqual(caserne.queue.length, 1);
game.train(caserne, 'milicien');
run(20);
assert.ok(state.units.some(u => u.type === 'soldat'), 'soldat recrute');
assert.ok(state.units.some(u => u.type === 'milicien'), 'milicien recrute');

clearOrders();
const builder2 = state.units.find(u => u.type === 'citoyen');
state.selection = [builder2];
game.tryPlaceBuilding(650, 140, 'transformateur');
run(15);
assert.ok(state.buildings.some(b => b.type === 'transformateur'), 'le transformateur doit etre construit');

clearOrders();
const gatherer = state.units.find(u => u.type === 'citoyen');
state.selection = [gatherer];
const foodNode = state.nodes.find(n => n.type === 'food' && n.amount > 100);
const fp = screenOf(foodNode);
game.rightClick(fp.sx, fp.sy);
const foodBefore = state.resources.food;
let gained = 0;
for (let i = 0; i < 400; i++) {
  game.update(0.1);
  if (state.resources.food > foodBefore) { gained = state.resources.food - foodBefore; break; }
}
assert.strictEqual(gained, 15, 'le transformateur doit donner un bonus x1.5 (10 -> 15)');

clearOrders();
const builder3 = state.units.find(u => u.type === 'citoyen');
state.selection = [builder3];
game.tryPlaceBuilding(560, 450, 'atelier');
run(15);
const atelier = state.buildings.find(b => b.type === 'atelier');
assert.ok(atelier, "l'atelier doit etre construit");
game.research(atelier);
run(25);
assert.strictEqual(state.research.tools, true, 'la recherche outils doit etre terminee');

const hq = state.buildings.find(b => b.type === 'hq');
game.train(hq, 'citoyen');
run(7);
const worker = state.units.find(u => u.type === 'citoyen');
assert.ok(worker, 'le siege recrute un citoyen');

state.resources = { food: 500, metal: 500, stone: 500 };
state.selection = [worker];
game.tryPlaceBuilding(200, 450, 'ferme');
run(15);
assert.ok(state.buildings.some(b => b.type === 'ferme'), 'la ferme doit etre construite');
const foodP = state.resources.food;
run(5);
assert.ok(state.resources.food > foodP + 3, 'la ferme produit de la nourriture passivement');

const transfo = state.buildings.find(b => b.type === 'transformateur');
const metalBefore = state.resources.metal;
const foodC = state.resources.food;
game.convert(transfo, 0);
assert.strictEqual(state.resources.food, foodC - 20, 'conversion : nourriture debitée');
assert.strictEqual(state.resources.metal, metalBefore + 10, 'conversion : metal credité');

game.sendTestWave();
assert.strictEqual(state.waveCount, 1);
assert.strictEqual(state.enemies.length, 4, 'la vague de test 1 doit spawner 4 pillards');
const mil = state.units.find(u => u.type === 'milicien');
const enemy = state.enemies[0];
enemy.x = mil.x + 30;
enemy.y = mil.y;
const hp0 = enemy.hp;
run(4);
assert.ok(enemy.hp < hp0 || !state.enemies.includes(enemy), 'le milicien doit attaquer');

const tesla = game.makeBuilding('tesla', 150, 150);
state.buildings.push(tesla);
const enemy2 = state.enemies.find(e => e.hp > 0);
enemy2.x = 250;
enemy2.y = 150;
const ehp = enemy2.hp;
run(4);
assert.ok(enemy2.hp < ehp || !state.enemies.includes(enemy2), 'la tour tesla doit attaquer');

state.buildings.find(b => b.type === 'hq').hp = 0;
game.update(0.1);
assert.strictEqual(state.mode, 'lost', 'defaite si le siege est detruit');

game.render();
console.log('OK — smoke test V0.2 passe');
