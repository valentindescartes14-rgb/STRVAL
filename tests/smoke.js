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

game.startGame();
assert.strictEqual(state.mode, 'playing');
assert.strictEqual(state.units.filter(u => u.type === 'citoyen').length, 4);
run(5);
game.render();

const citizen = state.units.find(u => u.type === 'citoyen');
const node = state.nodes.find(n => n.type === 'food');
citizen.order = { type: 'gather', nodeId: node.id };
run(20);
assert.ok(node.amount < node.maxAmount, 'le noeud de nourriture doit etre depressé');

state.resources = { food: 500, metal: 500, stone: 500 };
const builder = state.units.find(u => u.type === 'citoyen');
builder.order = { type: 'build', x: 560, y: 300 };
run(15);
const caserne = state.buildings.find(b => b.type === 'caserne');
assert.ok(caserne, 'la caserne doit etre construite');

game.train(caserne, 'milicien');
game.train(caserne, 'soldat');
run(20);
assert.ok(state.units.some(u => u.type === 'milicien'), 'milicien recrute');
assert.ok(state.units.some(u => u.type === 'soldat'), 'soldat recrute');

const hq = state.buildings.find(b => b.type === 'hq');
const before = state.units.length;
game.train(hq, 'citoyen');
run(7);
assert.strictEqual(state.units.length, before + 1, 'le siege recrute un citoyen');

state.time = game.WAVES[0] - 0.05;
game.update(0.1);
assert.strictEqual(state.waveIndex, 1);
assert.ok(state.enemies.length > 0, 'la vague 1 doit spawner');
const mil = state.units.find(u => u.type === 'milicien');
const enemy = state.enemies[0];
enemy.x = mil.x + 30;
enemy.y = mil.y;
const hp0 = enemy.hp;
run(4);
assert.ok(enemy.hp < hp0 || !state.enemies.includes(enemy), 'le milicien doit attaquer');

state.enemies.forEach(e => { e.hp = 0; });
state.time = game.WAVES[game.WAVES.length - 1] + 1;
state.waveIndex = game.WAVES.length;
game.update(0.1);
assert.strictEqual(state.mode, 'won', 'victoire apres les 3 vagues');

game.startGame();
state.buildings.find(b => b.type === 'hq').hp = 0;
game.update(0.1);
assert.strictEqual(state.mode, 'lost', 'defaite si le siege est detruit');

game.render();
console.log('OK — smoke test V0 passe');
