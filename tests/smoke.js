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
assert.strictEqual(state.age, 1);
run(5);
game.render();

for (const [x, y] of [[0, 0], [game.W, game.H], [600, 600], [1440, 220], [123, 456]]) {
  const p = game.project(x, y);
  const w = game.unproject(p.sx, p.sy);
  assert.ok(Math.abs(w.x - x) < 1e-6 && Math.abs(w.y - y) < 1e-6, 'roundtrip isometrique');
}

const corners = [
  game.project(0, 0),
  game.project(game.W, 0),
  game.project(0, game.H),
  game.project(game.W, game.H),
];
const xs = corners.map(p => p.sx);
const ys = corners.map(p => p.sy);
game.boxSelect({
  x1: Math.min(...xs), y1: Math.min(...ys),
  x2: Math.max(...xs), y2: Math.max(...ys),
});
assert.strictEqual(state.selection.length, 4, 'la selection multiple doit prendre les 4 citoyens');

const sepA = game.makeUnit('citoyen', 1000, 600);
const sepB = game.makeUnit('citoyen', 1001, 600);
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
game.tryPlaceBuilding(1120, 600, 'caserne');
run(20);
const caserne = state.buildings.find(b => b.type === 'caserne');
assert.ok(caserne, 'la caserne doit etre construite');

state.age = 2;
game.train(caserne, 'soldat');
assert.strictEqual(caserne.queue.length, 0, 'le soldat exige un citoyen en garnison');

clearOrders();
const recrue = state.units.find(u => u.type === 'citoyen');
state.selection = [recrue];
const cp = screenOf(caserne);
game.rightClick(cp.sx, cp.sy);
run(20);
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
game.tryPlaceBuilding(1300, 280, 'transformateur');
run(20);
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
game.tryPlaceBuilding(1120, 900, 'atelier');
run(20);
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
game.tryPlaceBuilding(400, 900, 'ferme');
run(20);
const ferme = state.buildings.find(b => b.type === 'ferme');
assert.ok(ferme, 'la ferme doit etre construite');

const foodP0 = state.resources.food;
run(3);
assert.strictEqual(state.resources.food, foodP0, 'la ferme sans ouvrier ne produit rien');

const worker2 = game.makeUnit('citoyen', 420, 880);
state.units.push(worker2);
state.selection = [worker2];
const fermP = screenOf(ferme);
game.rightClick(fermP.sx, fermP.sy);
run(15);
assert.strictEqual(ferme.garrison.citoyen, 1, 'un ouvrier doit etre affecte a la ferme');
const foodP = state.resources.food;
run(5);
assert.ok(state.resources.food > foodP + 3, 'la ferme produit avec un ouvrier');

game.upgrade(ferme);
assert.strictEqual(ferme.queue.length, 1, 'amelioration lancee');
run(12);
assert.strictEqual(ferme.level, 2, 'la ferme passe au niveau 2');
game.upgrade(ferme);
assert.strictEqual(ferme.queue.length, 0, 'niveau 3 bloque a l age 2');
assert.strictEqual(ferme.level, 2);
const foodUp = state.resources.food;
run(5);
assert.ok(state.resources.food > foodUp + 8, 'la production augmente avec le niveau et l age');

const capCandidates = [
  game.makeUnit('citoyen', 380, 860),
  game.makeUnit('citoyen', 420, 860),
  game.makeUnit('citoyen', 400, 840),
];
state.units.push(...capCandidates);
state.selection = [...capCandidates];
game.rightClick(fermP.sx, fermP.sy);
const pendingCap = state.units.filter(u => u.order && u.order.type === 'garrison' && u.order.targetId === ferme.id).length;
assert.ok(pendingCap <= 1, 'plafond de 2 ouvriers apres improvement de la ferme');
run(15);
assert.strictEqual(ferme.garrison.citoyen, 2, 'la ferme est plafonnee a 2 ouvriers au niveau 2');

state.resources = { food: 500, metal: 500, stone: 500 };
const consA = game.makeUnit('citoyen', 780, 880);
const consB = game.makeUnit('citoyen', 820, 880);
state.units.push(consA, consB);
state.selection = [consA, consB];
game.tryPlaceBuilding(800, 900, 'carriere');
assert.strictEqual(consA.order.type, 'build');
assert.strictEqual(consB.order.type, 'build');
assert.strictEqual(consA.order.siteId, consB.order.siteId, 'meme chantier pour les deux');
run(6);
assert.ok(state.buildings.some(b => b.type === 'carriere'), 'construction collaborative terminee');
assert.ok(!state.units.includes(consA) && !state.units.includes(consB), 'les constructeurs sont absorbes');

const transfo = state.buildings.find(b => b.type === 'transformateur');
const metalBefore = state.resources.metal;
const foodC = state.resources.food;
game.convert(transfo, 0);
assert.strictEqual(state.resources.food, foodC - 20, 'conversion : nourriture debitée');
assert.strictEqual(state.resources.metal, metalBefore + 10, 'conversion : metal credité');
const foodAfter = state.resources.food;
const metalAfter = state.resources.metal;
game.convert(transfo, 0);
assert.strictEqual(state.resources.food, foodAfter, 'le cooldown bloque la conversion immediate');
assert.strictEqual(state.resources.metal, metalAfter, 'le cooldown bloque la conversion immediate');

const gateUnit = game.makeUnit('citoyen', 700, 700);
state.units.push(gateUnit);
state.selection = [gateUnit];
state.age = 1;
game.tryPlaceBuilding(300, 300, 'tesla');
assert.ok(!gateUnit.order || gateUnit.order.type !== 'build', 'la tour tesla est bloquee a l age 1');

state.resources = { food: 1000, metal: 1000, stone: 1000 };
game.advanceAge(hq);
assert.strictEqual(state.age, 2, 'passage a l age 2');
game.tryPlaceBuilding(300, 300, 'tesla');
assert.strictEqual(gateUnit.order.type, 'build', 'la tour tesla est debloquee a l age 2');
run(20);
assert.ok(state.buildings.some(b => b.type === 'tesla'), 'la tour tesla doit etre construite');

state.resources = { food: 1000, metal: 1000, stone: 1000 };
game.entrainement(atelier);
run(16);
assert.strictEqual(state.militaryLevel, 1, 'entrainement soldat niveau 1');
assert.ok(
  state.units.filter(u => u.type === 'soldat').every(u => u.maxHp === 175),
  'les soldats existants sont improves'
);
caserne.garrison.citoyen = 1;
game.train(caserne, 'soldat');
run(10);
assert.ok(
  state.units.filter(u => u.type === 'soldat').some(u => u.maxHp === 175),
  'nouveau soldat avec stats ameliorees'
);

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

const tesla = state.buildings.find(b => b.type === 'tesla');
const enemy2 = state.enemies.find(e => e.hp > 0);
enemy2.x = tesla.x + 100;
enemy2.y = tesla.y;
const ehp = enemy2.hp;
run(4);
assert.ok(enemy2.hp < ehp || !state.enemies.includes(enemy2), 'la tour tesla doit attaquer');

state.buildings.find(b => b.type === 'hq').hp = 0;
game.update(0.1);
assert.strictEqual(state.mode, 'lost', 'defaite si le siege est detruit');

game.render();
console.log('OK — smoke test V0.6 passe');
