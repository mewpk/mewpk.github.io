const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

// ===== Typing Effect =====
const typingTexts = [
  "DevOps Engineer",
  "Full-Stack Developer",
  "Cloud Architect",
  "Platform Engineer",
  "Problem Solver"
];

// The page ships with the first text in place, so start by deleting it
const typingElement = document.querySelector('.typing-text');
let textIndex = 0;
let charIndex = typingTexts[0].length;
let isDeleting = true;

function typeText() {
  const currentText = typingTexts[textIndex];
  charIndex += isDeleting ? -1 : 1;
  typingElement.textContent = currentText.substring(0, charIndex);

  let typeSpeed = isDeleting ? 50 : 100;

  if (!isDeleting && charIndex === currentText.length) {
    typeSpeed = 2000; // Pause at end
    isDeleting = true;
  } else if (isDeleting && charIndex === 0) {
    isDeleting = false;
    textIndex = (textIndex + 1) % typingTexts.length;
    typeSpeed = 500; // Pause before next word
  }

  setTimeout(typeText, typeSpeed);
}

if (!reducedMotion) {
  setTimeout(typeText, 2000);
}

// ===== Mobile Navigation Toggle =====
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

function setNavOpen(open) {
  navLinks.classList.toggle('active', open);
  navToggle.classList.toggle('active', open);
  navToggle.setAttribute('aria-expanded', String(open));
}

navToggle.addEventListener('click', () => setNavOpen(!navLinks.classList.contains('active')));
navLinks.addEventListener('click', () => setNavOpen(false));

// ===== Back to Top Button and Active Navigation Link =====
const backToTop = document.querySelector('.back-to-top');
const sections = document.querySelectorAll('section[id]');

function onScroll() {
  backToTop.classList.toggle('visible', window.scrollY > 500);

  sections.forEach(section => {
    const navLink = document.querySelector(`.nav-links a[href="#${section.id}"]`);
    if (!navLink) return;
    const top = section.offsetTop - 110;
    navLink.classList.toggle('active', window.scrollY >= top && window.scrollY < top + section.offsetHeight);
  });
}

window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ===== Scroll Reveal =====
const revealObserver = new IntersectionObserver(entries => {
  entries.filter(entry => entry.isIntersecting).forEach(entry => {
    entry.target.classList.add('shown');
    revealObserver.unobserve(entry.target);
  });
}, { rootMargin: '0px 0px -8% 0px' });

document.querySelectorAll('.section-header, .section .eq-card').forEach(element => {
  element.classList.add('reveal');
  revealObserver.observe(element);
});
