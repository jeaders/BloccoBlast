/* ============================================================
   UTILS
   ============================================================ */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

/* ---- RNG deterministico (sfida giornaliera) ---- */
let rng = Math.random;
function seedRng(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  rng = function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function unseed() { rng = Math.random; }
const randInt = n => Math.floor(rng() * n);
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = randInt(i + 1); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
  return arr;
}
function hash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* ============================================================
   COSTANTI
   ============================================================ */
const N = 8;
const MAX_ROT = 5, MAX_BOMB = 3, MAX_UNDO = 3, COLORS = 6;
const LB_MAX = 10;

/* ============================================================
   TUTTE LE FORME ESISTENTI
   Polimini "one-sided" (distinti per rotazione) da 1 a 5 celle:
   1 + 1 + 2 + 7 + 18 = 29 pezzi, + i due rettangoli storici (2x3 e 3x3) = 31
   ============================================================ */
function normCells(cells) {
  const mr = Math.min.apply(null, cells.map(c => c[0]));
  const mc = Math.min.apply(null, cells.map(c => c[1]));
  return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
const cellsKey = cells => cells.map(c => c.join(",")).join(";");
const rotOnce = cells => normCells(cells.map(([r, c]) => [c, -r]));
function canonRot(cells) {
  let best = null, cur = normCells(cells);
  for (let i = 0; i < 4; i++) {
    const k = cellsKey(cur);
    if (best === null || k < best) best = k;
    cur = rotOnce(cur);
  }
  return best;
}
function genPolyominoes(maxN) {
  let cur = new Map([[cellsKey([[0, 0]]), [[0, 0]]]]);
  const out = { 1: [[[0, 0]]] };
  for (let n = 2; n <= maxN; n++) {
    const next = new Map();
    for (const cells of cur.values()) {
      for (const [r, c] of cells) {
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nr = r + dr, nc = c + dc;
          if (cells.some(([a, b]) => a === nr && b === nc)) continue;
          const cand = normCells(cells.concat([[nr, nc]]));
          const k = canonRot(cand);
          if (!next.has(k)) next.set(k, cand);
        }
      }
    }
    cur = next;
    out[n] = Array.from(next.values());
  }
  return out;
}
function cellsToShape(cells) {
  const rows = Math.max.apply(null, cells.map(c => c[0])) + 1;
  const cols = Math.max.apply(null, cells.map(c => c[1])) + 1;
  return { rows, cols, cells, area: cells.length };
}
function rectCells(w, h) {
  const c = [];
  for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) c.push([r, x]);
  return c;
}

/* probabilità per numero di celle (somma = 100) */
const CAT_W = { 1: 8, 2: 10, 3: 16, 4: 26, 5: 34 };
const POLY = genPolyominoes(5);
const SHAPES = [];
[1, 2, 3, 4, 5].forEach(n => {
  const list = POLY[n];
  const w = CAT_W[n] / list.length;
  list.forEach(cells => SHAPES.push(Object.assign(cellsToShape(cells), { w })));
});
SHAPES.push(Object.assign(cellsToShape(rectCells(3, 2)), { w: 2 }));   // rettangolo 2x3
SHAPES.push(Object.assign(cellsToShape(rectCells(3, 3)), { w: 1.2 })); // quadrato 3x3
const TOTAL_W = SHAPES.reduce((s, p) => s + p.w, 0);

/* ============================================================
   MODALITÀ
   ============================================================ */
const MODES = {
  classic: { name: "Classica", desc: "Nessun limite di tempo", icon: "infinity" },
  sprint:  { name: "Sprint", desc: "5 minuti di fuoco", icon: "clock", seconds: 300 },
  endless: { name: "Inferno", desc: "Le righe salgono mentre giochi", icon: "rise" },
  daily:   { name: "Sfida del giorno", desc: "Stesso puzzle per tutti", icon: "target" }
};
const MODE_ORDER = ["classic", "sprint", "endless", "daily"];

/* ============================================================
   ICONE
   ============================================================ */
const SV = (d, w = 18) => '<svg viewBox="0 0 24 24" width="' + w + '" height="' + w + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const ICONS = {
  infinity: SV('<path d="M6.2 12c0-2 1.4-3.6 3.2-3.6 2.8 0 4.4 7.2 7.2 7.2 1.8 0 3.2-1.6 3.2-3.6s-1.4-3.6-3.2-3.6c-2.8 0-4.4 7.2-7.2 7.2-1.8 0-3.2-1.6-3.2-3.6Z"/>'),
  clock: SV('<circle cx="12" cy="13" r="8"/><path d="M12 9v4.5l3 1.8M9 2h6"/>'),
  rise: SV('<path d="M12 19V6"/><path d="M7.5 10.5 12 6l4.5 4.5"/><path d="M4 21h16"/>'),
  target: SV('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  trophy: SV('<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3"/><path d="M12 13v3M9.5 21h5M10 17h4"/>'),
  palette: SV('<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.9 2-2 0-1.2-1-1.7-1-2.8 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.2 17 3 12 3Z"/><circle cx="7.5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="10" cy="7.6" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="7.6" r="1.2" fill="currentColor" stroke="none"/>'),
  soundOn: SV('<path d="M4 9.5h3L12 5v14L7 14.5H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7"/><path d="M18.8 6a8.5 8.5 0 0 1 0 12"/>'),
  soundOff: SV('<path d="M4 9.5h3L12 5v14L7 14.5H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>'),
  pause: SV('<path d="M9.5 5v14M14.5 5v14"/>', 18),
  check: SV('<path d="M4 12.5l5 5L20 6.5"/>', 16)
};

/* ============================================================
   DOM
   ============================================================ */
const boardEl   = $("#board");
const frameEl   = $("#boardFrame");
const wrapEl    = $("#boardWrap");
const trayEl    = $("#tray");
const slotEls   = $$(".slot");
const fxCanvas  = $("#fx");
const fxDom     = $("#fxDom");
const dragLayer = $("#dragLayer");
const ghostEl   = $("#ghostPiece");
const ctx       = fxCanvas.getContext("2d");
const scoreEl   = $("#scoreVal");
const bestEl    = $("#bestVal");
const comboLabel = $("#scoreLabel");
const toastEl   = $("#toast");
const timerEl   = $("#timerPill");
const rotBtn    = $("#rotBtn"), rotCountEl = $("#rotCount");
const bombBtn   = $("#bombBtn"), bombCountEl = $("#bombCount");
const statusEl  = $("#statusBar");
const statusIco = $("#statusIco");
const statusLabel = $("#statusLabel");
const statusFill  = $("#statusFill");
const statusVal   = $("#statusVal");
const pauseBtn  = $("#pauseBtn");
const undoBtn   = $("#undoBtn");
const undoCountEl = $("#undoCount");
const shuffleBtn  = $("#shuffleBtn"), shuffleCountEl = $("#shuffleCount");
const pbRotEl   = $("#pbRot"), pbBombEl = $("#pbBomb");
const tutorialScreen = $("#tutorialScreen");
const tutorialStepEl = $("#tutorialStep");
const tutPrev = $("#tutPrev"), tutNext = $("#tutNext"), tutClose = $("#tutClose");
let lastUndoSnap = null;
// ogni azione ha un id; annullarla alza undoCancel, così i suoi timer
// (esplosioni, refill) vengono ignorati invece di toccare la griglia ripristinata
let moveSeq = 0;
let undoCancel = 0;
let boomQueue = [];
let tutIdx = 0;

/* ============================================================
   STATO
   ============================================================ */
const S = {
  grid: [],
  pieces: [null, null, null],
  score: 0,
  combo: 0,
  bestCombo: 0,
  lines: 0,
  rotations: 3,
  bombs: 1,
  rotProgress: 0,
  bombProgress: 0,
  mode: "classic",
  running: false,
  paused: false,
  over: false,
  bombArmed: false,
  sound: store.get("bb_sound", "1") !== "0",
  theme: store.get("bb_theme", "neon"),
  skin: store.get("bb_skin", "neon"),
  timer: 0,
  tickId: null,
  riseIn: 3,
  riseEvery: 5,
  riseCycle: 3,
  risen: 0,
  goal: null,
  goalDone: false,
  undoLeft: 1,
  shuffleLeft: 1
};
let screenReturn = "homeScreen";
let lbMode = "classic";

/* ============================================================
   AUDIO
   ============================================================ */
let actx = null;
function audio() {
  if (!S.sound) return null;
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { actx = new AC(); } catch (e) { return null; }
  }
  if (actx.state === "suspended") actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur = 0.12, type = "sine", vol = 0.12, when = 0, slideTo = null) {
  const ac = audio(); if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freq), t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.03);
}
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const sfxTap     = () => tone(700, 0.07, "sine", 0.08);
const sfxPlace   = () => tone(300 + Math.random() * 60, 0.09, "triangle", 0.10, 0, 190);
const sfxInvalid = () => tone(150, 0.13, "sawtooth", 0.07, 0, 90);
const sfxRotate  = () => tone(760, 0.07, "square", 0.05, 0, 1080);
function sfxBomb() { tone(220, 0.35, "sawtooth", 0.16, 0, 45); tone(90, 0.5, "sine", 0.2, 0.02, 40); }
function sfxClear(lines, combo) {
  const base = Math.min(combo, 4);
  const count = Math.min(2 + lines * 2, 8);
  for (let i = 0; i < count; i++) {
    tone(PENTA[Math.min(PENTA.length - 1, (i + base) % PENTA.length)] * (i >= 4 ? 2 : 1), 0.16, "sine", 0.11, i * 0.055);
  }
}
const sfxCombo = c => tone(660 * Math.min(c, 4), 0.18, "triangle", 0.09, 0);
function sfxRise() {
  tone(120, 0.34, "sawtooth", 0.12, 0, 70);
  for (let i = 0; i < 3; i++) tone(220 + i * 40, 0.12, "square", 0.05, 0.06 + i * 0.07);
}
function sfxGoal() { [659, 880, 1046, 1318].forEach((f, i) => tone(f, 0.24, "sine", 0.11, i * 0.08)); }
function sfxOver() { [523, 440, 349, 262, 196].forEach((f, i) => tone(f, 0.3, "triangle", 0.12, i * 0.12)); }
function sfxNewRecord() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.34, "sine", 0.12, i * 0.1)); }

/* ============================================================
   LAYOUT
   ============================================================ */
