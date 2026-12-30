(function (root) {
  'use strict';

  function getElements() {
    if (typeof module !== 'undefined' && module.exports) {
      return require('./engine.js').ELEMENTS;
    }
    return root.AlchemyEngine.ELEMENTS;
  }

  function fillRect(engine, x, y, w, h, elemId, opts = null) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        engine.setCell(x + dx, y + dy, elemId, opts);
      }
    }
  }

  function hollowBox(engine, x, y, w, h, thickness, elemId) {
    fillRect(engine, x, y, w, thickness, elemId);
    fillRect(engine, x, y + h - thickness, w, thickness, elemId);
    fillRect(engine, x, y, thickness, h, elemId);
    fillRect(engine, x + w - thickness, y, thickness, h, elemId);
  }

  function fillCircle(engine, cx, cy, r, elemId, opts = null) {
    const r2 = r * r;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r2) {
          engine.setCell(cx + dx, cy + dy, elemId, opts);
        }
      }
    }
  }

  function drawLine(engine, x0, y0, x1, y1, elemId, thickness = 1) {
    let cx = Math.round(x0);
    let cy = Math.round(y0);
    const ex = Math.round(x1);
    const ey = Math.round(y1);
    const dx = Math.abs(ex - cx);
    const dy = Math.abs(ey - cy);
    const sx = cx < ex ? 1 : -1;
    const sy = cy < ey ? 1 : -1;
    let err = dx - dy;

    while (true) {
      if (thickness <= 1) {
        engine.setCell(cx, cy, elemId);
      } else {
        fillCircle(engine, cx, cy, thickness - 1, elemId);
      }
      if (cx === ex && cy === ey) break;
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  }

  const PRESETS = [
    {
      id: 'volcano',
      name: '火山与水循环',
      en: 'Volcano & Rain Cycle',
      desc: '中央火山不断涌出岩浆流入水湖，生成岩石与蒸汽并化雨滋养两侧森林。',
      build(engine) {
        const E = getElements();
        const w = engine.width;
        const h = engine.height;
        engine.clear();

        // Bedrock floor
        fillRect(engine, 0, h - 6, w, 6, E.STONE);

        // Side basins for water lakes
        fillRect(engine, 0, h - 38, 12, 32, E.STONE);
        fillRect(engine, w - 12, h - 38, 12, 32, E.STONE);

        // Water lakes
        fillRect(engine, 12, h - 22, 68, 16, E.WATER);
        fillRect(engine, w - 80, h - 22, 68, 16, E.WATER);

        // Volcano cone in the center
        const cx = Math.floor(w / 2);
        for (let row = 0; row < 64; row++) {
          const y = h - 7 - row;
          const halfW = Math.floor(48 - row * 0.58);
          fillRect(engine, cx - halfW, y, halfW * 2, 1, E.STONE);
        }
        // Carve lava chimney
        for (let row = 0; row < 66; row++) {
          const y = h - 7 - row;
          const halfGap = row > 54 ? 8 : 5;
          fillRect(engine, cx - halfGap, y, halfGap * 2, 1, E.EMPTY);
        }
        // Lava magma pool + clone emitter
        fillRect(engine, cx - 5, h - 42, 10, 34, E.LAVA);
        fillRect(engine, cx - 3, h - 44, 6, 3, E.CLONE, { meta: E.LAVA });

        // Sand beach & tiny snow clouds at top corners
        fillRect(engine, 12, h - 24, 18, 2, E.SAND);
        fillRect(engine, w - 30, h - 24, 18, 2, E.SAND);

        // Left & right lush plant islands
        fillRect(engine, 24, h - 44, 28, 3, E.WOOD);
        fillRect(engine, 26, h - 47, 24, 3, E.PLANT);
        fillRect(engine, 36, h - 55, 2, 8, E.WOOD);
        fillCircle(engine, 37, h - 57, 6, E.PLANT);

        fillRect(engine, w - 52, h - 44, 28, 3, E.WOOD);
        fillRect(engine, w - 50, h - 47, 24, 3, E.PLANT);
        fillRect(engine, w - 39, h - 55, 2, 8, E.WOOD);
        fillCircle(engine, w - 38, h - 57, 6, E.PLANT);
      },
    },
    {
      id: 'demolition',
      name: '连锁爆破实验室',
      en: 'Demolition Lab',
      desc: '多层木石实验楼内装满油桶、C4 与硝化甘油，导火索已点燃，准备迎接连锁爆破！',
      build(engine) {
        const E = getElements();
        const w = engine.width;
        const h = engine.height;
        engine.clear();

        // Reinforced floor
        fillRect(engine, 0, h - 6, w, 6, E.STONE);

        // Multi-story wooden & stone building
        const bx = Math.floor(w / 2) - 48;
        const bw = 96;
        const floorH = 26;
        // 3 floors
        for (let f = 0; f < 3; f++) {
          const fy = h - 6 - (f + 1) * floorH;
          fillRect(engine, bx, fy, bw, 3, f === 0 ? E.STONE : E.WOOD);
          fillRect(engine, bx, fy, 4, floorH, E.WOOD);
          fillRect(engine, bx + bw - 4, fy, 4, floorH, E.WOOD);
          fillRect(engine, bx + Math.floor(bw / 2) - 2, fy, 4, floorH, E.WOOD);
        }

        // First floor: Gunpowder pile + C4 charges
        fillRect(engine, bx + 8, h - 18, 28, 12, E.GUNPOWDER);
        fillRect(engine, bx + 60, h - 15, 16, 9, E.C4);

        // Second floor: Oil vat & Nitro flask
        hollowBox(engine, bx + 8, h - 46, 32, 14, 2, E.GLASS);
        fillRect(engine, bx + 10, h - 44, 28, 10, E.OIL);
        hollowBox(engine, bx + 56, h - 46, 30, 14, 2, E.GLASS);
        fillRect(engine, bx + 58, h - 43, 26, 9, E.NITRO);

        // Third floor: C4 rooftop arsenal + Sand canopy
        fillRect(engine, bx + 12, h - 68, 18, 10, E.C4);
        fillRect(engine, bx + 64, h - 68, 18, 10, E.C4);
        fillRect(engine, bx + 6, h - 88, bw - 12, 4, E.SAND);

        // Long gunpowder fuse leading from the left
        fillRect(engine, 16, h - 8, bx - 10, 2, E.GUNPOWDER);
        fillCircle(engine, 18, h - 9, 2, E.FIRE);
      },
    },
    {
      id: 'acid_reactor',
      name: '强酸制氢反应釜',
      en: 'Acid-Hydrogen Reactor',
      desc: '玻璃反应釜内强酸滴落腐蚀金属网，源源不断释放氢气并积聚在穹顶下方。',
      build(engine) {
        const E = getElements();
        const w = engine.width;
        const h = engine.height;
        engine.clear();

        fillRect(engine, 0, h - 6, w, 6, E.STONE);
        const cx = Math.floor(w / 2);

        // Glass reactor dome & chamber
        hollowBox(engine, cx - 54, h - 110, 108, 104, 4, E.GLASS);
        // Inner divider floor for acid drip
        fillRect(engine, cx - 50, h - 42, 100, 4, E.METAL);
        fillRect(engine, cx - 48, h - 36, 96, 3, E.METAL);
        fillRect(engine, cx - 44, h - 30, 88, 3, E.METAL);

        // Acid emitter at top-center inside chamber
        fillRect(engine, cx - 10, h - 96, 20, 4, E.GLASS);
        fillRect(engine, cx - 4, h - 98, 8, 2, E.CLONE, { meta: E.ACID });
        fillRect(engine, cx - 22, h - 76, 44, 2, E.ACID);

        // Metal ignition rod sticking through the top dome
        fillRect(engine, cx + 28, h - 128, 3, 42, E.METAL);
        fillRect(engine, cx + 24, h - 132, 11, 5, E.METAL);

        // Side decorative sand/stone supports
        fillRect(engine, cx - 72, h - 24, 18, 18, E.STONE);
        fillRect(engine, cx + 54, h - 24, 18, 18, E.STONE);
      },
    },
    {
      id: 'tesla_foundry',
      name: '雷电熔砂工坊',
      en: 'Tesla Glass Foundry',
      desc: '双金属高压线圈持续释放电弧，将中央漏斗倾泻的细沙瞬间熔铸为玻璃柱。',
      build(engine) {
        const E = getElements();
        const w = engine.width;
        const h = engine.height;
        engine.clear();

        fillRect(engine, 0, h - 6, w, 6, E.STONE);
        const cx = Math.floor(w / 2);

        // Sand funnel above
        drawLine(engine, cx - 42, 16, cx - 6, 46, E.STONE, 2);
        drawLine(engine, cx + 42, 16, cx + 6, 46, E.STONE, 2);
        fillRect(engine, cx - 10, 20, 20, 4, E.CLONE, { meta: E.SAND });

        // Left & right Tesla metal coils
        fillRect(engine, cx - 58, 56, 8, 88, E.METAL);
        fillRect(engine, cx - 50, 68, 32, 4, E.METAL);
        fillRect(engine, cx - 50, 88, 28, 4, E.METAL);
        fillRect(engine, cx - 62, 50, 16, 6, E.CLONE, { meta: E.SPARK });

        fillRect(engine, cx + 50, 56, 8, 88, E.METAL);
        fillRect(engine, cx + 18, 68, 32, 4, E.METAL);
        fillRect(engine, cx + 22, 88, 28, 4, E.METAL);
        fillRect(engine, cx + 46, 50, 16, 6, E.CLONE, { meta: E.SPARK });

        // Receiving stone basin below
        hollowBox(engine, cx - 26, h - 28, 52, 22, 3, E.STONE);
        fillRect(engine, cx - 22, h - 24, 44, 14, E.EMPTY);
        fillRect(engine, cx - 18, h - 18, 36, 8, E.SAND);
      },
    },
    {
      id: 'bio_containment',
      name: '病毒隔离舱',
      en: 'Bio-Containment',
      desc: '玻璃隔离舱封印着紫红病毒，下方是茂密生态园，右侧则是炽热的岩浆焚化炉。',
      build(engine) {
        const E = getElements();
        const w = engine.width;
        const h = engine.height;
        engine.clear();

        fillRect(engine, 0, h - 6, w, 6, E.STONE);

        // Sealed glass virus capsule suspended left-center
        hollowBox(engine, 46, 20, 64, 44, 4, E.GLASS);
        fillCircle(engine, 78, 42, 12, E.VIRUS);

        // Terrarium below
        hollowBox(engine, 24, h - 56, 112, 50, 3, E.GLASS);
        fillRect(engine, 27, h - 22, 106, 13, E.WATER);
        fillRect(engine, 36, h - 26, 24, 5, E.WOOD);
        fillCircle(engine, 48, h - 36, 11, E.PLANT);
        fillRect(engine, 86, h - 28, 28, 5, E.WOOD);
        fillCircle(engine, 100, h - 38, 12, E.PLANT);

        // Lava incinerator chamber on the right
        hollowBox(engine, 158, h - 86, 64, 80, 4, E.STONE);
        fillRect(engine, 162, h - 28, 56, 18, E.LAVA);
        fillRect(engine, 162, h - 90, 56, 4, E.EMPTY); // open top
      },
    },
    {
      id: 'black_hole',
      name: '黑洞炼金漩涡',
      en: 'Black Hole Vortex',
      desc: '中央奇点吞噬一切，四角复制源不断喷涌沙子、水、岩浆与石油上演物质湮灭。',
      build(engine) {
        const E = getElements();
        const w = engine.width;
        const h = engine.height;
        engine.clear();

        const cx = Math.floor(w / 2);
        const cy = Math.floor(h / 2);

        // Central void orb
        fillCircle(engine, cx, cy, 7, E.VOID);

        // Four corner clone emitters
        fillRect(engine, 28, 24, 8, 5, E.CLONE, { meta: E.SAND });
        fillRect(engine, w - 36, 24, 8, 5, E.CLONE, { meta: E.WATER });
        fillRect(engine, 28, h - 32, 8, 5, E.CLONE, { meta: E.LAVA });
        fillRect(engine, w - 36, h - 32, 8, 5, E.CLONE, { meta: E.OIL });

        // Curved glass deflectors
        drawLine(engine, cx - 64, cy - 28, cx - 42, cy - 10, E.GLASS, 2);
        drawLine(engine, cx + 64, cy - 28, cx + 42, cy - 10, E.GLASS, 2);
        drawLine(engine, cx - 64, cy + 28, cx - 42, cy + 10, E.GLASS, 2);
        drawLine(engine, cx + 64, cy + 28, cx + 42, cy + 10, E.GLASS, 2);

        // Decorative initial particle ring
        for (let a = 0; a < 36; a++) {
          const ang = (a / 36) * Math.PI * 2;
          const px = Math.round(cx + Math.cos(ang) * 28);
          const py = Math.round(cy + Math.sin(ang) * 28);
          const elem = a % 4 === 0 ? E.SAND : a % 4 === 1 ? E.WATER : a % 4 === 2 ? E.LAVA : E.OIL;
          fillCircle(engine, px, py, 2, elem);
        }
      },
    },
  ];

  function loadPreset(engine, presetId) {
    const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
    preset.build(engine);
    return preset;
  }

  const AlchemyPresets = {
    PRESETS,
    loadPreset,
    helpers: { fillRect, hollowBox, fillCircle, drawLine },
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AlchemyPresets;
  } else {
    root.AlchemyPresets = AlchemyPresets;
  }
})(typeof window !== 'undefined' ? window : globalThis);
