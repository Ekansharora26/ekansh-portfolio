import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
const FORMSPREE_ENDPOINT = import.meta.env.VITE_FORMSPREE_FORM_ID
  ? `https://formspree.io/f/${import.meta.env.VITE_FORMSPREE_FORM_ID}`
  : '';

const isMobileViewport = () => window.matchMedia('(max-width: 768px)').matches;
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const useLiteScene = () => isMobileViewport() || prefersReducedMotion();

let isSceneActive = true;
let sceneMotionEnabled = !prefersReducedMotion();

function refreshLucideIcons() {
  if (typeof lucide !== 'undefined' && lucide.createIcons) {
    lucide.createIcons();
  }
}

// --- System Initialization & Loading State ---
document.addEventListener('DOMContentLoaded', () => {
  refreshLucideIcons();
  initMobileNav();
  // Simulate loading bar progress
  const loaderBar = document.getElementById('loader-bar');
  const loadingScreen = document.getElementById('loading-screen');
  const loaderStatus = document.querySelector('.loader-status');
  
  let progress = 0;
  const loadInterval = setInterval(() => {
    progress += Math.floor(Math.random() * 15) + 5;
    if (progress >= 100) {
      progress = 100;
      clearInterval(loadInterval);
      
      loaderBar.style.width = '100%';
      loaderStatus.textContent = 'System Loaded. Entering space...';
      
      setTimeout(() => {
        loadingScreen.classList.add('loaded');
        // Trigger scroll spy on load
        handleScroll();
      }, 500);
    } else {
      loaderBar.style.width = `${progress}%`;
      loaderStatus.textContent = `Booting Modules... ${progress}%`;
    }
  }, 100);
});

// --- Dark Mode Only ---
// Light mode has been removed — portfolio runs in dark mode exclusively.
// Clear any stale light theme preference from localStorage.
localStorage.removeItem('theme');


// --- Three.js WebGL Setup ---
const canvas = document.querySelector('#bg-canvas');
const scene = new THREE.Scene();

// Camera Setup
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 30);

// Renderer Setup
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias: true,
  alpha: true // lets the CSS grid show behind
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

// --- Post-Processing Setup (Neon Bloom) ---
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const liteScene = useLiteScene();
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  liteScene ? 0.65 : 1.25,
  liteScene ? 0.35 : 0.45,
  liteScene ? 0.25 : 0.15
);
composer.addPass(bloomPass);

// --- Create 3D Procedural Assets ---

// 1. Starfield Particles
const starsGeometry = new THREE.BufferGeometry();
const starsCount = liteScene ? 2200 : 6000;
const starPositions = new Float32Array(starsCount * 3);

for (let i = 0; i < starsCount * 3; i += 3) {
  // Distribute stars randomly in space within a sphere
  const radius = 100 + Math.random() * 250;
  const u = Math.random();
  const v = Math.random();
  const theta = u * 2.0 * Math.PI;
  const phi = Math.acos(2.0 * v - 1.0);
  
  starPositions[i] = radius * Math.sin(phi) * Math.cos(theta);
  starPositions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
  starPositions[i + 2] = radius * Math.cos(phi);
}

starsGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));

// Dark mode fixed colors
const STAR_COLOR    = 0xffffff;
const PRIMARY_COLOR = 0x00f0ff; // Electric Cyan
const SECONDARY_COLOR = 0xff007f; // Hot Pink

const starMaterial = new THREE.PointsMaterial({
  color: STAR_COLOR,
  size: 0.45,
  transparent: true,
  opacity: 0.8,
  sizeAttenuation: true
});

const starfield = new THREE.Points(starsGeometry, starMaterial);
scene.add(starfield);

// 2. Central Cyber-Globe
const globeGeometry = new THREE.SphereGeometry(8, 24, 24);
const globeMaterial = new THREE.MeshBasicMaterial({
  color: PRIMARY_COLOR,
  wireframe: true,
  transparent: true,
  opacity: 0.22
});
const cyberGlobe = new THREE.Mesh(globeGeometry, globeMaterial);
scene.add(cyberGlobe);

// 3. Orbital Rings removed

