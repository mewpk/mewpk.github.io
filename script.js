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

// ===== The line: phone, the three steps, the work calendar, the e-mail address =====
const main = document.querySelector('main');
const wire = document.querySelector('.wire');
const wirePaths = wire.querySelectorAll('path');
const wireLit = wire.querySelectorAll('.wire-on, .wire-glow');
const wireHead = wire.querySelector('.wire-head');
const wireStops = wire.querySelector('.wire-stops');
const SAMPLE = 10; // px between the points that map page height to line length

let heights = [];   // page height of the line at every SAMPLE px of its length
let stops = [];     // { length, circle }
let total = 0;
let lit = 0;
let frame = 0;

// Straight runs with rounded corners
function roundedPath(points, radius) {
  const towards = (from, to, distance) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const t = Math.min(distance / length, 0.5);
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
  };
  const corners = points.slice(1, -1).map((point, i) =>
    `L${towards(point, points[i], radius)} Q${point} ${towards(point, points[i + 2], radius)}`);
  return `M${points[0]} ${corners.join(' ')} L${points[points.length - 1]}`;
}

function layOutWire() {
  const origin = main.getBoundingClientRect();
  const box = selector => {
    const r = document.querySelector(selector).getBoundingClientRect();
    return { left: r.left - origin.left, right: r.right - origin.left, top: r.top - origin.top, bottom: r.bottom - origin.top, width: r.width, height: r.height };
  };
  const narrow = window.innerWidth <= 860;
  const gap = narrow ? 16 : 30; // how far the line keeps from the text

  const person = box('.person');
  const phone = [person.left + person.width * 0.05, person.top + person.height * 0.425];
  const points = [phone, [Math.max(phone[0] - gap, 10), phone[1]]];
  const marks = [];

  document.querySelectorAll('.step').forEach(step => {
    const top = box(`#${step.id}`).top;
    const title = box(`#${step.id} h3`);
    const x = title.left - gap;
    points.push([points[points.length - 1][0], top], [x, top]);
    marks.push([x, title.top + title.height / 2]);
  });

  const calendar = box('.job');
  const mail = box('.mail');
  const edge = calendar.right + gap;
  points.push([points[points.length - 1][0], calendar.top], [edge, calendar.top], [edge, mail.bottom], [mail.left, mail.bottom]);

  wirePaths.forEach(path => path.setAttribute('d', roundedPath(points, narrow ? 10 : 30)));
  total = wirePaths[0].getTotalLength();
  heights = Array.from({ length: Math.ceil(total / SAMPLE) }, (_, i) => wirePaths[0].getPointAtLength(i * SAMPLE).y);
  wireLit.forEach(path => { path.style.strokeDasharray = total; });

  wireStops.replaceChildren(...marks.map(([x, y]) => {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', x);
    circle.setAttribute('cy', y);
    circle.setAttribute('r', narrow ? 6 : 9);
    return circle;
  }));
  stops = marks.map(([, y], i) => ({ length: heights.findIndex(h => h >= y) * SAMPLE, circle: wireStops.children[i] }));
  scheduleWire();
}

// How much of the line is above the reading line, which reaches the page's end with the reader
function litTarget() {
  const room = document.documentElement.scrollHeight - window.innerHeight;
  const progress = room > 0 ? window.scrollY / room : 1;
  if (reducedMotion || progress > 0.995) return total;
  const reading = window.scrollY + window.innerHeight * (0.6 + 0.3 * progress) - main.offsetTop;
  const next = heights.findIndex(h => h > reading);
  return next < 0 ? total : next * SAMPLE;
}

function drawWire() {
  frame = 0;
  const target = litTarget();
  lit += (target - lit) * (reducedMotion ? 1 : 0.1);
  if (Math.abs(target - lit) < 0.5) lit = target;

  wireLit.forEach(path => { path.style.strokeDashoffset = total - lit; });
  const head = wirePaths[0].getPointAtLength(lit);
  wireHead.setAttribute('cx', head.x);
  wireHead.setAttribute('cy', head.y);
  stops.forEach(stop => stop.circle.classList.toggle('on', lit >= stop.length));
  if (lit !== target) scheduleWire();
}

function scheduleWire() {
  if (!frame) frame = requestAnimationFrame(drawWire);
}

new ResizeObserver(layOutWire).observe(main);
window.addEventListener('scroll', scheduleWire, { passive: true });

// ===== Theme Toggle =====
const themeToggle = document.querySelector('.theme-toggle');

function setTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', String(theme === 'light'));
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
