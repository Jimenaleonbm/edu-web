import * as THREE from 'three';
import {
  AVATAR_BY_ID,
  BRIDGES,
  ISLANDS,
  ISLAND_BY_ID,
  NPCS,
} from '../data/worldConfig.js';
import { buildChibiCharacter, buildNpcLabelSprite } from './characterBuilder.js';
import { detectCurrentIsland, evaluateWalkable, resolveMovement } from './walkableBounds.js';

function createStarShape(outerRadius = 0.72, innerRadius = 0.34, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createGateBadgeTexture(requiredStars, islandName) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.beginPath();
  ctx.roundRect(12, 12, 360, 136, 28);
  ctx.fillStyle = 'rgba(30, 36, 48, 0.88)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#f2b830';
  ctx.stroke();

  ctx.fillStyle = '#ffd562';
  ctx.font = 'bold 54px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`★ ${requiredStars}`, 192, 62);

  ctx.fillStyle = '#fbf8f1';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(islandName, 192, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClockTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fbf8f1';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#24476e';
  ctx.stroke();

  ctx.strokeStyle = '#1e2430';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64, 28);
  ctx.moveTo(64, 64);
  ctx.lineTo(94, 64);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class SkyWorld {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.unlockedIslands = new Set(['plaza', 'library', 'cafe']);
    this.inputEnabled = false;
    this.isPreviewMode = true;

    this.keys = new Set();
    this.moveTarget = null;
    this.playerPos = new THREE.Vector3(0, 0, 4.2);
    this.playerFacing = Math.PI;
    this.walkCycle = 0;
    this.currentIslandId = 'plaza';
    this.nearbyNpcId = null;
    this.lastBlockedToastTime = 0;
    this.cameraZoom = 1.0;

    this.npcEntries = new Map();
    this.starGates = new Map();
    this.clouds = [];
    this.steamPuffs = [];
    this.sakuraPetals = [];
    this.burstParticles = [];
    this.walkableMeshes = [];
    this.npcHitboxes = [];
    this.animatedProps = {};

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.clock = new THREE.Clock();

    this._initScene();
    this._buildSkyAndClouds();
    this._buildWorldGeometry();
    this._buildBridgesAndGates();
    this._buildNpcs();
    this._buildPlayer('sora');
    this._buildClickMarker();
    this._bindEvents();

    this._animate = this._animate.bind(this);
    this._rafId = requestAnimationFrame(this._animate);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#c8e8f8', 52, 138);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 220);
    this.camera.position.set(0, 22, 27);
    this.camera.lookAt(0, 0, -2);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.container.appendChild(this.renderer.domElement);

    // Bright sunlit hemisphere + directional sun light
    const hemi = new THREE.HemisphereLight('#dff4ff', '#d6b48a', 1.15);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff5dc', 1.75);
    sun.position.set(28, 46, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 120;
    const d = 42;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#9ad8ff', 0.5);
    rim.position.set(-24, 18, -28);
    this.scene.add(rim);
  }

  _buildSkyAndClouds() {
    // Painted vertical sky gradient dome
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 4;
    skyCanvas.height = 512;
    const ctx = skyCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#2a7fd4');
    grad.addColorStop(0.38, '#5eb5f2');
    grad.addColorStop(0.62, '#b9e7fa');
    grad.addColorStop(0.82, '#e6f5fc');
    grad.addColorStop(1.0, '#d8ecfa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 512);

    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(130, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(skyDome);

    // Sea of soft clouds below & around the floating archipelago
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.95,
      metalness: 0,
      transparent: true,
      opacity: 0.92,
    });

    for (let i = 0; i < 28; i++) {
      const group = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const radius = 2.4 + ((i + p) % 3) * 1.1;
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 1), cloudMat);
        puff.position.set((p - (puffs - 1) / 2) * 2.5, (p % 2) * 0.55, ((p * 7) % 3 - 1) * 1.1);
        puff.scale.set(1.25, 0.58, 1.05);
        group.add(puff);
      }
      const angle = (i / 28) * Math.PI * 2;
      const dist = 16 + (i % 5) * 11;
      group.position.set(
        Math.cos(angle) * dist + (i % 3) * 4,
        -9.5 - (i % 4) * 2.6,
        Math.sin(angle) * dist
      );
      group.userData = { speed: 0.35 + (i % 4) * 0.14, baseY: group.position.y, phase: i * 0.7 };
      this.scene.add(group);
      this.clouds.push(group);
    }

    // Gentle floating sakura petals around Central Plaza
    const petalMat = new THREE.MeshBasicMaterial({
      color: '#ffb7c5',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const petalGeo = new THREE.PlaneGeometry(0.22, 0.14);
    for (let i = 0; i < 26; i++) {
      const petal = new THREE.Mesh(petalGeo, petalMat);
      petal.position.set(
        (Math.random() - 0.5) * 22,
        1.5 + Math.random() * 6,
        (Math.random() - 0.5) * 22
      );
      petal.userData = {
        vx: 0.3 + Math.random() * 0.35,
        vy: -0.25 - Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      };
      this.scene.add(petal);
      this.sakuraPetals.push(petal);
    }
  }

  _buildFloatingBase(radius, topColor, rimColor, rockColor = '#9b7154', segments = 8) {
    const group = new THREE.Group();

    // Sculpted low-poly tapered rock cliff underside
    const rockMat = new THREE.MeshStandardMaterial({ color: rockColor, roughness: 0.92, flatShading: true });
    const rockDarkMat = new THREE.MeshStandardMaterial({ color: '#7a5740', roughness: 0.95, flatShading: true });

    const underCone = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.96, radius * 0.22, 5.4, segments),
      rockMat
    );
    underCone.position.y = -3.1;
    underCone.receiveShadow = true;
    group.add(underCone);

    const tipCone = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.38, 3.2, Math.max(5, segments - 2)),
      rockDarkMat
    );
    tipCone.rotation.x = Math.PI;
    tipCone.position.y = -6.9;
    group.add(tipCone);

    // Outer stone/wood rim band
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.35, radius * 0.98, 0.72, segments),
      new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.78 })
    );
    rim.position.y = -0.34;
    rim.receiveShadow = true;
    group.add(rim);

    // Walkable top deck
    const topDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, 0.22, segments),
      new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.8 })
    );
    topDeck.position.y = -0.06;
    topDeck.receiveShadow = true;
    topDeck.userData.walkable = true;
    group.add(topDeck);
    this.walkableMeshes.push(topDeck);

    return group;
  }

  _buildLantern(x, z, parent) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const stone = new THREE.MeshStandardMaterial({ color: '#c8bfb0', roughness: 0.85 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 6), stone);
    post.position.y = 0.45;
    post.castShadow = true;
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.38, 0.38),
      new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffbe4f', emissiveIntensity: 0.75 })
    );
    lamp.position.y = 1.05;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.32, 4), stone);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 1.38;
    cap.castShadow = true;
    g.add(post, lamp, cap);
    parent.add(g);
  }

  _buildSakuraTree(x, z, parent, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.26, 1.5, 7),
      new THREE.MeshStandardMaterial({ color: '#6b4735', roughness: 0.9 })
    );
    trunk.position.y = 0.75;
    trunk.castShadow = true;
    g.add(trunk);

    const blossomMat = new THREE.MeshStandardMaterial({ color: '#f7a8be', roughness: 0.75 });
    const blossomMat2 = new THREE.MeshStandardMaterial({ color: '#fcd0de', roughness: 0.75 });
    [
      [0, 2.0, 0, 0.95, blossomMat],
      [-0.55, 1.75, 0.3, 0.65, blossomMat2],
      [0.58, 1.8, -0.25, 0.68, blossomMat2],
      [0.1, 2.35, -0.2, 0.6, blossomMat],
    ].forEach(([cx, cy, cz, r, mat]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      puff.position.set(cx, cy, cz);
      puff.castShadow = true;
      g.add(puff);
    });
    parent.add(g);
  }

  _buildToriiGate(x, z, rotY, parent, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);

    const redMat = new THREE.MeshStandardMaterial({ color: '#d44235', roughness: 0.6 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#272c36', roughness: 0.7 });

    const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.1, 10), redMat);
    pillarL.position.set(-1.35, 1.55, 0);
    pillarL.castShadow = true;
    const pillarR = pillarL.clone();
    pillarR.position.x = 1.35;

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.26, 0.36), redMat);
    topBeam.position.set(0, 3.1, 0);
    topBeam.castShadow = true;

    const capBeam = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.16, 0.44), darkMat);
    capBeam.position.set(0, 3.28, 0);

    const subBeam = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.18, 0.24), redMat);
    subBeam.position.set(0, 2.52, 0);

    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.14), darkMat);
    plaque.position.set(0, 2.82, 0);

    g.add(pillarL, pillarR, topBeam, capBeam, subBeam, plaque);
    parent.add(g);
  }

  _buildWorldGeometry() {
    // -----------------------------------------------------------------------
    // 1. CENTRAL HUB PLAZA (Octagonal floating hub matching reference image!)
    // -----------------------------------------------------------------------
    const plaza = this._buildFloatingBase(8.8, '#e3be84', '#c9934c', '#986949', 8);
    plaza.position.set(0, 0, 0);

    // Octagonal stone border ring + sunken central courtyard
    const centerTile = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.6, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: '#f3e7cf', roughness: 0.72 })
    );
    centerTile.position.y = 0.02;
    centerTile.receiveShadow = true;
    plaza.add(centerTile);

    // Golden compass emblem in center
    const emblem = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.12, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#d89b32', roughness: 0.45, metalness: 0.25 })
    );
    emblem.rotation.x = Math.PI / 2;
    emblem.position.y = 0.1;
    plaza.add(emblem);

    // 4 emerald grass planters around the corners (nodding to reference plaza corners!)
    const grassMat = new THREE.MeshStandardMaterial({ color: '#4da45b', roughness: 0.88 });
    const cornerAngles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
    cornerAngles.forEach((a) => {
      const gx = Math.cos(a) * 5.6;
      const gz = Math.sin(a) * 5.6;
      const patch = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.22, 6), grassMat);
      patch.position.set(gx, 0.08, gz);
      patch.receiveShadow = true;
      plaza.add(patch);
      this._buildLantern(gx * 0.88, gz * 0.88, plaza);
    });

    // Sakura trees flanking the north & west edges
    this._buildSakuraTree(-5.9, -4.7, plaza, 1.05);
    this._buildSakuraTree(5.9, -4.7, plaza, 0.95);
    this._buildSakuraTree(-5.8, 5.1, plaza, 0.85);
    this._buildSakuraTree(5.8, 5.1, plaza, 0.9);

    // Grand vermilion Torii framing the North bridge to the Sky Library
    this._buildToriiGate(0, -7.2, 0, plaza, 0.95);

    this.scene.add(plaza);

    // -----------------------------------------------------------------------
    // 2. SKY LIBRARY & ACADEMY (North, Always Open)
    // -----------------------------------------------------------------------
    const library = this._buildFloatingBase(7.8, '#e8dcc3', '#7f5e42', '#7d6252', 8);
    library.position.set(0, 0, -24);

    // Zen gravel courtyard pad
    const zenPad = new THREE.Mesh(
      new THREE.CircleGeometry(5.6, 24),
      new THREE.MeshStandardMaterial({ color: '#f4eee0', roughness: 0.9 })
    );
    zenPad.rotation.x = -Math.PI / 2;
    zenPad.position.y = 0.06;
    library.add(zenPad);

    // Grand Japanese Academy Pavilion (at back of library island)
    const hall = new THREE.Group();
    hall.position.set(0, 0, -4.2);

    const wallMat = new THREE.MeshStandardMaterial({ color: '#fbf4e4', roughness: 0.78 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#6b422a', roughness: 0.72 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#2c4a6b', roughness: 0.62 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#e8b343', roughness: 0.35, metalness: 0.35 });
    const shojiMat = new THREE.MeshStandardMaterial({
      color: '#fff4cf',
      emissive: '#f5c364',
      emissiveIntensity: 0.45,
    });

    const baseStep = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 3.6), woodMat);
    baseStep.position.y = 0.22;
    baseStep.receiveShadow = true;
    hall.add(baseStep);

    const mainWalls = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.5, 2.9), wallMat);
    mainWalls.position.y = 1.65;
    mainWalls.castShadow = true;
    mainWalls.receiveShadow = true;
    hall.add(mainWalls);

    // Glowing shoji windows
    [-1.8, 0, 1.8].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.45, 0.08), shojiMat);
      win.position.set(wx, 1.65, 1.46);
      hall.add(win);
    });

    // Lower pagoda eaves
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(5.1, 1.45, 4), roofMat);
    roof1.rotation.y = Math.PI / 4;
    roof1.scale.set(1.15, 1, 0.72);
    roof1.position.y = 3.55;
    roof1.castShadow = true;
    hall.add(roof1);

    // Upper clerestory + second roof tier
    const upperTier = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 1.8), wallMat);
    upperTier.position.y = 4.25;
    hall.add(upperTier);

    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.15, 4), roofMat);
    roof2.rotation.y = Math.PI / 4;
    roof2.scale.set(1.18, 1, 0.75);
    roof2.position.y = 5.25;
    roof2.castShadow = true;
    hall.add(roof2);

    // Glowing floating Knowledge Orb above the Academy (direct nod to reference image's glowing sphere!)
    const orbGroup = new THREE.Group();
    orbGroup.position.set(0, 6.9, 0.4);
    const orbCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.95, 2),
      new THREE.MeshStandardMaterial({
        color: '#88ddff',
        emissive: '#3ba6e8',
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.85,
        roughness: 0.15,
      })
    );
    const orbRing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.06, 8, 28), goldMat);
    orbRing.rotation.x = Math.PI / 3;
    orbGroup.add(orbCore, orbRing);
    hall.add(orbGroup);
    this.animatedProps.libraryOrb = orbGroup;

    // Outdoor wooden bookshelves flanking the hall
    const buildBookshelf = (bx, bz, ry) => {
      const shelf = new THREE.Group();
      shelf.position.set(bx, 0, bz);
      shelf.rotation.y = ry;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.7, 0.48), woodMat);
      frame.position.y = 0.85;
      frame.castShadow = true;
      shelf.add(frame);
      const bookColors = ['#d44235', '#2f7d57', '#3b6ea5', '#e5a01d', '#7c538c'];
      for (let row = 0; row < 2; row++) {
        for (let b = 0; b < 5; b++) {
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.42, 0.36),
            new THREE.MeshStandardMaterial({ color: bookColors[(b + row * 2) % bookColors.length] })
          );
          book.position.set(-0.46 + b * 0.23, 0.56 + row * 0.62, 0.12);
          shelf.add(book);
        }
      }
      library.add(shelf);
    };
    buildBookshelf(-4.7, -1.6, 0.55);
    buildBookshelf(4.7, -1.6, -0.55);

    library.add(hall);
    this._buildLantern(-4.2, 2.8, library);
    this._buildLantern(4.2, 2.8, library);
    this._buildSakuraTree(-5.2, 0.8, library, 0.9);
    this._buildSakuraTree(5.2, 0.8, library, 0.9);
    this.scene.add(library);

    // -----------------------------------------------------------------------
    // 3. MATCHA CAFÉ ISLAND (West, Open at Start — coastal blue rim nod!)
    // -----------------------------------------------------------------------
    const cafe = this._buildFloatingBase(7.5, '#f2e3c6', '#3388c9', '#8a6b52', 12);
    cafe.position.set(-24, 0, 0);

    // Sparkling turquoise water rim around the café terrace
    const waterRing = new THREE.Mesh(
      new THREE.RingGeometry(6.1, 7.3, 28),
      new THREE.MeshStandardMaterial({
        color: '#46b5e6',
        emissive: '#1e6e9e',
        emissiveIntensity: 0.22,
        roughness: 0.2,
      })
    );
    waterRing.rotation.x = -Math.PI / 2;
    waterRing.position.y = 0.065;
    cafe.add(waterRing);

    // Cozy Japanese Kissaten Matcha Café shop
    const shop = new THREE.Group();
    shop.position.set(-3.2, 0, -2.5);
    shop.rotation.y = 0.55;

    const shopBody = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 2.3, 2.8),
      new THREE.MeshStandardMaterial({ color: '#fbf3e2', roughness: 0.8 })
    );
    shopBody.position.y = 1.15;
    shopBody.castShadow = true;
    shop.add(shopBody);

    const shopRoof = new THREE.Mesh(
      new THREE.ConeGeometry(3.15, 1.35, 4),
      new THREE.MeshStandardMaterial({ color: '#2b7350', roughness: 0.65 })
    );
    shopRoof.rotation.y = Math.PI / 4;
    shopRoof.scale.set(1.1, 1, 0.85);
    shopRoof.position.y = 2.95;
    shopRoof.castShadow = true;
    shop.add(shopRoof);

    // Striped matcha awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, 1.05),
      new THREE.MeshStandardMaterial({ color: '#399666', roughness: 0.7 })
    );
    awning.position.set(0, 1.85, 1.75);
    awning.rotation.x = 0.28;
    shop.add(awning);

    // Giant decorative rooftop Matcha Cup
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.48, 0.72, 14),
      new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.5 })
    );
    cup.position.set(0, 3.85, 0);
    const matchaTop = new THREE.Mesh(
      new THREE.CircleGeometry(0.6, 14),
      new THREE.MeshStandardMaterial({ color: '#61a847', roughness: 0.6 })
    );
    matchaTop.rotation.x = -Math.PI / 2;
    matchaTop.position.set(0, 4.22, 0);
    shop.add(cup, matchaTop);

    // Rising steam puffs above matcha cup
    const steamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.65 });
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), steamMat);
      puff.position.set(-24 - 3.2 + (s - 1) * 0.25, 4.6 + s * 0.55, -2.5);
      puff.userData = { baseY: 4.5, phase: s * 2.1 };
      this.scene.add(puff);
      this.steamPuffs.push(puff);
    }

    // Outdoor café bistro tables + parasols
    const buildTable = (tx, tz, parasolColor) => {
      const t = new THREE.Group();
      t.position.set(tx, 0, tz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.78, 8), woodMat);
      leg.position.y = 0.39;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 12), wallMat);
      top.position.y = 0.8;
      top.castShadow = true;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), woodMat);
      pole.position.y = 1.6;
      const parasol = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 0.48, 8),
        new THREE.MeshStandardMaterial({ color: parasolColor, roughness: 0.7 })
      );
      parasol.position.y = 2.55;
      parasol.castShadow = true;
      t.add(leg, top, pole, parasol);
      cafe.add(t);
    };
    buildTable(-1.8, 3.3, '#e05a47');
    buildTable(2.2, -3.4, '#e5a01d');

    cafe.add(shop);
    this._buildLantern(3.4, 2.9, cafe);
    this.scene.add(cafe);

    // -----------------------------------------------------------------------
    // 4. LOCAL MARKET ISLAND (East, ★ 2 Star Gate — lush green island nod!)
    // -----------------------------------------------------------------------
    const market = this._buildFloatingBase(7.5, '#68b45c', '#458a3e', '#946d4c', 10);
    market.position.set(24, 0, 0);

    // Warm cobblestone central lane
    const lane = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.4, 0.1, 8),
      new THREE.MeshStandardMaterial({ color: '#e5cfab', roughness: 0.85 })
    );
    lane.position.y = 0.03;
    lane.receiveShadow = true;
    market.add(lane);

    // 3 Vibrant Shotengai Market Stalls with colored noren awnings
    const buildStall = (sx, sz, ry, awningColor, accentColor) => {
      const stall = new THREE.Group();
      stall.position.set(sx, 0, sz);
      stall.rotation.y = ry;

      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.92, 1.2), woodMat);
      counter.position.y = 0.46;
      counter.castShadow = true;
      stall.add(counter);

      // Corner poles
      [
        [-1.2, -0.5],
        [1.2, -0.5],
        [-1.2, 0.5],
        [1.2, 0.5],
      ].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.3, 6), woodMat);
        p.position.set(px, 1.15, pz);
        stall.add(p);
      });

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(3.0, 0.18, 1.75),
        new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.65 })
      );
      roof.position.set(0, 2.35, 0.08);
      roof.rotation.x = 0.14;
      roof.castShadow = true;
      stall.add(roof);

      // Noren curtains hanging at the front
      for (let n = 0; n < 3; n++) {
        const cloth = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.52, 0.06),
          new THREE.MeshStandardMaterial({ color: n % 2 === 0 ? awningColor : accentColor })
        );
        cloth.position.set(-0.85 + n * 0.85, 1.98, 0.72);
        stall.add(cloth);
      }

      // Goods crates on the counter
      for (let g = 0; g < 3; g++) {
        const good = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 8, 8),
          new THREE.MeshStandardMaterial({ color: g === 0 ? '#e34b3b' : g === 1 ? '#f2b830' : '#4fa858' })
        );
        good.position.set(-0.65 + g * 0.65, 1.06, 0.15);
        stall.add(good);
      }

      market.add(stall);
    };

    buildStall(2.8, -3.2, -0.55, '#c84630', '#f5e6cc');
    buildStall(3.9, 1.4, -1.55, '#2b5d8a', '#f2c85b');
    buildStall(-1.6, 4.1, 2.85, '#d98a2b', '#fff5dc');

    this._buildLantern(-3.2, -3.6, market);
    this._buildLantern(0.2, -4.6, market);
    this.scene.add(market);

    // -----------------------------------------------------------------------
    // 5. SKY STATION ISLAND (South, ★ 4 Star Gate)
    // -----------------------------------------------------------------------
    const station = this._buildFloatingBase(7.6, '#d9dfe6', '#60758c', '#746c69', 8);
    station.position.set(0, 0, 24);

    // Japanese yellow tactile safety strip along the southern platform edge
    const tactileStrip = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.06, 0.42),
      new THREE.MeshStandardMaterial({ color: '#f2c335', roughness: 0.75 })
    );
    tactileStrip.position.set(0, 0.08, 4.2);
    station.add(tactileStrip);

    // Station platform canopy + clock
    const canopy = new THREE.Group();
    canopy.position.set(-2.6, 0, 2.8);
    [-2.0, 2.0].forEach((px) => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 2.9, 8),
        new THREE.MeshStandardMaterial({ color: '#24476e', roughness: 0.6 })
      );
      col.position.set(px, 1.45, 0);
      col.castShadow = true;
      canopy.add(col);
    });
    const canopyRoof = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.24, 2.6),
      new THREE.MeshStandardMaterial({ color: '#355c87', roughness: 0.55 })
    );
    canopyRoof.position.set(0, 2.95, 0);
    canopyRoof.castShadow = true;
    canopy.add(canopyRoof);

    // Clock face on the station shelter
    const clockMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.52, 0.14, 18),
      new THREE.MeshStandardMaterial({ map: createClockTexture(), roughness: 0.4 })
    );
    clockMesh.rotation.x = Math.PI / 2;
    clockMesh.position.set(0, 3.45, -1.1);
    canopy.add(clockMesh);
    station.add(canopy);

    // Ticket gate posts (kaisatsu)
    const gateMat = new THREE.MeshStandardMaterial({ color: '#456b96', roughness: 0.5 });
    [-1.4, 0.4].forEach((gx) => {
      const kaisatsu = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.95, 1.5), gateMat);
      kaisatsu.position.set(gx, 0.48, -2.8);
      kaisatsu.castShadow = true;
      station.add(kaisatsu);
    });

    // Cute stylized 2-car Sky Train parked beside the south platform!
    const trainGroup = new THREE.Group();
    trainGroup.position.set(0.4, 0.9, 6.4);
    const trainBodyMat = new THREE.MeshStandardMaterial({ color: '#f7f9fc', roughness: 0.45 });
    const trainStripeMat = new THREE.MeshStandardMaterial({ color: '#2c7ac9', roughness: 0.4 });
    const windowMat = new THREE.MeshStandardMaterial({
      color: '#bfe8ff',
      emissive: '#6cc0f5',
      emissiveIntensity: 0.35,
    });

    [-2.5, 2.5].forEach((cx) => {
      const car = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.75, 1.75), trainBodyMat);
      car.position.x = cx;
      car.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.44, 0.34, 1.79), trainStripeMat);
      stripe.position.set(cx, -0.25, 0);
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.56, 1.8), windowMat);
      win.position.set(cx, 0.25, 0);
      trainGroup.add(car, stripe, win);
    });
    station.add(trainGroup);
    this.animatedProps.skyTrain = trainGroup;

    this.scene.add(station);
  }

  _buildBridgesAndGates() {
    const plankMat = new THREE.MeshStandardMaterial({ color: '#b87f47', roughness: 0.82 });
    const railMat = new THREE.MeshStandardMaterial({ color: '#8f5d32', roughness: 0.8 });

    for (const bridge of BRIDGES) {
      const width = bridge.xMax - bridge.xMin;
      const length = bridge.zMax - bridge.zMin;
      const cx = (bridge.xMin + bridge.xMax) / 2;
      const cz = (bridge.zMin + bridge.zMax) / 2;

      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(cx, 0, cz);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.34, length), plankMat);
      deck.position.y = -0.15;
      deck.receiveShadow = true;
      deck.userData.walkable = true;
      bridgeGroup.add(deck);
      this.walkableMeshes.push(deck);

      // Wooden bridge railings along both sides
      if (bridge.orientation === 'vertical') {
        [-width / 2 + 0.14, width / 2 - 0.14].forEach((rx) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, length), railMat);
          rail.position.set(rx, 0.72, 0);
          rail.castShadow = true;
          bridgeGroup.add(rail);
          for (let p = -length / 2 + 1; p <= length / 2 - 1; p += 2.2) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 0.22), railMat);
            post.position.set(rx, 0.38, p);
            bridgeGroup.add(post);
          }
        });
      } else {
        [-length / 2 + 0.14, length / 2 - 0.14].forEach((rz) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, 0.18), railMat);
          rail.position.set(0, 0.72, rz);
          rail.castShadow = true;
          bridgeGroup.add(rail);
          for (let p = -width / 2 + 1; p <= width / 2 - 1; p += 2.2) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 0.22), railMat);
            post.position.set(p, 0.38, rz);
            bridgeGroup.add(post);
          }
        });
      }

      this.scene.add(bridgeGroup);

      // Mario 64-style Star Gate on locked bridges
      if (bridge.gatePos) {
        const targetIsland = ISLAND_BY_ID[bridge.targetIslandId];
        const gateGroup = new THREE.Group();
        gateGroup.position.set(bridge.gatePos.x, 0, bridge.gatePos.z);
        gateGroup.rotation.y = bridge.gatePos.rotY;

        const pillarMat = new THREE.MeshStandardMaterial({ color: '#d44235', roughness: 0.5 });
        const goldMat = new THREE.MeshStandardMaterial({
          color: '#ffd04d',
          emissive: '#e59a18',
          emissiveIntensity: 0.45,
          roughness: 0.28,
          metalness: 0.4,
        });

        const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.2, 10), pillarMat);
        pL.position.set(-1.85, 1.6, 0);
        pL.castShadow = true;
        const pR = pL.clone();
        pR.position.x = 1.85;

        const archBeam = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.26, 0.34), pillarMat);
        archBeam.position.set(0, 3.2, 0);
        gateGroup.add(pL, pR, archBeam);

        // Shimmering barrier curtain (dissolves on unlock!)
        const barrier = new THREE.Mesh(
          new THREE.PlaneGeometry(3.45, 2.9),
          new THREE.MeshBasicMaterial({
            color: '#ffd966',
            transparent: true,
            opacity: 0.36,
            side: THREE.DoubleSide,
          })
        );
        barrier.position.set(0, 1.5, 0);
        gateGroup.add(barrier);

        // Big rotating 3D Star Emblem in the center of the barrier
        const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.68, 0.32, 5), {
          depth: 0.24,
          bevelEnabled: true,
          bevelThickness: 0.08,
          bevelSize: 0.06,
          bevelSegments: 2,
        });
        starGeo.center();
        const starMesh = new THREE.Mesh(starGeo, goldMat);
        starMesh.position.set(0, 1.85, 0);
        starMesh.castShadow = true;
        gateGroup.add(starMesh);

        // Badge sprite ("★ 2 Local Market")
        const badgeSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: createGateBadgeTexture(targetIsland.requiredStars, targetIsland.name),
            transparent: true,
            depthTest: false,
          })
        );
        badgeSprite.scale.set(2.9, 1.2, 1);
        badgeSprite.position.set(0, 4.15, 0);
        badgeSprite.renderOrder = 22;
        gateGroup.add(badgeSprite);

        this.scene.add(gateGroup);
        this.starGates.set(bridge.targetIslandId, {
          group: gateGroup,
          barrier,
          starMesh,
          badgeSprite,
          unlocked: false,
        });
      }
    }
  }

  _buildNpcs() {
    for (const npc of NPCS) {
      const char = buildChibiCharacter(npc.appearance);
      char.root.position.set(npc.position.x, 0, npc.position.z);
      char.root.rotation.y = npc.facing;

      // Ground glow ring under NPC
      const ringColor =
        npc.role === 'study'
          ? '#3b82c4'
          : npc.role === 'archive'
            ? '#59a585'
            : npc.role === 'main'
              ? '#e5a01d'
              : '#df6f4f';
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.68, 0.92, 24),
        new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      char.root.add(ring);

      // Invisible clickable cylinder hitbox for effortless mouse/tap interaction
      const hitbox = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, 2.9, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 1.45;
      hitbox.userData.npcId = npc.id;
      char.root.add(hitbox);
      this.npcHitboxes.push(hitbox);

      // Floating nameplate sprite
      const badge = this._getNpcBadgeInfo(npc, 0);
      const label = buildNpcLabelSprite({
        name: npc.name,
        jpName: npc.jpName,
        badgeText: badge.text,
        badgeColor: badge.color,
      });
      char.root.add(label);

      this.scene.add(char.root);
      this.npcEntries.set(npc.id, {
        npc,
        char,
        ring,
        label,
        baseFacing: npc.facing,
      });
    }
  }

  _getNpcBadgeInfo(npc, earnedStars = 0) {
    if (npc.role === 'study') return { text: 'STUDY', color: '#2c5e8a' };
    if (npc.role === 'archive') return { text: 'ARCHIVE', color: '#3b8265' };
    if (npc.role === 'side') {
      return earnedStars >= 1
        ? { text: '★ DONE', color: '#2f7d57' }
        : { text: '★ BONUS', color: '#d97724' };
    }
    const filled = '★'.repeat(Math.min(npc.maxStars, earnedStars));
    const empty = '☆'.repeat(Math.max(0, npc.maxStars - earnedStars));
    return {
      text: `${filled}${empty}`,
      color: earnedStars >= npc.maxStars ? '#2f7d57' : '#d9911e',
    };
  }

  _buildPlayer(avatarId) {
    if (this.player) {
      this.scene.remove(this.player.root);
    }
    const preset = AVATAR_BY_ID[avatarId] || AVATAR_BY_ID.sora;
    this.player = buildChibiCharacter(preset);
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerFacing;
    this.scene.add(this.player.root);
  }

  _buildClickMarker() {
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.52, 24),
      new THREE.MeshBasicMaterial({
        color: '#f2b830',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.y = 0.08;
    marker.visible = false;
    this.scene.add(marker);
    this.clickMarker = marker;
  }

  _bindEvents() {
    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    this._onKeyDown = (e) => {
      if (!this.inputEnabled) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      const code = e.code;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        this.keys.add(code);
        this.moveTarget = null;
        this.clickMarker.visible = false;
      } else if ((code === 'KeyE' || code === 'Space') && this.nearbyNpcId) {
        e.preventDefault();
        this.callbacks.onNpcInteract?.(this.nearbyNpcId);
      }
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onPointerDown = (e) => {
      if (!this.inputEnabled || e.button !== 0) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);

      // 1. Check NPC clicks first
      const npcHits = this.raycaster.intersectObjects(this.npcHitboxes, false);
      if (npcHits.length > 0) {
        const npcId = npcHits[0].object.userData.npcId;
        const entry = this.npcEntries.get(npcId);
        if (entry) {
          const dist = Math.hypot(
            this.playerPos.x - entry.npc.position.x,
            this.playerPos.z - entry.npc.position.z
          );
          if (dist <= 3.8) {
            this.moveTarget = null;
            this.clickMarker.visible = false;
            this.callbacks.onNpcInteract?.(npcId);
          } else {
            // Walk close to the NPC and auto-open dialogue on arrival
            this.moveTarget = {
              x: entry.npc.position.x,
              z: entry.npc.position.z,
              interactNpcId: npcId,
            };
            this.clickMarker.position.set(entry.npc.position.x, 0.08, entry.npc.position.z);
            this.clickMarker.visible = true;
          }
          return;
        }
      }

      // 2. Check walkable ground/bridges click-to-move
      const groundHits = this.raycaster.intersectObjects(this.walkableMeshes, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        const evalRes = evaluateWalkable(pt.x, pt.z, this.unlockedIslands);
        if (evalRes.walkable) {
          this.moveTarget = { x: pt.x, z: pt.z, interactNpcId: null };
          this.clickMarker.position.set(pt.x, 0.08, pt.z);
          this.clickMarker.visible = true;
        } else if (evalRes.blockedByIslandId) {
          this._notifyLockedGate(evalRes.blockedByIslandId);
        }
      }
    };

    this._onWheel = (e) => {
      if (!this.inputEnabled) return;
      this.cameraZoom = THREE.MathUtils.clamp(this.cameraZoom + e.deltaY * 0.0005, 0.78, 1.32);
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.addEventListener('wheel', this._onWheel, { passive: true });
  }

  _notifyLockedGate(islandId) {
    const now = performance.now();
    if (now - this.lastBlockedToastTime < 1500) return;
    this.lastBlockedToastTime = now;
    this.callbacks.onGateBlocked?.(islandId);
  }

  setAvatar(avatarId) {
    this._buildPlayer(avatarId);
  }

  setInputEnabled(enabled) {
    this.inputEnabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.moveTarget = null;
      this.clickMarker.visible = false;
    }
  }

  setPreviewMode(preview) {
    this.isPreviewMode = preview;
  }

  syncProgress(state, celebrateIslandIds = []) {
    // Update unlocked islands & Star Gates
    const nextUnlocked = new Set();
    const totalStars = Object.values(state.scenarioResults || {}).reduce(
      (sum, r) => sum + (r?.stars || 0),
      0
    );

    for (const island of ISLANDS) {
      const unlocked = totalStars >= island.requiredStars;
      if (unlocked) nextUnlocked.add(island.id);

      const gate = this.starGates.get(island.id);
      if (gate) {
        const shouldCelebrate = unlocked && !gate.unlocked && celebrateIslandIds.includes(island.id);
        gate.unlocked = unlocked;
        gate.barrier.visible = !unlocked;
        gate.starMesh.visible = !unlocked;
        gate.badgeSprite.visible = !unlocked;
        if (shouldCelebrate) {
          this._spawnStarBurst(gate.group.position.x, 1.8, gate.group.position.z);
        }
      }
    }
    this.unlockedIslands = nextUnlocked;

    // Refresh NPC star badges
    for (const [npcId, entry] of this.npcEntries.entries()) {
      const earned = state.scenarioResults?.[npcId]?.stars || 0;
      const badge = this._getNpcBadgeInfo(entry.npc, earned);
      const nextSprite = buildNpcLabelSprite({
        name: entry.npc.name,
        jpName: entry.npc.jpName,
        badgeText: badge.text,
        badgeColor: badge.color,
      });
      entry.char.root.remove(entry.label);
      entry.label.material.map?.dispose();
      entry.label.material.dispose();
      entry.label = nextSprite;
      entry.char.root.add(nextSprite);
    }
  }

  warpToIsland(islandId) {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return false;
    if (!this.unlockedIslands.has(islandId)) {
      this._notifyLockedGate(islandId);
      return false;
    }
    this.playerPos.set(island.spawn.x, 0, island.spawn.z);
    this.player.root.position.copy(this.playerPos);
    this.moveTarget = null;
    this.clickMarker.visible = false;
    this._spawnStarBurst(this.playerPos.x, 1.0, this.playerPos.z, 14);
    this._updateIslandDetection();
    return true;
  }

  _spawnStarBurst(x, y, z, count = 26) {
    const colors = ['#ffd54f', '#fff3a1', '#67d4ff', '#ff9db5'];
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18 + Math.random() * 0.14, 0),
        new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 1 })
      );
      mesh.position.set(x, y, z);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 4.2;
      mesh.userData = {
        vx: Math.cos(angle) * speed,
        vy: 3.0 + Math.random() * 4.5,
        vz: Math.sin(angle) * speed,
        life: 1.0,
      };
      this.scene.add(mesh);
      this.burstParticles.push(mesh);
    }
  }

  _updateIslandDetection() {
    const nextIsland = detectCurrentIsland(this.playerPos.x, this.playerPos.z);
    if (nextIsland !== this.currentIslandId) {
      this.currentIslandId = nextIsland;
      this.callbacks.onIslandChange?.(nextIsland);
    }
  }

  _animate() {
    this._rafId = requestAnimationFrame(this._animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    // 1. Update player movement
    let vx = 0;
    let vz = 0;
    const speed = 7.4;

    if (this.inputEnabled) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) vz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) vz += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) vx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) vx += 1;

      if (vx !== 0 || vz !== 0) {
        const len = Math.hypot(vx, vz);
        vx = (vx / len) * speed;
        vz = (vz / len) * speed;
      } else if (this.moveTarget) {
        const dx = this.moveTarget.x - this.playerPos.x;
        const dz = this.moveTarget.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        const stopDist = this.moveTarget.interactNpcId ? 2.15 : 0.25;
        if (dist <= stopDist) {
          const interactId = this.moveTarget.interactNpcId;
          this.moveTarget = null;
          this.clickMarker.visible = false;
          if (interactId) {
            this.callbacks.onNpcInteract?.(interactId);
          }
        } else {
          vx = (dx / dist) * speed;
          vz = (dz / dist) * speed;
        }
      }
    }

    let isMoving = false;
    if (vx !== 0 || vz !== 0) {
      const nextX = this.playerPos.x + vx * dt;
      const nextZ = this.playerPos.z + vz * dt;
      const resolved = resolveMovement(this.playerPos.x, this.playerPos.z, nextX, nextZ, this.unlockedIslands);

      if (resolved.blockedByIslandId && !resolved.moved) {
        this.moveTarget = null;
        this.clickMarker.visible = false;
        this._notifyLockedGate(resolved.blockedByIslandId);
      }

      if (resolved.moved) {
        this.playerPos.x = resolved.x;
        this.playerPos.z = resolved.z;
        isMoving = true;
        this.callbacks.onPlayerStep?.();

        const targetAngle = Math.atan2(vx, vz);
        let diff = targetAngle - this.playerFacing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerFacing += diff * Math.min(1, dt * 13);
      }
    }

    // Animate chibi player limbs & bounce
    this.player.root.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.player.root.rotation.y = this.playerFacing;
    if (isMoving) {
      this.walkCycle += dt * 12;
      const swing = Math.sin(this.walkCycle);
      this.player.leftLeg.rotation.x = swing * 0.65;
      this.player.rightLeg.rotation.x = -swing * 0.65;
      this.player.leftArm.rotation.x = -swing * 0.55;
      this.player.rightArm.rotation.x = swing * 0.55;
      this.player.bodyRoot.position.y = Math.abs(Math.cos(this.walkCycle)) * 0.14;
    } else {
      this.player.leftLeg.rotation.x *= 0.82;
      this.player.rightLeg.rotation.x *= 0.82;
      this.player.leftArm.rotation.x *= 0.82;
      this.player.rightArm.rotation.x *= 0.82;
      this.player.bodyRoot.position.y = Math.sin(t * 2.8) * 0.03;
    }

    this._updateIslandDetection();

    // 2. NPC idle animations & proximity detection
    let closestNpcId = null;
    let closestDist = 3.1;
    for (const [npcId, entry] of this.npcEntries.entries()) {
      const dist = Math.hypot(
        this.playerPos.x - entry.npc.position.x,
        this.playerPos.z - entry.npc.position.z
      );
      entry.char.bodyRoot.position.y = Math.sin(t * 2.4 + entry.npc.position.x) * 0.035;
      entry.ring.scale.setScalar(1 + Math.sin(t * 3.2) * 0.05);

      if (dist < 4.5) {
        const lookAngle = Math.atan2(
          this.playerPos.x - entry.npc.position.x,
          this.playerPos.z - entry.npc.position.z
        );
        let diff = lookAngle - entry.char.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        entry.char.root.rotation.y += diff * Math.min(1, dt * 6);
        entry.char.rightArm.rotation.z = -0.35 + Math.sin(t * 7) * 0.25;
      } else {
        entry.char.rightArm.rotation.z *= 0.9;
      }

      if (dist < closestDist) {
        closestDist = dist;
        closestNpcId = npcId;
      }
    }

    if (closestNpcId !== this.nearbyNpcId) {
      this.nearbyNpcId = closestNpcId;
      this.callbacks.onNearbyNpcChange?.(closestNpcId);
    }

    // 3. Animate Star Gates, Library Knowledge Orb, Clouds, Steam, Sakura, Burst Particles
    for (const gate of this.starGates.values()) {
      if (!gate.unlocked) {
        gate.starMesh.rotation.y = t * 1.9;
        gate.starMesh.position.y = 1.85 + Math.sin(t * 3.2) * 0.16;
        gate.barrier.material.opacity = 0.28 + Math.sin(t * 4.0) * 0.09;
      }
    }

    if (this.animatedProps.libraryOrb) {
      this.animatedProps.libraryOrb.rotation.y = t * 0.85;
      this.animatedProps.libraryOrb.position.y = 6.9 + Math.sin(t * 2.1) * 0.22;
    }

    if (this.animatedProps.skyTrain) {
      this.animatedProps.skyTrain.position.y = 0.9 + Math.sin(t * 1.8) * 0.08;
    }

    for (const cloud of this.clouds) {
      cloud.position.x += cloud.userData.speed * dt;
      if (cloud.position.x > 64) cloud.position.x = -64;
      cloud.position.y = cloud.userData.baseY + Math.sin(t * 0.6 + cloud.userData.phase) * 0.35;
    }

    for (const puff of this.steamPuffs) {
      const cycle = ((t * 0.55 + puff.userData.phase) % 2.2) / 2.2;
      puff.position.y = puff.userData.baseY + cycle * 1.9;
      puff.scale.setScalar(0.5 + cycle * 1.1);
      puff.material.opacity = (1 - cycle) * 0.58;
    }

    for (const petal of this.sakuraPetals) {
      petal.position.x += petal.userData.vx * dt;
      petal.position.y += petal.userData.vy * dt;
      petal.rotation.x = t * 1.6 + petal.userData.phase;
      petal.rotation.y = t * 1.1;
      if (petal.position.y < 0.2 || petal.position.x > 14) {
        petal.position.set(-12 + Math.random() * 18, 6 + Math.random() * 3, (Math.random() - 0.5) * 18);
      }
    }

    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const p = this.burstParticles[i];
      p.position.x += p.userData.vx * dt;
      p.position.y += p.userData.vy * dt;
      p.position.z += p.userData.vz * dt;
      p.userData.vy -= 9.5 * dt;
      p.userData.life -= dt * 1.15;
      p.rotation.x += 5 * dt;
      p.rotation.y += 6 * dt;
      p.material.opacity = Math.max(0, p.userData.life);
      if (p.userData.life <= 0) {
        this.scene.remove(p);
        p.geometry.dispose();
        p.material.dispose();
        this.burstParticles.splice(i, 1);
      }
    }

    if (this.clickMarker.visible) {
      const pulse = 1 + Math.sin(t * 8) * 0.16;
      this.clickMarker.scale.setScalar(pulse);
    }

    // 4. Camera follow (3/4 lobby angle matching reference image)
    if (this.isPreviewMode) {
      // Gentle scenic overview orbit of the entire floating sky-archipelago!
      const orbitAngle = t * 0.14;
      this.camera.position.set(Math.sin(orbitAngle) * 34, 24, Math.cos(orbitAngle) * 34);
      this.camera.lookAt(0, 0, -2);
    } else {
      const desiredCamX = this.playerPos.x;
      const desiredCamY = 17.5 * this.cameraZoom;
      const desiredCamZ = this.playerPos.z + 18.2 * this.cameraZoom;
      this.camera.position.x += (desiredCamX - this.camera.position.x) * Math.min(1, dt * 6);
      this.camera.position.y += (desiredCamY - this.camera.position.y) * Math.min(1, dt * 6);
      this.camera.position.z += (desiredCamZ - this.camera.position.z) * Math.min(1, dt * 6);
      this.camera.lookAt(this.playerPos.x, 0.8, this.playerPos.z - 1.2);
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this._onWheel);
    this.renderer.dispose();
  }
}