let boardSize = 300;
let layoutDone = false;
function layout() {
  const r = wrapEl.getBoundingClientRect();
  const s = Math.max(200, Math.floor(Math.min(r.width, r.height)));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const canvasW = Math.round(s * dpr);
  // niente lavoro se nulla è cambiato: su Android i resize della barra URL
  // arrivano di continuo e ricostruire il vassoio ogni volta causa scatti
  if (layoutDone && s === boardSize && canvasW === fxCanvas.width) return;
  layoutDone = true;
  boardSize = s;
  frameEl.style.width = s + "px";
  frameEl.style.height = s + "px";
  const pad = Math.max(4, Math.round(s * 0.021));
  const gap = Math.max(3, Math.round(s * 0.012));
  frameEl.style.setProperty("--pad", pad + "px");
  frameEl.style.setProperty("--gap", gap + "px");

  fxCanvas.width = canvasW;
  fxCanvas.height = canvasW;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderTray(false);
}
let layoutQueued = false;
function queueLayout() {
  if (layoutQueued) return;
  layoutQueued = true;
  requestAnimationFrame(() => { layoutQueued = false; layout(); });
}
let lastTraySig = "";
if (window.ResizeObserver) {
  new ResizeObserver(() => queueLayout()).observe(wrapEl);
  new ResizeObserver(() => {
    const r = trayEl.getBoundingClientRect();
    const sig = Math.round(r.width) + "x" + Math.round(r.height);
    if (sig !== lastTraySig) { lastTraySig = sig; queueLayout(); }
  }).observe(trayEl);
}
function boardGeom() {
  const rect = frameEl.getBoundingClientRect();
  const cs = getComputedStyle(boardEl);
  const pad = parseFloat(cs.paddingLeft) || 0;
  const gap = parseFloat(cs.columnGap) || 0;
  const inner = rect.width - pad * 2;
  const cell = (inner - gap * (N - 1)) / N;
  return { rect, pad, gap, cell, step: cell + gap };
}

/* ============================================================
   BOARD
   ============================================================ */
let cellEls = [];
function buildBoard() {
  boardEl.innerHTML = "";
  cellEls = [];
  const frag = document.createDocumentFragment();
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const d = document.createElement("div");
      d.className = "cell";
      d.dataset.r = r; d.dataset.c = c;
      frag.appendChild(d);
      cellEls.push(d);
    }
  }
  boardEl.appendChild(frag);
}
const cellAt = (r, c) => cellEls[r * N + c];
function makeBlock(colorIdx, cls) {
  const b = document.createElement("div");
  b.className = "block" + (cls ? " " + cls : "");
  b.style.setProperty("--bc", "var(--c" + (colorIdx || 0) + ")");
  return b;
}
function clearBoardDom() {
  cellEls.forEach(c => { c.innerHTML = ""; c.className = "cell"; });
}
function resetGrid() {
  S.grid = Array.from({ length: N }, () => Array(N).fill(null));
  clearBoardDom();
}
/* ridisegna tutta la griglia dallo stato (usato quando le righe salgono) */
function redrawBoard(animate) {
  cellEls.forEach((cell, i) => {
    const r = Math.floor(i / N), c = i % N;
    const v = S.grid[r][c];
    if (v === null) { if (cell.firstChild) cell.innerHTML = ""; }
    else if (!cell.firstChild) {
      const b = makeBlock(v, animate ? "rise" : "");
      if (animate) b.style.animationDelay = ((N - r) * 22) + "ms";
      cell.appendChild(b);
    }
  });
}

/* ============================================================
   PALETTE
   ============================================================ */
let paletteCache = ["#fff", "#fff", "#fff", "#fff", "#fff", "#fff"];
function refreshPalette() {
  const cs = getComputedStyle(document.documentElement);
  for (let i = 0; i < COLORS; i++) {
    paletteCache[i] = (cs.getPropertyValue("--c" + i) || "#ffffff").trim() || "#ffffff";
  }
}

/* ============================================================
   PARTICELLE
   ============================================================ */
