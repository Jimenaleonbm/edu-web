import * as THREE from 'three';

function createFaceTexture(skinColor = '#fde0c5', hasGlasses = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Skin base
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 256, 256);

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244, 130, 130, 0.42)';
  ctx.beginPath();
  ctx.ellipse(72, 152, 22, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(184, 152, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive anime/chibi eyes
  const drawEye = (cx) => {
    ctx.fillStyle = '#1f2430';
    ctx.beginPath();
    ctx.ellipse(cx, 122, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    // Specular catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 5, 114, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 5, 128, 2.5, 0, Math.PI * 2);
    ctx.fill();
  };
  drawEye(88);
  drawEye(168);

  // Glasses for Sensei
  if (hasGlasses) {
    ctx.strokeStyle = '#333a48';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(88, 124, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(168, 124, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(112, 124);
    ctx.lineTo(144, 124);
    ctx.stroke();
  }

  // Cheerful smile
  ctx.strokeStyle = '#6b3e33';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 150, 17, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Builds an articulated cute chibi 3D character mesh group.
 */
export function buildChibiCharacter({ hair, outfit, accent, skin, hat = null }) {
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.72 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: outfit, roughness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hair, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#3b332e', roughness: 0.8 });

  // Ground contact shadow disc
  const shadowGeo = new THREE.CircleGeometry(0.54, 20);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#1b2636',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // Legs
  const makeLeg = (xOffset) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.42, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.18, 6, 10), shoeMat);
    leg.position.y = -0.18;
    leg.castShadow = true;
    pivot.add(leg);
    return pivot;
  };
  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);
  bodyRoot.add(leftLeg, rightLeg);

  // Torso (cozy rounded tunic/coat)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.68, 14), outfitMat);
  torso.position.y = 0.72;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyRoot.add(torso);

  // Scarf / collar accent
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.075, 8, 16), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.04;
  collar.castShadow = true;
  bodyRoot.add(collar);

  // Apron front panel if barista
  if (hat === 'apron') {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.08), accentMat);
    apron.position.set(0, 0.68, 0.34);
    bodyRoot.add(apron);
  }

  // Arms
  const makeArm = (xOffset) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.96, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.24, 6, 10), outfitMat);
    arm.position.y = -0.16;
    arm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), skinMat);
    hand.position.y = -0.34;
    pivot.add(arm, hand);
    return pivot;
  };
  const leftArm = makeArm(-0.43);
  const rightArm = makeArm(0.43);
  bodyRoot.add(leftArm, rightArm);

  // Oversized chibi head
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.46;
  bodyRoot.add(headGroup);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), skinMat);
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  // Face plate curved slightly on the front (+Z)
  const faceTex = createFaceTexture(skin, hat === 'glasses');
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.7,
    transparent: false,
  });
  const facePlane = new THREE.Mesh(
    new THREE.SphereGeometry(0.466, 18, 16, -Math.PI * 0.26, Math.PI * 0.52, Math.PI * 0.28, Math.PI * 0.44),
    faceMat
  );
  facePlane.rotation.y = Math.PI / 2;
  headGroup.add(facePlane);

  // Hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.49, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.y = 0.03;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Hair back volume
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), hairMat);
  hairBack.position.set(0, -0.06, -0.14);
  hairBack.scale.set(1.06, 0.95, 0.92);
  headGroup.add(hairBack);

  // Side hair bangs
  const bangL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), hairMat);
  bangL.position.set(-0.34, 0.12, 0.24);
  const bangR = bangL.clone();
  bangR.position.x = 0.34;
  headGroup.add(bangL, bangR);

  // Headwear variations
  if (hat === 'ribbon') {
    const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 6), accentMat);
    bowL.rotation.z = Math.PI / 2;
    bowL.position.set(-0.14, 0.48, 0.06);
    const bowR = bowL.clone();
    bowR.rotation.z = -Math.PI / 2;
    bowR.position.x = 0.14;
    headGroup.add(bowL, bowR);
  } else if (hat === 'cap') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.22, 16), outfitMat);
    crown.position.y = 0.44;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 16, 1, false, -0.9, 1.8), accentMat);
    brim.position.set(0, 0.34, 0.14);
    headGroup.add(crown, brim);
  } else if (hat === 'chef') {
    const chefBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.24, 14), outfitMat);
    chefBase.position.y = 0.48;
    const chefPuff = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), outfitMat);
    chefPuff.position.y = 0.72;
    chefPuff.scale.set(1.08, 0.78, 1.08);
    headGroup.add(chefBase, chefPuff);
  } else if (hat === 'beret') {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.16, 16), accentMat);
    beret.position.set(0.05, 0.46, -0.02);
    beret.rotation.z = -0.15;
    headGroup.add(beret);
  } else if (hat === 'headband') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.465, 0.055, 8, 20), accentMat);
    band.rotation.x = Math.PI / 2 - 0.15;
    band.position.y = 0.22;
    headGroup.add(band);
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
 * Creates a crisp floating label sprite above an NPC (name + role/star badge).
 */
export function buildNpcLabelSprite({ name, jpName, badgeText, badgeColor = '#e5a01d' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const drawRoundRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  drawRoundRect(12, 16, 456, 96, 26);
  ctx.fillStyle = 'rgba(251, 248, 241, 0.95)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(30, 36, 48, 0.16)';
  ctx.stroke();

  // Left role/star badge pill
  drawRoundRect(26, 30, 142, 68, 18);
  ctx.fillStyle = badgeColor;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = badgeText.length > 5
    ? 'bold 23px "Plus Jakarta Sans", system-ui, sans-serif'
    : 'bold 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 97, 65, 126);

  // Name & JP subtitle (fitted cleanly inside remaining width)
  ctx.fillStyle = '#1e2430';
  ctx.font = 'bold 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(name, 184, 51, 264);

  ctx.fillStyle = '#5c6678';
  ctx.font = '600 22px "Noto Sans JP", system-ui, sans-serif';
  ctx.fillText(jpName, 184, 85, 264);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.45, 0.92, 1);
  sprite.position.y = 2.68;
  sprite.renderOrder = 20;
  return sprite;
}
