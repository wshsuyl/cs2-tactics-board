/* ===== CS2 战术板 · 交互逻辑 ===== */

// ---------- 工具定义 ----------
const TOOLS = [
  { id: 'select',   icon: '🖱️', tip: '选择 / 移动',   kind: 'cursor' },
  { id: 'smoke',    icon: '💨', tip: '烟雾弹',        kind: 'nade', glyph: 'S', color: '#9aa7b5' },
  { id: 'flash',    icon: '✨', tip: '闪光弹',        kind: 'nade', glyph: 'F', color: '#ffd34d' },
  { id: 'molotov',  icon: '🔥', tip: '燃烧弹',        kind: 'nade', glyph: 'M', color: '#ff6a3d' },
  { id: 'he',       icon: '💣', tip: '高爆手雷',      kind: 'nade', glyph: 'H', color: '#7ed957' },
  { id: 'arrow',    icon: '➡️', tip: '进攻箭头',      kind: 'arrow' },
  { id: 'text',     icon: '🅰️', tip: '文字标注',      kind: 'text' },
  { id: 'spot',     icon: '📍', tip: '防守点位',      kind: 'spot' },
  { id: 'erase',    icon: '🧽', tip: '橡皮擦',        kind: 'erase' }
];

const COLORS = ['#f5a623', '#ff5d3b', '#4aa8ff', '#7ed957', '#ffd34d', '#c084fc', '#ffffff', '#9aa7b5'];

// ---------- 状态 ----------
const state = {
  map: 'mirage',
  tool: 'smoke',
  color: '#f5a623',
  marks: [],           // 当前画布的标注集合
  history: [],         // 撤销栈
  redo: [],            // 重做栈
  selectedId: null,
  drag: null
};

const NS = 'http://www.w3.org/2000/svg';
const $ = (sel) => document.querySelector(sel);
const board = $('#board');
const mapLayer = $('#mapLayer');
const annoLayer = $('#annotationLayer');
const draftLayer = $('#draftLayer');
let uid = 1;

// ---------- 初始化 ----------
function init() {
  buildToolbar();
  buildSwatches();
  buildMapTabs();
  renderPresets();
  loadMap('mirage');
  bindEvents();
  setTool('smoke');
}

function buildToolbar() {
  const bar = $('#toolbar');
  TOOLS.forEach((t, i) => {
    if (t.id === 'select' || t.id === 'erase') {
      // 分组
    }
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.dataset.tool = t.id;
    btn.dataset.tip = t.tip;
    btn.textContent = t.icon;
    btn.addEventListener('click', () => setTool(t.id));
    bar.appendChild(btn);
    if (t.id === 'select' || t.id === 'arrow') {
      const sep = document.createElement('div');
      sep.className = 'tool-sep';
      bar.appendChild(sep);
    }
  });
}

function buildSwatches() {
  const box = $('#swatches');
  COLORS.forEach(c => {
    const s = document.createElement('div');
    s.className = 'swatch';
    s.style.background = c;
    s.dataset.color = c;
    if (c === state.color) s.classList.add('active');
    s.addEventListener('click', () => {
      state.color = c;
      document.querySelectorAll('.swatch').forEach(x => x.classList.remove('active'));
      s.classList.add('active');
    });
    box.appendChild(s);
  });
}

function buildMapTabs() {
  const nav = $('#mapSwitch');
  Object.keys(MAPS).forEach(key => {
    const b = document.createElement('button');
    b.className = 'map-tab';
    b.dataset.map = key;
    b.textContent = MAPS[key].name;
    b.addEventListener('click', () => loadMap(key));
    nav.appendChild(b);
  });
}

function renderPresets() {
  const list = PRESETS[state.map] || [];
  const box = $('#presets');
  box.innerHTML = '';
  list.forEach((p, idx) => {
    const card = document.createElement('button');
    card.className = 'preset-card';
    card.innerHTML = `<strong>${p.name}</strong><small>${p.desc}</small>`;
    card.addEventListener('click', () => applyPreset(idx));
    box.appendChild(card);
  });
}