// 4. Floating Constellation Nodes
const nodesCount = liteScene ? 6 : 15;
const nodesArray = [];
const nodeGeometries = [
  new THREE.IcosahedronGeometry(0.8, 0),
  new THREE.OctahedronGeometry(0.6, 0),
  new THREE.TorusGeometry(0.7, 0.15, 6, 12)
];

const nodeMaterial = new THREE.MeshStandardMaterial({
  color: PRIMARY_COLOR,
  wireframe: true,
  transparent: true,
  opacity: 0.55
});

for (let i = 0; i < nodesCount; i++) {
  const geometry = nodeGeometries[Math.floor(Math.random() * nodeGeometries.length)];
  const mesh = new THREE.Mesh(geometry, nodeMaterial);
  
  // Position them in a spherical orbit around the globe
  const angle1 = Math.random() * Math.PI * 2;
  const angle2 = Math.random() * Math.PI;
  const distance = 16 + Math.random() * 12;
  
  mesh.position.x = distance * Math.sin(angle2) * Math.cos(angle1);
  mesh.position.y = distance * Math.sin(angle2) * Math.sin(angle1);
  mesh.position.z = distance * Math.cos(angle2);
  
  // Store custom velocities for anim looping
  mesh.userData = {
    rotSpeedX: Math.random() * 0.02,
    rotSpeedY: Math.random() * 0.02,
    orbitSpeed: 0.002 + Math.random() * 0.003,
    orbitAxis: new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize(),
    orbitDistance: distance,
    orbitAngle: Math.random() * Math.PI * 2
  };
  
  scene.add(mesh);
  nodesArray.push(mesh);
}

// --- Lighting Setup ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.25);
scene.add(ambientLight);

// Neo point lights colored to bounce off nodes
const pointLight1 = new THREE.PointLight(PRIMARY_COLOR, 4, 100);
pointLight1.position.set(10, 10, 10);
scene.add(pointLight1);

const pointLight2 = new THREE.PointLight(SECONDARY_COLOR, 4, 100);
pointLight2.position.set(-10, -10, -10);
scene.add(pointLight2);



// --- Scroll Waypoints System ---
// Map camera coordinates to viewport scroll percentages
const keyframes = [
  { scroll: 0.00, x: 0, y: 0, z: 28, rx: 0, ry: 0 },            // Hero
  { scroll: 0.20, x: 5, y: 1, z: 25, rx: 0.02, ry: 0.1 },      // About
  { scroll: 0.40, x: -5, y: -1, z: 25, rx: -0.02, ry: -0.1 },  // Skills
  { scroll: 0.60, x: 0, y: 3, z: 22, rx: -0.1, ry: 0 },        // Certificates
  { scroll: 0.80, x: 3, y: 5, z: 24, rx: -0.2, ry: 0.08 },     // Projects
  { scroll: 1.00, x: 0, y: -2, z: 16, rx: 0.1, ry: 0 }         // Contact
];

let scrollPercent = 0;
let targetCamera = { x: 0, y: 0, z: 28, rx: 0, ry: 0 };
let currentCamera = { x: 0, y: 0, z: 28, rx: 0, ry: 0 };

// Setup Parallax Elements tracking array
let parallaxItems = [];

function initializeParallaxItems() {
  parallaxItems = Array.from(document.querySelectorAll('.parallax-element')).map(el => {
    return {
      element: el,
      speed: parseFloat(el.getAttribute('data-speed')) || 0.08,
      currentY: 0,
      targetY: 0
    };
  });
}