let particles = [];
let fxRaf = null;
function spawnBurst(x, y, colorIdx, count = 9) {
  if (particles.length > 200) return; // tetto per i dispositivi più lenti
  const col = paletteCache[colorIdx] || "#fff";
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.6 + Math.random() * 4.6;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.6, r: 1.6 + Math.random() * 3.4, life: 1, decay: 0.016 + Math.random() * 0.016, col });
  }
  startFx();
}
function spawnRing(x, y, colorIdx, radius) {
  particles.push({ ring: true, x, y, r: radius * 0.25, max: radius * 1.5, life: 1, decay: 0.045, col: paletteCache[colorIdx] || "#fff" });
  startFx();
}
function startFx() { if (!fxRaf) fxRaf = requestAnimationFrame(fxTick); }
function fxTick() {
  ctx.clearRect(0, 0, boardSize, boardSize);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= p.decay;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    if (p.ring) {
      p.r += (p.max - p.r) * 0.22;
      ctx.globalAlpha = Math.max(0, p.life) * 0.7;
      ctx.strokeStyle = p.col;
      ctx.lineWidth = 3 * p.life;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
    } else {
      p.vy += 0.24; p.vx *= 0.985; p.x += p.vx; p.y += p.vy;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  if (particles.length) fxRaf = requestAnimationFrame(fxTick);
  else { fxRaf = null; ctx.clearRect(0, 0, boardSize, boardSize); }
}
function clearFx() {
  particles = [];
  ctx.clearRect(0, 0, boardSize, boardSize);
  fxDom.innerHTML = "";
}
function floatText(text, x, y, small) {
  const el = document.createElement("div");
  el.className = "float" + (small ? " small" : "");
  el.textContent = text;
  el.style.left = x + "px";
  el.style.top = y + "px";
  fxDom.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

/* ============================================================
   PEZZI
   ============================================================ */
function randColor() {
  let c = randInt(COLORS);
  const used = S.pieces.filter(Boolean).map(p => p.color);
  let guard = 0;
  while (used.indexOf(c) >= 0 && guard++ < 8) c = randInt(COLORS);
  return c;
}
function newPiece() {
  let r = rng() * TOTAL_W;
  for (let i = 0; i < SHAPES.length; i++) {
    r -= SHAPES[i].w;
    if (r <= 0) return { shape: SHAPES[i], color: randColor() };
  }
  return { shape: SHAPES[0], color: randColor() };
}
function canPlace(shape, r0, c0) {
  for (let i = 0; i < shape.cells.length; i++) {
    const r = r0 + shape.cells[i][0], c = c0 + shape.cells[i][1];
    if (r < 0 || c < 0 || r >= N || c >= N) return false;
    if (S.grid[r][c] !== null) return false;
  }
  return true;
}
function anyPlacement(shape) {
  for (let r = 0; r <= N - shape.rows; r++)
    for (let c = 0; c <= N - shape.cols; c++)
      if (canPlace(shape, r, c)) return true;
  return false;
}
function anyPieceFits() { return S.pieces.some(p => p && anyPlacement(p.shape)); }
function rotateShape(shape) {
  const cells = shape.cells.map(([r, c]) => [c, shape.rows - 1 - r]);
  return { rows: shape.cols, cols: shape.rows, cells, area: shape.area };
}

/* ============================================================
   TRAY
   ============================================================ */
function renderTray(animate) {
  const g = boardGeom();
  const slotRects = slotEls.map(s => s.getBoundingClientRect());
  slotEls.forEach((slot, i) => {
    const piece = S.pieces[i];
    const holder = slot.querySelector(".piece");
    holder.style.opacity = "";
    holder.innerHTML = "";
    holder.className = "piece";
    slot.classList.toggle("empty", !piece);
    if (!piece) return;

    const sh = piece.shape;
    const sr = slotRects[i];
    const availW = Math.max(20, sr.width * 0.80);
    const availH = Math.max(20, sr.height * 0.80);
    const maxCell = g.cell * 0.92;
    let cs = Math.min(availW / sh.cols, availH / sh.rows, maxCell);
    cs = Math.max(6, Math.floor(cs));
    const gap = Math.max(1, Math.round(cs * 0.13));

    holder.style.gridTemplateColumns = "repeat(" + sh.cols + ", " + cs + "px)";
    holder.style.gridTemplateRows = "repeat(" + sh.rows + ", " + cs + "px)";
    holder.style.gap = gap + "px";

    const filled = new Set(sh.cells.map(([r, c]) => r + "," + c));
    for (let r = 0; r < sh.rows; r++) {
      for (let c = 0; c < sh.cols; c++) {
        if (filled.has(r + "," + c)) holder.appendChild(makeBlock(piece.color));
        else { const s = document.createElement("span"); s.className = "empty"; holder.appendChild(s); }
      }
    }
    if (animate) {
      holder.classList.add("pop");
      holder.style.animationDelay = (i * 55) + "ms";
    }
  });
}

/* ============================================================
   REFILL
   ============================================================ */
// forceFit lo usa solo il power-up "Mescola": il rifornimento normale NON
// garantisce un pezzo giocabile, altrimenti non si finisce mai la partita
// (era il motivo per cui la classica non arrivava mai al game over)
function refill(forceFit) {
  const set = [newPiece(), newPiece(), newPiece()];
  if (forceFit) {
    for (let g = 0; g < 90; g++) {
      if (set.some(p => anyPlacement(p.shape))) break;
      set[randInt(3)] = newPiece();
    }
    if (!set.some(p => anyPlacement(p.shape))) set[0] = { shape: SHAPES[0], color: randColor() };
  }
  S.pieces = set;
  renderTray(true);
}
// esiste una rotazione di un pezzo del vassoio che entra in griglia?
function anyRotatedFits() {
  return S.pieces.some(p => {
    if (!p) return false;
    let sh = p.shape;
    for (let i = 0; i < 4; i++) {
      sh = rotateShape(sh);
      if (anyPlacement(sh)) return true;
    }
    return false;
  });
}

/* ============================================================
   PIAZZAMENTO / LINEE
   ============================================================ */
function setBlock(r, c, color, delayIdx) {
  S.grid[r][c] = color;
  const cell = cellAt(r, c);
  cell.innerHTML = "";
  const b = makeBlock(color, "drop");
  b.style.animationDelay = (delayIdx * 16) + "ms";
  cell.appendChild(b);
}
function findFullLines() {
  const rows = [], cols = [];
  for (let r = 0; r < N; r++) if (S.grid[r].every(v => v !== null)) rows.push(r);
  for (let c = 0; c < N; c++) {
    let full = true;
    for (let r = 0; r < N; r++) if (S.grid[r][c] === null) { full = false; break; }
    if (full) cols.push(c);
  }
  return { rows, cols };
}
function explodeCell(r, c, pre) {
  const color = S.grid[r][c];
  if (color === null) return;
  S.grid[r][c] = null;
  const cell = cellAt(r, c);
  let x, y, w, h;
  if (pre) { x = pre.x; y = pre.y; w = pre.w; h = pre.h; }
  else {
    const cr = cell.getBoundingClientRect();
    const fr = frameEl.getBoundingClientRect();
    x = cr.left - fr.left; y = cr.top - fr.top; w = cr.width; h = cr.height;
  }

  const clone = makeBlock(color, "boom");
  clone.style.position = "absolute";
  // inset va azzerato PRIMA di left/top: scritto dopo li riportava ad auto
  // e tutte le esplosioni partivano dall'angolo in alto a sinistra
  clone.style.inset = "auto";
  clone.style.left = x + "px";
  clone.style.top = y + "px";
  clone.style.width = w + "px";
  clone.style.height = h + "px";
  fxDom.appendChild(clone);
  setTimeout(() => clone.remove(), 560);
  cell.innerHTML = "";

  spawnBurst(x + w / 2, y + h / 2, color, 8);
}
function lineFlash(horizontal, index, geom) {
  const el = document.createElement("div");
  el.className = "lineflash";
  const off = geom.pad + index * geom.step;
  if (horizontal) {
    el.style.left = geom.pad + "px";
    el.style.top = off + "px";
    el.style.width = (N * geom.cell + (N - 1) * geom.gap) + "px";
    el.style.height = geom.cell + "px";
  } else {
    el.style.left = off + "px";
    el.style.top = geom.pad + "px";
    el.style.height = (N * geom.cell + (N - 1) * geom.gap) + "px";
    el.style.width = geom.cell + "px";
  }
  fxDom.appendChild(el);
  setTimeout(() => el.remove(), 500);
}

function placePiece(idx, r0, c0) {
  const piece = S.pieces[idx];
  if (!piece) return;
  const seq = ++moveSeq;
  // fotografia prima di OGNI mossa: Annulla torna indietro di una sola mossa
  if (S.undoLeft > 0) lastUndoSnap = undoSnap();
  const shape = piece.shape;

  shape.cells.forEach(([dr, dc], i) => setBlock(r0 + dr, c0 + dc, piece.color, i));

  const holder = slotEls[idx].querySelector(".piece");
  if (holder) holder.classList.add("gone");
  S.pieces[idx] = null;
  setTimeout(() => { if (seq >= undoCancel && !S.pieces[idx]) renderTray(false); }, 120);

  S.score += shape.cells.length;
  sfxPlace();

  const { rows, cols } = findFullLines();
  const L = rows.length + cols.length;
  const geom = boardGeom();

  if (L > 0) {
    S.combo++;
    const mul = 1 + 0.3 * (S.combo - 1);
    const gain = Math.round(L * L * 10 * mul);
    S.score += gain;
    S.lines += L;
    S.bestCombo = Math.max(S.bestCombo, S.combo);

    const seen = new Set();
    const coords = [];
    rows.forEach(r => { for (let c = 0; c < N; c++) { const k = r + "," + c; if (!seen.has(k)) { seen.add(k); coords.push([r, c]); } } });
    cols.forEach(c => { for (let r = 0; r < N; r++) { const k = r + "," + c; if (!seen.has(k)) { seen.add(k); coords.push([r, c]); } } });

    // tutte le misure in un colpo solo, poi le animazioni: leggere il layout
    // dopo ogni scrittura forzava un reflow per ogni cella esplosa
    let ax = 0, ay = 0;
    const fr = frameEl.getBoundingClientRect();
    const rects = coords.map(([r, c]) => {
      const cr = cellAt(r, c).getBoundingClientRect();
      const m = { x: cr.left - fr.left, y: cr.top - fr.top, w: cr.width, h: cr.height };
      ax += m.x + m.w / 2; ay += m.y + m.h / 2;
      return m;
    });
    ax /= coords.length; ay /= coords.length;
    boomQueue = boomQueue.filter((b) => !b.done);
    coords.forEach(([r, c], i) => {
      const item = { r, c, rect: rects[i], done: false, t: 0 };
      item.t = setTimeout(() => {
        item.done = true;
        if (seq < undoCancel) return; // mossa annullata: la griglia è già stata ripristinata
        explodeCell(r, c, item.rect);
      }, i * 14);
      boomQueue.push(item);
    });

    rows.forEach(r => lineFlash(true, r, geom));
    cols.forEach(c => lineFlash(false, c, geom));
    spawnRing(ax, ay, piece.color, geom.cell);
    floatText("+" + gain, ax, ay);
    if (L >= 2) floatText(L >= 3 ? "TRIPLO!" : "DOPPIO!", ax, ay - geom.cell * 1.1, true);
    if (S.combo >= 2) {
      comboLabel.textContent = "COMBO ×" + S.combo;
      comboLabel.classList.remove("hot");
      void comboLabel.offsetWidth;
      comboLabel.classList.add("hot");
      setTimeout(() => sfxCombo(S.combo), 140);
    } else resetComboLabel();

    sfxClear(L, S.combo);
    frameEl.classList.add("flash", "shake");
    setTimeout(() => frameEl.classList.remove("shake"), 360);
    setTimeout(() => frameEl.classList.remove("flash"), 340);
    if (navigator.vibrate) { try { navigator.vibrate(L >= 2 ? [18, 30, 22] : 16); } catch (e) {} }

    S.rotProgress += L;
    while (S.rotProgress >= 3) {
      S.rotProgress -= 3;
      if (S.rotations < MAX_ROT) { S.rotations++; floatText("+1 ROTAZIONE", fr.width / 2, fr.height * 0.28, true); }
    }
    S.bombProgress += L;
    while (S.bombProgress >= 5) {
      S.bombProgress -= 5;
      if (S.bombs < MAX_BOMB) { S.bombs++; floatText("+1 BOMBA", fr.width / 2, fr.height * 0.7, true); }
    }
    // le combo ricaricano l'Annulla: un DOPPIO/TRIPLO o una serie di linee
    // di fila restituiscono un annullamento extra (fino a MAX_UNDO)
    if ((S.combo >= 2 || L >= 2) && S.undoLeft < MAX_UNDO) {
      S.undoLeft++;
      floatText("+1 ANNULLA", fr.width / 2, fr.height * 0.58, true);
    }
    // Inferno: ogni linea rimanda la prossima riga
    if (S.mode === "endless") {
      const before = S.riseIn;
      S.riseIn = Math.min(S.riseCycle || S.riseEvery, S.riseIn + Math.min(2, L));
      if (S.riseIn > before) floatText("+" + (S.riseIn - before) + " MOSSE", ax, ay - geom.cell * 1.9, true);
    }
  } else {
    if (S.combo > 0) { S.combo = 0; resetComboLabel(); }
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
  }

  updateHUD();
  checkGoal();

  // ---- Inferno: ogni N pezzi piazzati sale una riga ----
  if (S.mode === "endless" && S.running && !S.over) {
    S.riseIn--;
    if (S.riseIn <= 0) riseRow();
    else updateStatusBar();
  }

  if (S.pieces.every(p => p === null)) {
    setTimeout(() => {
      if (seq < undoCancel) return; // annullata prima del refill: tieni il pezzo restituito
      refill(); updateHUD(); checkGameOver();
    }, 220);
  } else {
    checkGameOver();
  }
}

/* ============================================================
   HUD / STATO
   ============================================================ */
function resetComboLabel() {
  comboLabel.textContent = "Punti";
  comboLabel.classList.remove("hot");
}
function updateHUD() {
  scoreEl.textContent = S.score.toLocaleString("it-IT");
  scoreEl.classList.remove("bump");
  void scoreEl.offsetWidth;
  scoreEl.classList.add("bump");
  bestEl.textContent = Math.max(modeBest(S.mode), S.score).toLocaleString("it-IT");
  rotCountEl.textContent = S.rotations;
  bombCountEl.textContent = S.bombs;
  rotBtn.classList.toggle("empty", S.rotations <= 0);
  bombBtn.classList.toggle("empty", S.bombs <= 0);
  bombBtn.classList.toggle("armed", S.bombArmed);
  pbRotEl.style.width = (S.rotations >= MAX_ROT ? 100 : (S.rotProgress / 3) * 100) + "%";
  pbBombEl.style.width = (S.bombs >= MAX_BOMB ? 100 : (S.bombProgress / 5) * 100) + "%";
  updateStatusBar();
  undoCountEl.textContent = S.undoLeft;
  undoCountEl.hidden = S.undoLeft <= 0;
  undoBtn.classList.toggle("off", !(S.undoLeft > 0 && lastUndoSnap));
  shuffleBtn.classList.toggle("empty", S.shuffleLeft <= 0);
  shuffleCountEl.textContent = S.shuffleLeft;
  scheduleSave();
}
function toast(msg, ms = 2200) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toastEl.classList.remove("show"), ms);
}

/* ---- barra di stato (obiettivo giornaliero / prossima riga) ---- */
function updateStatusBar() {
  if (!S.running || S.paused) { statusEl.hidden = true; return; }
  if (S.mode === "endless") {
    const left = Math.max(1, S.riseIn);
    const topRisk = S.grid.length > 0 && S.grid[0].some(v => v !== null);
    statusEl.hidden = false;
    statusIco.innerHTML = ICONS.rise;
    statusLabel.textContent = topRisk ? "LIBERA LA RIGA IN ALTO!" : (left === 1 ? "RIGA IN ARRIVO" : "PROSSIMA RIGA");
    const cyc = Math.max(1, S.riseCycle || S.riseEvery);
    const heat = Math.max(0, Math.min(1, (cyc - left) / cyc));
    statusFill.style.width = (heat * 100) + "%";
    frameEl.style.setProperty("--heat", (0.15 + heat * 0.85).toFixed(2));
    statusVal.textContent = left + (left === 1 ? " mossa" : " mosse");
    statusEl.classList.toggle("warn", left === 1 || topRisk);
    statusEl.classList.remove("done");
    frameEl.classList.toggle("risk", topRisk);
    for (let c0 = 0; c0 < N; c0++) {
      const cc = cellEls[c0];
      if (cc) cc.classList.toggle("top-risk", topRisk && !!cc.firstChild);
    }
  } else if (S.mode === "daily" && S.goal) {
    const v = Math.min(goalValue(), S.goal.target);
    statusEl.hidden = false;
    statusIco.innerHTML = ICONS.target;
    statusLabel.textContent = S.goal.done ? "OBIETTIVO FATTO" : "OBIETTIVO";
    statusFill.style.width = (v / S.goal.target) * 100 + "%";
    statusVal.textContent = v + "/" + S.goal.target;
    statusEl.classList.remove("warn");
    statusEl.classList.toggle("done", S.goal.done);
  } else {
    statusEl.hidden = true;
  }
  if (S.mode !== "endless") {
    frameEl.classList.remove("risk");
    frameEl.style.setProperty("--heat", "0");
    for (let c0 = 0; c0 < N; c0++) if (cellEls[c0]) cellEls[c0].classList.remove("top-risk");
  }
}

