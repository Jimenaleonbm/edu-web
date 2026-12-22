import * as THREE from 'three';
import {
  AVATAR_BY_ID,
  BRIDGES,
  HUB_NPCS,
  ISLANDS,
  ISLAND_BY_ID,
} from '../data/worldConfig.js';
import { getIslandStars, getTotalStars } from '../engine/gameState.js';
import { buildChibiCharacter, buildNpcLabelSprite } from './characterBuilder.js';
import {
  createBakedShadow,
  createToonMaterial,
  getFlagstoneTexture,
  getPainterlyGrassTexture,
  getRoofTileTexture,
  getShojiTexture,
  getWaterfallTexture,
  getWoodPlankTexture,
} from './toonMaterials.js';
import {
  detectCurrentIsland,
  detectEnteredPortal,
  evaluateWalkable,
  resolveMovement,
} from './walkableBounds.js';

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
  canvas.width = 420;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.beginPath();
  ctx.roundRect(12, 12, 396, 136, 28);
  ctx.fillStyle = 'rgba(30, 36, 48, 0.9)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#f2b830';
  ctx.stroke();

  ctx.fillStyle = '#ffd562';
  ctx.font = 'bold 52px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`★ ${requiredStars}`, 210, 62);

  ctx.fillStyle = '#fbf8f1';
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(islandName, 210, 114, 360);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPortalSignTexture(island, subtitleText, isTarget = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 148;
  const ctx = canvas.getContext('2d');

  ctx.beginPath();
  ctx.roundRect(12, 14, 456, 120, 28);
  ctx.fillStyle = isTarget ? 'rgba(254, 245, 223, 0.97)' : 'rgba(251, 248, 241, 0.95)';
  ctx.fill();
  ctx.lineWidth = isTarget ? 7 : 4;
  ctx.strokeStyle = isTarget ? '#e5a01d' : 'rgba(30, 36, 48, 0.16)';
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(28, 34, 14, 80, 7);
  ctx.fillStyle = island.accent;
  ctx.fill();

  ctx.fillStyle = '#1e2430';
  ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${island.icon} ${island.name}`, 58, 56, 390);

  ctx.fillStyle = isTarget ? '#9e6808' : '#546072';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subtitleText, 58, 98, 390);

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
    this.isTalkFocus = false;

    // Power-saving & thermal controls
    this.ecoMode = false;
    this.isPaused = false;
    this.isTabHidden = typeof document !== 'undefined' && document.hidden;
    this.lastRenderTime = 0;
    this.elapsedTime = 0;

    this.keys = new Set();
    this.waypoints = [];
    this.playerPos = new THREE.Vector3(0, 0, 2.2);
    this.playerFacing = Math.PI;
    this.walkCycle = 0;
    this.currentIslandId = 'plaza';
    this.nearbyNpcId = null;
    this.lastBlockedToastTime = 0;
    this.portalCooldownUntil = 0;

    this.cameraYaw = 0;
    this.targetCameraYaw = 0;
    this.cameraZoom = 1.0;
    this.currentLookAt = new THREE.Vector3(0, 1.15, 2.2);
    this.pointerDownPos = null;
    this.isDraggingCamera = false;

    this.objectiveTarget = null;

    this.npcEntries = new Map();
    this.starGates = new Map();
    this.portals = new Map();
    this.clouds = [];
    this.sakuraPetals = [];
    this.burstParticles = [];
    this.walkableMeshes = [];
    this.npcHitboxes = [];
    this.portalHitboxes = [];
    this.animatedProps = {};

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this._initScene();
    this._buildSkyAndClouds();
    this._buildWorldGeometry();
    this._buildBridgesGatesAndPortals();
    this._buildHubNpc();
    this._buildPlayer('sora');
    this._buildWayfindingArrow();
    this._buildClickMarker();
    this._bindEvents();

    this._animate = this._animate.bind(this);
    this._startLoop();
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#c8e8f8', 58, 145);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 220);
    this.camera.position.set(0, 11.5, 19.5);
    this.camera.lookAt(0, 1.0, 0);

    // Whisper-cool WebGL setup: low-power GPU preference, capped pixel ratio, zero heavy shadow maps!
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'low-power',
    });
    this.renderer.setSize(width, height);
    this._applyQualitySettings();
    this.renderer.shadowMap.enabled = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);

    // Warm Wind Waker / Ghibli sunlit lighting
    const hemi = new THREE.HemisphereLight('#ecfbff', '#e4c392', 1.2);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff4d8', 1.45);
    sun.position.set(24, 42, 20);
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#a7e0ff', 0.42);
    rim.position.set(-24, 16, -24);
    this.scene.add(rim);
  }

  _applyQualitySettings() {
    const maxDpr = this.ecoMode ? 1.0 : 1.25;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    if (this.sakuraPetals.length) {
      this.sakuraPetals.forEach((p) => {
        p.visible = !this.ecoMode;
      });
    }
  }

  setEcoMode(enabled) {
    this.ecoMode = Boolean(enabled);
    this._applyQualitySettings();
  }

  /**
   * Completely halts requestAnimationFrame rendering when inside full-screen scenes or Library (0% 3D GPU load!).
   */
  setPaused(paused) {
    this.isPaused = Boolean(paused);
    if (this.isPaused) {
      this._stopLoop();
    } else if (!this.isTabHidden) {
      this._startLoop();
    }
  }

  _startLoop() {
    if (this._rafId || this.isPaused || this.isTabHidden) return;
    this.lastRenderTime = performance.now();
    this._rafId = requestAnimationFrame(this._animate);
  }

  _stopLoop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _buildSkyAndClouds() {
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 4;
    skyCanvas.height = 512;
    const ctx = skyCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#2a84db');
    grad.addColorStop(0.36, '#65bcf5');
    grad.addColorStop(0.62, '#c5ecfc');
    grad.addColorStop(0.84, '#edf7fc');
    grad.addColorStop(1.0, '#dff0fa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 512);

    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(128, 20, 14),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(skyDome);

    // Lightweight sculpted toon clouds (14 clusters instead of 28 for clean low draw calls!)
    const cloudMat = createToonMaterial({ color: '#ffffff' });
    const puffGeo = new THREE.DodecahedronGeometry(1, 1);

    for (let i = 0; i < 14; i++) {
      const group = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        const r = 2.6 + ((i + p) % 3) * 0.9;
        puff.scale.set(r * 1.35, r * 0.56, r * 1.1);
        puff.position.set((p - 1) * 2.8, (p % 2) * 0.55, ((p * 5) % 3 - 1) * 1.0);
        group.add(puff);
      }
      const angle = (i / 14) * Math.PI * 2;
      const dist = 18 + (i % 4) * 12;
      group.position.set(
        Math.cos(angle) * dist,
        -9.5 - (i % 3) * 2.5,
        Math.sin(angle) * dist
      );
      group.userData = { speed: 0.3 + (i % 3) * 0.12, baseY: group.position.y, phase: i * 0.9 };
      this.scene.add(group);
      this.clouds.push(group);
    }

    // Light drifting sakura petals (14 petals, hidden in Eco Mode)
    const petalMat = new THREE.MeshBasicMaterial({
      color: '#ffb7c5',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const petalGeo = new THREE.PlaneGeometry(0.24, 0.15);
    for (let i = 0; i < 14; i++) {
      const petal = new THREE.Mesh(petalGeo, petalMat);
      petal.position.set(
        (Math.random() - 0.5) * 18,
        1.5 + Math.random() * 5.0,
        (Math.random() - 0.5) * 18
      );
      petal.userData = {
        vx: 0.3 + Math.random() * 0.25,
        vy: -0.22 - Math.random() * 0.2,
        phase: Math.random() * Math.PI * 2,
      };
      this.scene.add(petal);
      this.sakuraPetals.push(petal);
    }
  }

  _buildFloatingBase(radius, topMatParams, rimColor, rockColor = '#9b7154', segments = 8) {
    const group = new THREE.Group();
    const rockMat = createToonMaterial({ color: rockColor, flatShading: true });
    const rockDarkMat = createToonMaterial({ color: '#7a5740', flatShading: true });

    const underCone = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.96, radius * 0.24, 5.4, segments),
      rockMat
    );
    underCone.position.y = -3.1;
    group.add(underCone);

    const tipCone = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.4, 3.2, Math.max(5, segments - 2)),
      rockDarkMat
    );
    tipCone.rotation.x = Math.PI;
    tipCone.position.y = -6.9;
    group.add(tipCone);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.36, radius * 0.98, 0.74, segments),
      createToonMaterial({ color: rimColor })
    );
    rim.position.y = -0.34;
    group.add(rim);

    const topDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, 0.22, segments),
      createToonMaterial(topMatParams)
    );
    topDeck.position.y = -0.06;
    topDeck.userData.walkable = true;
    group.add(topDeck);
    this.walkableMeshes.push(topDeck);

    return group;
  }

  _buildLantern(x, z, parent) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const stone = createToonMaterial({ color: '#cec4b4' });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 6), stone);
    post.position.y = 0.45;
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.38, 0.38),
      new THREE.MeshBasicMaterial({ color: '#ffefc2' })
    );
    lamp.position.y = 1.05;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.34, 4), stone);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 1.38;
    const shadow = createBakedShadow(0.5);
    g.add(shadow, post, lamp, cap);
    parent.add(g);
  }

  _buildSakuraTree(x, z, parent, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.28, 1.6, 7),
      createToonMaterial({ color: '#6e4935' })
    );
    trunk.position.y = 0.8;
    g.add(createBakedShadow(1.15), trunk);

    const blossomMat = createToonMaterial({ color: '#f9a8c0' });
    const blossomLight = createToonMaterial({ color: '#ffd4e2' });
    [
      [0, 2.1, 0, 1.0, blossomMat],
      [-0.58, 1.82, 0.3, 0.68, blossomLight],
      [0.6, 1.86, -0.25, 0.72, blossomLight],
      [0.12, 2.45, -0.18, 0.62, blossomMat],
    ].forEach(([cx, cy, cz, r, mat]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      puff.position.set(cx, cy, cz);
      g.add(puff);
    });
    parent.add(g);
  }

  _buildToriiGate(x, z, rotY, parent, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);

    const redMat = createToonMaterial({ color: '#d94436' });
    const darkMat = createToonMaterial({ color: '#272d38' });

    const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.1, 8), redMat);
    pillarL.position.set(-1.35, 1.55, 0);
    const pillarR = pillarL.clone();
    pillarR.position.x = 1.35;

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.26, 0.36), redMat);
    topBeam.position.set(0, 3.1, 0);
    const capBeam = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.16, 0.44), darkMat);
    capBeam.position.set(0, 3.28, 0);
    const subBeam = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.18, 0.24), redMat);
    subBeam.position.set(0, 2.52, 0);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.14), darkMat);
    plaque.position.set(0, 2.82, 0);

    g.add(pillarL, pillarR, topBeam, capBeam, subBeam, plaque);
    parent.add(g);
  }

  _buildWorldGeometry() {
    const wallMat = createToonMaterial({ color: '#fcf5e6' });
    const woodMat = createToonMaterial({ map: getWoodPlankTexture() });
    const grassTex = getPainterlyGrassTexture();

    // -----------------------------------------------------------------------
    // 1. CENTRAL PLAZA (Painted golden flagstones + sakura + lanterns)
    // -----------------------------------------------------------------------
    const plaza = this._buildFloatingBase(
      8.8,
      { map: getFlagstoneTexture() },
      '#c88e46',
      '#9c6d4b',
      8
    );
    plaza.position.set(0, 0, 0);

    const centerTile = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 3.5, 0.14, 8),
      createToonMaterial({ color: '#f7ecda' })
    );
    centerTile.position.y = 0.02;
    plaza.add(centerTile);

    const emblem = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.11, 6, 24),
      createToonMaterial({ color: '#e3a532' })
    );
    emblem.rotation.x = Math.PI / 2;
    emblem.position.y = 0.1;
    plaza.add(emblem);

    const grassMat = createToonMaterial({ map: grassTex });
    [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].forEach((a) => {
      const gx = Math.cos(a) * 5.6;
      const gz = Math.sin(a) * 5.6;
      const patch = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.22, 6), grassMat);
      patch.position.set(gx, 0.08, gz);
      plaza.add(patch);
      this._buildLantern(gx * 0.88, gz * 0.88, plaza);
    });

    this._buildSakuraTree(-5.9, -4.7, plaza, 1.05);
    this._buildSakuraTree(5.9, -4.7, plaza, 0.96);
    this._buildSakuraTree(-5.8, 5.1, plaza, 0.86);
    this._buildSakuraTree(5.8, 5.1, plaza, 0.9);
    this._buildToriiGate(0, -7.2, 0, plaza, 0.95);
    this.scene.add(plaza);

    // -----------------------------------------------------------------------
    // 2. SKY LIBRARY (North — pagoda eaves, shoji lattice windows, knowledge orb)
    // -----------------------------------------------------------------------
    const library = this._buildFloatingBase(
      7.8,
      { map: getWoodPlankTexture(), color: '#f5e8cf' },
      '#7d5c3e',
      '#7f6353',
      8
    );
    library.position.set(0, 0, -24);

    const hall = new THREE.Group();
    hall.position.set(0, 0, -2.6);
    const roofMat = createToonMaterial({ map: getRoofTileTexture('#2c527a', '#1d3854') });
    const goldMat = createToonMaterial({ color: '#f0bc42' });
    const shojiMat = new THREE.MeshBasicMaterial({ map: getShojiTexture() });

    const baseStep = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 3.6), woodMat);
    baseStep.position.y = 0.22;
    hall.add(createBakedShadow(3.6), baseStep);

    const mainWalls = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.5, 2.9), wallMat);
    mainWalls.position.y = 1.65;
    hall.add(mainWalls);

    [-1.8, 0, 1.8].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.48, 0.08), shojiMat);
      win.position.set(wx, 1.65, 1.47);
      hall.add(win);
    });

    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(5.2, 1.5, 4), roofMat);
    roof1.rotation.y = Math.PI / 4;
    roof1.scale.set(1.16, 1, 0.74);
    roof1.position.y = 3.55;
    hall.add(roof1);

    const upperTier = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 1.8), wallMat);
    upperTier.position.y = 4.25;
    hall.add(upperTier);

    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.18, 4), roofMat);
    roof2.rotation.y = Math.PI / 4;
    roof2.scale.set(1.18, 1, 0.76);
    roof2.position.y = 5.25;
    hall.add(roof2);

    const orbGroup = new THREE.Group();
    orbGroup.position.set(0, 6.8, 0.3);
    const orbCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.95, 1),
      new THREE.MeshBasicMaterial({ color: '#7be0ff', transparent: true, opacity: 0.88 })
    );
    const orbRing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.06, 6, 22), goldMat);
    orbRing.rotation.x = Math.PI / 3;
    orbGroup.add(orbCore, orbRing);
    hall.add(orbGroup);
    this.animatedProps.libraryOrb = orbGroup;

    library.add(hall);
    this._buildLantern(-4.2, 2.8, library);
    this._buildLantern(4.2, 2.8, library);
    this._buildSakuraTree(-5.2, 0.4, library, 0.9);
    this._buildSakuraTree(5.2, 0.4, library, 0.9);
    this.scene.add(library);

    // -----------------------------------------------------------------------
    // 3. MATCHA CAFÉ (West — koi water rim + SPARKLING ANIMATED WATERFALL!)
    // -----------------------------------------------------------------------
    const cafe = this._buildFloatingBase(
      7.5,
      { map: getFlagstoneTexture(), color: '#faeed4' },
      '#358bcf',
      '#8c6c52',
      12
    );
    cafe.position.set(-24, 0, 0);

    const waterRing = new THREE.Mesh(
      new THREE.RingGeometry(6.0, 7.35, 24),
      new THREE.MeshBasicMaterial({ color: '#50c0ee', side: THREE.DoubleSide })
    );
    waterRing.rotation.x = -Math.PI / 2;
    waterRing.position.y = 0.065;
    cafe.add(waterRing);

    // Sparkling stylized waterfall spilling off the southern-west edge into the clouds!
    const waterfallTex = getWaterfallTexture();
    const waterfallMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 10.2),
      new THREE.MeshBasicMaterial({
        map: waterfallTex,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      })
    );
    waterfallMesh.position.set(-4.9, -5.0, 5.2);
    waterfallMesh.rotation.y = -Math.PI / 4;
    cafe.add(waterfallMesh);
    this.animatedProps.waterfallTex = waterfallTex;

    // Swirling mist puffs at the waterfall lip
    const mistMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.78 });
    [-0.6, 0, 0.65].forEach((offset, idx) => {
      const foam = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 + (idx % 2) * 0.2, 1), mistMat);
      foam.position.set(-4.9 + offset * 0.7, -0.25, 5.2 + offset * 0.5);
      cafe.add(foam);
    });

    const shop = new THREE.Group();
    shop.position.set(-2.2, 0, -1.5);
    shop.rotation.y = 0.55;
    shop.add(createBakedShadow(2.4));

    const shopBody = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.3, 2.8), wallMat);
    shopBody.position.y = 1.15;
    shop.add(shopBody);

    const shopWin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.15, 0.08), shojiMat);
    shopWin.position.set(0, 1.18, 1.42);
    shop.add(shopWin);

    const shopRoof = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 1.38, 4),
      createToonMaterial({ map: getRoofTileTexture('#2d7a54', '#1d5439') })
    );
    shopRoof.rotation.y = Math.PI / 4;
    shopRoof.scale.set(1.12, 1, 0.86);
    shopRoof.position.y = 2.95;
    shop.add(shopRoof);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, 1.05),
      createToonMaterial({ color: '#3b9b6a' })
    );
    awning.position.set(0, 1.85, 1.75);
    awning.rotation.x = 0.28;
    shop.add(awning);

    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.48, 0.72, 12),
      createToonMaterial({ color: '#fff8ee' })
    );
    cup.position.set(0, 3.85, 0);
    const matchaTop = new THREE.Mesh(
      new THREE.CircleGeometry(0.6, 12),
      createToonMaterial({ color: '#61b249' })
    );
    matchaTop.rotation.x = -Math.PI / 2;
    matchaTop.position.set(0, 4.22, 0);
    shop.add(cup, matchaTop);

    const buildTable = (tx, tz, parasolColor) => {
      const t = new THREE.Group();
      t.position.set(tx, 0, tz);
      t.add(createBakedShadow(1.0));
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.78, 6), woodMat);
      leg.position.y = 0.39;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 10), wallMat);
      top.position.y = 0.8;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), woodMat);
      pole.position.y = 1.6;
      const parasol = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 0.48, 8),
        createToonMaterial({ color: parasolColor })
      );
      parasol.position.y = 2.55;
      t.add(leg, top, pole, parasol);
      cafe.add(t);
    };
    buildTable(-1.6, 3.2, '#e05a47');
    buildTable(1.8, -3.5, '#e5a01d');
    cafe.add(shop);
    this.scene.add(cafe);

    // -----------------------------------------------------------------------
    // 4. LOCAL MARKET (East — painterly grass + shotengai stalls + lantern garlands!)
    // -----------------------------------------------------------------------
    const market = this._buildFloatingBase(
      7.5,
      { map: grassTex },
      '#468c3e',
      '#946d4c',
      10
    );
    market.position.set(24, 0, 0);

    const lane = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.4, 0.1, 8),
      createToonMaterial({ map: getFlagstoneTexture() })
    );
    lane.position.y = 0.03;
    market.add(lane);

    const buildStall = (sx, sz, ry, awningColor, accentColor) => {
      const stall = new THREE.Group();
      stall.position.set(sx, 0, sz);
      stall.rotation.y = ry;
      stall.add(createBakedShadow(1.65));

      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.92, 1.2), woodMat);
      counter.position.y = 0.46;
      stall.add(counter);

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
        createToonMaterial({ color: awningColor })
      );
      roof.position.set(0, 2.35, 0.08);
      roof.rotation.x = 0.14;
      stall.add(roof);

      for (let n = 0; n < 3; n++) {
        const cloth = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.52, 0.06),
          createToonMaterial({ color: n % 2 === 0 ? awningColor : accentColor })
        );
        cloth.position.set(-0.85 + n * 0.85, 1.98, 0.72);
        stall.add(cloth);
      }
      market.add(stall);
    };
    buildStall(2.4, -3.0, -0.55, '#d14a34', '#f7e9cf');
    buildStall(3.2, 1.6, -1.55, '#2b6190', '#f4cb5f');
    buildStall(-1.4, 3.9, 2.85, '#df8f2e', '#fff6df');

    // Overhead glowing festival paper lanterns across the market square!
    const redLanternMat = new THREE.MeshBasicMaterial({ color: '#ff7052' });
    const creamLanternMat = new THREE.MeshBasicMaterial({ color: '#fff0bd' });
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const lx = -2.2 + t * 5.2;
      const lz = -2.4 + t * 4.4;
      const ly = 3.2 - Math.sin(t * Math.PI) * 0.45;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        i % 2 === 0 ? redLanternMat : creamLanternMat
      );
      orb.position.set(lx, ly, lz);
      orb.scale.set(0.9, 1.15, 0.9);
      market.add(orb);
    }

    this._buildLantern(-2.8, -3.6, market);
    this.scene.add(market);

    // -----------------------------------------------------------------------
    // 5. SKY STATION (South — elevated rail platform + clock + sky train)
    // -----------------------------------------------------------------------
    const station = this._buildFloatingBase(
      7.6,
      { color: '#dde3ea' },
      '#5b738c',
      '#746c69',
      8
    );
    station.position.set(0, 0, 24);

    const tactileStrip = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.06, 0.42),
      createToonMaterial({ color: '#f5c738' })
    );
    tactileStrip.position.set(0, 0.08, 4.2);
    station.add(tactileStrip);

    const canopy = new THREE.Group();
    canopy.position.set(0, 0, 2.6);
    [-2.2, 2.2].forEach((px) => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 2.9, 6),
        createToonMaterial({ color: '#24476e' })
      );
      col.position.set(px, 1.45, 0);
      canopy.add(col);
    });
    const canopyRoof = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 0.24, 2.6),
      createToonMaterial({ color: '#38628f' })
    );
    canopyRoof.position.set(0, 2.95, 0);
    canopy.add(canopyRoof);

    const clockMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.52, 0.14, 14),
      new THREE.MeshBasicMaterial({ map: createClockTexture() })
    );
    clockMesh.rotation.x = Math.PI / 2;
    clockMesh.position.set(0, 3.45, -1.1);
    canopy.add(clockMesh);
    station.add(canopy);

    const trainGroup = new THREE.Group();
    trainGroup.position.set(0.4, 0.9, 6.4);
    const trainBodyMat = createToonMaterial({ color: '#f8fafd' });
    const trainStripeMat = createToonMaterial({ color: '#2f82d1' });
    const windowMat = new THREE.MeshBasicMaterial({ color: '#a8e0ff' });
    [-2.5, 2.5].forEach((cx) => {
      const car = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.75, 1.75), trainBodyMat);
      car.position.x = cx;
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

  _buildBridgesGatesAndPortals() {
    const plankMat = createToonMaterial({ map: getWoodPlankTexture() });
    const railMat = createToonMaterial({ color: '#8f5d32' });

    for (const bridge of BRIDGES) {
      const width = bridge.xMax - bridge.xMin;
      const length = bridge.zMax - bridge.zMin;
      const cx = (bridge.xMin + bridge.xMax) / 2;
      const cz = (bridge.zMin + bridge.zMax) / 2;

      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(cx, 0, cz);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.34, length), plankMat);
      deck.position.y = -0.15;
      deck.userData.walkable = true;
      bridgeGroup.add(deck);
      this.walkableMeshes.push(deck);

      if (bridge.orientation === 'vertical') {
        [-width / 2 + 0.14, width / 2 - 0.14].forEach((rx) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, length), railMat);
          rail.position.set(rx, 0.72, 0);
          bridgeGroup.add(rail);
          for (let p = -length / 2 + 1; p <= length / 2 - 1; p += 2.6) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 0.22), railMat);
            post.position.set(rx, 0.38, p);
            bridgeGroup.add(post);
          }
        });
      } else {
        [-length / 2 + 0.14, length / 2 - 0.14].forEach((rz) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, 0.18), railMat);
          rail.position.set(0, 0.72, rz);
          bridgeGroup.add(rail);
          for (let p = -width / 2 + 1; p <= width / 2 - 1; p += 2.6) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 0.22), railMat);
            post.position.set(p, 0.38, rz);
            bridgeGroup.add(post);
          }
        });
      }
      this.scene.add(bridgeGroup);

      if (bridge.gatePos) {
        const targetIsland = ISLAND_BY_ID[bridge.targetIslandId];
        const gateGroup = new THREE.Group();
        gateGroup.position.set(bridge.gatePos.x, 0, bridge.gatePos.z);
        gateGroup.rotation.y = bridge.gatePos.rotY;

        const pillarMat = createToonMaterial({ color: '#d94436' });
        const goldMat = createToonMaterial({ color: '#ffd24d', emissive: '#e59a18', emissiveIntensity: 0.3 });

        const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.2, 8), pillarMat);
        pL.position.set(-1.85, 1.6, 0);
        const pR = pL.clone();
        pR.position.x = 1.85;
        const archBeam = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.26, 0.34), pillarMat);
        archBeam.position.set(0, 3.2, 0);
        gateGroup.add(pL, pR, archBeam);

        const barrier = new THREE.Mesh(
          new THREE.PlaneGeometry(3.45, 2.9),
          new THREE.MeshBasicMaterial({
            color: '#ffd966',
            transparent: true,
            opacity: 0.34,
            side: THREE.DoubleSide,
          })
        );
        barrier.position.set(0, 1.5, 0);
        gateGroup.add(barrier);

        const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.68, 0.32, 5), {
          depth: 0.22,
          bevelEnabled: true,
          bevelThickness: 0.06,
          bevelSize: 0.05,
          bevelSegments: 1,
        });
        starGeo.center();
        const starMesh = new THREE.Mesh(starGeo, goldMat);
        starMesh.position.set(0, 1.85, 0);
        gateGroup.add(starMesh);

        const badgeSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: createGateBadgeTexture(targetIsland.requiredStars, targetIsland.name),
            transparent: true,
            depthTest: true,
          })
        );
        badgeSprite.scale.set(2.5, 0.96, 1);
        badgeSprite.position.set(0, 3.75, 0);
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

    for (const island of ISLANDS) {
      if (!island.portalPos) continue;
      const portalGroup = new THREE.Group();
      portalGroup.position.set(island.portalPos.x, 0, island.portalPos.z);

      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(1.45, 1.95, 24),
        new THREE.MeshBasicMaterial({
          color: island.accent,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        })
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.08;

      const innerPad = new THREE.Mesh(
        new THREE.CircleGeometry(1.42, 24),
        new THREE.MeshBasicMaterial({
          color: '#fff6d6',
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
        })
      );
      innerPad.rotation.x = -Math.PI / 2;
      innerPad.position.y = 0.07;

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.75, 2.2, 18, 1, true),
        new THREE.MeshBasicMaterial({
          color: island.accent,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beam.position.y = 1.1;

      const signSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createPortalSignTexture(island, 'Step in to enter', false),
          transparent: true,
          depthTest: false,
        })
      );
      signSprite.scale.set(4.0, 1.22, 1);
      signSprite.position.set(0, 3.0, 0);
      signSprite.renderOrder = 21;

      const hitbox = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.1, 3.4, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 1.7;
      hitbox.userData.portalIslandId = island.id;
      this.portalHitboxes.push(hitbox);

      portalGroup.add(outerRing, innerPad, beam, signSprite, hitbox);
      this.scene.add(portalGroup);
      this.portals.set(island.id, {
        island,
        group: portalGroup,
        outerRing,
        innerPad,
        beam,
        signSprite,
      });
    }
  }

  _buildHubNpc() {
    for (const npc of HUB_NPCS) {
      const char = buildChibiCharacter(npc.appearance);
      char.root.position.set(npc.position.x, 0, npc.position.z);
      char.root.rotation.y = npc.facing;

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.68, 0.92, 20),
        new THREE.MeshBasicMaterial({
          color: '#e5a01d',
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      char.root.add(ring);

      const hitbox = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 2.9, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 1.45;
      hitbox.userData.npcId = npc.id;
      char.root.add(hitbox);
      this.npcHitboxes.push(hitbox);

      const label = buildNpcLabelSprite({
        name: npc.name,
        jpName: npc.jpName,
        badgeText: 'GUIDE',
        badgeColor: '#d97724',
      });
      char.root.add(label);

      this.scene.add(char.root);
      this.npcEntries.set(npc.id, { npc, char, ring, label });
    }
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

  _buildWayfindingArrow() {
    const pivot = new THREE.Group();
    const arrowMat = createToonMaterial({
      color: '#ffd24d',
      emissive: '#e59a18',
      emissiveIntensity: 0.45,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 4), arrowMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, 0.28, 1.45);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.35), arrowMat);
    stem.position.set(0, 0.28, 1.0);
    pivot.add(cone, stem);

    this.scene.add(pivot);
    this.guideArrow = pivot;
  }

  _buildClickMarker() {
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.52, 20),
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
    this._onVisibilityChange = () => {
      this.isTabHidden = document.hidden;
      if (this.isTabHidden) {
        this._stopLoop();
      } else if (!this.isPaused) {
        this._startLoop();
      }
    };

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
        this.waypoints = [];
        this.clickMarker.visible = false;
      } else if (code === 'KeyR') {
        this.targetCameraYaw = 0;
        this.cameraZoom = 1.0;
      } else if ((code === 'KeyE' || code === 'Space') && this.nearbyNpcId) {
        e.preventDefault();
        this.callbacks.onNpcInteract?.(this.nearbyNpcId);
      }
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onPointerDown = (e) => {
      if (!this.inputEnabled || (e.button !== 0 && e.button !== 2)) return;
      this.pointerDownPos = { x: e.clientX, y: e.clientY, lastX: e.clientX };
      this.isDraggingCamera = false;
    };

    this._onPointerMove = (e) => {
      if (!this.inputEnabled || !this.pointerDownPos) return;
      const totalDx = e.clientX - this.pointerDownPos.x;
      const totalDy = e.clientY - this.pointerDownPos.y;
      if (!this.isDraggingCamera && Math.hypot(totalDx, totalDy) > 6) {
        this.isDraggingCamera = true;
      }
      if (this.isDraggingCamera) {
        const stepDx = e.clientX - this.pointerDownPos.lastX;
        this.targetCameraYaw -= stepDx * 0.0068;
        this.pointerDownPos.lastX = e.clientX;
      }
    };

    this._onPointerUp = (e) => {
      if (!this.pointerDownPos) return;
      const wasDrag = this.isDraggingCamera;
      this.pointerDownPos = null;
      this.isDraggingCamera = false;

      if (!this.inputEnabled || wasDrag || e.button !== 0) return;

      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      const npcHits = this.raycaster.intersectObjects(this.npcHitboxes, false);
      if (npcHits.length > 0) {
        const npcId = npcHits[0].object.userData.npcId;
        const entry = this.npcEntries.get(npcId);
        if (entry) {
          const dist = Math.hypot(
            this.playerPos.x - entry.npc.position.x,
            this.playerPos.z - entry.npc.position.z
          );
          if (dist <= 3.6) {
            this.waypoints = [];
            this.clickMarker.visible = false;
            this.callbacks.onNpcInteract?.(npcId);
          } else {
            this.waypoints = [{ x: entry.npc.position.x, z: entry.npc.position.z, interactNpcId: npcId }];
            this.clickMarker.position.set(entry.npc.position.x, 0.08, entry.npc.position.z);
            this.clickMarker.visible = true;
          }
          return;
        }
      }

      const portalHits = this.raycaster.intersectObjects(this.portalHitboxes, false);
      if (portalHits.length > 0) {
        this.walkToIslandPortal(portalHits[0].object.userData.portalIslandId);
        return;
      }

      const groundHits = this.raycaster.intersectObjects(this.walkableMeshes, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        const evalRes = evaluateWalkable(pt.x, pt.z, this.unlockedIslands);
        if (evalRes.walkable) {
          this.waypoints = [{ x: pt.x, z: pt.z, interactNpcId: null }];
          this.clickMarker.position.set(pt.x, 0.08, pt.z);
          this.clickMarker.visible = true;
        } else if (evalRes.blockedByIslandId) {
          this._notifyLockedGate(evalRes.blockedByIslandId);
        }
      }
    };

    this._onWheel = (e) => {
      if (!this.inputEnabled) return;
      this.cameraZoom = THREE.MathUtils.clamp(this.cameraZoom + e.deltaY * 0.00045, 0.78, 1.35);
    };

    this._onContextMenu = (e) => e.preventDefault();

    document.addEventListener('visibilitychange', this._onVisibilityChange);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.renderer.domElement.addEventListener('wheel', this._onWheel, { passive: true });
    this.renderer.domElement.addEventListener('contextmenu', this._onContextMenu);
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
      this.waypoints = [];
      this.clickMarker.visible = false;
      this.pointerDownPos = null;
      this.isDraggingCamera = false;
    }
  }

  setPreviewMode(preview) {
    this.isPreviewMode = preview;
  }

  setTalkFocus(focused) {
    this.isTalkFocus = focused;
  }

  walkToIslandPortal(islandId) {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return false;
    if (!this.unlockedIslands.has(islandId)) {
      this._notifyLockedGate(islandId);
      return false;
    }
    if (!island.portalPos) {
      this.waypoints = [{ x: 0, z: 2.2, interactNpcId: null }];
      this.clickMarker.position.set(0, 0.08, 2.2);
      this.clickMarker.visible = true;
      return true;
    }

    const queue = [];
    const distFromCenter = Math.hypot(this.playerPos.x, this.playerPos.z);
    const sameQuadrant =
      (islandId === 'library' && Math.abs(this.playerPos.x) < 1.8 && this.playerPos.z < 0) ||
      (islandId === 'station' && Math.abs(this.playerPos.x) < 1.8 && this.playerPos.z > 0) ||
      (islandId === 'cafe' && Math.abs(this.playerPos.z) < 1.8 && this.playerPos.x < 0) ||
      (islandId === 'market' && Math.abs(this.playerPos.z) < 1.8 && this.playerPos.x > 0);

    if (!sameQuadrant && distFromCenter > 2.2) {
      queue.push({ x: 0, z: 0.6, interactNpcId: null });
    }
    queue.push({ x: island.portalPos.x, z: island.portalPos.z, interactNpcId: null });

    this.waypoints = queue;
    this.clickMarker.position.set(island.portalPos.x, 0.08, island.portalPos.z);
    this.clickMarker.visible = true;
    return true;
  }

  returnFromIsland(islandId) {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return;
    const pos = island.exitPos || { x: 0, z: 2.2 };
    this.playerPos.set(pos.x, 0, pos.z);
    this.player.root.position.copy(this.playerPos);
    this.playerFacing = Math.atan2(-pos.x, -pos.z);
    this.player.root.rotation.y = this.playerFacing;
    this.waypoints = [];
    this.clickMarker.visible = false;
    this.portalCooldownUntil = performance.now() + 900;
    this._updateIslandDetection();
  }

  warpToIsland(islandId) {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return false;
    if (!this.unlockedIslands.has(islandId)) {
      this._notifyLockedGate(islandId);
      return false;
    }
    const pos = island.spawn || { x: 0, z: 2.2 };
    this.playerPos.set(pos.x, 0, pos.z);
    this.player.root.position.copy(this.playerPos);
    this.waypoints = [];
    this.clickMarker.visible = false;
    this._spawnStarBurst(this.playerPos.x, 1.0, this.playerPos.z, 12);
    this._updateIslandDetection();
    return true;
  }

  syncProgress(state, objective = null, celebrateIslandIds = []) {
    this.objectiveTarget = objective;
    const nextUnlocked = new Set();
    const totalStars = getTotalStars(state);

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
          this._spawnStarBurst(gate.group.position.x, 1.8, gate.group.position.z, 24);
        }
      }

      const portal = this.portals.get(island.id);
      if (portal) {
        portal.group.visible = unlocked;
        const isTarget = objective?.targetIslandId === island.id;
        let sub = 'Step in to enter';
        if (island.type === 'library') {
          sub = 'Always Open • Study & Archive';
        } else {
          const st = getIslandStars(island.id, state);
          sub = isTarget ? `★ NEXT GOAL (${st.earned}/${st.total} ★)` : `Enter Scene • ★ ${st.earned}/${st.total}`;
        }
        const nextTex = createPortalSignTexture(island, sub, isTarget);
        portal.signSprite.material.map?.dispose();
        portal.signSprite.material.map = nextTex;
        portal.signSprite.material.needsUpdate = true;
        portal.outerRing.material.color.set(isTarget ? '#e5a01d' : island.accent);
        portal.beam.material.color.set(isTarget ? '#f5b82e' : island.accent);
      }
    }
    this.unlockedIslands = nextUnlocked;
  }

  _spawnStarBurst(x, y, z, count = 20) {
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

  _animate(now) {
    if (this.isPaused || this.isTabHidden) {
      this._rafId = null;
      return;
    }
    this._rafId = requestAnimationFrame(this._animate);

    // Smart thermal frame pacing:
    // Active moving/orbiting -> ~45fps (30fps in Eco Mode); Idle standing still -> ~24fps!
    const isActivelyInteracting =
      this.keys.size > 0 ||
      this.waypoints.length > 0 ||
      this.isDraggingCamera ||
      this.burstParticles.length > 0 ||
      Math.abs(this.targetCameraYaw - this.cameraYaw) > 0.005;

    const minFrameMs = this.ecoMode
      ? isActivelyInteracting
        ? 33
        : 55
      : isActivelyInteracting
        ? 22
        : 40;

    const elapsedMs = now - this.lastRenderTime;
    if (elapsedMs < minFrameMs) return;
    this.lastRenderTime = now;

    const dt = Math.min(elapsedMs / 1000, 0.06);
    this.elapsedTime += dt;
    const t = this.elapsedTime;

    this.cameraYaw += (this.targetCameraYaw - this.cameraYaw) * Math.min(1, dt * 10);

    // 1. Player movement
    let vx = 0;
    let vz = 0;
    const speed = 7.6;

    if (this.inputEnabled) {
      let inputX = 0;
      let inputZ = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputZ -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputZ += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;

      if (inputX !== 0 || inputZ !== 0) {
        const len = Math.hypot(inputX, inputZ);
        inputX /= len;
        inputZ /= len;
        const cosY = Math.cos(this.cameraYaw);
        const sinY = Math.sin(this.cameraYaw);
        vx = (inputX * cosY + inputZ * sinY) * speed;
        vz = (-inputX * sinY + inputZ * cosY) * speed;
      } else if (this.waypoints.length > 0) {
        const wp = this.waypoints[0];
        const dx = wp.x - this.playerPos.x;
        const dz = wp.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        const stopDist = wp.interactNpcId ? 2.1 : 0.45;
        if (dist <= stopDist) {
          this.waypoints.shift();
          if (this.waypoints.length === 0) {
            this.clickMarker.visible = false;
            if (wp.interactNpcId) this.callbacks.onNpcInteract?.(wp.interactNpcId);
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
        this.waypoints = [];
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
      this.player.bodyRoot.position.y = Math.sin(t * 2.6) * 0.03;
    }

    this._updateIslandDetection();

    if (this.inputEnabled && performance.now() > this.portalCooldownUntil) {
      const enteredIslandId = detectEnteredPortal(this.playerPos.x, this.playerPos.z, this.unlockedIslands);
      if (enteredIslandId) {
        this.waypoints = [];
        this.clickMarker.visible = false;
        this.callbacks.onEnterIslandScene?.(enteredIslandId);
      }
    }

    // Guide Hana proximity
    let closestNpcId = null;
    for (const [npcId, entry] of this.npcEntries.entries()) {
      const dist = Math.hypot(
        this.playerPos.x - entry.npc.position.x,
        this.playerPos.z - entry.npc.position.z
      );
      entry.char.bodyRoot.position.y = Math.sin(t * 2.4) * 0.035;
      entry.ring.scale.setScalar(1 + Math.sin(t * 3.0) * 0.06);

      if (dist < 5.0) {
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
      if (dist < 3.2) closestNpcId = npcId;
    }

    if (closestNpcId !== this.nearbyNpcId) {
      this.nearbyNpcId = closestNpcId;
      this.callbacks.onNearbyNpcChange?.(closestNpcId);
    }

    // Wayfinding golden pointer
    if (this.objectiveTarget?.targetPos && !this.isPreviewMode && !this.isTalkFocus) {
      const tx = this.objectiveTarget.targetPos.x;
      const tz = this.objectiveTarget.targetPos.z;
      const dist = Math.hypot(tx - this.playerPos.x, tz - this.playerPos.z);
      this.guideArrow.visible = dist > 2.8;
      if (this.guideArrow.visible) {
        this.guideArrow.position.set(this.playerPos.x, Math.sin(t * 4) * 0.08, this.playerPos.z);
        this.guideArrow.rotation.y = Math.atan2(tx - this.playerPos.x, tz - this.playerPos.z);
      }
    } else {
      this.guideArrow.visible = false;
    }

    // Animate waterfall UV scroll, portals, Star Gates, clouds, petals
    if (this.animatedProps.waterfallTex) {
      this.animatedProps.waterfallTex.offset.y = (t * 0.65) % 1;
    }

    for (const [id, portal] of this.portals.entries()) {
      if (!portal.group.visible) continue;
      const isTarget = this.objectiveTarget?.targetIslandId === id;
      portal.outerRing.scale.setScalar(1 + Math.sin(t * (isTarget ? 4.2 : 2.5)) * (isTarget ? 0.1 : 0.05));
      portal.beam.material.opacity = (isTarget ? 0.24 : 0.12) + Math.sin(t * 3.2) * 0.05;
      portal.signSprite.position.y = 3.0 + Math.sin(t * 2.0) * 0.11;
    }

    for (const gate of this.starGates.values()) {
      if (!gate.unlocked) {
        gate.starMesh.rotation.y = t * 1.8;
        gate.starMesh.position.y = 1.85 + Math.sin(t * 3.0) * 0.15;
      }
    }

    if (this.animatedProps.libraryOrb) {
      this.animatedProps.libraryOrb.rotation.y = t * 0.8;
      this.animatedProps.libraryOrb.position.y = 6.8 + Math.sin(t * 2.0) * 0.2;
    }
    if (this.animatedProps.skyTrain) {
      this.animatedProps.skyTrain.position.y = 0.9 + Math.sin(t * 1.7) * 0.07;
    }

    for (const cloud of this.clouds) {
      cloud.position.x += cloud.userData.speed * dt;
      if (cloud.position.x > 64) cloud.position.x = -64;
    }

    if (!this.ecoMode) {
      for (const petal of this.sakuraPetals) {
        petal.position.x += petal.userData.vx * dt;
        petal.position.y += petal.userData.vy * dt;
        petal.rotation.x = t * 1.5 + petal.userData.phase;
        if (petal.position.y < 0.2 || petal.position.x > 13) {
          petal.position.set(-11 + Math.random() * 16, 5.5 + Math.random() * 3, (Math.random() - 0.5) * 16);
        }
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
      p.material.opacity = Math.max(0, p.userData.life);
      if (p.userData.life <= 0) {
        this.scene.remove(p);
        p.geometry.dispose();
        p.material.dispose();
        this.burstParticles.splice(i, 1);
      }
    }

    if (this.clickMarker.visible) {
      this.clickMarker.scale.setScalar(1 + Math.sin(t * 8) * 0.15);
    }

    // Cozy 3/4 Follow Camera
    if (this.isPreviewMode) {
      const sway = Math.sin(t * 0.2) * 0.28;
      const dist = 20.5;
      this.camera.position.set(Math.sin(sway) * dist, 11.8, Math.cos(sway) * dist);
      this.currentLookAt.set(0, 1.0, -3.2);
      this.camera.lookAt(this.currentLookAt);
    } else if (this.isTalkFocus) {
      const hana = HUB_NPCS[0].position;
      const midX = (this.playerPos.x + hana.x) * 0.5;
      const midZ = (this.playerPos.z + hana.z) * 0.5;
      const desiredX = midX + Math.sin(this.cameraYaw) * 6.4;
      const desiredZ = midZ + Math.cos(this.cameraYaw) * 6.4;
      this.camera.position.lerp(new THREE.Vector3(desiredX, 4.1, desiredZ), Math.min(1, dt * 6));
      this.currentLookAt.lerp(new THREE.Vector3(midX, 1.25, midZ), Math.min(1, dt * 7));
      this.camera.lookAt(this.currentLookAt);
    } else {
      const dist = 13.4 * this.cameraZoom;
      const height = 9.0 * this.cameraZoom;
      const desiredX = this.playerPos.x + Math.sin(this.cameraYaw) * dist;
      const desiredZ = this.playerPos.z + Math.cos(this.cameraYaw) * dist;

      this.camera.position.x += (desiredX - this.camera.position.x) * Math.min(1, dt * 7);
      this.camera.position.y += (height - this.camera.position.y) * Math.min(1, dt * 7);
      this.camera.position.z += (desiredZ - this.camera.position.z) * Math.min(1, dt * 7);

      const targetLook = new THREE.Vector3(this.playerPos.x, 1.15, this.playerPos.z);
      this.currentLookAt.lerp(targetLook, Math.min(1, dt * 8));
      this.camera.lookAt(this.currentLookAt);
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this._stopLoop();
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.renderer.domElement.removeEventListener('wheel', this._onWheel);
    this.renderer.domElement.removeEventListener('contextmenu', this._onContextMenu);
    this.renderer.dispose();
  }
}
