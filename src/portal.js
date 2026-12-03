import * as THREE from 'three';

// Portail simple : deux piliers et une arche. À remplacer par une version plus détaillée.
export function createPortal() {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x6b665e, roughness: 0.95, flatShading: true });

  const pillarGeo = new THREE.BoxGeometry(0.8, 3.2, 0.8);
  const left = new THREE.Mesh(pillarGeo, stone);
  left.position.set(-1.6, 1.6, 0);
  const right = left.clone();
  right.position.x = 1.6;

  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.4, 8, 24, Math.PI), stone);
  arch.position.y = 3.2;

  const veil = new THREE.Mesh(
    new THREE.CircleGeometry(1.2, 48),
    new THREE.MeshBasicMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
  );
  veil.position.y = 2.4;
  veil.scale.y = 1.6;

  group.add(left, right, arch, veil);
  return group;
}
