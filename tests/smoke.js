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
    getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 600 }; },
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

game.startGame();
assert.strictEqual(state.mode, 'playing');
assert.strictEqual(state.units.filter(u => u.type === 'citoyen').length, 4);
run(5);
game.render();

game.boxSelect({ x1: 380, y1: 260, x2: 460, y2: 340 });
assert.strictEqual(state.selection.length, 4, 'la selection multiple doit prendre les 4 citoyens');

const citizen = state.units.find(u => u.type === 'citoyen');
state.selection = [citizen];
const node = state.nodes.find(n => n.type === 'food');
game.rightClick(node.x, node.y);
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

const recrue = state.units.find(u => u.type === 'citoyen');
state.selection = [recrue];
game.rightClick(caserne.x, caserne.y);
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
game.rightClick(foodNode.x, foodNode.y);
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

state.buildings.find(b => b.type === 'hq').hp = 0;
game.update(0.1);
assert.strictEqual(state.mode, 'lost', 'defaite si le siege est detruit');

game.render();
console.log('OK — smoke test V0.1 passe');