function handleScroll() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  
  // Toggle scrolled class on navbar
  const header = document.querySelector('.glass-header');
  if (header) {
    if (scrollTop > 20) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }
  
  if (docHeight <= 0) return;
  
  scrollPercent = Math.min(Math.max(scrollTop / docHeight, 0), 1);
  
  // Find keyframes to interpolate between
  let startFrame = keyframes[0];
  let endFrame = keyframes[keyframes.length - 1];
  
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (scrollPercent >= keyframes[i].scroll && scrollPercent <= keyframes[i + 1].scroll) {
      startFrame = keyframes[i];
      endFrame = keyframes[i + 1];
      break;
    }
  }
  
  // Calculate relative interpolation factor
  const frameRange = endFrame.scroll - startFrame.scroll;
  const t = frameRange === 0 ? 0 : (scrollPercent - startFrame.scroll) / frameRange;
  
  // Linear interpolation formula
  const lerp = (start, end, amt) => (1 - amt) * start + amt * end;
  
  // Calculate target camera properties
  targetCamera.x = lerp(startFrame.x, endFrame.x, t);
  targetCamera.y = lerp(startFrame.y, endFrame.y, t);
  targetCamera.z = lerp(startFrame.z, endFrame.z, t);
  targetCamera.rx = lerp(startFrame.rx, endFrame.rx, t);
  targetCamera.ry = lerp(startFrame.ry, endFrame.ry, t);
  
  // Active nav highlighting on scroll (Scroll Spy)
  const sections = document.querySelectorAll('.section-container');
  const navLinks = document.querySelectorAll('.nav-link');
  
  let currentSectionId = 'hero';
  sections.forEach(section => {
    const sectionTop = section.offsetTop;
    if (scrollTop >= sectionTop - window.innerHeight / 3) {
      currentSectionId = section.getAttribute('id');
      section.classList.add('visible');
    }
  });
  
  navLinks.forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('href') === `#${currentSectionId}`) {
      link.classList.add('active');
    }
  });

  // Calculate Parallax Targets
  const viewportHeight = window.innerHeight;
  const viewportCenter = viewportHeight / 2;
  
  parallaxItems.forEach(item => {
    // Disable parallax drift on mobile to prevent layout misalignment
    if (isMobileViewport()) {
      item.targetY = 0;
      return;
    }
    const rect = item.element.getBoundingClientRect();
    // Element center relative to viewport, adjusted to remove current translate
    const elementCenter = rect.top + rect.height / 2 - item.currentY;
    const distanceFromCenter = viewportCenter - elementCenter;
    item.targetY = distanceFromCenter * item.speed;
  });
}

// Register Listeners
window.addEventListener('scroll', handleScroll);
window.addEventListener('load', () => {
  initializeParallaxItems();
  handleScroll();
});


// --- Mouse Parallax Interaction ---
let mouseX = 0;
let mouseY = 0;

window.addEventListener('mousemove', (e) => {
  // Normalize coordinates (-1 to 1)
  mouseX = (e.clientX / window.innerWidth) * 2 - 1;
  mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
});


// --- Main Render Frame Loop ---
const clock = new THREE.Clock();

function animate() {
  if (!isSceneActive) return;
  requestAnimationFrame(animate);

  const elapsedTime = clock.getElapsedTime();

  if (sceneMotionEnabled) {
    cyberGlobe.rotation.y = elapsedTime * 0.12;
    cyberGlobe.rotation.x = elapsedTime * 0.05;

    starfield.rotation.y = elapsedTime * 0.008;

    nodesArray.forEach(node => {
      node.rotation.x += node.userData.rotSpeedX;
      node.rotation.y += node.userData.rotSpeedY;

      node.userData.orbitAngle += node.userData.orbitSpeed;
      const angle = node.userData.orbitAngle;
      const distance = node.userData.orbitDistance;

      const point = new THREE.Vector3(
        distance * Math.cos(angle),
        distance * Math.sin(angle),
        0
      );
      point.applyAxisAngle(node.userData.orbitAxis, angle);

      node.position.copy(point);
    });
  }
  
  // Easing Camera Transition (Lerp current coordinates to target coordinates)
  const easeFactor = 0.06; // Inertia damping
  currentCamera.x = currentCamera.x + (targetCamera.x - currentCamera.x) * easeFactor;
  currentCamera.y = currentCamera.y + (targetCamera.y - currentCamera.y) * easeFactor;
  currentCamera.z = currentCamera.z + (targetCamera.z - currentCamera.z) * easeFactor;
  currentCamera.rx = currentCamera.rx + (targetCamera.rx - currentCamera.rx) * easeFactor;
  currentCamera.ry = currentCamera.ry + (targetCamera.ry - currentCamera.ry) * easeFactor;
  
  // Apply scroll coordinates + mouse parallax offset
  camera.position.x = currentCamera.x + mouseX * 2.5;
  camera.position.y = currentCamera.y + mouseY * 2.5;
  camera.position.z = currentCamera.z;
  
  camera.rotation.x = currentCamera.rx - mouseY * 0.05;
  camera.rotation.y = currentCamera.ry + mouseX * 0.05;
  
  // Smooth Parallax Interpolation
  parallaxItems.forEach(item => {
    item.currentY = item.currentY + (item.targetY - item.currentY) * 0.08; // Lerp easing
    item.element.style.setProperty('--scroll-translate-y', `${item.currentY}px`);
  });

  // Render via Post-Processing Composer instead of default renderer
  composer.render();
}