/* ============================================================
   ANNULLA / MESCOLA
   ============================================================ */
// le celle delle linee completate si svuotano a scaglioni: per fotografare
// lo stato devo prima far finire quelle ancora in coda, altrimenti Annulla
// ripristinerebbe una griglia a metà
function flushBooms() {
  if (!boomQueue.length) return;
  const q = boomQueue;
  boomQueue = [];
  q.forEach((b) => {
    clearTimeout(b.t);
    if (!b.done) { b.done = true; explodeCell(b.r, b.c, b.rect); }
  });
}
// annullamento: le esplosioni della mossa annullata non devono più avvenire
function dropBooms() {
  boomQueue.forEach((b) => clearTimeout(b.t));
  boomQueue = [];
}
function undoSnap() {
  flushBooms(); // la fotografia va scattata a esplosioni finite
  return {
    grid: S.grid.map((row) => row.slice()),
    score: S.score, combo: S.combo, lines: S.lines, bestCombo: S.bestCombo,
    pieces: S.pieces.map((p) => p ? {
      shape: { rows: p.shape.rows, cols: p.shape.cols, area: p.shape.area, cells: p.shape.cells.map((c) => c.slice()) },
      color: p.color
    } : null),
    rotations: S.rotations, bombs: S.bombs, rotProgress: S.rotProgress, bombProgress: S.bombProgress,
    risen: S.risen, riseIn: S.riseIn, riseEvery: S.riseEvery, riseCycle: S.riseCycle,
    timer: S.timer,
    goal: S.goal ? { ...S.goal } : null,
    over: S.over, paused: S.paused, running: S.running
  };
}
function undoApply(sn) {
  S.grid = sn.grid.map((row) => row.slice());
  S.score = sn.score; S.combo = sn.combo; S.lines = sn.lines; S.bestCombo = sn.bestCombo;
  S.pieces = sn.pieces.map((p) => p ? {
    shape: { rows: p.shape.rows, cols: p.shape.cols, area: p.shape.area, cells: p.shape.cells.map((c) => c.slice()) },
    color: p.color
  } : null);
  S.rotations = sn.rotations; S.bombs = sn.bombs; S.rotProgress = sn.rotProgress; S.bombProgress = sn.bombProgress;
  S.risen = sn.risen; S.riseIn = sn.riseIn; S.riseEvery = sn.riseEvery; S.riseCycle = sn.riseCycle;
  S.timer = sn.timer;
  S.goal = sn.goal ? { ...sn.goal } : null;
  S.over = sn.over; S.paused = sn.paused; S.running = sn.running;
  S.bombArmed = false;
}
function undoMove() {
  if (!S.undoLeft || !lastUndoSnap || (!S.running && !S.over)) return;
  const snap = lastUndoSnap;
  undoCancel = moveSeq + 1; // invalida refill e ricontrolli ancora in coda per la mossa annullata
  dropBooms();
  S.undoLeft = Math.max(0, S.undoLeft - 1);
  lastUndoSnap = null;
  if (drag) onCancel();
  undoApply(snap);
  // solo il DOM va ripulito: resetGrid() azzererebbe anche S.grid appena ripristinata
  clearBoardDom();
  redrawBoard(false);
  renderTray(false);
  updateHUD();
  updateStatusBar();
  frameEl.classList.remove("risk");
  frameEl.style.setProperty("--heat", "0");
  if (S.over) { S.over = false; hideScreens(); }
  if (S.mode === "sprint" && S.running) startTick();
  toast("Annullato");
  undoBtn.classList.add("off");
}
function shufflePieces() {
  if (!S.running || S.over || S.paused || S.shuffleLeft <= 0) return;
  S.shuffleLeft--;
  refill(true); // il power-up garantisce un vassoio giocabile
  updateHUD();
  sfxTap();
  toast("Pezzi rimescolati");
  checkGameOver();
}

/* ============================================================
   TUTORIAL RAPIDO
   ============================================================ */
const TUTORIAL_STEPS = [
  {
    h: "Trascina i pezzi",
    t: "Prendi un pezzo dal vassoio e trascinalo sulla griglia. Toccalo per ruotarlo."
  },
  {
    h: "Completa le linee",
    t: "Riempi una riga o una colonna intera per farla esplodere e fare punti. Più linee insieme, più combo."
  },
  {
    h: "Rotazioni e bombe",
    t: "Hai 3 rotazioni e 1 bomba per partita: ruota i pezzi nel vassoio e usa la bomba su un'area 3×3."
  },
  {
    h: "Annulla (1 a partita, poi con le combo)",
    t: "Parti con un annullamento per partita: vale dopo un piazzamento, una rotazione o una bomba. Ogni combo (doppio, triplo o linee di fila) te ne restituisce uno, fino a 3."
  },
  {
    h: "Mescola pezzi",
    t: "Se sei bloccato senza mosse, usa \"Mescola pezzi\" per pescare un nuovo vassoio."
  },
  {
    h: "Modalità",
    t: "Classica senza limiti, Sprint a tempo, Inferno con righe che salgono e Sfida del giorno."
  }
];
function renderTutorial() {
  const st = TUTORIAL_STEPS[tutIdx];
  const last = tutIdx === TUTORIAL_STEPS.length - 1;
  tutorialStepEl.innerHTML =
    '<h2 style="font-size:clamp(20px,6vw,28px);font-weight:900;margin:0 0 10px;letter-spacing:-.02em;">' + st.h + '</h2>' +
    '<p style="font-size:clamp(13px,3.4vw,16px);line-height:1.6;color:rgba(255,255,255,.72);margin:0;">' + st.t + '</p>';
  tutPrev.disabled = tutIdx === 0;
  tutNext.disabled = last;
  tutClose.textContent = last ? "INIZIA PARTITA" : "CHIUDI";
}
function showTutorial() {
  tutIdx = 0;
  renderTutorial();
  showScreen("tutorialScreen");
}
tutPrev.addEventListener("click", () => { sfxTap(); if (tutIdx > 0) { tutIdx--; renderTutorial(); } });
tutNext.addEventListener("click", () => { sfxTap(); if (tutIdx < TUTORIAL_STEPS.length - 1) { tutIdx++; renderTutorial(); } });
tutClose.addEventListener("click", () => {
  sfxTap();
  store.set("bb_tutorial", "1");
  const last = tutIdx === TUTORIAL_STEPS.length - 1;
  hideScreens();
  if (last) { startGame(S.mode); return; }
  showScreen("homeScreen");
});
$("#tutorialSettingsBtn").addEventListener("click", () => { sfxTap(); showTutorial(); });

/* ============================================================
   DRAG & DROP
   ============================================================ */
let drag = null;
// solo le celle dell'anteprima precedente vengono toccate ad ogni pointermove:
// ripulire tutte e 64 le celle ad ogni evento era la causa principale degli scatti
let ghostCells = [];
function clearGhost() {
  if (!ghostCells.length) return;
  for (let i = 0; i < ghostCells.length; i++) ghostCells[i].classList.remove("g-ok", "g-no");
  ghostCells.length = 0;
}
function updateGhost(origin, valid, color) {
  clearGhost();
  if (!origin || !drag) return;
  const { cells } = drag.piece.shape;
  const cls = valid ? "g-ok" : "g-no";
  cells.forEach(([dr, dc]) => {
    const r = origin.r + dr, c = origin.c + dc;
    if (r < 0 || c < 0 || r >= N || c >= N) return;
    const cell = cellAt(r, c);
    cell.style.setProperty("--bc", "var(--c" + color + ")");
    cell.classList.add(cls);
    ghostCells.push(cell);
  });
}
function buildGhostPiece(piece) {
  const g = boardGeom();
  const cs = g.cell, gap = g.gap;
  const sh = piece.shape;
  ghostEl.style.gridTemplateColumns = "repeat(" + sh.cols + ", " + cs + "px)";
  ghostEl.style.gridTemplateRows = "repeat(" + sh.rows + ", " + cs + "px)";
  ghostEl.style.gap = gap + "px";
  ghostEl.innerHTML = "";
  const filled = new Set(sh.cells.map(([r, c]) => r + "," + c));
  for (let r = 0; r < sh.rows; r++) {
    for (let c = 0; c < sh.cols; c++) {
      if (filled.has(r + "," + c)) ghostEl.appendChild(makeBlock(piece.color));
      else { const s = document.createElement("span"); s.className = "empty"; ghostEl.appendChild(s); }
    }
  }
  ghostEl.style.filter = "drop-shadow(0 10px 22px rgba(0,0,0,.55))";
}
function pointToCell(x, y, geom) {
  const relX = x - (geom.rect.left + geom.pad);
  const relY = y - (geom.rect.top + geom.pad);
  return { c: Math.floor(relX / geom.step), r: Math.floor(relY / geom.step) };
}
function onDown(e, idx) {
  if (!S.running || S.over || S.paused || S.bombArmed) return;
  const piece = S.pieces[idx];
  if (!piece) return;
  e.preventDefault();

  const holder = slotEls[idx].querySelector(".piece");
  const hr = holder.getBoundingClientRect();
  let gc = Math.floor(((e.clientX - hr.left) / hr.width) * piece.shape.cols);
  let gr = Math.floor(((e.clientY - hr.top) / hr.height) * piece.shape.rows);
  gc = clamp(gc, 0, piece.shape.cols - 1);
  gr = clamp(gr, 0, piece.shape.rows - 1);

  const geom = boardGeom();
  const isTouch = e.pointerType !== "mouse";
  const lift = isTouch ? geom.step * 1.15 : 0;

  drag = { idx, piece, geom, lift, gc, gr, startX: e.clientX, startY: e.clientY, startT: performance.now(), moved: false, origin: null, valid: false, pid: e.pointerId };

  buildGhostPiece(piece);
  dragLayer.classList.add("on");
  slotEls[idx].classList.add("over");
  holder.style.opacity = "0.25";
  moveDrag(e.clientX, e.clientY);

  window.addEventListener("pointermove", onMove, { passive: false });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
}
function moveDrag(x, y) {
  if (!drag) return;
  const g = drag.geom;
  const ey = y - drag.lift;
  const cellPt = pointToCell(x, ey, g);
  const r = cellPt.r - drag.gr;
  const c = cellPt.c - drag.gc;
  const inRange = x > g.rect.left - g.step && x < g.rect.right + g.step && ey > g.rect.top - g.step && ey < g.rect.bottom + g.step;
  let valid = false;
  if (inRange) {
    valid = canPlace(drag.piece.shape, r, c);
    drag.origin = { r, c };
    updateGhost({ r, c }, valid, drag.piece.color);
  } else {
    drag.origin = null;
    clearGhost();
  }
  drag.valid = valid;
  const cs = g.cell, gap = g.gap;
  const px = x - (drag.gc * (cs + gap) + cs / 2);
  const py = ey - (drag.gr * (cs + gap) + cs / 2);
  ghostEl.style.transform = "translate3d(" + px + "px, " + py + "px, 0)";
  ghostEl.style.opacity = inRange ? "1" : "0.75";
}
function onMove(e) {
  if (!drag) return;
  e.preventDefault();
  if (Math.abs(e.clientX - drag.startX) > 6 || Math.abs(e.clientY - drag.startY) > 6) drag.moved = true;
  moveDrag(e.clientX, e.clientY);
}
function onUp(e) {
  if (!drag) return;
  const d = drag;
  cleanupDrag();
  const wasTap = !d.moved && performance.now() - d.startT < 260;
  if (d.valid && d.origin) placePiece(d.idx, d.origin.r, d.origin.c);
  else if (wasTap) tryRotate(d.idx);
  else { sfxInvalid(); renderTray(false); }
}
function onCancel() {
  if (!drag) return;
  cleanupDrag();
  renderTray(false);
}
function cleanupDrag() {
  window.removeEventListener("pointermove", onMove);
  window.removeEventListener("pointerup", onUp);
  window.removeEventListener("pointercancel", onCancel);
  clearGhost();
  dragLayer.classList.remove("on");
  ghostEl.innerHTML = "";
  if (drag) {
    slotEls[drag.idx].classList.remove("over");
    const h = slotEls[drag.idx].querySelector(".piece");
    if (h) h.style.opacity = "";
  }
  drag = null;
}

