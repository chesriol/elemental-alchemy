(function () {
  'use strict';

  const {
    DEFAULT_WIDTH,
    DEFAULT_HEIGHT,
    CATEGORIES,
    ELEMENTS,
    ELEMENT_LIST,
    ELEM_BY_ID,
    DISCOVERIES,
    SandboxEngine,
  } = window.AlchemyEngine;
  const { PRESETS, loadPreset } = window.AlchemyPresets;
  const { SoundEngine } = window.AlchemyAudio;

  // Quick number hotkeys 1-9
  const HOTKEY_MAP = {
    '1': ELEMENTS.SAND,
    '2': ELEMENTS.WATER,
    '3': ELEMENTS.LAVA,
    '4': ELEMENTS.FIRE,
    '5': ELEMENTS.GUNPOWDER,
    '6': ELEMENTS.C4,
    '7': ELEMENTS.ACID,
    '8': ELEMENTS.PLANT,
    '9': ELEMENTS.SPARK,
    e: ELEMENTS.EMPTY,
  };
  const HOTKEY_BY_ELEM = {};
  for (const [k, id] of Object.entries(HOTKEY_MAP)) {
    HOTKEY_BY_ELEM[id] = k.toUpperCase();
  }

  const STATE_LABELS = {
    empty: '真空',
    powder: '粉末',
    liquid: '液体',
    gas: '气体',
    energy: '能量',
    solid: '固体',
  };

  // DOM References
  const simCanvas = document.getElementById('simCanvas');
  const glowCanvas = document.getElementById('glowCanvas');
  const uiCanvas = document.getElementById('uiCanvas');
  const canvasStage = document.getElementById('canvasStage');
  const canvasFrame = document.getElementById('canvasFrame');

  const simCtx = simCanvas.getContext('2d', { alpha: false });
  const glowCtx = glowCanvas.getContext('2d');
  const uiCtx = uiCanvas.getContext('2d');

  const paletteContainer = document.getElementById('paletteContainer');
  const cardSwatch = document.getElementById('cardSwatch');
  const cardName = document.getElementById('cardName');
  const cardEn = document.getElementById('cardEn');
  const cardHotkey = document.getElementById('cardHotkey');
  const cardDesc = document.getElementById('cardDesc');
  const cardDensity = document.getElementById('cardDensity');
  const cardTemp = document.getElementById('cardTemp');
  const cardState = document.getElementById('cardState');

  const btnPlayPause = document.getElementById('btnPlayPause');
  const btnStep = document.getElementById('btnStep');
  const speedControl = document.getElementById('speedControl');
  const btnThermal = document.getElementById('btnThermal');
  const btnGlow = document.getElementById('btnGlow');
  const btnSound = document.getElementById('btnSound');
  const presetSelect = document.getElementById('presetSelect');
  const btnReloadPreset = document.getElementById('btnReloadPreset');
  const btnJournal = document.getElementById('btnJournal');
  const journalBadge = document.getElementById('journalBadge');
  const btnSave = document.getElementById('btnSave');
  const btnLoad = document.getElementById('btnLoad');
  const fileLoadInput = document.getElementById('fileLoadInput');
  const btnScreenshot = document.getElementById('btnScreenshot');
  const btnClear = document.getElementById('btnClear');

  const brushSizeInput = document.getElementById('brushSize');
  const brushSizeValue = document.getElementById('brushSizeValue');
  const brushShapeControl = document.getElementById('brushShapeControl');

  const hudFps = document.getElementById('hudFps');
  const hudParticles = document.getElementById('hudParticles');
  const hudTick = document.getElementById('hudTick');
  const hudCoords = document.getElementById('hudCoords');
  const hudElement = document.getElementById('hudElement');
  const hudTemp = document.getElementById('hudTemp');
  const hudPresetDesc = document.getElementById('hudPresetDesc');

  const journalModal = document.getElementById('journalModal');
  const journalGrid = document.getElementById('journalGrid');
  const modalProgress = document.getElementById('modalProgress');
  const btnCloseJournal = document.getElementById('btnCloseJournal');
  const toastContainer = document.getElementById('toastContainer');

  // Engine & state
  const engine = new SandboxEngine(DEFAULT_WIDTH, DEFAULT_HEIGHT);
  const audio = new SoundEngine();

  simCanvas.width = engine.width;
  simCanvas.height = engine.height;
  glowCanvas.width = engine.width;
  glowCanvas.height = engine.height;

  const imgData = simCtx.createImageData(engine.width, engine.height);
  const imgData32 = new Uint32Array(imgData.data.buffer);

  let selectedElement = ELEMENTS.SAND;
  let brushSize = Number(brushSizeInput.value) || 4;
  let brushShape = 'circle';
  let isPlaying = true;
  let simSpeed = 1;
  let stepAccumulator = 0;
  let thermalMode = false;
  let glowEnabled = true;
  let currentPresetId = PRESETS[0].id;

  // Pointer tracking
  let isPointerDown = false;
  let pointerButton = 0;
  let lastGridX = null;
  let lastGridY = null;
  let hoverGridX = -1;
  let hoverGridY = -1;

  // FPS counter
  let frames = 0;
  let fpsTimer = performance.now();
  let lastFrameTime = performance.now();

  function rgbCss(rgb) {
    return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
  }

  function showToast(title, sub, eyebrow = '炼金新发现!') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML =
      `<div class="toast-eyebrow">${eyebrow}</div>` +
      `<div class="toast-title">${title}</div>` +
      (sub ? `<div class="toast-sub">${sub}</div>` : '');
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 300);
    }, 3400);
  }

  function buildPalette() {
    paletteContainer.innerHTML = '';

    // Tool section (Eraser)
    const toolGroup = document.createElement('div');
    toolGroup.innerHTML = `<div class="palette-group-title">工具 <span>Tools</span></div>`;
    const toolGrid = document.createElement('div');
    toolGrid.className = 'palette-grid';
    toolGrid.appendChild(createElementButton(ELEM_BY_ID[ELEMENTS.EMPTY]));
    toolGroup.appendChild(toolGrid);
    paletteContainer.appendChild(toolGroup);

    // Categories
    for (const cat of CATEGORIES) {
      const group = document.createElement('div');
      group.innerHTML = `<div class="palette-group-title">${cat.name} <span>${cat.en}</span></div>`;
      const grid = document.createElement('div');
      grid.className = 'palette-grid';
      for (const def of ELEMENT_LIST) {
        if (def.category === cat.id) {
          grid.appendChild(createElementButton(def));
        }
      }
      group.appendChild(grid);
      paletteContainer.appendChild(group);
    }
  }

  function createElementButton(def) {
    const btn = document.createElement('button');
    btn.className = 'elem-btn';
    btn.dataset.elemId = String(def.id);
    btn.title = `${def.name} (${def.en}) — ${def.desc}`;

    const swatch = document.createElement('span');
    swatch.className = 'elem-swatch';
    swatch.style.background = rgbCss(def.color);
    if (def.glow) {
      swatch.style.boxShadow = `0 0 8px rgba(${def.glow[0]},${def.glow[1]},${def.glow[2]},0.75)`;
    }

    const label = document.createElement('span');
    label.className = 'elem-label';
    label.textContent = def.name;

    btn.appendChild(swatch);
    btn.appendChild(label);

    const hk = HOTKEY_BY_ELEM[def.id];
    if (hk) {
      const keyBadge = document.createElement('span');
      keyBadge.className = 'elem-key';
      keyBadge.textContent = hk;
      btn.appendChild(keyBadge);
    }

    btn.addEventListener('click', () => {
      audio.init();
      selectElement(def.id);
    });
    return btn;
  }

  function selectElement(elemId) {
    selectedElement = elemId;
    const def = ELEM_BY_ID[elemId] || ELEM_BY_ID[ELEMENTS.SAND];

    document.querySelectorAll('.elem-btn').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.elemId) === elemId);
    });

    cardSwatch.style.background = rgbCss(def.color);
    cardSwatch.style.boxShadow = def.glow
      ? `0 0 12px rgba(${def.glow[0]},${def.glow[1]},${def.glow[2]},0.7)`
      : 'none';
    cardName.textContent = def.name;
    cardEn.textContent = def.en;
    cardHotkey.textContent = HOTKEY_BY_ELEM[elemId] ? `[${HOTKEY_BY_ELEM[elemId]}]` : '';
    cardDesc.textContent = def.desc;
    cardDensity.textContent = def.density === 0 ? '—' : def.density.toFixed(2);
    cardTemp.textContent = `${def.baseTemp}°C`;
    cardState.textContent = STATE_LABELS[def.state] || def.state;
  }

  function buildPresetSelect() {
    presetSelect.innerHTML = '';
    for (const preset of PRESETS) {
      const opt = document.createElement('option');
      opt.value = preset.id;
      opt.textContent = `${preset.name} (${preset.en})`;
      presetSelect.appendChild(opt);
    }
    presetSelect.value = currentPresetId;
  }

  function activatePreset(presetId) {
    currentPresetId = presetId;
    const preset = loadPreset(engine, presetId);
    presetSelect.value = preset.id;
    hudPresetDesc.textContent = preset.desc;
    renderFrame();
    updateHud();
  }

  function updateDiscoveryUI() {
    const count = engine.discovered.size;
    const total = DISCOVERIES.length;
    journalBadge.textContent = `${count}/${total}`;
    modalProgress.textContent = `${count} / ${total}`;

    journalGrid.innerHTML = '';
    for (const d of DISCOVERIES) {
      const unlocked = engine.discovered.has(d.id);
      const card = document.createElement('div');
      card.className = `journal-card ${unlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML =
        `<div class="journal-card-top">` +
        `<span class="journal-card-title">${unlocked ? d.name : '未解锁反应'}</span>` +
        `<span class="journal-status">${unlocked ? '已发现' : '???'}</span>` +
        `</div>` +
        `<div class="journal-formula">${unlocked ? d.formula : '炼金提示'}</div>` +
        `<div class="journal-desc">${unlocked ? d.desc : d.hint}</div>`;
      journalGrid.appendChild(card);
    }
  }

  function setPlaying(flag) {
    isPlaying = Boolean(flag);
    const icon = btnPlayPause.querySelector('.icon');
    const label = btnPlayPause.querySelector('.label');
    icon.textContent = isPlaying ? '⏸' : '▶';
    label.textContent = isPlaying ? '暂停' : '播放';
    btnPlayPause.title = isPlaying ? '暂停演算 (空格)' : '继续演算 (空格)';
  }

  function setBrushSize(val) {
    brushSize = Math.max(1, Math.min(20, Math.round(val)));
    brushSizeInput.value = String(brushSize);
    brushSizeValue.textContent = String(brushSize);
  }

  function fitCanvasFrame() {
    const rect = canvasStage.getBoundingClientRect();
    const availW = Math.max(240, rect.width - 28);
    const availH = Math.max(150, rect.height - 28);
    const aspect = engine.width / engine.height;

    let displayW = availW;
    let displayH = displayW / aspect;
    if (displayH > availH) {
      displayH = availH;
      displayW = displayH * aspect;
    }

    displayW = Math.floor(displayW);
    displayH = Math.floor(displayH);

    canvasFrame.style.width = `${displayW}px`;
    canvasFrame.style.height = `${displayH}px`;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    uiCanvas.width = Math.max(1, Math.floor(displayW * dpr));
    uiCanvas.height = Math.max(1, Math.floor(displayH * dpr));
    uiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function pointerToGrid(ev) {
    const rect = canvasFrame.getBoundingClientRect();
    const gx = Math.floor(((ev.clientX - rect.left) / rect.width) * engine.width);
    const gy = Math.floor(((ev.clientY - rect.top) / rect.height) * engine.height);
    return {
      x: Math.max(0, Math.min(engine.width - 1, gx)),
      y: Math.max(0, Math.min(engine.height - 1, gy)),
    };
  }

  function drawBrushOverlay() {
    const rect = canvasFrame.getBoundingClientRect();
    const cw = rect.width;
    const ch = rect.height;
    uiCtx.clearRect(0, 0, cw, ch);

    if (hoverGridX < 0 || hoverGridY < 0) return;

    const scaleX = cw / engine.width;
    const scaleY = ch / engine.height;
    const cx = (hoverGridX + 0.5) * scaleX;
    const cy = (hoverGridY + 0.5) * scaleY;
    const r = Math.max(0.5, brushSize - 0.5);

    uiCtx.save();
    uiCtx.strokeStyle = pointerButton === 2 && isPointerDown
      ? 'rgba(239, 83, 80, 0.9)'
      : 'rgba(255, 255, 255, 0.85)';
    uiCtx.lineWidth = 1.25;
    if (brushShape === 'spray') {
      uiCtx.setLineDash([4, 3]);
    }

    if (brushShape === 'square') {
      uiCtx.strokeRect(
        cx - r * scaleX,
        cy - r * scaleY,
        r * 2 * scaleX,
        r * 2 * scaleY
      );
    } else {
      uiCtx.beginPath();
      uiCtx.ellipse(cx, cy, r * scaleX, r * scaleY, 0, 0, Math.PI * 2);
      uiCtx.stroke();
    }
    uiCtx.restore();
  }

  function paintAt(x, y, continuous) {
    const elemId = pointerButton === 2 ? ELEMENTS.EMPTY : selectedElement;
    if (continuous && lastGridX !== null && lastGridY !== null) {
      engine.paintLine(lastGridX, lastGridY, x, y, elemId, brushSize, brushShape);
    } else {
      engine.paintBrush(x, y, elemId, brushSize, brushShape);
    }
    lastGridX = x;
    lastGridY = y;
  }

  function renderFrame() {
    engine.render(imgData32, { thermalMode });
    simCtx.putImageData(imgData, 0, 0);

    if (glowEnabled && !thermalMode) {
      glowCanvas.classList.remove('hidden');
      engine.renderGlow(glowCtx, glowCanvas);
    } else {
      glowCanvas.classList.add('hidden');
    }

    drawBrushOverlay();
  }

  function updateHud() {
    const stats = engine.getStats();
    hudParticles.textContent = stats.particleCount.toLocaleString();
    hudTick.textContent = String(stats.tick);

    if (hoverGridX >= 0 && hoverGridY >= 0 && engine.inBounds(hoverGridX, hoverGridY)) {
      const i = engine.idx(hoverGridX, hoverGridY);
      const def = ELEM_BY_ID[engine.grid[i]];
      hudCoords.textContent = `${hoverGridX}, ${hoverGridY}`;
      hudElement.textContent = def ? def.name : '—';
      hudTemp.textContent = `${engine.temp[i].toFixed(1)}°C`;
    } else {
      hudCoords.textContent = '—';
      hudElement.textContent = '—';
      hudTemp.textContent = '—';
    }
  }

  function consumeDiscoveries() {
    const found = engine.drainDiscoveries();
    if (found.length === 0) return;
    for (const d of found) {
      showToast(d.name, d.formula);
      audio.playDiscovery();
    }
    updateDiscoveryUI();
  }

  function stepOnce() {
    engine.step();
    audio.processEvents(engine.events);
    consumeDiscoveries();
  }

  function loop(now) {
    frames += 1;
    if (now - fpsTimer >= 500) {
      const fps = Math.round((frames * 1000) / (now - fpsTimer));
      hudFps.textContent = String(fps);
      frames = 0;
      fpsTimer = now;
    }

    const dt = now - lastFrameTime;
    lastFrameTime = now;

    if (isPlaying) {
      // Clamp dt so tab switching doesn't burst steps
      if (dt < 200) {
        stepAccumulator += simSpeed;
        const maxSteps = Math.min(3, Math.floor(stepAccumulator));
        for (let s = 0; s < maxSteps; s++) {
          stepOnce();
        }
        stepAccumulator -= maxSteps;
      }
    }

    renderFrame();
    updateHud();
    requestAnimationFrame(loop);
  }

  // Event wiring: Pointer
  canvasFrame.addEventListener('contextmenu', (e) => e.preventDefault());
  canvasFrame.addEventListener('pointerdown', (e) => {
    audio.init();
    isPointerDown = true;
    pointerButton = e.button;
    canvasFrame.setPointerCapture(e.pointerId);
    const pt = pointerToGrid(e);
    hoverGridX = pt.x;
    hoverGridY = pt.y;
    paintAt(pt.x, pt.y, false);
  });

  canvasFrame.addEventListener('pointermove', (e) => {
    const pt = pointerToGrid(e);
    hoverGridX = pt.x;
    hoverGridY = pt.y;
    if (isPointerDown) {
      paintAt(pt.x, pt.y, true);
    }
  });

  const endPointer = () => {
    isPointerDown = false;
    lastGridX = null;
    lastGridY = null;
  };
  canvasFrame.addEventListener('pointerup', endPointer);
  canvasFrame.addEventListener('pointercancel', endPointer);
  canvasFrame.addEventListener('pointerleave', () => {
    hoverGridX = -1;
    hoverGridY = -1;
    drawBrushOverlay();
  });

  canvasFrame.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1 : -1;
    setBrushSize(brushSize + delta);
    drawBrushOverlay();
  }, { passive: false });

  // Controls
  btnPlayPause.addEventListener('click', () => {
    audio.init();
    setPlaying(!isPlaying);
  });

  btnStep.addEventListener('click', () => {
    audio.init();
    setPlaying(false);
    stepOnce();
    renderFrame();
    updateHud();
  });

  speedControl.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    simSpeed = Number(btn.dataset.speed) || 1;
    speedControl.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
  });

  btnThermal.addEventListener('click', () => {
    thermalMode = !thermalMode;
    btnThermal.classList.toggle('active', thermalMode);
    renderFrame();
  });

  btnGlow.addEventListener('click', () => {
    glowEnabled = !glowEnabled;
    btnGlow.classList.toggle('active', glowEnabled);
    renderFrame();
  });

  btnSound.addEventListener('click', () => {
    const next = !audio.enabled;
    audio.setEnabled(next);
    btnSound.classList.toggle('active', next);
    btnSound.querySelector('.icon').textContent = next ? '🔊' : '🔇';
  });

  presetSelect.addEventListener('change', () => {
    audio.init();
    activatePreset(presetSelect.value);
  });

  btnReloadPreset.addEventListener('click', () => {
    audio.init();
    activatePreset(currentPresetId);
    showToast('已重置当前场景', presetSelect.options[presetSelect.selectedIndex].text, '场景控制');
  });

  btnClear.addEventListener('click', () => {
    audio.init();
    engine.clear();
    hudPresetDesc.textContent = '空白画布 — 自由发挥你的炼金创意！';
    renderFrame();
    updateHud();
  });

  brushSizeInput.addEventListener('input', () => {
    setBrushSize(Number(brushSizeInput.value));
  });

  brushShapeControl.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    brushShape = btn.dataset.shape;
    brushShapeControl.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
  });

  // Journal Modal
  btnJournal.addEventListener('click', () => {
    updateDiscoveryUI();
    journalModal.hidden = false;
  });
  btnCloseJournal.addEventListener('click', () => {
    journalModal.hidden = true;
  });
  journalModal.addEventListener('click', (e) => {
    if (e.target === journalModal) journalModal.hidden = true;
  });

  // Save / Load / Screenshot
  btnSave.addEventListener('click', () => {
    const snapshot = engine.exportState();
    const blob = new Blob([JSON.stringify(snapshot)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `elemental-alchemy-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('已导出画布存档', a.download, '保存成功');
  });

  btnLoad.addEventListener('click', () => {
    fileLoadInput.value = '';
    fileLoadInput.click();
  });

  fileLoadInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        engine.importState(data);
        updateDiscoveryUI();
        renderFrame();
        updateHud();
        showToast('存档载入成功', `已恢复 ${engine.getStats().particleCount} 个粒子`, '载入完成');
      } catch (err) {
        showToast('载入失败', err.message || '无效的 JSON 存档', '错误');
      }
    };
    reader.readAsText(file);
  });

  btnScreenshot.addEventListener('click', () => {
    const scale = 4;
    const out = document.createElement('canvas');
    out.width = engine.width * scale;
    out.height = engine.height * scale;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(simCanvas, 0, 0, out.width, out.height);
    if (glowEnabled && !thermalMode) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.filter = 'blur(10px)';
      ctx.globalAlpha = 0.85;
      ctx.drawImage(glowCanvas, 0, 0, out.width, out.height);
      ctx.restore();
    }
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `alchemy-lab-${Date.now()}.png`;
    a.click();
    showToast('截图已保存', `${out.width}×${out.height} PNG`, '导出完成');
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
      return;
    }
    const key = e.key.toLowerCase();
    if (key === ' ') {
      e.preventDefault();
      audio.init();
      setPlaying(!isPlaying);
    } else if (key === 'escape') {
      journalModal.hidden = true;
    } else if (key === 's' && !isPlaying) {
      stepOnce();
      renderFrame();
      updateHud();
    } else if (key === '[') {
      setBrushSize(brushSize - 1);
      drawBrushOverlay();
    } else if (key === ']') {
      setBrushSize(brushSize + 1);
      drawBrushOverlay();
    } else if (key === 't') {
      thermalMode = !thermalMode;
      btnThermal.classList.toggle('active', thermalMode);
      renderFrame();
    } else if (key === 'g') {
      glowEnabled = !glowEnabled;
      btnGlow.classList.toggle('active', glowEnabled);
      renderFrame();
    } else if (key === 'm') {
      btnSound.click();
    } else if (key === 'c') {
      btnClear.click();
    } else if (HOTKEY_MAP[key] !== undefined) {
      selectElement(HOTKEY_MAP[key]);
    }
  });

  window.addEventListener('resize', () => {
    fitCanvasFrame();
    drawBrushOverlay();
  });

  // Initialize app
  buildPalette();
  buildPresetSelect();
  selectElement(selectedElement);
  updateDiscoveryUI();
  fitCanvasFrame();
  activatePreset(currentPresetId);
  requestAnimationFrame(loop);
})();