animate();

document.addEventListener('visibilitychange', () => {
  isSceneActive = document.visibilityState === 'visible';
  if (isSceneActive) animate();
});

const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
const updateMotionPreference = () => {
  sceneMotionEnabled = !motionMedia.matches;
};
motionMedia.addEventListener('change', updateMotionPreference);
updateMotionPreference();

// --- Responsive Viewport resizing ---
// Cache width to avoid costly WebGL redraws on mobile address-bar height changes
let _cachedViewportWidth = window.innerWidth;
window.addEventListener('resize', () => {
  const newWidth = window.innerWidth;
  // On mobile, skip full resize if only the height changed (address bar toggling)
  if (isMobileViewport() && newWidth === _cachedViewportWidth) {
    return;
  }
  _cachedViewportWidth = newWidth;

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(window.innerWidth, window.innerHeight);

  // Reinitialize parallax coordinates on resize
  initializeParallaxItems();
});


// --- Interactive Typing Animation ---
const words = ["Fullstack Web Apps", "AI & ML Integrations", "Interactive WebGL Solutions", "Scalable Systems"];
let wordIdx = 0;
let charIdx = 0;
let isDeleting = false;
const typingTextSpan = document.getElementById('typing-text');

function typeEffect() {
  const currentWord = words[wordIdx];
  
  if (isDeleting) {
    typingTextSpan.textContent = currentWord.substring(0, charIdx - 1);
    charIdx--;
  } else {
    typingTextSpan.textContent = currentWord.substring(0, charIdx + 1);
    charIdx++;
  }
  
  let typingSpeed = isDeleting ? 40 : 80;
  
  if (!isDeleting && charIdx === currentWord.length) {
    typingSpeed = 2000; // Pause at end of word
    isDeleting = true;
  } else if (isDeleting && charIdx === 0) {
    isDeleting = false;
    wordIdx = (wordIdx + 1) % words.length;
    typingSpeed = 400; // Brief pause before typing next
  }
  
  setTimeout(typeEffect, typingSpeed);
}

// Start Type Effect
setTimeout(typeEffect, 1200);


// --- Interactive CSS 3D Tilting Cards ---
const tiltElements = document.querySelectorAll('.tilt-element');

tiltElements.forEach(card => {
  card.addEventListener('mousemove', (e) => {
    // Skip tilt on touch/mobile — causes janky layout
    if (prefersReducedMotion() || isMobileViewport()) return;
    const cardRect = card.getBoundingClientRect();

    // Normalized position inside the card relative to center (-0.5 to 0.5)
    const x = (e.clientX - cardRect.left) / cardRect.width - 0.5;
    const y = (e.clientY - cardRect.top) / cardRect.height - 0.5;

    // Rotate card in response (tilt multiplier parameters)
    const rotateY = x * 20;
    const rotateX = -y * 20;

    card.style.transform = `rotateY(${rotateY}deg) rotateX(${rotateX}deg) scale3d(1.02, 1.02, 1.02)`;
    card.style.transition = 'transform 0.05s ease-out';
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = 'rotateY(0deg) rotateX(0deg) scale3d(1, 1, 1)';
    card.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
  });
});


// --- Interactive Project Filtering ---
const filterButtons = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');

filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    const category = btn.getAttribute('data-filter');
    
    projectCards.forEach(card => {
      // Find parent wrapper if using parallax
      const targetElement = card.closest('.project-parallax-wrapper') || card;
      if (category === 'all' || card.getAttribute('data-category') === category) {
        targetElement.classList.remove('hide');
        // Trigger scroll update to reveal newly shown projects
        handleScroll();
      } else {
        targetElement.classList.add('hide');
      }
    });
  });
});