// ---------- 地图切换 ----------
function loadMap(key) {
  state.map = key;
  mapLayer.innerHTML = MAPS[key].build();
  $('#currentMapName').textContent = MAPS[key].name;
  document.querySelectorAll('.map-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.map === key));
  // 每张地图独立的存档
  state.marks = [];
  state.history = [];
  state.redo = [];
  renderPresets();
  restoreFromStorage();
  render();
  showToast(`已切换到 ${MAPS[key].name}`);
}

// ---------- 工具切换 ----------
function setTool(id) {
  state.tool = id;
  document.querySelectorAll('.tool-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.tool === id));
  const hint = TOOLS.find(t => t.id === id);
  $('#canvasHint').textContent = ({
    select: '点击标注可选中，拖拽可移动',
    erase: '点击标注将其删除',
    arrow: '在地图上按住并拖拽，画出进攻路线',
    text: '点击地图任意位置添加文字',
    spot: '点击地图放置防守点位'
  })[id] || `点击地图放置${hint ? hint.tip : '标注'}`;
}

// ---------- 坐标转换：屏幕 -> SVG ----------
function toSvgPoint(evt) {
  const pt = board.createSVGPoint();
  pt.x = evt.clientX;
  pt.y = evt.clientY;
  const m = board.getScreenCTM().inverse();
  const p = pt.matrixTransform(m);
  return { x: Math.round(p.x), y: Math.round(p.y) };
}

// ---------- 历史记录 ----------
function pushHistory() {
  state.history.push(JSON.stringify(state.marks));
  if (state.history.length > 50) state.history.shift();
  state.redo = [];
  updateUndoButtons();
}
function undo() {
  if (!state.history.length) return;
  state.redo.push(JSON.stringify(state.marks));
  state.marks = JSON.parse(state.history.pop());
  render(); updateUndoButtons(); persist();
}
function redo() {
  if (!state.redo.length) return;
  state.history.push(JSON.stringify(state.marks));
  state.marks = JSON.parse(state.redo.pop());
  render(); updateUndoButtons(); persist();
}
function updateUndoButtons() {
  $('#btnUndo').disabled = !state.history.length;
  $('#btnRedo').disabled = !state.redo.length;
}

// ---------- 事件绑定 ----------
function bindEvents() {
  board.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  $('#btnUndo').addEventListener('click', undo);
  $('#btnRedo').addEventListener('click', redo);
  $('#btnClear').addEventListener('click', () => {
    if (!state.marks.length) return;
    pushHistory();
    state.marks = [];
    render(); persist();
    showToast('画布已清空');
  });

  $('#btnSave').addEventListener('click', saveToStorage);
  $('#btnLoad').addEventListener('click', restoreFromStorage);
  $('#btnExport').addEventListener('click', exportImage);

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  });

  // 文字弹窗
  $('#textCancel').addEventListener('click', closeTextModal);
  $('#textOk').addEventListener('click', confirmText);
  $('#textInput').addEventListener('keydown', e => { if (e.key === 'Enter') confirmText(); });
}

let pendingTextPoint = null;
let pendingTextId = null;

function onPointerDown(evt) {
  const p = toSvgPoint(evt);
  const tool = TOOLS.find(t => t.id === state.tool);

  // 点击已有标注（选中 / 删除 / 拖拽）
  const node = evt.target.closest('[data-id]');
  if (node) {
    const id = Number(node.dataset.id);
    if (state.tool === 'erase') {
      pushHistory();
      state.marks = state.marks.filter(m => m.id !== id);
      render(); persist();
      return;
    }
    if (state.tool === 'select' || tool.kind === 'nade' || state.tool === 'spot' || state.tool === 'text') {
      const mark = state.marks.find(m => m.id === id);
      if (mark) {
        pushHistory();
        state.selectedId = id;
        // 箭头是线段（无单一 x/y），不支持拖拽移动，仅可选中后删除
        if (mark.type !== 'arrow') {
          state.drag = { id, dx: p.x - mark.x, dy: p.y - mark.y };
        }
        render();
        return;
      }
    }
  }

  if (state.tool === 'erase') return;

  if (state.tool === 'select') {
    state.selectedId = null; render(); return;
  }

  if (state.tool === 'arrow') {
    state.drag = { arrowStart: p };
    draftLayer.innerHTML = '';
    return;
  }

  if (state.tool === 'text') {
    pendingTextPoint = p;
    pendingTextId = null;
    openTextModal('');
    return;
  }

  if (tool.kind === 'nade' || state.tool === 'spot') {
    pushHistory();
    const mark = state.tool === 'spot'
      ? { id: uid++, type: 'spot', x: p.x, y: p.y, color: state.color }
      : { id: uid++, type: state.tool, x: p.x, y: p.y, color: state.color, glyph: tool.glyph };
    state.marks.push(mark);
    state.selectedId = mark.id;
    state.drag = { id: mark.id, dx: 0, dy: 0 };
    render(); persist();
  }
}