/* ============================================================
   POWER-UP
   ============================================================ */
function tryRotate(idx) {
  const piece = S.pieces[idx];
  if (!piece) return;
  if (S.rotations <= 0) { toast("Nessuna rotazione disponibile"); sfxInvalid(); triggerHint(rotBtn); return; }
  // anche la rotazione è una mossa annullabile: fotografia prima di cambiare forma
  if (S.undoLeft > 0) lastUndoSnap = undoSnap();
  S.rotations--;
  piece.shape = rotateShape(piece.shape);
  renderTray(false);
  const h = slotEls[idx].querySelector(".piece");
  if (h) h.classList.add("pop");
  sfxRotate();
  if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
  updateHUD();
  checkGameOver(); // se dopo la rotazione resta bloccato si riapre la scelta
}
function triggerHint(el) {
  el.classList.remove("hint");
  void el.offsetWidth;
  el.classList.add("hint");
  setTimeout(() => el.classList.remove("hint"), 3200);
}
function toggleBomb() {
  if (!S.running || S.over || S.paused) return;
  if (S.bombs <= 0) { toast("Nessuna bomba disponibile"); sfxInvalid(); return; }
  S.bombArmed = !S.bombArmed;
  bombBtn.classList.toggle("armed", S.bombArmed);
  if (S.bombArmed) { blockedChip.hidden = true; toast("Tocca una cella per far esplodere l'area 3×3"); frameEl.style.cursor = "crosshair"; }
  else {
    frameEl.style.cursor = ""; clearGhost();
    // bomba annullata: se la griglia è ancora bloccata torna il pannello
    if (S.running && !S.over && !S.paused) checkGameOver();
  }
}
function handleBoardClick(e) {
  if (!S.bombArmed || !S.running || S.over || S.paused) return;
  const g = boardGeom();
  const pt = pointToCell(e.clientX, e.clientY, g);
  if (pt.r < 0 || pt.c < 0 || pt.r >= N || pt.c >= N) return;
  detonate(pt.r, pt.c);
}
function detonate(r0, c0) {
  const seq = ++moveSeq;
  if (S.undoLeft > 0) lastUndoSnap = undoSnap(); // la bomba è una mossa
  S.bombs--;
  S.bombArmed = false;
  bombBtn.classList.remove("armed");
  frameEl.style.cursor = "";
  sfxBomb();
  frameEl.classList.add("shake");
  setTimeout(() => frameEl.classList.remove("shake"), 360);
  if (navigator.vibrate) { try { navigator.vibrate([30, 40, 60]); } catch (e) {} }

  let n = 0;
  const fr = frameEl.getBoundingClientRect();
  const targets = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = r0 + dr, c = c0 + dc;
      if (r < 0 || c < 0 || r >= N || c >= N) continue;
      if (S.grid[r][c] === null) continue;
      const cr = cellAt(r, c).getBoundingClientRect();
      targets.push({ r, c, rect: { x: cr.left - fr.left, y: cr.top - fr.top, w: cr.width, h: cr.height } });
    }
  }
  targets.forEach(t => { explodeCell(t.r, t.c, t.rect); n++; });
  const g = boardGeom();
  const cx = g.pad + c0 * g.step + g.cell / 2;
  const cy = g.pad + r0 * g.step + g.cell / 2;
  spawnRing(cx, cy, 4, g.cell * 1.6);
  floatText("+" + (n * 5), cx, cy, true);
  S.score += n * 5;
  updateHUD();
  checkGoal();
  setTimeout(() => { if (seq >= undoCancel) checkGameOver(); }, 260);
}

/* ============================================================
   SFIDA GIORNALIERA
   ============================================================ */
const DAILY_GOALS = [
  { type: "score", target: 500, text: t => "Fai " + t + " punti" },
  { type: "lines", target: 10, text: t => "Completa " + t + " linee" },
  { type: "combo", target: 3, text: t => "Raggiungi combo ×" + t }
];
function pad2(n) { return n < 10 ? "0" + n : "" + n; }
function todayStr() { const d = new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function shortDate() { const d = new Date(); return pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1); }
function dayOfYear() {
  const d = new Date();
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d - start) / 86400000);
}
function dailyInfo() {
  const date = todayStr();
  const g = DAILY_GOALS[dayOfYear() % DAILY_GOALS.length];
  return { date, goal: g, n: dayOfYear() };
}
function getStreak() {
  try { const o = JSON.parse(store.get("bb_daily_streak", "{}")); return (o && typeof o === "object") ? o : {}; }
  catch (e) { return {}; }
}
function yesterdayStr() {
  const y = new Date(); y.setDate(y.getDate() - 1);
  return y.getFullYear() + "-" + pad2(y.getMonth() + 1) + "-" + pad2(y.getDate());
}
// serie ancora viva: l'obiettivo è stato fatto oggi o ieri
function streakNow() {
  const st = getStreak();
  if (!st.last || !st.n) return 0;
  if (st.last === todayStr()) return st.n;
  return st.last === yesterdayStr() ? st.n : 0;
}
function bumpStreak() {
  const st = getStreak();
  const today = todayStr();
  if (st.last === today) return st; // già contato oggi
  const n = st.last === yesterdayStr() ? (st.n || 0) + 1 : 1;
  const out = { last: today, n };
  store.set("bb_daily_streak", JSON.stringify(out));
  return out;
}
// premi di serie: una bomba al 3° giorno, una Mescola ogni 7 giorni.
// I giorni premiati vengono segnati, così rifare la sfida oggi non li raddoppia.
function grantStreakReward(n) {
  const st = getStreak();
  const today = todayStr();
  const out = [];
  let changed = false;
  if (n === 3 && st.r3 !== today) {
    if (S.bombs < MAX_BOMB) { S.bombs++; out.push("+1 bomba"); }
    else { S.shuffleLeft++; out.push("+1 mescola"); }
    st.r3 = today;
    changed = true;
  }
  if (n > 0 && n % 7 === 0 && st.r7 !== today) {
    S.shuffleLeft++;
    out.push("+1 mescola");
    st.r7 = today;
    changed = true;
  }
  if (changed) store.set("bb_daily_streak", JSON.stringify(st));
  return out;
}
function goalValue() {
  if (!S.goal) return 0;
  if (S.goal.type === "score") return S.score;
  if (S.goal.type === "lines") return S.lines;
  return S.bestCombo;
}
function checkGoal() {
  if (!S.goal || S.goal.done) return;
  if (goalValue() < S.goal.target) return;
  S.goal.done = true;
  S.score += 250;
  const n = (bumpStreak().n) || 1;
  const rewards = grantStreakReward(n);
  sfxGoal();
  toast(
    "Obiettivo di oggi completato! +250 · serie " + n + (n === 1 ? " giorno" : " giorni") +
    (rewards.length ? " · " + rewards.join(" · ") : ""),
    4200
  );
  floatText("OBIETTIVO!", boardSize / 2, boardSize * 0.45);
  if (navigator.vibrate) { try { navigator.vibrate([20, 40, 20, 40, 40]); } catch (e) {} }
  updateHUD();
}

/* ============================================================
   CLASSIFICHE LOCALI
   ============================================================ */
