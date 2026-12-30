'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { ELEMENTS, DISCOVERIES, SandboxEngine } = require('./engine.js');
const { PRESETS, loadPreset } = require('./presets.js');

function countElem(engine, elemId) {
  let n = 0;
  for (let i = 0; i < engine.size; i++) {
    if (engine.grid[i] === elemId) n++;
  }
  return n;
}

function stepN(engine, n) {
  for (let i = 0; i < n; i++) engine.step();
}

test('1. Gravity & powder piling (SAND falls and settles on STONE)', () => {
  const engine = new SandboxEngine(40, 40);
  for (let x = 10; x < 30; x++) engine.setCell(x, 30, ELEMENTS.STONE);
  for (let y = 5; y < 10; y++) engine.setCell(20, y, ELEMENTS.SAND);

  stepN(engine, 60);

  assert.equal(countElem(engine, ELEMENTS.SAND), 5, 'All 5 sand grains should be conserved');
  let maxSandY = -1;
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      if (engine.grid[engine.idx(x, y)] === ELEMENTS.SAND && y > maxSandY) {
        maxSandY = y;
      }
    }
  }
  assert.equal(maxSandY, 29, 'Sand should settle directly above the stone floor at y=29');
});

test('2. Liquid flow & density buoyancy (OIL rises above WATER)', () => {
  const engine = new SandboxEngine(20, 30);
  for (let x = 5; x < 15; x++) {
    engine.setCell(x, 25, ELEMENTS.STONE);
  }
  for (let y = 10; y < 25; y++) {
    engine.setCell(4, y, ELEMENTS.STONE);
    engine.setCell(15, y, ELEMENTS.STONE);
  }
  // Place OIL directly below WATER
  for (let x = 5; x < 15; x++) {
    for (let y = 18; y < 21; y++) engine.setCell(x, y, ELEMENTS.WATER);
    for (let y = 21; y < 25; y++) engine.setCell(x, y, ELEMENTS.OIL);
  }

  stepN(engine, 80);

  let waterSumY = 0, waterCount = 0;
  let oilSumY = 0, oilCount = 0;
  for (let y = 0; y < 30; y++) {
    for (let x = 0; x < 20; x++) {
      const el = engine.grid[engine.idx(x, y)];
      if (el === ELEMENTS.WATER) { waterSumY += y; waterCount++; }
      if (el === ELEMENTS.OIL) { oilSumY += y; oilCount++; }
    }
  }
  assert.ok(waterCount > 0 && oilCount > 0);
  assert.ok(oilSumY / oilCount < waterSumY / waterCount, 'Oil should float above water (smaller average Y)');
});

test('3. Lava + Water -> STONE + STEAM + obsidian discovery', () => {
  const engine = new SandboxEngine(30, 30);
  for (let x = 5; x < 25; x++) {
    engine.setCell(x, 25, ELEMENTS.STONE);
    engine.setCell(x, 24, ELEMENTS.WATER);
  }
  for (let x = 12; x < 18; x++) {
    engine.setCell(x, 23, ELEMENTS.LAVA);
  }
  const initialStone = countElem(engine, ELEMENTS.STONE);
  stepN(engine, 25);

  assert.ok(engine.discovered.has('obsidian'), 'obsidian discovery should unlock');
  assert.ok(countElem(engine, ELEMENTS.STONE) > initialStone, 'New stone should be created');
  assert.ok(countElem(engine, ELEMENTS.STEAM) > 0 || engine.discovered.has('water_cycle'), 'Steam should be produced');
});

test('4. Acid + Metal corrodes and makes HYDROGEN; Acid does NOT dissolve GLASS', () => {
  const engine = new SandboxEngine(40, 40);
  // Metal floor with acid pool
  for (let x = 5; x < 20; x++) {
    engine.setCell(x, 25, ELEMENTS.METAL);
    engine.setCell(x, 24, ELEMENTS.ACID);
    engine.setCell(x, 23, ELEMENTS.ACID);
  }
  // Glass box with acid on the right
  for (let x = 25; x < 35; x++) {
    engine.setCell(x, 25, ELEMENTS.GLASS);
    engine.setCell(x, 24, ELEMENTS.ACID);
  }
  const metalBefore = countElem(engine, ELEMENTS.METAL);
  const glassBefore = countElem(engine, ELEMENTS.GLASS);

  stepN(engine, 50);

  assert.ok(engine.discovered.has('acid_hydrogen'), 'acid_hydrogen should unlock');
  assert.ok(countElem(engine, ELEMENTS.METAL) < metalBefore, 'Metal should corrode');
  assert.equal(countElem(engine, ELEMENTS.GLASS), glassBefore, 'Glass must NOT dissolve in acid');
});