function onPointerMove(evt) {
  if (!state.drag) return;
  const p = toSvgPoint(evt);
  if (state.drag.arrowStart) {
    const s = state.drag.arrowStart;
    draftLayer.innerHTML = drawArrowSvg({ x1: s.x, y1: s.y, x2: p.x, y2: p.y, color: state.color }, true);
    return;
  }
  const mark = state.marks.find(m => m.id === state.drag.id);
  if (mark) {
    mark.x = Math.max(20, Math.min(980, p.x - state.drag.dx));
    mark.y = Math.max(20, Math.min(680, p.y - state.drag.dy));
    render();
  }
}

function onPointerUp(evt) {
  if (!state.drag) return;
  if (state.drag.arrowStart) {
    const p = toSvgPoint(evt);
    const s = state.drag.arrowStart;
    if (Math.hypot(p.x - s.x, p.y - s.y) > 20) {
      pushHistory();
      state.marks.push({
        id: uid++, type: 'arrow', x1: s.x, y1: s.y, x2: p.x, y2: p.y, color: state.color
      });
      persist();
    }
    draftLayer.innerHTML = '';
  } else if (state.drag.id != null) {
    persist();
  }
  state.drag = null;
  render();
}

// ---------- 渲染 ----------
function render() {
  annoLayer.innerHTML = state.marks.map(drawMarkSvg).join('');
  $('#markerCount').textContent = `${state.marks.length} 个标注`;
  renderMarkerList();
  updateUndoButtons();
}

function drawMarkSvg(m) {
  const sel = m.id === state.selectedId ? 'selected' : '';
  switch (m.type) {
    case 'smoke':
    case 'flash':
    case 'molotov':
    case 'he': {
      const c = m.color;
      const glyphMap = { smoke: 'S', flash: 'F', molotov: 'M', he: 'H' };
      const glyph = m.glyph || glyphMap[m.type] || '?';
      return `<g class="nade ${sel}" data-id="${m.id}" transform="translate(${m.x},${m.y})">
                <circle r="21" fill="${c}" opacity=".22" stroke="${c}" stroke-width="2.5" filter="url(#glow)"/>
                <circle r="15" fill="#10151c" stroke="${c}" stroke-width="2"/>
                <text class="marker-label" y="5" fill="${c}" style="font-size:14px">${glyph}</text>
              </g>`;
    }
    case 'spot':
      return `<g class="nade ${sel}" data-id="${m.id}" transform="translate(${m.x},${m.y})">
                <circle r="13" fill="${m.color}" opacity=".3" stroke="${m.color}" stroke-width="2"/>
                <circle r="5" fill="${m.color}"/>
                <text class="marker-label" y="-19" fill="${m.color}" style="font-size:11px">防守</text>
              </g>`;
    case 'text':
      return `<text class="text-label ${sel}" data-id="${m.id}" x="${m.x}" y="${m.y}" fill="${m.color}">${escapeHtml(m.text)}</text>`;
    case 'arrow':
      return drawArrowSvg(m, false, m.id);
    default:
      return '';
  }
}