function lbKey(mode) { return mode === "daily" ? "bb_lb_daily_" + todayStr() : "bb_lb_" + mode; }
function lbLoad(mode) {
  try { const a = JSON.parse(store.get(lbKey(mode), "[]")); return Array.isArray(a) ? a : []; }
  catch (e) { return []; }
}
// i record stanno in memoria: rileggerli da localStorage (con JSON.parse)
// ad ogni piazzamento era un costo sincrono inutile sui telefoni più lenti
const bestMem = Object.create(null);
function lbSave(mode, arr) {
  store.set(lbKey(mode), JSON.stringify(arr));
  bestMem[lbKey(mode)] = arr.length ? arr[0].score : 0;
}
function lbAdd(mode, entry) {
  const arr = lbLoad(mode);
  arr.push(entry);
  arr.sort((a, b) => b.score - a.score || b.lines - a.lines);
  const trimmed = arr.slice(0, LB_MAX);
  lbSave(mode, trimmed);
  return trimmed.indexOf(entry);
}
function totalLines() { return parseInt(store.get("bb_total_lines", "0"), 10) || 0; }
function levelOf(t) { return Math.floor(t / 25) + 1; }
function modeBest(mode) {
  const k = lbKey(mode);
  if (bestMem[k] === undefined) {
    const a = lbLoad(mode);
    bestMem[k] = a.length ? a[0].score : 0;
  }
  return bestMem[k];
}
function renderLeaderboard(mode) {
  lbMode = mode;
  $$("#lbTabs .tab").forEach(t => t.classList.toggle("on", t.dataset.lb === mode));
  const list = $("#lbList");
  const arr = lbLoad(mode);
  if (!arr.length) {
    list.innerHTML = '<div class="lb-empty">Ancora nessun punteggio.<br>Gioca una partita per entrare in classifica!</div>';
    return;
  }
  list.innerHTML = arr.map((e, i) =>
    '<div class="lb-row' + (i === 0 ? " top1" : "") + '">' +
      '<span class="rank">' + (i + 1) + '</span>' +
      '<span class="who">' + e.date + ' · ' + e.lines + ' linee' + (e.goal ? ' · <b>obiettivo ✓</b>' : '') + '</span>' +
      '<span class="pts">' + e.score.toLocaleString("it-IT") + '</span>' +
    '</div>'
  ).join("");
}

/* ============================================================
   TICK (sprint / inferno)
   ============================================================ */
function startTick() { stopTick(); S.tickId = setInterval(tick, 1000); }
function stopTick() { if (S.tickId) { clearInterval(S.tickId); S.tickId = null; } }
function tick() {
  if (!S.running || S.paused || S.over) return;
  if (S.mode === "sprint") {
    S.timer--;
    scheduleSave(); // il tempo residuo fa parte della partita salvata
    if (S.timer <= 0) { S.timer = 0; updateTimerUI(); gameOver("Tempo scaduto"); return; }
    updateTimerUI();
  }
}
function updateTimerUI() {
  if (S.mode !== "sprint") return;
  const m = Math.floor(S.timer / 60), s = S.timer % 60;
  $("#timerText").textContent = m + ":" + pad2(s);
  timerEl.classList.toggle("low", S.timer <= 15);
}

/* ---- Inferno: riga che sale dal basso ---- */
function seedBottomRows(n) {
  for (let i = 0; i < n; i++) {
    const r = N - 1 - i;
    const count = 1 + randInt(2);
    const idxs = shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, count);
    idxs.forEach(c => { S.grid[r][c] = randInt(COLORS); });
  }
}
function riseRow() {
  if (!S.running || S.over || S.paused) return;
  if (drag) onCancel();
  if (S.grid[0].some(v => v !== null)) { gameOver("I blocchi hanno invaso la griglia!"); return; }

  for (let r = 0; r < N - 1; r++) S.grid[r] = S.grid[r + 1];
  const row = new Array(N).fill(null);
  const maxN = S.risen >= 10 ? 4 : (S.risen >= 5 ? 3 : 2);
  const count = 1 + randInt(maxN);
  const idxs = shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, count);
  idxs.forEach(c => { row[c] = randInt(COLORS); });
  S.grid[N - 1] = row;

  S.risen++;
  S.riseEvery = S.risen >= 16 ? 3 : (S.risen >= 8 ? 4 : 5);
  S.riseIn = S.riseEvery;
  S.riseCycle = S.riseEvery;

  redrawBoard(true);
  sfxRise();
  frameEl.classList.add("shake");
  setTimeout(() => frameEl.classList.remove("shake"), 360);
  if (navigator.vibrate) { try { navigator.vibrate([14, 26, 14]); } catch (e) {} }
  floatText("RIGA +1", boardSize / 2, boardSize * 0.86, true);
  updateStatusBar();
  checkGameOver();
}

/* ============================================================
   RIPRESA PARTITA
   Su telefono l'app viene sospesa o chiusa: la partita in corso resta
   su localStorage e dalla home si riprende da dove era rimasta.
   ============================================================ */
const RUN_KEY = "bb_run";
let saveTimer = 0;
function clonePiece(p) {
  if (!p || !p.shape || !Array.isArray(p.shape.cells)) return null;
  return {
    shape: {
      rows: p.shape.rows, cols: p.shape.cols, area: p.shape.area,
      cells: p.shape.cells.map(c => [c[0], c[1]])
    },
    color: typeof p.color === "number" ? p.color : 0
  };
}
function runSnapshot() {
  return {
    v: 1,
    mode: S.mode,
    date: todayStr(),
    grid: S.grid.map(r => r.slice()),
    pieces: S.pieces.map(clonePiece),
    score: S.score, combo: S.combo, lines: S.lines, bestCombo: S.bestCombo,
    rotations: S.rotations, bombs: S.bombs, rotProgress: S.rotProgress, bombProgress: S.bombProgress,
    timer: S.timer, risen: S.risen, riseEvery: S.riseEvery, riseIn: S.riseIn, riseCycle: S.riseCycle,
    goal: S.goal ? { ...S.goal } : null,
    undoLeft: S.undoLeft, shuffleLeft: S.shuffleLeft,
    undo: lastUndoSnap
  };
}
// scrittura rimandata: le esplosioni delle linee liberano la griglia dentro
// dei setTimeout, quindi salvare subito registrerebbe uno stato a metà
function saveRunNow() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  if (!S.running || S.over || !S.grid.length) return;
  try { store.set(RUN_KEY, JSON.stringify(runSnapshot())); } catch (e) {}
}
function scheduleSave() {
  if (!S.running || S.over) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveRunNow, 300);
}
function clearRun() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  try { localStorage.removeItem(RUN_KEY); } catch (e) {}
}
function loadRun() {
  try {
    const raw = store.get(RUN_KEY, "");
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || o.v !== 1 || !MODES[o.mode]) return null;
    if (!Array.isArray(o.grid) || o.grid.length !== N) return null;
    if (!Array.isArray(o.pieces) || o.pieces.length !== 3) return null;
    if (o.mode === "daily" && o.date !== todayStr()) return null; // sfida di un altro giorno
    return o;
  } catch (e) { return null; }
}
function resumeRun() {
  const o = loadRun();
  if (!o) { clearRun(); if (S.running) return false; startGame(S.mode); return false; }
  try {
    startGame(o.mode, true);
    S.score = o.score || 0;
    S.combo = o.combo || 0;
    S.lines = o.lines || 0;
    S.bestCombo = o.bestCombo || 0;
    S.rotations = o.rotations | 0;
    S.bombs = o.bombs | 0;
    S.rotProgress = o.rotProgress || 0;
    S.bombProgress = o.bombProgress || 0;
    S.timer = o.timer | 0;
    S.risen = o.risen | 0;
    S.riseEvery = o.riseEvery || 5;
    S.riseIn = o.riseIn || 3;
    S.riseCycle = o.riseCycle || S.riseEvery;
    S.goal = o.goal && typeof o.goal === "object" ? { ...o.goal } : null;
    S.undoLeft = Math.min(MAX_UNDO, o.undoLeft | 0);
    S.shuffleLeft = o.shuffleLeft | 0;
    S.grid = o.grid.map(row => Array.from({ length: N }, (_, i) => {
      const v = row ? row[i] : null;
      return (typeof v === "number" && v >= 0 && v < COLORS) ? v : null;
    }));
    S.pieces = o.pieces.map(clonePiece);
    lastUndoSnap = (o.undo && Array.isArray(o.undo.grid) && o.undo.grid.length === N) ? o.undo : null;
    if (S.mode === "sprint" && S.timer <= 0) S.timer = 1;
    clearBoardDom();
    redrawBoard(false);
    renderTray(false);
    updateHUD();
    updateStatusBar();
    if (S.mode === "sprint") { timerEl.hidden = false; updateTimerUI(); }
    saveRunNow();
    toast("Partita ripresa", 2000);
    return true;
  } catch (e) {
    clearRun();
    startGame(o.mode);
    return false;
  }
}

/* ============================================================
   FLUSSO DI GIOCO
   ============================================================ */
