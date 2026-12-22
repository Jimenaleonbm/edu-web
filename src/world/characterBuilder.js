import * as THREE from 'three';
import { createBakedShadow, createToonMaterial } from './toonMaterials.js';

function createFaceTexture(skinColor = '#fde0c5', hairColor = '#3a241b') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 256, 256);

  // Soft painterly blush
  ctx.fillStyle = 'rgba(244, 126, 122, 0.45)';
  ctx.beginPath();
  ctx.ellipse(68, 152, 24, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(188, 152, 24, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle Ghibli eyebrows
  ctx.strokeStyle = hairColor;
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(68, 92);
  ctx.quadraticCurveTo(88, 84, 106, 92);
  ctx.moveTo(150, 92);
  ctx.quadraticCurveTo(168, 84, 188, 92);
  ctx.stroke();

  // Warm Ghibli eyes with iris + double sparkle catchlight
  const drawEye = (cx) => {
    ctx.fillStyle = '#241c1a';
    ctx.beginPath();
    ctx.ellipse(cx, 122, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6a442d';
    ctx.beginPath();
    ctx.ellipse(cx, 127, 11, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b1615';
    ctx.beginPath();
    ctx.arc(cx, 122, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 5.5, 113, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 5.5, 129, 2.8, 0, Math.PI * 2);
    ctx.fill();
  };
  drawEye(88);
  drawEye(168);

  // Warm happy smile
  ctx.strokeStyle = '#6b3e33';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 150, 16, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Builds an upgraded cel-shaded Ghibli chibi 3D character with scarf, backpack,
 * layered hair tufts, and baked soft shadow (zero shadow-map GPU overhead!).
 */
export function buildChibiCharacter({
  hair,
  outfit,
  accent,
  skin,
  hat = null,
  backpack = '#8a593b',
}) {
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const skinMat = createToonMaterial({ color: skin });
  const outfitMat = createToonMaterial({ color: outfit });
  const accentMat = createToonMaterial({ color: accent });
  const hairMat = createToonMaterial({ color: hair });
  const shoeMat = createToonMaterial({ color: '#45372e' });
  const packMat = createToonMaterial({ color: backpack });
  const brassMat = createToonMaterial({ color: '#f2c85b' });

  // Soft baked ground shadow
  root.add(createBakedShadow(0.76));

  // Legs
  const makeLeg = (xOffset) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.44, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.2, 5, 8), shoeMat);
    leg.position.y = -0.18;
    pivot.add(leg);
    return pivot;
  };
  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);
  bodyRoot.add(leftLeg, rightLeg);

  // Cozy rounded adventure coat / tunic
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.72, 12), outfitMat);
  torso.position.y = 0.74;
  bodyRoot.add(torso);

  // Warm cream shirt collar peek + scarf wrap
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.085, 7, 14), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.08;
  bodyRoot.add(collar);

  // Flowing scarf tail at the back
  if (hat === 'scarf' || hat === 'ribbon') {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.08), accentMat);
    tail.position.set(0.14, 0.92, -0.35);
    tail.rotation.x = 0.28;
    tail.rotation.z = -0.18;
    bodyRoot.add(tail);
  }

  // Cute leather traveler backpack with brass clasp!
  if (backpack) {
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.78, -0.38);
    const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.26), packMat);
    const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.28), packMat);
    packFlap.position.y = 0.2;
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), brassMat);
    clasp.position.set(0, 0.12, -0.14);
    packGroup.add(packBody, packFlap, clasp);
    bodyRoot.add(packGroup);
  }

  // Arms
  const makeArm = (xOffset) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.98, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 5, 8), outfitMat);
    arm.position.y = -0.16;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), skinMat);
    hand.position.y = -0.35;
    pivot.add(arm, hand);
    return pivot;
  };
  const leftArm = makeArm(-0.44);
  const rightArm = makeArm(0.44);
  bodyRoot.add(leftArm, rightArm);

  // Expressive oversized chibi head
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.5;
  bodyRoot.add(headGroup);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.47, 16, 14), skinMat);
  headGroup.add(headSphere);

  const faceTex = createFaceTexture(skin, hair);
  const faceMat = createToonMaterial({ map: faceTex });
  const facePlane = new THREE.Mesh(
    new THREE.SphereGeometry(0.476, 16, 14, -Math.PI * 0.26, Math.PI * 0.52, Math.PI * 0.26, Math.PI * 0.46),
    faceMat
  );
  facePlane.rotation.y = Math.PI / 2;
  headGroup.add(facePlane);

  // Layered hair cap + swept tufts
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.505, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.y = 0.04;
  headGroup.add(hairCap);

  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), hairMat);
  hairBack.position.set(0, -0.08, -0.15);
  hairBack.scale.set(1.08, 0.98, 0.92);
  headGroup.add(hairBack);

  // Swept front hair tufts for a softer Ghibli silhouette
  [
    [-0.32, 0.14, 0.26, 0.17],
    [0.32, 0.14, 0.26, 0.17],
    [-0.08, 0.34, 0.32, 0.14],
    [0.14, 0.35, 0.3, 0.13],
  ].forEach(([hx, hy, hz, r]) => {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), hairMat);
    tuft.position.set(hx, hy, hz);
    headGroup.add(tuft);
  });

  // Headwear accents
  if (hat === 'ribbon') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.045, 6, 18), accentMat);
    band.rotation.x = Math.PI / 2 - 0.15;
    band.position.y = 0.24;
    const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 6), accentMat);
    bowL.rotation.z = Math.PI / 2;
    bowL.position.set(-0.14, 0.52, 0.06);
    const bowR = bowL.clone();
    bowR.rotation.z = -Math.PI / 2;
    bowR.position.x = 0.14;
    headGroup.add(band, bowL, bowR);
  } else if (hat === 'beret') {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.43, 0.18, 14), accentMat);
    beret.position.set(0.05, 0.48, -0.02);
    beret.rotation.z = -0.14;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 6), accentMat);
    stem.position.set(0.08, 0.6, -0.02);
    headGroup.add(beret, stem);
  }

  return {
    root,
    bodyRoot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
  };
}

/**
 * Floating world-space nameplate sprite above Guide Hana.
 */
export function buildNpcLabelSprite({ name, jpName, badgeText, badgeColor = '#e5a01d' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 460;
  canvas.height = 124;
  const ctx = canvas.getContext('2d');

  ctx.beginPath();
  ctx.roundRect(10, 14, 440, 96, 26);
  ctx.fillStyle = 'rgba(251, 248, 241, 0.96)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(30, 36, 48, 0.15)';
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(24, 28, 134, 68, 18);
  ctx.fillStyle = badgeColor;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 91, 63, 120);

  ctx.fillStyle = '#1e2430';
  ctx.font = 'bold 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(name, 174, 49, 260);

  ctx.fillStyle = '#5c6678';
  ctx.font = '600 22px "Noto Sans JP", system-ui, sans-serif';
  ctx.fillText(jpName, 174, 83, 260);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.2, 0.86, 1);
  sprite.position.y = 2.75;
  sprite.renderOrder = 20;
  return sprite;
}