function drawArrowSvg(m, isDraft, id) {
  const len = Math.hypot(m.x2 - m.x1, m.y2 - m.y1) || 1;
  const ex = m.x2 - (m.x2 - m.x1) / len * 4;
  const ey = m.y2 - (m.y2 - m.y1) / len * 4;
  return `<line class="arrow-line" x1="${m.x1}" y1="${m.y1}" x2="${ex}" y2="${ey}"
            stroke="${m.color}" stroke-width="4" stroke-linecap="round"
            marker-end="url(#arrowHead)" opacity="${isDraft ? .7 : .95}"
            ${id ? `data-id="${id}"` : ''}/>`;
}

function renderMarkerList() {
  const ul = $('#markerList');
  if (!state.marks.length) {
    ul.innerHTML = '<li class="empty">暂无标注</li>';
    return;
  }
  const iconOf = { smoke: '💨', flash: '✨', molotov: '🔥', he: '💣', arrow: '➡️', text: '🅰️', spot: '📍' };
  const nameOf = { smoke: '烟雾弹', flash: '闪光弹', molotov: '燃烧弹', he: '高爆手雷', arrow: '进攻箭头', text: m => m.text, spot: '防守点位' };
  ul.innerHTML = state.marks.map(m => {
    const name = typeof nameOf[m.type] === 'function' ? nameOf[m.type](m) : nameOf[m.type];
    return `<li><span class="ico">${iconOf[m.type]}</span><span>${escapeHtml(name)}</span>
              <button class="del" data-del="${m.id}" title="删除">×</button></li>`;
  }).join('');
  ul.querySelectorAll('[data-del]').forEach(b =>
    b.addEventListener('click', () => {
      const id = Number(b.dataset.del);
      pushHistory();
      state.marks = state.marks.filter(x => x.id !== id);
      render(); persist();
    }));
}

// ---------- 预设战术 ----------
function applyPreset(idx) {
  const p = (PRESETS[state.map] || [])[idx];
  if (!p) return;
  pushHistory();
  p.marks.forEach(m => state.marks.push({ id: uid++, ...m }));
  render(); persist();
  showToast(`已应用战术：${p.name}`);
}

// ---------- 文字弹窗 ----------
function openTextModal(initial) {
  $('#textInput').value = initial || '';
  $('#textModal').hidden = false;
  $('#textInput').focus();
}
function closeTextModal() { $('#textModal').hidden = true; }
function confirmText() {
  const val = $('#textInput').value.trim();
  closeTextModal();
  if (!val || !pendingTextPoint) return;
  pushHistory();
  if (pendingTextId) {
    const m = state.marks.find(x => x.id === pendingTextId);
    if (m) { m.text = val; m.x = pendingTextPoint.x; m.y = pendingTextPoint.y; }
  } else {
    state.marks.push({ id: uid++, type: 'text', x: pendingTextPoint.x, y: pendingTextPoint.y, text: val, color: state.color });
  }
  render(); persist();
}

// ---------- 本地存储 ----------
const STORAGE_KEY = 'cs2_tactics_board_v1';
function persist() {
  try {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    all[state.map] = state.marks;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch (e) { /* 存储不可用时忽略 */ }
}
function restoreFromStorage() {
  try {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state.marks = Array.isArray(all[state.map]) ? all[state.map] : [];
    state.marks.forEach(m => { if (m.id >= uid) uid = m.id + 1; });
    render();
    showToast('已读取本地存档');
  } catch (e) {
    showToast('暂无本地存档');
  }
}
function saveToStorage() {
  persist();
  showToast('✓ 已保存到浏览器本地');
}

// ---------- 导出图片 ----------
function exportImage() {
  const svg = new XMLSerializer().serializeToString(board);
  const img = new Image();
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 2000; canvas.height = 1400;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#10151c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    const a = document.createElement('a');
    a.download = `CS2战术板_${MAPS[state.map].name}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    showToast('✓ 图片已导出');
  };
  img.src = url;
}

// ---------- 工具函数 ----------
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
}
let toastTimer = null;
function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => { t.hidden = true; }, 250);
  }, 1800);
}

// 启动
init();