function startGame(mode, resume) {
  S.mode = MODE_ORDER.indexOf(mode) >= 0 ? mode : "classic";
  S.score = 0; S.combo = 0; S.lines = 0; S.bestCombo = 0;
  S.rotations = 3; S.bombs = 1;
  S.rotProgress = 0; S.bombProgress = 0;
  S.over = false; S.paused = false; S.running = true; S.bombArmed = false;
  S.pieces = [null, null, null];
  S.timer = MODES[S.mode].seconds || 0;
  S.risen = 0; S.riseEvery = 5; S.riseIn = 3; S.riseCycle = 3;
  S.goal = null;
  S.undoLeft = 1;
  S.shuffleLeft = 1;
  lastUndoSnap = null;
  undoCancel = moveSeq + 1; // i timer della partita precedente non toccano quella nuova
  dropBooms();
  hideNoMoves();

  if (S.mode === "daily") {
    const info = dailyInfo();
    seedRng("blockblast-daily-" + info.date);
    S.goal = { type: info.goal.type, target: info.goal.target, done: false };
  } else {
    unseed();
  }

  resetGrid();
  clearFx();
  resetComboLabel();
  bombBtn.classList.remove("armed");
  frameEl.style.cursor = "";
  hideScreens();

  layout();
  requestAnimationFrame(() => { layout(); });
  refill();
  updateHUD();

  timerEl.hidden = S.mode !== "sprint";
  if (S.mode === "sprint") updateTimerUI();
  if (S.mode === "sprint") startTick(); else stopTick();

  if (S.mode === "endless" && !resume) {
    seedBottomRows(2);
    redrawBoard(false);
    setTimeout(function () { toast("Tra 3 mosse sale la prima riga. Le linee rimandano la salita!", 4000); }, 500);
  }
  updateStatusBar();
  pauseBtn.hidden = false;
  saveRunNow();
}
function pauseGame() {
  if (!S.running || S.over || S.paused) return;
  if (drag) onCancel();
  saveRunNow();
  S.paused = true;
  statusEl.hidden = true;
  $("#pauseStats").innerHTML =
    '<div class="stat-box"><div class="v">' + S.score.toLocaleString("it-IT") + '</div><div class="k">Punti</div></div>' +
    '<div class="stat-box"><div class="v">' + S.lines + '</div><div class="k">Linee</div></div>' +
    '<div class="stat-box"><div class="v">×' + S.bestCombo + '</div><div class="k">Combo max</div></div>';
  showScreen("pauseScreen");
}
function resumeGame() {
  S.paused = false;
  hideScreens();
  updateStatusBar();
  layout();
}
function quitToHome() {
  saveRunNow(); // la partita lasciata a metà resta riprendibile dalla home
  S.running = false; S.paused = false; S.over = false;
  hideNoMoves();
  stopTick();
  if (drag) onCancel();
  timerEl.hidden = true;
  statusEl.hidden = true;
  pauseBtn.hidden = true;
  resetGrid();
  clearFx();
  showDemoBoard();
  renderHome();
  renderStyles();
  showScreen("homeScreen");
}
/* ---- nessuna mossa: power-up o game over ---- */
const noMovesScreen = $("#noMovesScreen");
const blockedChip = $("#blockedChip");
let noMovesShown = false;
function rescueOptions() {
  const opts = [];
  if (S.bombs > 0) opts.push({ id: "bomb", label: "Usa una bomba (" + S.bombs + ")" });
  if (S.shuffleLeft > 0) opts.push({ id: "shuffle", label: "Mescola pezzi (" + S.shuffleLeft + ")" });
  if (S.rotations > 0 && anyRotatedFits()) opts.push({ id: "rotate", label: "Ruota un pezzo (" + S.rotations + ")" });
  return opts;
}
function hideNoMoves() {
  noMovesShown = false;
  noMovesScreen.classList.remove("show");
  blockedChip.hidden = true;
}
function showNoMoves(opts) {
  const box = $("#noMovesActions");
  box.innerHTML = "";
  opts.forEach(o => {
    const b = document.createElement("button");
    b.className = "ghost-btn wide";
    b.textContent = o.label;
    b.dataset.rescue = o.id;
    b.addEventListener("click", () => { sfxTap(); hideNoMoves(); runRescue(o.id); });
    box.appendChild(b);
  });
  blockedChip.hidden = true;
  noMovesShown = true;
  noMovesScreen.classList.add("show");
}
function runRescue(id) {
  if (id === "bomb") {
    // niente chip qui: coprirebbe le celle da toccare per mirare.
    // Annullando la bomba (toggleBomb) il pannello torna da solo.
    if (!S.bombArmed) toggleBomb();
    toast("Tocca una cella per far esplodere l'area 3×3", 3200);
  } else if (id === "shuffle") {
    shufflePieces();
  } else if (id === "rotate") {
    blockedChip.hidden = false;
    toast("Tocca un pezzo del vassoio per ruotarlo", 3400);
  }
  updateHUD();
}
// riapre le opzioni finché la partita è ancora bloccata
blockedChip.addEventListener("click", () => {
  sfxTap();
  hideNoMoves();
  checkGameOver();
});
$("#noMovesEnd").addEventListener("click", () => {
  sfxTap();
  hideNoMoves();
  gameOver("Nessuna mossa disponibile");
});
function checkGameOver() {
  if (!S.running || S.over || S.paused) return;
  if (S.pieces.every(p => !p)) return;
  if (anyPieceFits()) { hideNoMoves(); return; } // mossa tornata possibile: via pannello e chip
  if (noMovesShown) return; // la scelta è già a schermo: aspetta il giocatore
  const opts = rescueOptions();
  if (!opts.length) { gameOver("Nessuna mossa disponibile"); return; }
  showNoMoves(opts);
}
function gameOver(reason) {
  if (S.over) return;
  hideNoMoves();
  clearRun(); // partita finita: niente da riprendere
  S.over = true;
  S.running = false;
  S.paused = false;
  stopTick();
  if (drag) onCancel();
  toastEl.classList.remove("show");
  statusEl.hidden = true;
  sfxOver();
  if (navigator.vibrate) { try { navigator.vibrate([40, 60, 40]); } catch (e) {} }

  const prevBest = modeBest(S.mode);
  const entry = {
    score: S.score, lines: S.lines, combo: S.bestCombo,
    date: shortDate(), ts: Date.now(),
    goal: !!(S.goal && S.goal.done)
  };
  const rank = lbAdd(S.mode, entry);
  const isRecord = S.score > prevBest && S.score > 0;

  const prevTotal = totalLines();
  const newTotal = prevTotal + S.lines;
  store.set("bb_total_lines", String(newTotal));
  const leveledUp = levelOf(newTotal) > levelOf(prevTotal);
  if (leveledUp) setTimeout(() => toast("Livello " + levelOf(newTotal) + "!", 3200), 900);

  $("#finalScore").textContent = S.score.toLocaleString("it-IT");
  $("#finalLines").textContent = S.lines;
  $("#finalCombo").textContent = "×" + S.bestCombo;
  $("#finalBest").textContent = Math.max(prevBest, S.score).toLocaleString("it-IT");
  $("#finalRank").innerHTML = rank >= 0
    ? '<span class="rk">#' + (rank + 1) + '</span> in classifica ' + MODES[S.mode].name
    : 'Fuori dalla top ' + LB_MAX;
  $("#recMsg").textContent = isRecord ? "NUOVO RECORD!" : (reason || "Nessuna mossa disponibile");
  $("#goalMsg").textContent = S.goal ? (S.goal.done ? "Obiettivo di oggi completato ✓" : "Obiettivo di oggi non raggiunto") : "";
  showScreen("overScreen");
  bestEl.textContent = Math.max(prevBest, S.score).toLocaleString("it-IT");
  if (isRecord) { sfxNewRecord(); confetti(); }
}
function confetti() {
  const fr = frameEl.getBoundingClientRect();
  for (let i = 0; i < 60; i++) {
    setTimeout(() => {
      spawnBurst(fr.width * (0.15 + Math.random() * 0.7), fr.height * (0.1 + Math.random() * 0.6), randInt(COLORS), 4);
    }, i * 22);
  }
}

/* ============================================================
   SCHERMATE
   ============================================================ */
function hideScreens() { $$(".overlay").forEach(o => o.classList.remove("show")); }
function showScreen(id) { $$(".overlay").forEach(o => o.classList.toggle("show", o.id === id)); }
function openScreen(id, from) { if (from) screenReturn = from; showScreen(id); }
function backScreen() { showScreen(screenReturn); }
function applySkin() {
  document.documentElement.dataset.skin = S.skin;
  store.set("bb_skin", S.skin);
}
function applyTheme() {
  document.documentElement.dataset.theme = S.theme;
  store.set("bb_theme", S.theme);
  refreshPalette();
  renderTray(false);
}
function syncSound() {
  const icon = S.sound ? ICONS.soundOn : ICONS.soundOff;
  $("#soundBtn").innerHTML = icon;
  $("#soundBtn").classList.toggle("off", !S.sound);
  const b2 = $("#soundBtn2");
  if (b2) { b2.innerHTML = (S.sound ? ICONS.soundOn : ICONS.soundOff) + "<span>Audio: " + (S.sound ? "ON" : "OFF") + "</span>"; }
}
function renderHome() {
  const list = $("#modeList");
  list.innerHTML = "";
  const info = dailyInfo();
  MODE_ORDER.forEach(m => {
    const cfg = MODES[m];
    const b = document.createElement("button");
    b.className = "mode-card" + (S.mode === m ? " sel" : "");
    b.dataset.mode = m;
    const best = modeBest(m);
    const desc = m === "daily" ? info.goal.text(info.goal.target) : cfg.desc;
    const stn = streakNow();
    const streakTxt = (m === "daily" && stn > 1) ? " · serie " + stn + " 🔥" : "";
    b.innerHTML =
      '<span class="m-ico">' + ICONS[cfg.icon] + '</span>' +
      '<span class="m-name">' + (m === "daily" ? "Sfida di oggi" : cfg.name) + '</span>' +
      '<span class="m-desc">' + desc + '</span>' +
      '<span class="m-best">' + (best > 0 ? "Record " + best.toLocaleString("it-IT") : "Nessun record") + streakTxt + '</span>';
    b.addEventListener("click", () => { S.mode = m; sfxTap(); renderHome(); });
    list.appendChild(b);
  });
  const tl = totalLines();
  const lvl = levelOf(tl);
  const into = tl % 25;
  const ls = $("#levelStrip");
  if (ls) {
    ls.innerHTML =
      '<span class="lvl-badge">' + lvl + '</span>' +
      '<span class="lvl-body">' +
        '<span class="lvl-top"><b>Livello ' + lvl + '</b><span>' + into + '/25 linee</span></span>' +
        '<span class="lvl-track"><span class="lvl-fill" style="width:' + (into / 25 * 100) + '%"></span></span>' +
      '</span>';
  }
  const stnNow = streakNow();
  $("#dailyNote").textContent = S.mode === "daily"
    ? "Sfida del " + info.date + " · " + (stnNow > 0
        ? "serie " + stnNow + (stnNow === 1 ? " giorno" : " giorni") + " · bomba al 3°, Mescola ogni 7"
        : "completa l'obiettivo per iniziare la serie")
    : "";

  // partita lasciata a metà: RIPRENDI in cima alla home
  const run = loadRun();
  if (!run && !S.running) clearRun(); // salvataggi di sfide di altri giorni o corrotti: via
  const rb = $("#resumeRunBtn");
  if (rb) {
    rb.hidden = !run;
    if (run) {
      const shortName = { classic: "CLASSICA", sprint: "SPRINT", endless: "INFERNO", daily: "SFIDA" };
      rb.textContent = "RIPRENDI · " + (shortName[run.mode] || "") + " · " +
        (run.score || 0).toLocaleString("it-IT") + " PT";
    }
  }
}
const SKINS = [
  { id: "neon", name: "Neon" }, { id: "gel", name: "Gel" }, { id: "gem", name: "Gemme" },
  { id: "pixel", name: "Pixel" }, { id: "metal", name: "Metallo" }, { id: "doodle", name: "Doodle" }
];
const THEMES = [
  { id: "neon", name: "Neon" }, { id: "candy", name: "Candy" }, { id: "sunset", name: "Sunset" }
];
const THEME_PREVIEW = {
  neon: ["#45e0ff", "#a77bff", "#ff5ea8"],
  candy: ["#ff7bac", "#c98bff", "#ffe066"],
  sunset: ["#ff8a4c", "#b06bff", "#7ce8ff"]
};
function renderStyles() {
  const sl = $("#skinList");
  sl.innerHTML = "";
  SKINS.forEach(sk => {
    const b = document.createElement("button");
    b.className = "skin-opt" + (S.skin === sk.id ? " on" : "");
    b.innerHTML =
      '<span class="thumb" data-skin="' + sk.id + '">' +
        '<i class="block" style="--bc:var(--c0)"></i><i class="block" style="--bc:var(--c2)"></i>' +
        '<i class="block" style="--bc:var(--c1)"></i><i class="block" style="--bc:var(--c4)"></i>' +
      '</span><span class="nm">' + sk.name + '</span>';
    b.addEventListener("click", () => { S.skin = sk.id; applySkin(); renderStyles(); sfxTap(); });
    sl.appendChild(b);
  });
  const tl = $("#themeList");
  tl.innerHTML = "";
  THEMES.forEach(t => {
    const tp = THEME_PREVIEW[t.id] || THEME_PREVIEW.neon;
    const b = document.createElement("button");
    b.className = "theme-opt" + (S.theme === t.id ? " on" : "");
    b.innerHTML =
      '<span class="swatch" style="background:linear-gradient(135deg,' + tp[0] + ',' + tp[1] + ' 50%,' + tp[2] + ')"></span>' +
      '<span class="nm">' + t.name + '</span>';
    b.addEventListener("click", () => { S.theme = t.id; applyTheme(); renderStyles(); sfxTap(); });
    tl.appendChild(b);
  });
  syncSound();
}
function showDemoBoard() {
  const demo = [0, 2, 3, 1, 4, 5, 2, 0];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (Math.random() < 0.26) {
        S.grid[r][c] = demo[(r + c) % demo.length];
        const b = makeBlock(S.grid[r][c]);
        b.style.opacity = "0.55";
        cellAt(r, c).appendChild(b);
      }
    }
  }
}

