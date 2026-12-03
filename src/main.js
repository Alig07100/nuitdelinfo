import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createPortal } from './portal.js';

gsap.registerPlugin(ScrollTrigger);

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d12);
scene.fog = new THREE.FogExp2(0x1a1d24, 0.08);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.6, 14);

scene.add(new THREE.HemisphereLight(0x9fb3c8, 0x1a140f, 0.6));
const glow = new THREE.PointLight(0x8fd3ff, 30, 12);
glow.position.set(0, 2.2, -0.5);
scene.add(glow);

// Sol
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(40, 64),
  new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// Portail en pierre
const portal = createPortal();
scene.add(portal);

// Particules en suspension
const count = 1500;
const positions = new Float32Array(count * 3);
for (let i = 0; i < count; i++) {
  positions[i * 3] = (Math.random() - 0.5) * 30;
  positions[i * 3 + 1] = Math.random() * 8;
  positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
}
const particlesGeo = new THREE.BufferGeometry();
particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const particles = new THREE.Points(
  particlesGeo,
  new THREE.PointsMaterial({ color: 0xcfd8e3, size: 0.03, transparent: true, opacity: 0.7, depthWrite: false })
);
scene.add(particles);

// Scroll : la caméra avance et traverse le portail
gsap.to(camera.position, {
  z: -6,
  ease: 'none',
  scrollTrigger: { trigger: '#scroll', start: 'top top', end: 'bottom bottom', scrub: 1 },
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  particles.rotation.y = t * 0.01;
  particles.position.y = Math.sin(t * 0.3) * 0.1;
  glow.intensity = 25 + Math.sin(t * 2) * 5;
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
