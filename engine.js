(function (root) {
  'use strict';

  const DEFAULT_WIDTH = 240;
  const DEFAULT_HEIGHT = 150;
  const AMBIENT_TEMP = 22.0;
  const MIN_TEMP = -50.0;
  const MAX_TEMP = 2000.0;

  function packABGR(r, g, b, a = 255) {
    return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function varyColor(rgb, variance) {
    if (!variance) return packABGR(rgb[0], rgb[1], rgb[2], 255);
    const d = Math.floor((Math.random() * 2 - 1) * variance);
    const r = clamp(rgb[0] + d, 0, 255);
    const g = clamp(rgb[1] + d, 0, 255);
    const b = clamp(rgb[2] + d, 0, 255);
    return packABGR(r, g, b, 255);
  }

  const CATEGORIES = [
    { id: 'powder', name: '粉末', en: 'Powders' },
    { id: 'liquid', name: '液体', en: 'Liquids' },
    { id: 'gas', name: '气体与能量', en: 'Gas & Energy' },
    { id: 'solid', name: '固体', en: 'Solids' },
    { id: 'exotic', name: '生命与奇物', en: 'Life & Exotics' },
  ];

  const ELEMENTS = {
    EMPTY: 0,
    SAND: 1,
    SNOW: 2,
    GUNPOWDER: 3,
    SALT: 4,
    ASH: 5,
    WATER: 6,
    OIL: 7,
    ACID: 8,
    LAVA: 9,
    NITRO: 10,
    FIRE: 11,
    STEAM: 12,
    SMOKE: 13,
    HYDROGEN: 14,
    SPARK: 15,
    STONE: 16,
    WOOD: 17,
    METAL: 18,
    GLASS: 19,
    ICE: 20,
    C4: 21,
    PLANT: 22,
    VIRUS: 23,
    CLONE: 24,
    VOID: 25,
  };

  const ELEMENT_LIST = [
    {
      id: ELEMENTS.EMPTY,
      key: 'EMPTY',
      name: '空气 / 橡皮',
      en: 'Eraser',
      category: 'tool',
      color: [10, 13, 18],
      colorVar: 0,
      density: 0,
      state: 'empty',
      flammable: 0,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '擦除画布上的粒子，恢复为真空或空气。',
    },
    // Powders
    {
      id: ELEMENTS.SAND,
      key: 'SAND',
      name: '沙子',
      en: 'Sand',
      category: 'powder',
      color: [224, 194, 126],
      colorVar: 18,
      density: 1.6,
      state: 'powder',
      flammable: 0,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '干燥细沙，可堆积成丘。遭遇高温、岩浆或电弧会熔铸为玻璃。',
    },
    {
      id: ELEMENTS.SNOW,
      key: 'SNOW',
      name: '雪',
      en: 'Snow',
      category: 'powder',
      color: [232, 244, 255],
      colorVar: 10,
      density: 1.15,
      state: 'powder',
      flammable: 0,
      conductivity: 0,
      baseTemp: -15,
      glow: null,
      desc: '松软的冰雪，轻盈飘落。遇热或遇盐会融化成水。',
    },
    {
      id: ELEMENTS.GUNPOWDER,
      key: 'GUNPOWDER',
      name: '火药',
      en: 'Gunpowder',
      category: 'powder',
      color: [72, 68, 66],
      colorVar: 14,
      density: 1.45,
      state: 'powder',
      flammable: 0.95,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '易燃黑色火药，遇火、电弧或高温立即剧烈爆燃，适合制作导火索。',
    },
    {
      id: ELEMENTS.SALT,
      key: 'SALT',
      name: '盐',
      en: 'Salt',
      category: 'powder',
      color: [240, 236, 228],
      colorVar: 8,
      density: 1.55,
      state: 'powder',
      flammable: 0,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '细白晶盐，可快速融化积雪和冰块，将其化为冷水。',
    },
    {
      id: ELEMENTS.ASH,
      key: 'ASH',
      name: '灰烬',
      en: 'Ash',
      category: 'powder',
      color: [118, 114, 112],
      colorVar: 16,
      density: 1.12,
      state: 'powder',
      flammable: 0,
      conductivity: 0,
      baseTemp: 60,
      glow: null,
      desc: '木材与植物燃烧后留下的轻质余烬。',
    },
    // Liquids
    {
      id: ELEMENTS.WATER,
      key: 'WATER',
      name: '水',
      en: 'Water',
      category: 'liquid',
      color: [44, 140, 240],
      colorVar: 12,
      density: 1.0,
      state: 'liquid',
      flammable: 0,
      conductivity: 1,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '清澈的液态水，能浇灭火焰、滋养植物、导电，遇岩浆凝结岩石并释放蒸汽。',
    },
    {
      id: ELEMENTS.OIL,
      key: 'OIL',
      name: '石油',
      en: 'Oil',
      category: 'liquid',
      color: [98, 70, 44],
      colorVar: 10,
      density: 0.78,
      state: 'liquid',
      flammable: 0.8,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '轻质可燃原油，浮于水面之上。一旦点燃便会升起烈焰与浓烟。',
    },
    {
      id: ELEMENTS.ACID,
      key: 'ACID',
      name: '强酸',
      en: 'Acid',
      category: 'liquid',
      color: [130, 248, 60],
      colorVar: 16,
      density: 1.08,
      state: 'liquid',
      flammable: 0,
      conductivity: 1,
      baseTemp: 28,
      glow: [110, 255, 50, 0.35],
      desc: '高腐蚀性荧光酸液，腐蚀金属时会释放氢气。玻璃容器可安全盛放。',
    },
    {
      id: ELEMENTS.LAVA,
      key: 'LAVA',
      name: '岩浆',
      en: 'Lava',
      category: 'liquid',
      color: [255, 92, 18],
      colorVar: 22,
      density: 2.2,
      state: 'liquid',
      flammable: 0,
      conductivity: 0,
      baseTemp: 1150,
      glow: [255, 95, 20, 0.7],
      desc: '炽热熔岩，点燃一切易燃物、熔沙为玻璃，遇水瞬间化为岩石与蒸汽。',
    },
    {
      id: ELEMENTS.NITRO,
      key: 'NITRO',
      name: '硝化甘油',
      en: 'Nitro',
      category: 'liquid',
      color: [110, 232, 180],
      colorVar: 12,
      density: 1.25,
      state: 'liquid',
      flammable: 1.0,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: [90, 240, 175, 0.25],
      desc: '极不稳定的高能液体，遇火、电弧甚至从高处跌落撞击都会猛烈爆炸。',
    },
    // Gases & Energy
    {
      id: ELEMENTS.FIRE,
      key: 'FIRE',
      name: '火焰',
      en: 'Fire',
      category: 'gas',
      color: [255, 165, 32],
      colorVar: 24,
      density: -0.25,
      state: 'energy',
      flammable: 0,
      conductivity: 0,
      baseTemp: 680,
      glow: [255, 130, 20, 0.8],
      desc: '跃动的烈焰，向上升腾并散发高温，点燃易燃物、蒸腾水流并焚毁病毒。',
    },
    {
      id: ELEMENTS.STEAM,
      key: 'STEAM',
      name: '蒸汽',
      en: 'Steam',
      category: 'gas',
      color: [198, 214, 230],
      colorVar: 12,
      density: -0.35,
      state: 'gas',
      flammable: 0,
      conductivity: 0,
      baseTemp: 118,
      glow: null,
      desc: '水受热汽化产生的水蒸气，升至顶部冷却后会重新凝结为雨滴下落。',
    },
    {
      id: ELEMENTS.SMOKE,
      key: 'SMOKE',
      name: '浓烟',
      en: 'Smoke',
      category: 'gas',
      color: [78, 82, 92],
      colorVar: 14,
      density: -0.28,
      state: 'gas',
      flammable: 0,
      conductivity: 0,
      baseTemp: 75,
      glow: null,
      desc: '燃烧与爆炸产生的灰色烟尘，随气流飘散消退。',
    },
    {
      id: ELEMENTS.HYDROGEN,
      key: 'HYDROGEN',
      name: '氢气',
      en: 'Hydrogen',
      category: 'gas',
      color: [195, 165, 255],
      colorVar: 14,
      density: -0.8,
      state: 'gas',
      flammable: 1.0,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: [170, 140, 255, 0.2],
      desc: '极轻的易爆气体，极速升空，遇火星立即引发蓝白色剧烈爆鸣。',
    },
    {
      id: ELEMENTS.SPARK,
      key: 'SPARK',
      name: '电弧',
      en: 'Spark',
      category: 'gas',
      color: [255, 248, 120],
      colorVar: 18,
      density: 0,
      state: 'energy',
      flammable: 0,
      conductivity: 1,
      baseTemp: 920,
      glow: [130, 215, 255, 0.95],
      desc: '高能电流脉冲，沿金属、水与强酸飞速传导，可引爆炸药或熔沙成璃。',
    },
    // Solids
    {
      id: ELEMENTS.STONE,
      key: 'STONE',
      name: '岩石',
      en: 'Stone',
      category: 'solid',
      color: [118, 124, 134],
      colorVar: 14,
      density: 9.0,
      state: 'solid',
      flammable: 0,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '坚固的静态岩石，适合构筑地形、堤坝与反应炉外壳。',
    },
    {
      id: ELEMENTS.WOOD,
      key: 'WOOD',
      name: '木材',
      en: 'Wood',
      category: 'solid',
      color: [138, 86, 46],
      colorVar: 12,
      density: 5.0,
      state: 'solid',
      flammable: 0.35,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '耐用的建筑木料，可被火焰点燃，燃烧后化为灰烬与浓烟。',
    },
    {
      id: ELEMENTS.METAL,
      key: 'METAL',
      name: '金属',
      en: 'Metal',
      category: 'solid',
      color: [154, 168, 186],
      colorVar: 10,
      density: 10.0,
      state: 'solid',
      flammable: 0,
      conductivity: 1,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '优良的固体导体，抗爆耐热，但会被强酸逐渐腐蚀并产生氢气。',
    },
    {
      id: ELEMENTS.GLASS,
      key: 'GLASS',
      name: '玻璃',
      en: 'Glass',
      category: 'solid',
      color: [176, 224, 240],
      colorVar: 8,
      density: 7.0,
      state: 'solid',
      flammable: 0,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '由沙子高温熔铸而成的晶莹屏障，可完全抵御强酸腐蚀。',
    },
    {
      id: ELEMENTS.ICE,
      key: 'ICE',
      name: '冰块',
      en: 'Ice',
      category: 'solid',
      color: [152, 218, 255],
      colorVar: 10,
      density: 4.0,
      state: 'solid',
      flammable: 0,
      conductivity: 0,
      baseTemp: -25,
      glow: null,
      desc: '极寒固态冰层，会缓慢冻结相邻的水；遇热或撒盐则融化。',
    },
    {
      id: ELEMENTS.C4,
      key: 'C4',
      name: 'C4 炸药',
      en: 'C4',
      category: 'solid',
      color: [176, 162, 118],
      colorVar: 8,
      density: 6.0,
      state: 'solid',
      flammable: 0.9,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '高威力塑胶炸药，遇火、电弧或冲击波可引发壮观的连锁大爆炸。',
    },
    // Life & Exotics
    {
      id: ELEMENTS.PLANT,
      key: 'PLANT',
      name: '植物',
      en: 'Plant',
      category: 'exotic',
      color: [56, 178, 76],
      colorVar: 16,
      density: 4.5,
      state: 'solid',
      flammable: 0.55,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: null,
      desc: '生机盎然的植物藤蔓，吸收相邻水流后会向四周生长蔓延。',
    },
    {
      id: ELEMENTS.VIRUS,
      key: 'VIRUS',
      name: '病毒',
      en: 'Virus',
      category: 'exotic',
      color: [212, 62, 224],
      colorVar: 20,
      density: 1.5,
      state: 'solid',
      flammable: 0.7,
      conductivity: 0,
      baseTemp: 37,
      glow: [220, 50, 235, 0.5],
      desc: '紫红活性感染源，会吞噬植物、木材、水与石油。唯有烈火与岩浆可净化。',
    },
    {
      id: ELEMENTS.CLONE,
      key: 'CLONE',
      name: '复制源',
      en: 'Clone',
      category: 'exotic',
      color: [242, 198, 52],
      colorVar: 8,
      density: 12.0,
      state: 'solid',
      flammable: 0,
      conductivity: 0,
      baseTemp: AMBIENT_TEMP,
      glow: [245, 195, 50, 0.3],
      desc: '炼金永动机：接触任意元素后将其记住，并源源不断地向周围复制生成。',
    },
    {
      id: ELEMENTS.VOID,
      key: 'VOID',
      name: '黑洞',
      en: 'Void',
      category: 'exotic',
      color: [22, 8, 36],
      colorVar: 4,
      density: 99.0,
      state: 'solid',
      flammable: 0,
      conductivity: 0,
      baseTemp: -40,
      glow: [155, 65, 255, 0.75],
      desc: '微小引力奇点，将周围粒子拉入并吞噬湮灭，化为虚无。',
    },
  ];

  const DISCOVERIES = [
    {
      id: 'obsidian',
      name: '岩浆遇水凝石',
      formula: '岩浆 + 水 → 岩石 + 蒸汽',
      hint: '尝试让 岩浆 与 水 相遇',
      desc: '炽热岩浆在水中急速淬火凝结为坚固岩石，同时蒸腾起大量水蒸气。',
    },
    {
      id: 'glassmaking',
      name: '烈焰熔沙成璃',
      formula: '沙子 + 高温/电弧 → 玻璃',
      hint: '尝试用 高温、岩浆 或 电弧 击中 沙子',
      desc: '硅砂在超过 850°C 的炽热或电弧冲击下熔化并结晶成耐酸玻璃。',
    },
    {
      id: 'acid_hydrogen',
      name: '强酸蚀金制氢',
      formula: '强酸 + 金属 → 氢气',
      hint: '尝试将 强酸 滴在 金属 上',
      desc: '强酸剧烈腐蚀金属表面，同时冒出轻盈易爆的氢气气泡。',
    },
    {
      id: 'gunpowder_blast',
      name: '火药爆燃',
      formula: '火药 + 火焰/电弧 → 爆燃',
      hint: '尝试点燃 火药',
      desc: '黑色火药瞬间释放化学能，化作翻腾火球与滚滚浓烟。',
    },
    {
      id: 'c4_detonation',
      name: 'C4 连锁引爆',
      formula: 'C4 + 火花/冲击 → 大爆炸',
      hint: '尝试用 火焰、电弧 或 爆炸 触发 C4 炸药',
      desc: '高威力塑胶炸药产生猛烈冲击波，足以瞬间掀翻整座实验楼。',
    },
    {
      id: 'nitro_shock',
      name: '硝化甘油震爆',
      formula: '硝化甘油 + 撞击/火 → 震爆',
      hint: '尝试让 硝化甘油 从高处落下或遇火',
      desc: '极不稳定的高能液体只需一次跌落撞击便会触发致命震爆。',
    },
    {
      id: 'hydrogen_boom',
      name: '氢气爆鸣',
      formula: '氢气 + 火星 → 蓝白爆鸣',
      hint: '尝试点燃浮在空中的 氢气',
      desc: '聚集的氢气遇火发出刺目蓝白闪光并释放猛烈气浪。',
    },
    {
      id: 'oil_fire',
      name: '石油烈火',
      formula: '石油 + 火焰/岩浆 → 烈焰 + 浓烟',
      hint: '尝试点燃 石油',
      desc: '浮于水面的原油剧烈燃烧，生成难以扑灭的高温火焰与黑烟。',
    },
    {
      id: 'water_cycle',
      name: '云蒸霞蔚',
      formula: '蒸汽(冷却) → 水',
      hint: '观察 蒸汽 升至顶部冷却后的变化',
      desc: '蒸汽升空遇冷重新凝结成水滴落下，完成自然界的水循环。',
    },
    {
      id: 'deep_freeze',
      name: '寒冰凝水',
      formula: '冰块 + 水 → 冰块',
      hint: '尝试将 冰块 浸入 水 中',
      desc: '低温向四周扩散，让邻近的液态水逐渐结晶成固态冰层。',
    },
    {
      id: 'salt_melt',
      name: '融雪化冰',
      formula: '盐 + 雪/冰块 → 水',
      hint: '尝试把 盐 撒在 雪 或 冰块 上',
      desc: '盐粒降低冰点，促使积雪与冰块迅速融化为液态水。',
    },
    {
      id: 'botany',
      name: '滴水生青',
      formula: '植物 + 水 → 生长',
      hint: '尝试用 水 灌溉 植物',
      desc: '植物贪婪吸收水分，沿枝干向上舒展出鲜嫩的新绿。',
    },
    {
      id: 'biohazard',
      name: '病毒蔓延',
      formula: '病毒 + 有机物/水 → 病毒',
      hint: '尝试让 病毒 接触 植物、木材、水 或 石油',
      desc: '失控的紫红感染源迅速同化周围的有机质与液体。',
    },
    {
      id: 'sterilize',
      name: '烈火焚毒',
      formula: '病毒 + 火焰/岩浆 → 灰烬',
      hint: '尝试用 火焰 或 岩浆 净化 病毒',
      desc: '高温烈焰彻底焚毁病毒组织，将其净化为无害余烬。',
    },
  ];

  const DISCOVERY_MAP = new Map(DISCOVERIES.map((d) => [d.id, d]));

  const ELEM_BY_ID = new Array(ELEMENT_LIST.length);
  for (const def of ELEMENT_LIST) {
    ELEM_BY_ID[def.id] = def;
  }

  function tempToThermalABGR(t) {
    // Ironbow / inferno palette from -50°C (deep blue) to 1400°C+ (white)
    let r, g, b;
    if (t <= -10) {
      const f = clamp((t + 50) / 40, 0, 1);
      r = Math.round(10 + f * 20);
      g = Math.round(35 + f * 95);
      b = Math.round(160 + f * 95);
    } else if (t <= 22) {
      const f = clamp((t + 10) / 32, 0, 1);
      r = Math.round(30 + f * 12);
      g = Math.round(130 - f * 98);
      b = Math.round(255 - f * 175);
    } else if (t <= 100) {
      const f = clamp((t - 22) / 78, 0, 1);
      r = Math.round(42 + f * 145);
      g = Math.round(32 - f * 10);
      b = Math.round(80 - f * 20);
    } else if (t <= 450) {
      const f = clamp((t - 100) / 350, 0, 1);
      r = Math.round(187 + f * 68);
      g = Math.round(22 + f * 115);
      b = Math.round(60 - f * 52);
    } else if (t <= 950) {
      const f = clamp((t - 450) / 500, 0, 1);
      r = 255;
      g = Math.round(137 + f * 108);
      b = Math.round(8 + f * 92);
    } else {
      const f = clamp((t - 950) / 600, 0, 1);
      r = 255;
      g = Math.round(245 + f * 10);
      b = Math.round(100 + f * 155);
    }
    return packABGR(r, g, b, 255);
  }

  class SandboxEngine {
    constructor(width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT) {
      this.width = width;
      this.height = height;
      this.size = width * height;

      this.grid = new Uint8Array(this.size);
      this.color = new Uint32Array(this.size);
      this.temp = new Float32Array(this.size);
      this.nextTemp = new Float32Array(this.size);
      this.life = new Uint16Array(this.size);
      this.meta = new Uint8Array(this.size);
      this.stamp = new Uint32Array(this.size);

      this.tick = 0;
      this.discovered = new Set();
      this.pendingDiscoveries = [];
      this.events = { boom: 0, sizzle: 0, crackle: 0, zap: 0, discovery: 0 };

      this.clear();
    }

    inBounds(x, y) {
      return x >= 0 && y >= 0 && x < this.width && y < this.height;
    }

    idx(x, y) {
      return y * this.width + x;
    }

    clear() {
      this.grid.fill(ELEMENTS.EMPTY);
      this.color.fill(packABGR(10, 13, 18, 255));
      this.temp.fill(AMBIENT_TEMP);
      this.nextTemp.fill(AMBIENT_TEMP);
      this.life.fill(0);
      this.meta.fill(0);
      this.stamp.fill(0);
      this.tick = 0;
      this.events = { boom: 0, sizzle: 0, crackle: 0, zap: 0, discovery: 0 };
    }

    unlockDiscovery(id) {
      if (!this.discovered.has(id) && DISCOVERY_MAP.has(id)) {
        this.discovered.add(id);
        this.pendingDiscoveries.push(DISCOVERY_MAP.get(id));
        this.events.discovery += 1;
      }
    }

    drainDiscoveries() {
      if (this.pendingDiscoveries.length === 0) return [];
      const out = this.pendingDiscoveries;
      this.pendingDiscoveries = [];
      return out;
    }

    setCell(x, y, elemId, opts = null) {
      if (!this.inBounds(x, y)) return false;
      const i = y * this.width + x;
      const def = ELEM_BY_ID[elemId] || ELEM_BY_ID[0];
      this.grid[i] = def.id;

      if (opts && opts.color !== undefined) {
        this.color[i] = opts.color;
      } else if (def.id === ELEMENTS.FIRE) {
        const roll = Math.random();
        if (opts && opts.blue) {
          this.color[i] = packABGR(
            120 + Math.floor(Math.random() * 60),
            195 + Math.floor(Math.random() * 55),
            255,
            255
          );
        } else if (roll < 0.25) {
          this.color[i] = packABGR(255, 240, 110, 255);
        } else if (roll < 0.7) {
          this.color[i] = packABGR(255, 140 + Math.floor(Math.random() * 45), 24, 255);
        } else {
          this.color[i] = packABGR(235, 72 + Math.floor(Math.random() * 35), 14, 255);
        }
      } else if (def.id === ELEMENTS.LAVA) {
        const r = Math.random();
        this.color[i] = r < 0.3
          ? packABGR(255, 175 + Math.floor(Math.random() * 40), 38, 255)
          : varyColor(def.color, def.colorVar);
      } else {
        this.color[i] = varyColor(def.color, def.colorVar);
      }

      this.temp[i] = opts && opts.temp !== undefined ? clamp(opts.temp, MIN_TEMP, MAX_TEMP) : def.baseTemp;

      if (opts && opts.life !== undefined) {
        this.life[i] = opts.life;
      } else if (def.id === ELEMENTS.FIRE) {
        this.life[i] = 20 + Math.floor(Math.random() * 38);
      } else if (def.id === ELEMENTS.STEAM) {
        this.life[i] = 170 + Math.floor(Math.random() * 190);
      } else if (def.id === ELEMENTS.SMOKE) {
        this.life[i] = 85 + Math.floor(Math.random() * 120);
      } else if (def.id === ELEMENTS.SPARK) {
        this.life[i] = 6 + Math.floor(Math.random() * 8);
      } else {
        this.life[i] = 0;
      }

      this.meta[i] = opts && opts.meta !== undefined ? opts.meta : 0;
      return true;
    }

    swapCells(i1, i2) {
      const tg = this.grid[i1];
      this.grid[i1] = this.grid[i2];
      this.grid[i2] = tg;

      const tc = this.color[i1];
      this.color[i1] = this.color[i2];
      this.color[i2] = tc;

      const tt = this.temp[i1];
      this.temp[i1] = this.temp[i2];
      this.temp[i2] = tt;

      const tl = this.life[i1];
      this.life[i1] = this.life[i2];
      this.life[i2] = tl;

      const tm = this.meta[i1];
      this.meta[i1] = this.meta[i2];
      this.meta[i2] = tm;

      this.stamp[i1] = this.tick;
      this.stamp[i2] = this.tick;
    }

    paintBrush(cx, cy, elemId, radius = 3, shape = 'circle') {
      const r = Math.max(0, Math.round(radius) - 1);
      const r2 = r * r + 0.5;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (shape === 'circle' && dx * dx + dy * dy > r2) continue;
          if (shape === 'spray') {
            if (dx * dx + dy * dy > r2) continue;
            if (r > 0 && Math.random() > 0.32) continue;
          }
          const x = cx + dx;
          const y = cy + dy;
          if (!this.inBounds(x, y)) continue;
          const cur = this.grid[y * this.width + x];
          if (elemId === ELEMENTS.EMPTY) {
            this.setCell(x, y, ELEMENTS.EMPTY);
          } else if (cur === ELEMENTS.EMPTY || ELEM_BY_ID[elemId].state === 'solid' || elemId === ELEMENTS.FIRE || elemId === ELEMENTS.SPARK) {
            this.setCell(x, y, elemId);
          } else if (r === 0) {
            this.setCell(x, y, elemId);
          }
        }
      }
    }

    paintLine(x0, y0, x1, y1, elemId, radius = 3, shape = 'circle') {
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
        this.paintBrush(cx, cy, elemId, radius, shape);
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

    detonate(cx, cy, radius = 8, power = 1, blue = false) {
      const r = Math.max(2, Math.min(22, Math.round(radius)));
      const r2 = r * r;
      this.events.boom += power;

      for (let dy = -r; dy <= r; dy++) {
        const y = cy + dy;
        if (y < 0 || y >= this.height) continue;
        for (let dx = -r; dx <= r; dx++) {
          const x = cx + dx;
          if (x < 0 || x >= this.width) continue;
          const dist2 = dx * dx + dy * dy;
          if (dist2 > r2) continue;

          const i = y * this.width + x;
          const el = this.grid[i];
          if (el === ELEMENTS.VOID || el === ELEMENTS.CLONE) continue;

          const norm = Math.sqrt(dist2) / r;
          // Heat everything in blast radius
          this.temp[i] = clamp(Math.max(this.temp[i], 450 + (1 - norm) * 1100), MIN_TEMP, MAX_TEMP);

          // Trigger nearby explosives on subsequent tick rather than recursively,
          // while always consuming the center detonating cell itself.
          if (
            (dx !== 0 || dy !== 0) &&
            (el === ELEMENTS.C4 || el === ELEMENTS.GUNPOWDER || el === ELEMENTS.NITRO || el === ELEMENTS.HYDROGEN)
          ) {
            if (norm < 0.72) {
              this.meta[i] = 1; // primed flag
              this.life[i] = 1;
            }
            continue;
          }

          if (el === ELEMENTS.METAL && power < 2) continue;
          if (el === ELEMENTS.STONE && norm > 0.55 && power < 1.8) continue;
          if (el === ELEMENTS.GLASS && norm > 0.75) continue;

          if (norm < 0.68) {
            if (Math.random() < 0.78) {
              this.setCell(x, y, ELEMENTS.FIRE, {
                life: 16 + Math.floor(Math.random() * 26),
                temp: 950 + Math.floor(Math.random() * 450),
                blue,
              });
            } else {
              this.setCell(x, y, ELEMENTS.SMOKE, {
                life: 60 + Math.floor(Math.random() * 70),
                temp: 260,
              });
            }
          } else if (el === ELEMENTS.EMPTY && Math.random() < 0.55) {
            this.setCell(x, y, ELEMENTS.SMOKE, {
              life: 55 + Math.floor(Math.random() * 65),
              temp: 180,
            });
          } else if (el === ELEMENTS.SAND && Math.random() < 0.45) {
            this.setCell(x, y, ELEMENTS.GLASS, { temp: 700 });
            this.unlockDiscovery('glassmaking');
          }
          this.stamp[i] = this.tick;
        }
      }
    }

    diffuseTemperature() {
      const w = this.width;
      const h = this.height;
      const t = this.temp;
      const nt = this.nextTemp;
      const g = this.grid;

      for (let y = 0; y < h; y++) {
        const row = y * w;
        const hasUp = y > 0;
        const hasDown = y < h - 1;
        for (let x = 0; x < w; x++) {
          const i = row + x;
          const el = g[i];
          const cur = t[i];

          // Fast path for mostly ambient empty cells
          if (el === ELEMENTS.EMPTY && Math.abs(cur - AMBIENT_TEMP) < 0.4) {
            nt[i] = cur + (AMBIENT_TEMP - cur) * 0.08;
            continue;
          }

          let sum = cur;
          let count = 1;
          if (x > 0) { sum += t[i - 1]; count++; }
          if (x < w - 1) { sum += t[i + 1]; count++; }
          if (hasUp) { sum += t[i - w]; count++; }
          if (hasDown) { sum += t[i + w]; count++; }

          const avg = sum / count;
          let rate = 0.16;
          if (el === ELEMENTS.METAL) rate = 0.32;
          else if (el === ELEMENTS.STONE || el === ELEMENTS.GLASS) rate = 0.08;
          else if (el === ELEMENTS.EMPTY) rate = 0.24;

          let next = cur + (avg - cur) * rate;
          // Ambient relaxation
          if (el === ELEMENTS.LAVA) {
            next = Math.max(next, 980);
          } else if (el === ELEMENTS.ICE) {
            next = Math.min(next, -12);
          } else if (el === ELEMENTS.VOID) {
            next = -40;
          } else if (el === ELEMENTS.FIRE) {
            next = Math.max(next, 520);
          } else {
            next += (AMBIENT_TEMP - next) * (el === ELEMENTS.EMPTY ? 0.018 : 0.004);
          }

          nt[i] = clamp(next, MIN_TEMP, MAX_TEMP);
        }
      }

      this.temp.set(nt);
    }

    trySwapWith(i, x, y, nx, ny, allowLiquidSwap = true) {
      if (!this.inBounds(nx, ny)) return false;
      const ni = ny * this.width + nx;
      const target = this.grid[ni];
      if (target === ELEMENTS.EMPTY) {
        this.swapCells(i, ni);
        return true;
      }
      if (!allowLiquidSwap) return false;
      const selfDef = ELEM_BY_ID[this.grid[i]];
      const targetDef = ELEM_BY_ID[target];
      if (targetDef.state === 'liquid' || targetDef.state === 'gas' || targetDef.state === 'energy') {
        if (selfDef.density > targetDef.density && target !== ELEMENTS.FIRE) {
          this.swapCells(i, ni);
          return true;
        }
      }
      return false;
    }

    forEachNeighbor4(x, y, fn) {
      if (x > 0) fn(x - 1, y, y * this.width + (x - 1));
      if (x < this.width - 1) fn(x + 1, y, y * this.width + (x + 1));
      if (y > 0) fn(x, y - 1, (y - 1) * this.width + x);
      if (y < this.height - 1) fn(x, y + 1, (y + 1) * this.width + x);
    }

    step() {
      this.tick += 1;
      this.events.boom = 0;
      this.events.sizzle = 0;
      this.events.crackle = 0;
      this.events.zap = 0;
      this.events.discovery = 0;

      if ((this.tick & 1) === 0) {
        this.diffuseTemperature();
      }

      const w = this.width;
      const h = this.height;
      const g = this.grid;
      const t = this.temp;
      const l = this.life;
      const m = this.meta;
      const st = this.stamp;
      const tk = this.tick;
      const leftToRight = (tk & 1) === 0;

      for (let y = h - 1; y >= 0; y--) {
        const startX = leftToRight ? 0 : w - 1;
        const endX = leftToRight ? w : -1;
        const stepX = leftToRight ? 1 : -1;

        for (let x = startX; x !== endX; x += stepX) {
          const i = y * w + x;
          if (st[i] === tk) continue;
          const el = g[i];
          if (el === ELEMENTS.EMPTY) continue;

          // Energized conductor countdown (METAL, WATER, ACID)
          if ((el === ELEMENTS.METAL || el === ELEMENTS.WATER || el === ELEMENTS.ACID) && m[i] > 0) {
            const charge = m[i];
            if (charge >= 11 && charge <= 14) {
              // Spread charge to neighboring idle conductors and ignite/melt adjacent targets
              this.forEachNeighbor4(x, y, (nx, ny, ni) => {
                const nel = g[ni];
                if ((nel === ELEMENTS.METAL || nel === ELEMENTS.WATER || nel === ELEMENTS.ACID) && m[ni] === 0) {
                  m[ni] = 14;
                  st[ni] = tk;
                  this.events.zap += 0.2;
                } else if (nel === ELEMENTS.SAND && Math.random() < 0.35) {
                  this.setCell(nx, ny, ELEMENTS.GLASS, { temp: 900 });
                  this.unlockDiscovery('glassmaking');
                  st[ni] = tk;
                } else if (nel === ELEMENTS.GUNPOWDER) {
                  m[ni] = 1;
                } else if (nel === ELEMENTS.C4) {
                  m[ni] = 1;
                } else if (nel === ELEMENTS.NITRO) {
                  m[ni] = 1;
                } else if (nel === ELEMENTS.HYDROGEN) {
                  m[ni] = 1;
                } else if (nel === ELEMENTS.OIL && Math.random() < 0.35) {
                  this.setCell(nx, ny, ELEMENTS.FIRE, { temp: 760 });
                  this.unlockDiscovery('oil_fire');
                } else if (nel === ELEMENTS.EMPTY && Math.random() < 0.04) {
                  this.setCell(nx, ny, ELEMENTS.SPARK, { life: 4 });
                  st[ni] = tk;
                }
              });
            }
            m[i] = charge - 1;
          }

          // Dispatch element behavior
          switch (el) {
            case ELEMENTS.SAND:
              this.updateSand(i, x, y);
              break;
            case ELEMENTS.SNOW:
              this.updateSnow(i, x, y);
              break;
            case ELEMENTS.GUNPOWDER:
              this.updateGunpowder(i, x, y);
              break;
            case ELEMENTS.SALT:
              this.updateSalt(i, x, y);
              break;
            case ELEMENTS.ASH:
              this.updatePowder(i, x, y);
              break;
            case ELEMENTS.WATER:
              this.updateWater(i, x, y);
              break;
            case ELEMENTS.OIL:
              this.updateOil(i, x, y);
              break;
            case ELEMENTS.ACID:
              this.updateAcid(i, x, y);
              break;
            case ELEMENTS.LAVA:
              this.updateLava(i, x, y);
              break;
            case ELEMENTS.NITRO:
              this.updateNitro(i, x, y);
              break;
            case ELEMENTS.FIRE:
              this.updateFire(i, x, y);
              break;
            case ELEMENTS.STEAM:
              this.updateSteam(i, x, y);
              break;
            case ELEMENTS.SMOKE:
              this.updateSmoke(i, x, y);
              break;
            case ELEMENTS.HYDROGEN:
              this.updateHydrogen(i, x, y);
              break;
            case ELEMENTS.SPARK:
              this.updateSpark(i, x, y);
              break;
            case ELEMENTS.WOOD:
              this.updateWood(i, x, y);
              break;
            case ELEMENTS.ICE:
              this.updateIce(i, x, y);
              break;
            case ELEMENTS.C4:
              this.updateC4(i, x, y);
              break;
            case ELEMENTS.PLANT:
              this.updatePlant(i, x, y);
              break;
            case ELEMENTS.VIRUS:
              this.updateVirus(i, x, y);
              break;
            case ELEMENTS.CLONE:
              this.updateClone(i, x, y);
              break;
            case ELEMENTS.VOID:
              this.updateVoid(i, x, y);
              break;
            default:
              // STONE, METAL, GLASS are static solids
              break;
          }
        }
      }
    }

    updatePowder(i, x, y) {
      if (this.trySwapWith(i, x, y, x, y + 1, true)) return;
      const dir = Math.random() < 0.5 ? -1 : 1;
      if (this.trySwapWith(i, x, y, x + dir, y + 1, true)) return;
      this.trySwapWith(i, x, y, x - dir, y + 1, true);
    }

    updateSand(i, x, y) {
      if (this.temp[i] > 850) {
        this.setCell(x, y, ELEMENTS.GLASS, { temp: 650 });
        this.unlockDiscovery('glassmaking');
        this.events.sizzle += 0.3;
        return;
      }
      this.updatePowder(i, x, y);
    }

    updateSnow(i, x, y) {
      if (this.temp[i] > 4) {
        this.setCell(x, y, ELEMENTS.WATER, { temp: 6 });
        return;
      }
      // Slightly fluttering fall
      if (Math.random() < 0.12) {
        const dx = Math.random() < 0.5 ? -1 : 1;
        if (this.trySwapWith(i, x, y, x + dx, y, false)) return;
      }
      this.updatePowder(i, x, y);
    }

    updateSalt(i, x, y) {
      // Melt adjacent snow or ice
      let melted = false;
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        if (melted) return;
        const nel = this.grid[ni];
        if ((nel === ELEMENTS.SNOW || nel === ELEMENTS.ICE) && Math.random() < 0.18) {
          this.setCell(nx, ny, ELEMENTS.WATER, { temp: 4 });
          this.unlockDiscovery('salt_melt');
          if (Math.random() < 0.45) {
            this.setCell(x, y, ELEMENTS.WATER, { temp: 4 });
          }
          melted = true;
        }
      });
      if (this.grid[i] === ELEMENTS.SALT) {
        this.updatePowder(i, x, y);
      }
    }

    updateGunpowder(i, x, y) {
      if (this.meta[i] === 1 || this.temp[i] > 260) {
        this.unlockDiscovery('gunpowder_blast');
        this.detonate(x, y, 6, 1.0);
        return;
      }
      let ignited = false;
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        const nel = this.grid[ni];
        if (nel === ELEMENTS.FIRE || nel === ELEMENTS.LAVA || nel === ELEMENTS.SPARK) {
          ignited = true;
        }
      });
      if (ignited) {
        this.unlockDiscovery('gunpowder_blast');
        this.detonate(x, y, 6, 1.0);
        return;
      }
      this.updatePowder(i, x, y);
    }

    updateLiquid(i, x, y, spread = 4) {
      if (this.trySwapWith(i, x, y, x, y + 1, true)) return true;
      const dir = Math.random() < 0.5 ? -1 : 1;
      if (this.trySwapWith(i, x, y, x + dir, y + 1, true)) return true;
      if (this.trySwapWith(i, x, y, x - dir, y + 1, true)) return true;

      for (let step = 1; step <= spread; step++) {
        const nx = x + dir * step;
        if (!this.inBounds(nx, y)) break;
        const ni = y * this.width + nx;
        const target = this.grid[ni];
        if (target === ELEMENTS.EMPTY) {
          this.swapCells(i, ni);
          return true;
        }
        const td = ELEM_BY_ID[target];
        if (td.state === 'liquid' && ELEM_BY_ID[this.grid[i]].density > td.density) {
          this.swapCells(i, ni);
          return true;
        }
        if (td.state !== 'liquid' || target !== this.grid[i]) break;
      }
      const otherDir = -dir;
      for (let step = 1; step <= spread; step++) {
        const nx = x + otherDir * step;
        if (!this.inBounds(nx, y)) break;
        const ni = y * this.width + nx;
        const target = this.grid[ni];
        if (target === ELEMENTS.EMPTY) {
          this.swapCells(i, ni);
          return true;
        }
        if (target !== this.grid[i]) break;
      }
      return false;
    }

    updateWater(i, x, y) {
      if (this.temp[i] >= 100) {
        this.setCell(x, y, ELEMENTS.STEAM, { temp: 118 });
        this.events.sizzle += 0.2;
        return;
      }
      if (this.temp[i] <= -12) {
        this.setCell(x, y, ELEMENTS.ICE, { temp: -18 });
        this.unlockDiscovery('deep_freeze');
        return;
      }
      // Also allow OIL underneath WATER to float up cleanly
      if (y + 1 < this.height && this.grid[(y + 1) * this.width + x] === ELEMENTS.OIL) {
        this.swapCells(i, (y + 1) * this.width + x);
        return;
      }
      // Extinguish adjacent fire
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        if (this.grid[ni] === ELEMENTS.FIRE) {
          this.setCell(nx, ny, ELEMENTS.STEAM, { temp: 115 });
          this.events.sizzle += 0.25;
        }
      });
      this.updateLiquid(i, x, y, 5);
    }

    updateOil(i, x, y) {
      // Float up through water if somehow below
      if (y > 0 && this.grid[(y - 1) * this.width + x] === ELEMENTS.WATER) {
        this.swapCells(i, (y - 1) * this.width + x);
        return;
      }
      if (this.temp[i] > 280) {
        this.setCell(x, y, ELEMENTS.FIRE, { temp: 760, life: 32 + Math.floor(Math.random() * 30) });
        this.unlockDiscovery('oil_fire');
        this.events.crackle += 0.4;
        return;
      }
      let lit = false;
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        const nel = this.grid[ni];
        if (nel === ELEMENTS.FIRE || nel === ELEMENTS.LAVA || nel === ELEMENTS.SPARK) {
          lit = true;
        }
      });
      if (lit) {
        this.setCell(x, y, ELEMENTS.FIRE, { temp: 780, life: 36 + Math.floor(Math.random() * 32) });
        if (y > 0 && this.grid[(y - 1) * this.width + x] === ELEMENTS.EMPTY && Math.random() < 0.6) {
          this.setCell(x, y - 1, ELEMENTS.SMOKE, { temp: 220 });
        }
        this.unlockDiscovery('oil_fire');
        this.events.crackle += 0.4;
        return;
      }
      this.updateLiquid(i, x, y, 4);
    }

    updateAcid(i, x, y) {
      let reacted = false;
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        if (reacted) return;
        const nel = this.grid[ni];
        if (
          nel === ELEMENTS.EMPTY ||
          nel === ELEMENTS.ACID ||
          nel === ELEMENTS.GLASS ||
          nel === ELEMENTS.VOID ||
          nel === ELEMENTS.CLONE ||
          nel === ELEMENTS.FIRE ||
          nel === ELEMENTS.STEAM ||
          nel === ELEMENTS.SMOKE ||
          nel === ELEMENTS.HYDROGEN ||
          nel === ELEMENTS.SPARK
        ) {
          return;
        }
        if (nel === ELEMENTS.METAL && Math.random() < 0.14) {
          this.setCell(nx, ny, ELEMENTS.HYDROGEN, { temp: 65 });
          this.unlockDiscovery('acid_hydrogen');
          this.events.sizzle += 0.5;
          if (Math.random() < 0.65) {
            this.setCell(x, y, ELEMENTS.EMPTY);
          }
          reacted = true;
        } else if (nel === ELEMENTS.WATER && Math.random() < 0.04) {
          this.setCell(x, y, ELEMENTS.WATER, { temp: 40 });
          reacted = true;
        } else if (nel !== ELEMENTS.LAVA && Math.random() < 0.12) {
          this.setCell(nx, ny, ELEMENTS.SMOKE, { life: 35, temp: 90 });
          this.events.sizzle += 0.3;
          if (Math.random() < 0.55) {
            this.setCell(x, y, ELEMENTS.EMPTY);
          }
          reacted = true;
        }
      });
      if (!reacted && this.grid[i] === ELEMENTS.ACID) {
        this.updateLiquid(i, x, y, 4);
      }
    }

    updateLava(i, x, y) {
      this.temp[i] = Math.max(this.temp[i], 1050);
      let turned = false;

      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        if (turned) return;
        const nel = this.grid[ni];
        if (nel === ELEMENTS.WATER) {
          this.setCell(x, y, ELEMENTS.STONE, { temp: 320 });
          this.setCell(nx, ny, ELEMENTS.STEAM, { temp: 135 });
          this.unlockDiscovery('obsidian');
          this.events.sizzle += 0.6;
          turned = true;
        } else if (nel === ELEMENTS.ICE || nel === ELEMENTS.SNOW) {
          this.setCell(nx, ny, ELEMENTS.STEAM, { temp: 120 });
          if (Math.random() < 0.4) {
            this.setCell(x, y, ELEMENTS.STONE, { temp: 280 });
            turned = true;
          }
          this.events.sizzle += 0.5;
        } else if (nel === ELEMENTS.SAND && Math.random() < 0.12) {
          this.setCell(nx, ny, ELEMENTS.GLASS, { temp: 900 });
          this.unlockDiscovery('glassmaking');
          this.events.sizzle += 0.2;
        } else if (nel === ELEMENTS.VIRUS) {
          this.setCell(nx, ny, ELEMENTS.ASH, { temp: 360 });
          this.unlockDiscovery('sterilize');
          this.events.sizzle += 0.3;
        } else if ((nel === ELEMENTS.WOOD || nel === ELEMENTS.PLANT) && Math.random() < 0.16) {
          this.setCell(nx, ny, ELEMENTS.FIRE, { temp: 820 });
          this.events.crackle += 0.25;
        } else if (nel === ELEMENTS.OIL) {
          this.setCell(nx, ny, ELEMENTS.FIRE, { temp: 860 });
          this.unlockDiscovery('oil_fire');
        } else if (nel === ELEMENTS.GUNPOWDER || nel === ELEMENTS.C4 || nel === ELEMENTS.NITRO || nel === ELEMENTS.HYDROGEN) {
          this.meta[ni] = 1;
        }
      });

      if (turned) return;

      // Occasional rising ember
      if (y > 0 && this.grid[(y - 1) * this.width + x] === ELEMENTS.EMPTY && Math.random() < 0.012) {
        this.setCell(x, y - 1, ELEMENTS.FIRE, { life: 12 + Math.floor(Math.random() * 14), temp: 760 });
      }
      // Slower viscous flow
      if (Math.random() < 0.55) {
        this.updateLiquid(i, x, y, 2);
      }
    }

    updateNitro(i, x, y) {
      if (this.meta[i] === 1 || this.temp[i] > 210) {
        this.unlockDiscovery('nitro_shock');
        this.detonate(x, y, 9, 1.45);
        return;
      }
      let trigger = false;
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        const nel = this.grid[ni];
        if (nel === ELEMENTS.FIRE || nel === ELEMENTS.LAVA || nel === ELEMENTS.SPARK) {
          trigger = true;
        }
      });
      if (trigger) {
        this.unlockDiscovery('nitro_shock');
        this.detonate(x, y, 9, 1.45);
        return;
      }

      const fallDist = this.life[i];
      if (y + 1 < this.height && this.grid[(y + 1) * this.width + x] === ELEMENTS.EMPTY) {
        this.life[i] = Math.min(60000, fallDist + 1);
        this.swapCells(i, (y + 1) * this.width + x);
        return;
      }

      // Impact detonation!
      if (fallDist >= 10) {
        this.unlockDiscovery('nitro_shock');
        this.detonate(x, y, 9, 1.45);
        return;
      }
      this.life[i] = 0;
      this.updateLiquid(i, x, y, 3);
    }

    updateFire(i, x, y) {
      if (this.life[i] <= 1) {
        if (Math.random() < 0.25) {
          this.setCell(x, y, ELEMENTS.SMOKE, { life: 45 + Math.floor(Math.random() * 55), temp: 120 });
        } else {
          this.setCell(x, y, ELEMENTS.EMPTY);
        }
        return;
      }
      this.life[i] -= 1;
      this.temp[i] = Math.max(this.temp[i], 640);

      // Interact with neighbors
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        const nel = this.grid[ni];
        if (nel === ELEMENTS.WATER) {
          this.setCell(x, y, ELEMENTS.STEAM, { temp: 120 });
          this.events.sizzle += 0.25;
        } else if (nel === ELEMENTS.ICE || nel === ELEMENTS.SNOW) {
          if (Math.random() < 0.35) this.setCell(nx, ny, ELEMENTS.WATER, { temp: 16 });
        } else if (nel === ELEMENTS.VIRUS) {
          this.setCell(nx, ny, ELEMENTS.ASH, { temp: 300 });
          this.unlockDiscovery('sterilize');
          this.events.crackle += 0.2;
        } else if (nel === ELEMENTS.WOOD && Math.random() < 0.045) {
          this.meta[ni] = 1; // burning wood
          this.life[ni] = Math.max(this.life[ni], 55 + Math.floor(Math.random() * 60));
          this.events.crackle += 0.15;
        } else if (nel === ELEMENTS.PLANT && Math.random() < 0.12) {
          this.setCell(nx, ny, ELEMENTS.FIRE, { life: 22 + Math.floor(Math.random() * 20), temp: 680 });
          this.events.crackle += 0.2;
        } else if (nel === ELEMENTS.OIL) {
          this.setCell(nx, ny, ELEMENTS.FIRE, { life: 36 + Math.floor(Math.random() * 28), temp: 780 });
          this.unlockDiscovery('oil_fire');
          this.events.crackle += 0.3;
        } else if (nel === ELEMENTS.SAND && this.temp[ni] > 850) {
          this.setCell(nx, ny, ELEMENTS.GLASS, { temp: 820 });
          this.unlockDiscovery('glassmaking');
        } else if (nel === ELEMENTS.GUNPOWDER || nel === ELEMENTS.C4 || nel === ELEMENTS.NITRO || nel === ELEMENTS.HYDROGEN) {
          this.meta[ni] = 1;
        }
      });

      if (this.grid[i] !== ELEMENTS.FIRE) return;

      // Flicker color subtly
      const d = this.life[i];
      if (d < 10) {
        this.color[i] = packABGR(190, 52, 16, 255);
      }

      // Rise upward with slight horizontal sway
      const dx = Math.floor(Math.random() * 3) - 1;
      if (y > 0 && this.trySwapWith(i, x, y, x + dx, y - 1, false)) return;
      if (y > 0 && this.trySwapWith(i, x, y, x, y - 1, false)) return;
    }

    updateSteam(i, x, y) {
      this.life[i] = this.life[i] > 0 ? this.life[i] - 1 : 0;
      const shouldCondense =
        (y <= 3 && Math.random() < 0.08) ||
        (this.temp[i] < 55 && Math.random() < 0.05) ||
        (this.life[i] === 0 && Math.random() < 0.55);

      if (shouldCondense) {
        this.setCell(x, y, ELEMENTS.WATER, { temp: 24 });
        this.unlockDiscovery('water_cycle');
        return;
      }

      const dx = Math.floor(Math.random() * 3) - 1;
      if (y > 0 && this.trySwapWith(i, x, y, x + dx, y - 1, false)) return;
      if (y > 0 && this.trySwapWith(i, x, y, x, y - 1, false)) return;
      const side = Math.random() < 0.5 ? -1 : 1;
      this.trySwapWith(i, x, y, x + side, y, false);
    }

    updateSmoke(i, x, y) {
      if (this.life[i] <= 1) {
        this.setCell(x, y, ELEMENTS.EMPTY);
        return;
      }
      this.life[i] -= 1;
      const dx = Math.floor(Math.random() * 3) - 1;
      if (y > 0 && this.trySwapWith(i, x, y, x + dx, y - 1, false)) return;
      if (Math.random() < 0.45) {
        const side = Math.random() < 0.5 ? -1 : 1;
        this.trySwapWith(i, x, y, x + side, y, false);
      }
    }

    updateHydrogen(i, x, y) {
      if (this.meta[i] === 1 || this.temp[i] > 320) {
        this.unlockDiscovery('hydrogen_boom');
        this.detonate(x, y, 7, 1.15, true);
        return;
      }
      let lit = false;
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        const nel = this.grid[ni];
        if (nel === ELEMENTS.FIRE || nel === ELEMENTS.LAVA || nel === ELEMENTS.SPARK) {
          lit = true;
        }
      });
      if (lit) {
        this.unlockDiscovery('hydrogen_boom');
        this.detonate(x, y, 7, 1.15, true);
        return;
      }

      // Rise rapidly, even bubbling through water/liquids
      const dx = Math.floor(Math.random() * 3) - 1;
      if (y > 0) {
        const ni = (y - 1) * this.width + clamp(x + dx, 0, this.width - 1);
        const nel = this.grid[ni];
        if (nel === ELEMENTS.EMPTY || ELEM_BY_ID[nel].state === 'liquid') {
          this.swapCells(i, ni);
          return;
        }
      }
      const side = Math.random() < 0.5 ? -1 : 1;
      this.trySwapWith(i, x, y, x + side, y, false);
    }

    updateSpark(i, x, y) {
      if (this.life[i] <= 1) {
        this.setCell(x, y, ELEMENTS.EMPTY);
        return;
      }
      this.life[i] -= 1;
      this.events.zap += 0.25;

      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        const nel = this.grid[ni];
        if ((nel === ELEMENTS.METAL || nel === ELEMENTS.WATER || nel === ELEMENTS.ACID) && this.meta[ni] === 0) {
          this.meta[ni] = 14;
          this.events.zap += 0.4;
        } else if (nel === ELEMENTS.SAND) {
          this.setCell(nx, ny, ELEMENTS.GLASS, { temp: 960 });
          this.unlockDiscovery('glassmaking');
          this.events.sizzle += 0.35;
        } else if (nel === ELEMENTS.GUNPOWDER || nel === ELEMENTS.C4 || nel === ELEMENTS.NITRO || nel === ELEMENTS.HYDROGEN) {
          this.meta[ni] = 1;
        } else if (nel === ELEMENTS.OIL) {
          this.setCell(nx, ny, ELEMENTS.FIRE, { temp: 820 });
          this.unlockDiscovery('oil_fire');
        } else if ((nel === ELEMENTS.WOOD || nel === ELEMENTS.PLANT) && Math.random() < 0.35) {
          this.setCell(nx, ny, ELEMENTS.FIRE, { temp: 760 });
        }
      });

      // Jump erratically through air
      const dx = Math.floor(Math.random() * 3) - 1;
      const dy = Math.floor(Math.random() * 3) - 1;
      if (dx !== 0 || dy !== 0) {
        this.trySwapWith(i, x, y, x + dx, y + dy, false);
      }
    }

    updateWood(i, x, y) {
      if (this.temp[i] > 360 && this.meta[i] === 0) {
        this.meta[i] = 1;
        this.life[i] = 60 + Math.floor(Math.random() * 70);
      }
      if (this.meta[i] === 1) {
        if (this.life[i] <= 1) {
          this.setCell(x, y, ELEMENTS.ASH, { temp: 180 });
          return;
        }
        this.life[i] -= 1;
        this.temp[i] = Math.max(this.temp[i], 520);
        if (y > 0 && this.grid[(y - 1) * this.width + x] === ELEMENTS.EMPTY && Math.random() < 0.28) {
          this.setCell(x, y - 1, ELEMENTS.FIRE, { life: 16 + Math.floor(Math.random() * 18), temp: 650 });
        }
        this.forEachNeighbor4(x, y, (nx, ny, ni) => {
          const nel = this.grid[ni];
          if (nel === ELEMENTS.WATER) {
            this.meta[i] = 0; // extinguished
            this.setCell(nx, ny, ELEMENTS.STEAM, { temp: 112 });
          } else if (nel === ELEMENTS.WOOD && this.meta[ni] === 0 && Math.random() < 0.03) {
            this.meta[ni] = 1;
            this.life[ni] = 60 + Math.floor(Math.random() * 60);
          }
        });
      }
    }

    updateIce(i, x, y) {
      if (this.temp[i] > 5) {
        this.setCell(x, y, ELEMENTS.WATER, { temp: 8 });
        return;
      }
      // Freeze adjacent water slowly
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        if (this.grid[ni] === ELEMENTS.WATER && Math.random() < 0.015) {
          this.setCell(nx, ny, ELEMENTS.ICE, { temp: -12 });
          this.unlockDiscovery('deep_freeze');
        }
      });
    }

    updateC4(i, x, y) {
      if (this.meta[i] === 1 || this.temp[i] > 320) {
        this.unlockDiscovery('c4_detonation');
        this.detonate(x, y, 13, 1.9);
        return;
      }
      let trigger = false;
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        const nel = this.grid[ni];
        if (nel === ELEMENTS.FIRE || nel === ELEMENTS.LAVA || nel === ELEMENTS.SPARK) {
          trigger = true;
        }
      });
      if (trigger) {
        this.unlockDiscovery('c4_detonation');
        this.detonate(x, y, 13, 1.9);
      }
    }

    updatePlant(i, x, y) {
      if (this.temp[i] > 280) {
        this.setCell(x, y, ELEMENTS.FIRE, { life: 22, temp: 650 });
        return;
      }
      // Absorb adjacent water to grow upward/diagonally
      let grew = false;
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        if (grew) return;
        if (this.grid[ni] === ELEMENTS.WATER && Math.random() < 0.09) {
          this.setCell(nx, ny, ELEMENTS.PLANT, { temp: AMBIENT_TEMP });
          this.unlockDiscovery('botany');
          // Try sprouting one more organic pixel up or diagonal
          const gx = x + Math.floor(Math.random() * 3) - 1;
          const gy = y - (Math.random() < 0.7 ? 1 : 0);
          if (this.inBounds(gx, gy) && this.grid[gy * this.width + gx] === ELEMENTS.EMPTY && Math.random() < 0.55) {
            this.setCell(gx, gy, ELEMENTS.PLANT, { temp: AMBIENT_TEMP });
          }
          grew = true;
        }
      });
    }

    updateVirus(i, x, y) {
      if (this.temp[i] > 240) {
        this.setCell(x, y, ELEMENTS.ASH, { temp: 280 });
        this.unlockDiscovery('sterilize');
        return;
      }
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        const nel = this.grid[ni];
        if (nel === ELEMENTS.FIRE || nel === ELEMENTS.LAVA) {
          this.setCell(x, y, ELEMENTS.ASH, { temp: 300 });
          this.unlockDiscovery('sterilize');
        } else if (
          (nel === ELEMENTS.PLANT || nel === ELEMENTS.WOOD || nel === ELEMENTS.WATER || nel === ELEMENTS.OIL) &&
          Math.random() < 0.045
        ) {
          this.setCell(nx, ny, ELEMENTS.VIRUS, { temp: 37 });
          this.unlockDiscovery('biohazard');
        }
      });
    }

    updateClone(i, x, y) {
      let cloned = this.meta[i];
      if (cloned === 0) {
        this.forEachNeighbor4(x, y, (nx, ny, ni) => {
          if (cloned !== 0) return;
          const nel = this.grid[ni];
          if (nel !== ELEMENTS.EMPTY && nel !== ELEMENTS.CLONE && nel !== ELEMENTS.VOID) {
            cloned = nel;
            this.meta[i] = nel;
          }
        });
        return;
      }

      if (Math.random() > 0.22) return;
      const dirs = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ];
      const d = dirs[Math.floor(Math.random() * 4)];
      const nx = x + d[0];
      const ny = y + d[1];
      if (!this.inBounds(nx, ny)) return;
      const ni = ny * this.width + nx;
      if (this.grid[ni] === ELEMENTS.EMPTY) {
        this.setCell(nx, ny, cloned);
        this.stamp[ni] = this.tick;
      }
    }

    updateVoid(i, x, y) {
      // Annihilate directly adjacent particles
      this.forEachNeighbor4(x, y, (nx, ny, ni) => {
        const nel = this.grid[ni];
        if (nel !== ELEMENTS.EMPTY && nel !== ELEMENTS.VOID) {
          this.setCell(nx, ny, ELEMENTS.EMPTY);
        }
      });

      // Pull non-solid particles within radius 5 toward the singularity
      const R = 5;
      for (let dy = -R; dy <= R; dy++) {
        const py = y + dy;
        if (py < 0 || py >= this.height) continue;
        for (let dx = -R; dx <= R; dx++) {
          if (dx === 0 && dy === 0) continue;
          const dist2 = dx * dx + dy * dy;
          if (dist2 > R * R || dist2 <= 1) continue;
          const px = x + dx;
          if (px < 0 || px >= this.width) continue;
          const pi = py * this.width + px;
          const pel = this.grid[pi];
          if (pel === ELEMENTS.EMPTY || pel === ELEMENTS.VOID || pel === ELEMENTS.CLONE) continue;
          const pState = ELEM_BY_ID[pel].state;
          if (pState === 'solid' && Math.random() > 0.015) continue;
          if (Math.random() > 0.25) continue;

          const tx = px - Math.sign(dx);
          const ty = py - Math.sign(dy);
          if (this.inBounds(tx, ty)) {
            const ti = ty * this.width + tx;
            if (this.grid[ti] === ELEMENTS.EMPTY) {
              this.swapCells(pi, ti);
            }
          }
        }
      }
    }

    render(outUint32, options = {}) {
      const thermalMode = Boolean(options.thermalMode);
      const len = this.size;
      const g = this.grid;
      const c = this.color;
      const t = this.temp;
      const m = this.meta;

      if (thermalMode) {
        for (let i = 0; i < len; i++) {
          outUint32[i] = tempToThermalABGR(t[i]);
        }
        return;
      }

      const pulse = Math.floor(Math.sin(this.tick * 0.2) * 18);
      for (let i = 0; i < len; i++) {
        const el = g[i];
        if (el === ELEMENTS.EMPTY) {
          outUint32[i] = packABGR(10, 13, 18, 255);
        } else if ((el === ELEMENTS.METAL || el === ELEMENTS.WATER || el === ELEMENTS.ACID) && m[i] >= 10) {
          outUint32[i] = packABGR(255, 250, 150, 255);
        } else if (el === ELEMENTS.CLONE && m[i] !== 0) {
          // Tint clone slightly toward its cloned element
          const base = ELEM_BY_ID[m[i]].color;
          outUint32[i] = packABGR(
            clamp(Math.round(base[0] * 0.65 + 90), 0, 255),
            clamp(Math.round(base[1] * 0.65 + 75), 0, 255),
            clamp(Math.round(base[2] * 0.65 + 20), 0, 255),
            255
          );
        } else if (el === ELEMENTS.LAVA) {
          const baseCol = c[i];
          const r = clamp((baseCol & 255) + pulse, 180, 255);
          const gr = clamp(((baseCol >> 8) & 255) + Math.floor(pulse * 0.8), 40, 230);
          const b = (baseCol >> 16) & 255;
          outUint32[i] = packABGR(r, gr, b, 255);
        } else if (el === ELEMENTS.VOID) {
          outUint32[i] = packABGR(
            clamp(28 + Math.floor(pulse * 0.6), 8, 60),
            6,
            clamp(48 + pulse, 20, 95),
            255
          );
        } else {
          outUint32[i] = c[i];
        }
      }
    }

    renderGlow(glowCtx, glowCanvas) {
      if (!glowCtx || !glowCanvas) return;
      const gw = glowCanvas.width;
      const gh = glowCanvas.height;
      glowCtx.clearRect(0, 0, gw, gh);

      const sx = gw / this.width;
      const sy = gh / this.height;
      const g = this.grid;
      const t = this.temp;
      const m = this.meta;

      // Batch by element type using simple fillRect calls (very fast at half-res)
      for (let y = 0; y < this.height; y += 2) {
        const row = y * this.width;
        for (let x = 0; x < this.width; x += 2) {
          const i = row + x;
          const el = g[i];
          if (el === ELEMENTS.EMPTY) continue;

          if ((el === ELEMENTS.METAL || el === ELEMENTS.WATER || el === ELEMENTS.ACID) && m[i] >= 10) {
            glowCtx.fillStyle = 'rgba(170, 235, 255, 0.95)';
            glowCtx.fillRect(x * sx - 1, y * sy - 1, 4, 4);
            continue;
          }

          const def = ELEM_BY_ID[el];
          if (def.glow) {
            const [r, gr, b, a] = def.glow;
            glowCtx.fillStyle = `rgba(${r},${gr},${b},${a})`;
            glowCtx.fillRect(x * sx - 0.5, y * sy - 0.5, 3, 3);
          } else if (t[i] > 480) {
            glowCtx.fillStyle = 'rgba(255, 110, 30, 0.35)';
            glowCtx.fillRect(x * sx, y * sy, 2, 2);
          }
        }
      }
    }

    getStats() {
      let particleCount = 0;
      const g = this.grid;
      for (let i = 0; i < this.size; i++) {
        if (g[i] !== ELEMENTS.EMPTY) particleCount++;
      }
      return {
        particleCount,
        discoveredCount: this.discovered.size,
        totalDiscoveries: DISCOVERIES.length,
        tick: this.tick,
      };
    }

    exportState() {
      // Run-length encode [elemId, meta, count] triplets
      const rle = [];
      let curEl = this.grid[0];
      let curMeta = this.meta[0];
      let count = 1;
      for (let i = 1; i < this.size; i++) {
        if (this.grid[i] === curEl && this.meta[i] === curMeta) {
          count++;
        } else {
          rle.push(curEl, curMeta, count);
          curEl = this.grid[i];
          curMeta = this.meta[i];
          count = 1;
        }
      }
      rle.push(curEl, curMeta, count);

      return {
        version: 1,
        width: this.width,
        height: this.height,
        tick: this.tick,
        discovered: Array.from(this.discovered),
        rle,
      };
    }

    importState(data) {
      if (!data || !Array.isArray(data.rle) || data.width !== this.width || data.height !== this.height) {
        throw new Error('存档格式无效或画布尺寸不匹配');
      }
      this.clear();
      let idx = 0;
      for (let p = 0; p < data.rle.length; p += 3) {
        const el = data.rle[p];
        const meta = data.rle[p + 1];
        const count = data.rle[p + 2];
        for (let k = 0; k < count && idx < this.size; k++) {
          const x = idx % this.width;
          const y = (idx - x) / this.width;
          if (el !== ELEMENTS.EMPTY) {
            this.setCell(x, y, el, { meta });
          }
          idx++;
        }
      }
      this.tick = data.tick || 0;
      if (Array.isArray(data.discovered)) {
        for (const id of data.discovered) {
          if (DISCOVERY_MAP.has(id)) this.discovered.add(id);
        }
      }
    }
  }

  const AlchemyEngine = {
    DEFAULT_WIDTH,
    DEFAULT_HEIGHT,
    AMBIENT_TEMP,
    CATEGORIES,
    ELEMENTS,
    ELEMENT_LIST,
    ELEM_BY_ID,
    DISCOVERIES,
    DISCOVERY_MAP,
    SandboxEngine,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AlchemyEngine;
  } else {
    root.AlchemyEngine = AlchemyEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