/* ============================================================
   EVENTI
   ============================================================ */
slotEls.forEach((slot, i) => slot.addEventListener("pointerdown", e => onDown(e, i)));
frameEl.addEventListener("pointerdown", e => { if (S.bombArmed) { e.preventDefault(); handleBoardClick(e); } });
rotBtn.addEventListener("click", () => {
  if (!S.running || S.over || S.paused) return;
  if (S.rotations <= 0) { toast("Nessuna rotazione disponibile"); sfxInvalid(); return; }
  toast("Tocca un pezzo nel vassoio per ruotarlo", 2000);
  slotEls.forEach(s => triggerHint(s));
});
bombBtn.addEventListener("click", toggleBomb);
undoBtn.addEventListener("click", () => { sfxTap(); undoMove(); });
shuffleBtn.addEventListener("click", () => { sfxTap(); shufflePieces(); });
pauseBtn.addEventListener("click", pauseGame);
$("#soundBtn").addEventListener("click", () => {
  S.sound = !S.sound;
  store.set("bb_sound", S.sound ? "1" : "0");
  syncSound();
  if (S.sound) { audio(); tone(880, 0.1, "sine", 0.1); }
});
$("#soundBtn2").addEventListener("click", () => {
  S.sound = !S.sound;
  store.set("bb_sound", S.sound ? "1" : "0");
  syncSound();
  if (S.sound) { audio(); tone(880, 0.1, "sine", 0.1); }
});
$("#playBtn").addEventListener("click", () => {
  audio();
  tone(660, 0.1, "sine", 0.1, 0, 990);
  startGame(S.mode);
});
$("#resumeRunBtn").addEventListener("click", () => { audio(); sfxTap(); resumeRun(); });
$("#lbBtn").addEventListener("click", () => { sfxTap(); renderLeaderboard(lbMode); openScreen("lbScreen", "homeScreen"); });
$("#styleBtn").addEventListener("click", () => { sfxTap(); renderStyles(); openScreen("styleScreen", "homeScreen"); });
$("#lbBack").addEventListener("click", () => { sfxTap(); backScreen(); });
$("#styleBack").addEventListener("click", () => { sfxTap(); backScreen(); });
$("#resumeBtn").addEventListener("click", () => { sfxTap(); resumeGame(); });
$("#pRestart").addEventListener("click", () => { sfxTap(); startGame(S.mode); });
$("#pLb").addEventListener("click", () => { sfxTap(); renderLeaderboard(S.mode); openScreen("lbScreen", "pauseScreen"); });
$("#pStyle").addEventListener("click", () => { sfxTap(); renderStyles(); openScreen("styleScreen", "pauseScreen"); });
$("#pHome").addEventListener("click", () => { sfxTap(); quitToHome(); });
$("#againBtn").addEventListener("click", () => { sfxTap(); startGame(S.mode); });
$("#overLb").addEventListener("click", () => { sfxTap(); renderLeaderboard(S.mode); openScreen("lbScreen", "overScreen"); });
$("#overHome").addEventListener("click", () => { sfxTap(); quitToHome(); });
$$("#lbTabs .tab").forEach(t => t.addEventListener("click", () => { sfxTap(); renderLeaderboard(t.dataset.lb); }));

// chiudere o cambiare app: la partita in corso va salvata subito
document.addEventListener("visibilitychange", () => { if (document.hidden) saveRunNow(); });
window.addEventListener("pagehide", saveRunNow);

window.addEventListener("resize", queueLayout);
window.addEventListener("orientationchange", () => setTimeout(layout, 220));
if (window.visualViewport) window.visualViewport.addEventListener("resize", queueLayout);
document.addEventListener("contextmenu", e => { if (e.target.closest("#tray, #boardFrame")) e.preventDefault(); });
document.addEventListener("gesturestart", e => e.preventDefault());

/* ============================================================
   INSTALLAZIONE (PWA)
   ============================================================ */
const installScreen = $("#installScreen");
const installNowBtn = $("#installNow");
const installLaterBtn = $("#installLater");
const installAppBtn = $("#installAppBtn");
const homeEl = $("#homeScreen");
const INSTALL_SNOOZE_MS = 3 * 86400000; // dopo un "NON ORA" niente domande per 3 giorni
let deferredInstall = null;

const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function isAppInstalled() {
  return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true;
}
function installSnoozed() {
  // su iOS il pannello è l'unica guida possibile: niente pausa di 3 giorni,
  // altrimenti chi ha toccato "NON ORA" una volta non lo rivede più
  if (isIOS) return false;
  const t = parseInt(store.get("bb_install_snooze", "0"), 10) || 0;
  return Date.now() - t < INSTALL_SNOOZE_MS;
}
function dismissInstall() {
  if (!isIOS) store.set("bb_install_snooze", String(Date.now()));
  installScreen.classList.remove("show");
}
// apre il pannello; force = true lo mostra anche dalle impostazioni, fuori dalla home
function openInstallPanel(force) {
  if (isAppInstalled()) return;
  if (!force) {
    if (installSnoozed()) return;
    if (S.running || drag) return;
    if (!homeEl.classList.contains("show")) return; // mai sopra classifiche, tutorial o pausa
  }
  installScreen.classList.add("show");
}
function showInstallPrompt() {
  if (!deferredInstall && !isIOS) return; // il browser non offre il prompt nativo
  openInstallPanel(false);
}

// apre il dialogo nativo (o dice se l'utente l'ha annullato)
async function runInstallPrompt() {
  const ev = deferredInstall;
  if (!ev) return false;
  deferredInstall = null;
  try {
    await ev.prompt();
    const choice = await ev.userChoice;
    return !!(choice && choice.outcome === "accepted");
  } catch (err) {
    return false;
  }
}
function installHint() {
  if (!window.isSecureContext) toast("L'installazione richiede HTTPS: apri il sito con https://", 4600);
  else if (isIOS) toast("Condividi → \"Aggiungi a Home\" per installare l'app", 4200);
  else toast("Menu del browser (⋮) → \"Installa app\" per avere l'app vera", 4400);
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstall = e;
  setTimeout(showInstallPrompt, 900);
});
window.addEventListener("appinstalled", () => {
  deferredInstall = null;
  dismissInstall();
  installAppBtn.hidden = true;
  toast("App installata. Buon divertimento!", 2600);
});

installNowBtn.addEventListener("click", async () => {
  sfxTap();
  installScreen.classList.remove("show");
  if (!deferredInstall) { dismissInstall(); return; } // su iOS il pannello è solo un promemoria
  if (!(await runInstallPrompt())) dismissInstall();
});
installLaterBtn.addEventListener("click", () => { sfxTap(); dismissInstall(); });

// impostazioni: chi ha scelto "NON ORA" può installare quando vuole
installAppBtn.hidden = isAppInstalled();
installAppBtn.addEventListener("click", async () => {
  sfxTap();
  if (isAppInstalled()) return;
  if (isIOS) { openInstallPanel(true); return; } // su iOS mostra i passaggi, sempre
  if (!deferredInstall) { installHint(); return; }
  if (!(await runInstallPrompt())) toast("Installazione annullata", 2200);
});

// iOS: Safari non ha il prompt di installazione, l'unica via è Condividi → Aggiungi a Home
if (isIOS && !isAppInstalled()) {
  const text = $("#installText");
  text.classList.add("steps");
  text.innerHTML =
    "<b>Su iPhone e iPad si installa da Safari:</b><br>" +
    "1. tocca <b>Condividi</b> (il quadrato con la freccia in su)<br>" +
    "2. scegli <b>Aggiungi alla schermata Home</b><br>" +
    "3. conferma <b>Aggiungi</b>";
  installNowBtn.textContent = "HO CAPITO";
  setTimeout(showInstallPrompt, 1200);
}

/* ============================================================
   INIT
   ============================================================ */
function init() {
  document.documentElement.dataset.theme = S.theme;
  document.documentElement.dataset.skin = S.skin;
  refreshPalette();
  syncSound();
  buildBoard();
  resetGrid();
  layout();
  showDemoBoard();
  renderTray(false);
  renderHome();
  renderStyles();
  updateHUD();
  pauseBtn.hidden = true;
  statusEl.hidden = true;
  timerEl.hidden = true;
  showScreen("homeScreen");
}
init();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {});
}