// --- Toast notifications ---
const toastContainer = document.getElementById('toast-container');
const toastCard = document.getElementById('toast-card');
const toastIcon = document.getElementById('toast-icon');
const toastTitle = document.getElementById('toast-title');
const toastDesc = document.getElementById('toast-desc');
let toastHideTimer;

function showToast(type, title, description) {
  clearTimeout(toastHideTimer);
  toastCard.classList.toggle('toast-error', type === 'error');
  toastTitle.textContent = title;
  toastDesc.textContent = description;
  toastIcon.setAttribute('data-lucide', type === 'error' ? 'alert-circle' : 'check-circle');
  refreshLucideIcons();
  toastContainer.classList.add('active');
  toastHideTimer = setTimeout(() => {
    toastContainer.classList.remove('active');
  }, 5000);
}

// --- Mobile navigation drawer ---
function initMobileNav() {
  const navToggle = document.getElementById('nav-toggle');
  const navDrawer = document.getElementById('nav-drawer');
  const navBackdrop = document.getElementById('nav-drawer-backdrop');
  // Include both regular links AND the CTA button so all close the drawer
  const drawerLinks = navDrawer.querySelectorAll('.nav-drawer-link, .nav-drawer-cta-btn');

  if (!navToggle || !navDrawer) return;

  const setMenuOpen = (open) => {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    navDrawer.classList.toggle('open', open);
    navDrawer.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('nav-open', open);
  };

  navToggle.addEventListener('click', () => {
    setMenuOpen(navToggle.getAttribute('aria-expanded') !== 'true');
  });

  navBackdrop.addEventListener('click', () => setMenuOpen(false));

  drawerLinks.forEach(link => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenuOpen(false);
  });
}

// --- Contact Form (Formspree) ---
const contactForm = document.getElementById('contact-form');

contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const nameInput = document.getElementById('contact-name');
  const emailInput = document.getElementById('contact-email');
  const messageInput = document.getElementById('contact-message');

  let isValid = true;

  if (!nameInput.value.trim()) {
    nameInput.parentElement.classList.add('invalid');
    isValid = false;
  } else {
    nameInput.parentElement.classList.remove('invalid');
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailInput.value.trim() || !emailRegex.test(emailInput.value.trim())) {
    emailInput.parentElement.classList.add('invalid');
    isValid = false;
  } else {
    emailInput.parentElement.classList.remove('invalid');
  }

  if (!messageInput.value.trim()) {
    messageInput.parentElement.classList.add('invalid');
    isValid = false;
  } else {
    messageInput.parentElement.classList.remove('invalid');
  }

  if (!isValid) return;

  if (!FORMSPREE_ENDPOINT) {
    showToast(
      'error',
      'Contact not configured',
      'Add your Formspree form ID to .env as VITE_FORMSPREE_FORM_ID (see README).'
    );
    return;
  }

  const submitBtn = document.getElementById('btn-submit-contact');
  const originalText = submitBtn.innerHTML;

  submitBtn.disabled = true;
  submitBtn.innerHTML = 'Transmitting... <span class="cursor">|</span>';

  try {
    const response = await fetch(FORMSPREE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        message: messageInput.value.trim(),
        _subject: `Portfolio contact from ${nameInput.value.trim()}`,
      }),
    });

    if (!response.ok) {
      throw new Error('Form submission failed');
    }

    contactForm.reset();
    showToast(
      'success',
      'Transmission Successful',
      'Your message has been sent. I will get back to you soon.'
    );
  } catch {
    showToast(
      'error',
      'Transmission Failed',
      'Something went wrong. Please email aroraekansh839@gmail.com directly.'
    );
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;
    refreshLucideIcons();
  }
});

const formInputs = contactForm.querySelectorAll('input, textarea');
formInputs.forEach(input => {
  input.addEventListener('input', () => {
    if (input.value.trim()) {
      input.parentElement.classList.remove('invalid');
    }
  });
});
