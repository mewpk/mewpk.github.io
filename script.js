const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ===== Navigation =====
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

function setNavOpen(open) {
  navLinks.classList.toggle('active', open);
  navToggle.classList.toggle('active', open);
  navToggle.setAttribute('aria-expanded', String(open));
}

navToggle.addEventListener('click', () => setNavOpen(!navLinks.classList.contains('active')));
navLinks.addEventListener('click', () => setNavOpen(false));

// ===== Work calendar: the last month on the axis is this one =====
const today = new Date();
root.style.setProperty('--now', (today.getFullYear() - 2022) * 12 + today.getMonth() - 11 + 1);

// ===== Cube: 27 blocks in 3 layers, drawn from above =====
const canvas = document.querySelector('.cube');
const ctx = canvas.getContext('2d');
const PITCH = Math.PI / 6;
const BLOCK = 0.47; // half the side of one block, in grid units
const SIDES = [0, 1, 2, 3].map(i => i * Math.PI / 2);

let palette;
let activeLayer = -1; // -1: the cube is whole
let spread = 0;
let yaw = Math.PI / 4;
let lean = 0;
let pointerLean = 0;
let visible = true;
let frame = 0;
const layers = [0, 1, 2].map(() => ({ heat: 0, turn: 0, turnTo: 0 }));

function readPalette() {
  const style = getComputedStyle(root);
  const rgb = name => style.getPropertyValue(name).trim().slice(1).match(/../g).map(h => parseInt(h, 16));
  palette = {
    cold: { top: rgb('--cube-top'), lit: rgb('--cube-lit'), dim: rgb('--cube-dim') },
    hot: { top: rgb('--hot-top'), lit: rgb('--hot-lit'), dim: rgb('--hot-dim') },
    edge: style.getPropertyValue('--cube-edge')
  };
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function drawFace(points, colour) {
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.fillStyle = `rgb(${colour.map(Math.round).join(' ')})`;
  ctx.fill();
  ctx.stroke();
}

function drawBlock(x, y, z, angle, heat, project) {
  const tone = name => mix(palette.cold[name], palette.hot[name], heat);
  const corner = (i, up) => {
    const a = angle + Math.PI / 4 + i * Math.PI / 2;
    return project(x + Math.cos(a) * BLOCK * Math.SQRT2, y + up * BLOCK, z + Math.sin(a) * BLOCK * Math.SQRT2);
  };

  SIDES.forEach((side, i) => {
    const facing = angle + side + Math.PI / 2;
    if (Math.sin(facing) <= 0.001) return; // turned away from the viewer
    drawFace([corner(i, 1), corner(i + 1, 1), corner(i + 1, -1), corner(i, -1)],
      mix(tone('lit'), tone('dim'), (Math.cos(facing) + 1) / 2));
  });
  drawFace([0, 1, 2, 3].map(i => corner(i, 1)), tone('top'));
}

function draw() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const unit = Math.min(width / 5, height / (6 + spread * 2.4));
  const project = (x, y, z) => [
    width / 2 + x * unit,
    height / 2 + (z * Math.sin(PITCH) - y * Math.cos(PITCH)) * unit
  ];

  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';

  // Seen from above, so lower layers first; inside a layer, far blocks first
  layers.forEach((layer, level) => {
    const angle = yaw + lean + layer.turn;
    const y = (level - 1) * (1 + spread * 0.95);
    const blocks = [];
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        blocks.push({
          x: i * Math.cos(angle) - j * Math.sin(angle),
          z: i * Math.sin(angle) + j * Math.cos(angle),
          // The whole cube keeps one pink corner, as in the ExtraQube art
          heat: Math.max(layer.heat, level === 0 && i === 1 && j === 1 ? 1 - spread : 0)
        });
      }
    }
    blocks.sort((a, b) => a.z - b.z).forEach(b => drawBlock(b.x, y, b.z, angle, b.heat, project));
  });
}

function tick() {
  frame = 0;
  const ease = reducedMotion ? 1 : 0.09;
  spread += ((activeLayer >= 0 ? 1 : 0) - spread) * ease;
  lean += (pointerLean - lean) * ease;
  // Sway around the corner-on view: a full spin would pass through flat, head-on angles
  if (!reducedMotion) yaw = Math.PI / 4 + Math.sin(performance.now() / 2600) * 0.16;
  layers.forEach((layer, level) => {
    layer.heat += ((level === activeLayer ? 1 : 0) - layer.heat) * ease;
    layer.turn += (layer.turnTo - layer.turn) * ease;
  });
  draw();
  if (!reducedMotion) schedule();
}

function schedule() {
  if (visible && !frame) frame = requestAnimationFrame(tick);
}

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * ratio;
  canvas.height = canvas.clientHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  draw();
}

function turnLayer(level) {
  layers[level].turnTo += Math.PI / 2;
  schedule();
}

// Back in the hero: finish every turn, so the pink corner faces the reader again
function solve() {
  const full = Math.PI * 2;
  layers.forEach(layer => { layer.turnTo = Math.ceil(layer.turnTo / full - 0.01) * full; });
  schedule();
}

readPalette();
new ResizeObserver(resize).observe(canvas);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(canvas);

// Whatever text crosses the reading line picks the layer
const reading = new IntersectionObserver(entries => {
  entries.filter(entry => entry.isIntersecting).forEach(entry => {
    activeLayer = Number(entry.target.dataset.layer);
    if (activeLayer >= 0) turnLayer(activeLayer);
    else solve();
  });
}, { rootMargin: '-60% 0px -39% 0px' });
document.querySelectorAll('[data-layer]').forEach(step => reading.observe(step));

// Play: the cube leans to the pointer, and a click turns the layer under it
window.addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse') pointerLean = (event.clientX / window.innerWidth - 0.5) * 0.5;
}, { passive: true });
canvas.addEventListener('click', event => {
  const fromTop = event.offsetY / canvas.clientHeight;
  turnLayer(fromTop < 0.42 ? 2 : fromTop < 0.58 ? 1 : 0);
});

// ===== Theme Toggle =====
const themeToggle = document.querySelector('.theme-toggle');

function setTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', String(theme === 'light'));
  readPalette();
  draw();
}

setTheme(root.dataset.theme);

themeToggle.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(theme);
  try {
    localStorage.setItem('theme', theme);
  } catch (e) {
    // Storage blocked: the choice lasts for this page view only
  }
});