test('5. Fire + Gunpowder -> detonates + gunpowder_blast discovery', () => {
  const engine = new SandboxEngine(40, 40);
  for (let x = 15; x < 25; x++) {
    for (let y = 18; y < 22; y++) engine.setCell(x, y, ELEMENTS.GUNPOWDER);
  }
  engine.setCell(20, 17, ELEMENTS.FIRE);

  stepN(engine, 15);

  assert.ok(engine.discovered.has('gunpowder_blast'), 'gunpowder_blast should unlock');
  assert.ok(countElem(engine, ELEMENTS.GUNPOWDER) < 40, 'Gunpowder should be consumed by detonation');
});

test('6. C4 detonation by Spark -> chain explosion + c4_detonation discovery', () => {
  const engine = new SandboxEngine(50, 50);
  for (let x = 15; x < 21; x++) {
    for (let y = 22; y < 28; y++) engine.setCell(x, y, ELEMENTS.C4);
  }
  for (let x = 24; x < 30; x++) {
    for (let y = 22; y < 28; y++) engine.setCell(x, y, ELEMENTS.C4);
  }
  // Metal wire leading to first C4 block
  for (let x = 10; x < 15; x++) engine.setCell(x, 25, ELEMENTS.METAL);
  engine.setCell(9, 25, ELEMENTS.SPARK);

  stepN(engine, 30);

  assert.ok(engine.discovered.has('c4_detonation'), 'c4_detonation should unlock');
  assert.ok(countElem(engine, ELEMENTS.C4) < 36, 'C4 should chain-detonate');
});

test('7. Sand + high heat / Spark -> GLASS + glassmaking discovery', () => {
  const engine = new SandboxEngine(30, 30);
  for (let x = 10; x < 20; x++) {
    engine.setCell(x, 21, ELEMENTS.STONE);
    engine.setCell(x, 20, ELEMENTS.SAND);
    engine.setCell(x, 19, ELEMENTS.SPARK);
  }

  stepN(engine, 15);

  assert.ok(engine.discovered.has('glassmaking'), 'glassmaking should unlock');
  assert.ok(countElem(engine, ELEMENTS.GLASS) > 0, 'Sand should turn into glass');
});

test('8. Ice freezes Water (deep_freeze) and Salt melts Snow/Ice (salt_melt)', () => {
  const engine = new SandboxEngine(40, 30);
  // Left chamber: Ice + Water
  for (let x = 5; x < 15; x++) {
    engine.setCell(x, 25, ELEMENTS.STONE);
    engine.setCell(x, 24, ELEMENTS.ICE);
    engine.setCell(x, 23, ELEMENTS.WATER);
  }
  // Right chamber: Salt + Snow/Ice
  for (let x = 22; x < 35; x++) {
    engine.setCell(x, 25, ELEMENTS.STONE);
    engine.setCell(x, 24, ELEMENTS.ICE);
    engine.setCell(x, 23, ELEMENTS.SALT);
  }

  stepN(engine, 180);

  assert.ok(engine.discovered.has('deep_freeze'), 'deep_freeze should unlock');
  assert.ok(engine.discovered.has('salt_melt'), 'salt_melt should unlock');
});

test('9. Steam condenses back into Water (water_cycle discovery)', () => {
  const engine = new SandboxEngine(20, 20);
  for (let x = 4; x < 16; x++) {
    engine.setCell(x, 2, ELEMENTS.STEAM, { temp: 40, life: 10 });
  }
  stepN(engine, 40);

  assert.ok(engine.discovered.has('water_cycle'), 'water_cycle should unlock');
  assert.ok(countElem(engine, ELEMENTS.WATER) > 0, 'Condensed water should exist');
});

test('10. Plant + Water -> grows additional Plant cells + botany discovery', () => {
  const engine = new SandboxEngine(30, 30);
  for (let x = 9; x <= 20; x++) engine.setCell(x, 25, ELEMENTS.STONE);
  for (let y = 20; y < 25; y++) {
    engine.setCell(9, y, ELEMENTS.STONE);
    engine.setCell(20, y, ELEMENTS.STONE);
  }
  for (let x = 10; x < 20; x++) {
    engine.setCell(x, 24, ELEMENTS.WATER);
    engine.setCell(x, 23, ELEMENTS.WATER);
  }
  engine.setCell(15, 22, ELEMENTS.PLANT);
  engine.setCell(14, 22, ELEMENTS.PLANT);
  const initialPlant = countElem(engine, ELEMENTS.PLANT);

  stepN(engine, 120);

  assert.ok(engine.discovered.has('botany'), 'botany should unlock');
  assert.ok(countElem(engine, ELEMENTS.PLANT) > initialPlant, 'Plant should grow');
});

