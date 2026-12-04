import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

// Ressources réalistes (textures PBR, ciel HDR) servies depuis public/assets.
const BASE = import.meta.env.BASE_URL || './';
export const assetUrl = (f) => `${BASE}assets/${f}`;
const loader = new THREE.TextureLoader();
const cache = new Map();

export function texture(file, { repeat = [1, 1], srgb = true } = {}) {
  const key = `${file}|${repeat}|${srgb}`;
  if (cache.has(key)) return cache.get(key);
  const t = loader.load(assetUrl(file));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.userData.shared = true; // ne pas libérer au changement de scène
  cache.set(key, t);
  return t;
}

let hdrPromise = null;
// ciel réduit (512 px, 4 fois plus léger) sauf en qualité haute
export function loadSky(renderer, full = false) {
  if (!hdrPromise) {
    hdrPromise = new HDRLoader().loadAsync(assetUrl(full ? 'spruit_sunrise_1k.hdr' : 'spruit_sunrise_512.hdr')).then((hdr) => {
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromEquirectangular(hdr).texture;
      pmrem.dispose();
      hdr.userData.shared = true; env.userData.shared = true;
      return { background: hdr, environment: env };
    }).catch((e) => { console.warn('Ciel HDR indisponible', e); return null; });
  }
  return hdrPromise;
}