test('11. Virus infects Plant (biohazard) and Fire/Lava incinerates Virus (sterilize)', () => {
  const engine = new SandboxEngine(40, 30);
  // Left: Virus touching Plant
  for (let x = 5; x < 15; x++) {
    engine.setCell(x, 15, ELEMENTS.PLANT);
  }
  engine.setCell(10, 14, ELEMENTS.VIRUS);

  // Right: Virus touching Lava
  for (let x = 25; x < 32; x++) {
    engine.setCell(x, 20, ELEMENTS.VIRUS);
    engine.setCell(x, 19, ELEMENTS.LAVA);
  }

  stepN(engine, 80);

  assert.ok(engine.discovered.has('biohazard'), 'biohazard should unlock');
  assert.ok(engine.discovered.has('sterilize'), 'sterilize should unlock');
});

test('12. Clone copies adjacent element; Void pulls and consumes nearby particles', () => {
  const engine = new SandboxEngine(40, 40);
  // Clone emitter with SAND resting directly above it
  engine.setCell(10, 10, ELEMENTS.CLONE);
  engine.setCell(10, 9, ELEMENTS.SAND);

  // Void surrounded by SAND ring
  engine.setCell(30, 20, ELEMENTS.VOID);
  for (let x = 27; x <= 33; x++) {
    if (x !== 30) engine.setCell(x, 20, ELEMENTS.SAND);
  }
  const initialSandTotal = countElem(engine, ELEMENTS.SAND);

  stepN(engine, 60);

  // Clone should have learned SAND
  assert.equal(engine.meta[engine.idx(10, 10)], ELEMENTS.SAND, 'Clone should learn SAND');
  assert.ok(countElem(engine, ELEMENTS.SAND) > initialSandTotal, 'Clone should produce new sand');

  // Check Void pulls sideways across a shelf and annihilates nearby sand
  const voidOnly = new SandboxEngine(20, 20);
  voidOnly.setCell(10, 10, ELEMENTS.VOID);
  for (let x = 11; x <= 14; x++) voidOnly.setCell(x, 11, ELEMENTS.STONE);
  voidOnly.setCell(11, 10, ELEMENTS.SAND);
  voidOnly.setCell(13, 10, ELEMENTS.SAND);
  stepN(voidOnly, 80);
  assert.equal(countElem(voidOnly, ELEMENTS.SAND), 0, 'Void should pull and annihilate nearby sand');
});

test('13. exportState() / importState() round-trip preserves grid, meta, and discoveries', () => {
  const engine = new SandboxEngine(30, 20);
  engine.setCell(5, 5, ELEMENTS.STONE);
  engine.setCell(10, 10, ELEMENTS.CLONE, { meta: ELEMENTS.LAVA });
  engine.setCell(15, 12, ELEMENTS.WATER);
  engine.unlockDiscovery('obsidian');
  engine.unlockDiscovery('botany');
  engine.tick = 42;

  const snapshot = engine.exportState();
  const serialized = JSON.parse(JSON.stringify(snapshot));

  const restored = new SandboxEngine(30, 20);
  restored.importState(serialized);

  assert.equal(restored.tick, 42);
  assert.equal(restored.grid[restored.idx(5, 5)], ELEMENTS.STONE);
  assert.equal(restored.grid[restored.idx(10, 10)], ELEMENTS.CLONE);
  assert.equal(restored.meta[restored.idx(10, 10)], ELEMENTS.LAVA);
  assert.equal(restored.grid[restored.idx(15, 12)], ELEMENTS.WATER);
  assert.ok(restored.discovered.has('obsidian'));
  assert.ok(restored.discovered.has('botany'));
  assert.equal(restored.discovered.size, 2);
});

test('14. All 6 presets load cleanly and survive 120 ticks with zero NaN temps', () => {
  assert.equal(PRESETS.length, 6, 'Should define exactly 6 presets');
  for (const preset of PRESETS) {
    const engine = new SandboxEngine(240, 150);
    loadPreset(engine, preset.id);
    const initialCount = engine.getStats().particleCount;
    assert.ok(initialCount > 0, `Preset ${preset.id} should have particles`);

    stepN(engine, 120);

    const stats = engine.getStats();
    assert.ok(stats.particleCount > 0, `Preset ${preset.id} should still have particles after 120 ticks`);
    for (let i = 0; i < engine.size; i++) {
      assert.ok(Number.isFinite(engine.temp[i]), `Preset ${preset.id} produced non-finite temp at index ${i}`);
    }
  }
});

test('15. Performance: 100 ticks of volcano preset complete well under 1500ms', () => {
  const engine = new SandboxEngine(240, 150);
  loadPreset(engine, 'volcano');

  const start = performance.now();
  stepN(engine, 100);
  const elapsed = performance.now() - start;

  assert.ok(elapsed < 1500, `Expected <1500ms for 100 ticks, got ${elapsed.toFixed(1)}ms`);
  assert.equal(DISCOVERIES.length, 14, 'Should define 14 discoverable reactions');
});
