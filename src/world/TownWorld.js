import {
  AVATAR_BY_ID,
  HUB_NPCS,
  ISLANDS,
  ISLAND_BY_ID,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../data/worldConfig.js';
import { getIslandStars, getTotalStars, getTownGrowthStage } from '../engine/gameState.js';
import {
  PALETTE,
  createPaperGrainCanvas,
  createSeededRng,
  drawBambooCluster,
  drawBicycle,
  drawCartoCharacter,
  drawCrossingGate,
  drawEnodenTram,
  drawGouacheBlob,
  drawHydrangeaBush,
  drawMossBoulder,
  drawNappingCat,
  drawPainterlyBuilding,
  drawPainterlyTree,
  drawRedPostbox,
  drawShibaInu,
  drawSoftShadow,
  drawStoneLantern,
  drawTeaUmbrellaSet,
  drawToriiGate,
  drawVendingMachine,
  drawWoodenBench,
  drawWoodenSignpost,
} from './painterlyDraw.js';
import {
  CANAL_BRIDGES,
  MARKET_GATE_X,
  OCEAN_PIER_RECT,
  STATION_GATE_Y,
  detectCurrentDistrict,
  detectEnteredPortal,
  evaluateWalkable,
  getCanalCenterX,
  getCanalHalfWidth,
  getCoastlineY,
  resolveMovement,
} from './townBounds.js';

/**
 * Carto-inspired 3x-sized seamless scrolling coastal Japanese town (pure 2D Canvas, zero WebGL!).
 * Pre-bakes rich painterly gouache terrain + cold-press watercolor paper grain onto an offscreen
 * 2800x2000 canvas so gameplay stays ice-cold (~2-3% CPU) while bursting with handcrafted detail.
 */
export class TownWorld {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-label', 'KotoSky painterly coastal Japanese town');
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    // Offscreen cached watercolor paper grain & static terrain bake
    this.paperGrainCanvas = createPaperGrainCanvas(220);
    this.terrainCache = document.createElement('canvas');
    this.terrainCache.width = WORLD_WIDTH;
    this.terrainCache.height = WORLD_HEIGHT;
    this.terrainCtx = this.terrainCache.getContext('2d');
    this.bakedLevelKey = '';

    this.unlockedDistricts = new Set(['plaza', 'library', 'cafe']);
    this.stateSnapshot = null;
    this.townLevel = 1;
    this.totalStars = 0;
    this.objectiveTarget = null;

    this.inputEnabled = false;
    this.isPreviewMode = true;
    this.isTalkFocus = false;
    this.ecoMode = false;
    this.isPaused = false;
    this.isTabHidden = typeof document !== 'undefined' && document.hidden;

    this.keys = new Set();
    this.waypoints = [];
    this.playerX = ISLAND_BY_ID.plaza.spawn.x;
    this.playerY = ISLAND_BY_ID.plaza.spawn.y;
    this.playerFacingLeft = false;
    this.walkPhase = 0;
    this.isMoving = false;
    this.stepAccum = 0;
    this.avatarId = 'sora';
    this.currentDistrictId = 'plaza';
    this.nearbyNpcId = null;

    // Smooth scrolling camera centered around player (clamped inside 2800x2000 world)
    this.camX = this.playerX;
    this.camY = this.playerY - 40;
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.panOffsetX = 0;
    this.panOffsetY = 0;
    this.dragState = null;

    this.clickMarker = null;
    this.portalCooldownUntil = 0;
    this.lastBlockedToastTime = 0;
    this.celebrationPetals = [];

    this.elapsedTime = 0;
    this.lastFrameTime = 0;
    this._rafId = null;

    // Ambient drifting sakura petals across the sunlit town
    const rng = createSeededRng(909);
    this.petals = [];
    for (let i = 0; i < 42; i++) {
      this.petals.push({
        x: rng() * WORLD_WIDTH,
        y: rng() * WORLD_HEIGHT,
        r: 2.5 + rng() * 2.8,
        speedX: 10 + rng() * 14,
        speedY: 7 + rng() * 10,
        phase: rng() * Math.PI * 2,
        rot: rng() * Math.PI,
      });
    }

    // Swimming koi fish in the Kurashiki willow canal
    this.koiFish = [
      { yBase: 480, amp: 90, speed: 0.38, phase: 0.2, offset: -12, color: '#e66a42' },
      { yBase: 820, amp: 85, speed: 0.34, phase: 1.8, offset: 14, color: '#f7efe0' },
      { yBase: 1210, amp: 105, speed: 0.41, phase: 3.1, offset: -8, color: '#df5c3a' },
      { yBase: 1460, amp: 80, speed: 0.35, phase: 4.5, offset: 12, color: '#f2a849' },
    ];

    // Strolling townsfolk (grow with Town Level!)
    this.residents = [
      {
        minLevel: 2,
        from: { x: 1920, y: 1080 },
        to: { x: 2440, y: 1080 },
        speed: 0.14,
        phase: 0.3,
        appearance: {
          hair: '#3a2d28',
          hairHighlight: '#614c44',
          outfit: '#d47c4a',
          trim: '#faf0dc',
          accent: '#f2d079',
          skin: '#f7d8bc',
          style: 'bob_bun',
        },
        hasDog: false,
      },
      {
        minLevel: 3,
        from: { x: 1120, y: 1645 },
        to: { x: 1760, y: 1645 },
        speed: 0.12,
        phase: 2.1,
        appearance: {
          hair: '#4a3327',
          hairHighlight: '#735140',
          outfit: '#4d7ea6',
          trim: '#f7eedc',
          accent: '#e6b85c',
          skin: '#f5d4b6',
          style: 'messy',
        },
        hasDog: false,
      },
      {
        minLevel: 4,
        from: { x: 560, y: 1165 },
        to: { x: 755, y: 1425 },
        speed: 0.13,
        phase: 4.0,
        appearance: {
          hair: '#2f2926',
          hairHighlight: '#544a45',
          outfit: '#4f8a67',
          trim: '#faf1dd',
          accent: '#e59256',
          skin: '#f8dcc2',
          style: 'topknot',
        },
        hasDog: true,
      },
    ];

    // Pre-generate static decorative forest, willow, bamboo, and boulder placements
    this._buildScenicCatalog();
    this._bakeTerrain();
    this._handleResize();
    this._bindEvents();
    this._animate = this._animate.bind(this);
    this._startLoop();
  }

  _buildScenicCatalog() {
    this.trees = [
      // Weeping willows gracefully lining the Kurashiki Canal
      { x: 792, y: 815, type: 'willow', scale: 1.08, seed: 11 },
      { x: 762, y: 1165, type: 'willow', scale: 1.05, seed: 12 },
      { x: 960, y: 1245, type: 'willow', scale: 1.02, seed: 13 },
      { x: 755, y: 1455, type: 'willow', scale: 1.0, seed: 14 },
      { x: 965, y: 745, type: 'willow', scale: 0.96, seed: 15 },
      { x: 765, y: 455, type: 'willow', scale: 1.0, seed: 16 },

      // Sakura trees framing Central Square, Hillside Library & Matcha Café
      { x: 1145, y: 880, type: 'sakura', scale: 1.12, seed: 21 },
      { x: 1650, y: 875, type: 'sakura', scale: 1.08, seed: 22 },
      { x: 1180, y: 1195, type: 'sakura', scale: 1.04, seed: 23 },
      { x: 1635, y: 1200, type: 'sakura', scale: 1.05, seed: 24 },
      { x: 1175, y: 345, type: 'sakura', scale: 1.15, seed: 25 },
      { x: 1645, y: 345, type: 'sakura', scale: 1.12, seed: 26 },
      { x: 300, y: 890, type: 'sakura', scale: 1.12, seed: 27 },
      { x: 645, y: 830, type: 'sakura', scale: 0.96, seed: 28 },
      { x: 245, y: 1185, type: 'sakura', scale: 1.06, seed: 29 },
      { x: 1930, y: 1235, type: 'sakura', scale: 1.05, seed: 30 },
      { x: 2540, y: 1180, type: 'sakura', scale: 1.12, seed: 31 },
      { x: 2575, y: 785, type: 'sakura', scale: 1.04, seed: 32 },

      // Warm Kamakura coastal pines & autumn maples across outer meadows
      { x: 230, y: 430, type: 'pine', scale: 1.18, seed: 41 },
      { x: 405, y: 345, type: 'autumn', scale: 1.05, seed: 42 },
      { x: 650, y: 270, type: 'pine', scale: 1.12, seed: 43 },
      { x: 1020, y: 215, type: 'pine', scale: 1.08, seed: 44 },
      { x: 1810, y: 240, type: 'pine', scale: 1.15, seed: 45 },
      { x: 2050, y: 260, type: 'autumn', scale: 1.08, seed: 46 },
      { x: 2380, y: 315, type: 'pine', scale: 1.16, seed: 47 },
      { x: 2610, y: 470, type: 'pine', scale: 1.1, seed: 48 },
      { x: 215, y: 1520, type: 'pine', scale: 1.06, seed: 49 },
      { x: 485, y: 1620, type: 'pine', scale: 0.98, seed: 50 },
      { x: 1045, y: 1485, type: 'pine', scale: 0.96, seed: 51 },
      { x: 2120, y: 1470, type: 'pine', scale: 1.02, seed: 52 },
      { x: 2520, y: 1495, type: 'pine', scale: 1.12, seed: 53 },
      { x: 1755, y: 690, type: 'autumn', scale: 0.95, seed: 54 },
      { x: 1120, y: 675, type: 'pine', scale: 0.94, seed: 55 },
    ];

    this.bamboos = [
      { x: 1190, y: 500, scale: 1.08, seed: 61 },
      { x: 1245, y: 470, scale: 1.0, seed: 62 },
      { x: 1555, y: 475, scale: 1.05, seed: 63 },
      { x: 1615, y: 510, scale: 1.12, seed: 64 },
      { x: 460, y: 510, scale: 1.06, seed: 65 },
      { x: 695, y: 515, scale: 1.02, seed: 66 },
      { x: 1855, y: 480, scale: 1.08, seed: 67 },
      { x: 2365, y: 500, scale: 1.05, seed: 68 },
      { x: 195, y: 695, scale: 1.04, seed: 69 },
    ];

    this.boulders = [
      { x: 1265, y: 585, scale: 1.15, seed: 71 },
      { x: 1538, y: 585, scale: 1.18, seed: 72 },
      { x: 1090, y: 580, scale: 1.0, seed: 73 },
      { x: 1710, y: 582, scale: 1.08, seed: 74 },
      { x: 485, y: 585, scale: 0.95, seed: 75 },
      { x: 678, y: 585, scale: 0.98, seed: 76 },
      { x: 295, y: 1665, scale: 1.25, seed: 77 },
      { x: 645, y: 1695, scale: 0.92, seed: 78 },
      { x: 2435, y: 1675, scale: 1.32, seed: 79 },
      { x: 2510, y: 1705, scale: 0.95, seed: 80 },
    ];

    // Iconic Kamakura pastel hydrangea bushes (紫陽花) enriching meadows, lanes & canal banks!
    this.hydrangeas = [
      { x: 1125, y: 940, tone: 'blue', scale: 1.05, seed: 91 },
      { x: 1675, y: 945, tone: 'lavender', scale: 1.0, seed: 92 },
      { x: 1130, y: 1115, tone: 'pink', scale: 0.96, seed: 93 },
      { x: 1685, y: 1125, tone: 'blue', scale: 1.04, seed: 94 },
      { x: 1765, y: 830, tone: 'lavender', scale: 1.1, seed: 95 },
      { x: 1795, y: 1165, tone: 'blue', scale: 1.02, seed: 96 },
      { x: 1035, y: 1145, tone: 'lavender', scale: 1.05, seed: 97 },
      { x: 1035, y: 890, tone: 'blue', scale: 1.0, seed: 98 },
      { x: 1270, y: 745, tone: 'blue', scale: 1.02, seed: 99 },
      { x: 1525, y: 745, tone: 'lavender', scale: 1.04, seed: 100 },
      { x: 1255, y: 425, tone: 'blue', scale: 0.96, seed: 101 },
      { x: 1550, y: 425, tone: 'pink', scale: 0.96, seed: 102 },
      { x: 705, y: 1085, tone: 'blue', scale: 1.02, seed: 103 },
      { x: 355, y: 1045, tone: 'lavender', scale: 0.98, seed: 104 },
      { x: 1165, y: 1410, tone: 'blue', scale: 1.0, seed: 105 },
      { x: 1665, y: 1425, tone: 'lavender', scale: 1.02, seed: 106 },
      { x: 1965, y: 1165, tone: 'pink', scale: 0.98, seed: 107 },
      { x: 2350, y: 1155, tone: 'blue', scale: 1.04, seed: 108 },
    ];
  }

  /**
   * Pre-bakes the entire 2800x2000 painterly gouache terrain + paper grain onto an offscreen canvas!
   * Runs once at startup (~40ms) and only re-bakes when the town grows to a new level.
   */
  _bakeTerrain() {
    const key = `${this.townLevel}:${[...this.unlockedDistricts].sort().join(',')}`;
    if (this.bakedLevelKey === key) return;
    this.bakedLevelKey = key;

    const ctx = this.terrainCtx;
    const rng = createSeededRng(2026);
    ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // 1. Warm Golden-Afternoon Kamakura Meadow Gradient
    const meadow = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    meadow.addColorStop(0, '#b2c388');
    meadow.addColorStop(0.32, PALETTE.meadowBase);
    meadow.addColorStop(0.72, '#cfd398');
    meadow.addColorStop(1, '#dacd99');
    ctx.fillStyle = meadow;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // 2. Layered Organic Gouache Sunlit & Mossy Terrain Washes (Carto meadow mottling!)
    for (let i = 0; i < 110; i++) {
      const bx = rng() * WORLD_WIDTH;
      const by = rng() * 1640;
      const rx = 70 + rng() * 170;
      const ry = 42 + rng() * 105;
      const tone =
        i % 3 === 0
          ? 'rgba(226, 217, 156, 0.34)'
          : i % 3 === 1
            ? 'rgba(145, 173, 108, 0.28)'
            : 'rgba(241, 229, 174, 0.24)';
      drawGouacheBlob(ctx, bx, by, rx, ry, tone, rng, 0.22, 12);
    }

    // 3. Elevated North Bamboo & Shrine Hillside Plateau + Sculpted Sandstone Retaining Cliff
    ctx.fillStyle = '#aebf84';
    ctx.fillRect(0, 0, WORLD_WIDTH, 568);
    for (let i = 0; i < 36; i++) {
      drawGouacheBlob(
        ctx,
        rng() * WORLD_WIDTH,
        rng() * 540,
        85 + rng() * 130,
        45 + rng() * 75,
        i % 2 === 0 ? 'rgba(198, 212, 146, 0.35)' : 'rgba(128, 156, 98, 0.25)',
        rng,
        0.2,
        10
      );
    }

    // Layered ochre/terracotta Carto-style cliff ledge spanning y = 556..608
    const drawCliffSegment = (x0, x1) => {
      // Soft ground shadow under cliff
      const sh = ctx.createLinearGradient(0, 602, 0, 636);
      sh.addColorStop(0, 'rgba(72, 52, 34, 0.26)');
      sh.addColorStop(1, 'rgba(72, 52, 34, 0)');
      ctx.fillStyle = sh;
      ctx.fillRect(x0, 602, x1 - x0, 34);

      // Sculpted warm ochre cliff blocks
      for (let cx = x0; cx < x1; cx += 48) {
        const bw = Math.min(54, x1 - cx + 6);
        const hVar = (rng() - 0.5) * 8;
        ctx.fillStyle = PALETTE.cliffMid;
        ctx.beginPath();
        ctx.roundRect(cx, 558 + hVar, bw, 48 - hVar, 8);
        ctx.fill();
        ctx.fillStyle = PALETTE.cliffLight;
        ctx.beginPath();
        ctx.roundRect(cx + 3, 560 + hVar, bw * 0.58, 22, 6);
        ctx.fill();
        ctx.fillStyle = PALETTE.cliffDark;
        ctx.beginPath();
        ctx.roundRect(cx + bw * 0.45, 584, bw * 0.52, 20, 5);
        ctx.fill();
        // Lush hanging moss edge along top lip
        drawGouacheBlob(ctx, cx + bw * 0.5, 558 + hVar, bw * 0.56, 9, PALETTE.cliffMoss, rng, 0.2, 8);
      }
    };
    drawCliffSegment(0, 515);
    drawCliffSegment(650, 1298);
    drawCliffSegment(1502, this.unlockedDistricts.has('market') ? 2165 : WORLD_WIDTH);
    if (this.unlockedDistricts.has('market')) {
      drawCliffSegment(2305, WORLD_WIDTH);
    }

    // 4. Kamakura Golden Sandy Cove & Turquoise Sea along South Coast!
    ctx.beginPath();
    ctx.moveTo(0, 1600);
    for (let x = 0; x <= WORLD_WIDTH; x += 60) {
      const sy = getCoastlineY(x) - 135 + Math.sin(x * 0.006) * 14;
      ctx.lineTo(x, sy);
    }
    ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
    ctx.lineTo(0, WORLD_HEIGHT);
    ctx.closePath();
    const sandGrad = ctx.createLinearGradient(0, 1590, 0, 1775);
    sandGrad.addColorStop(0, PALETTE.sandSun);
    sandGrad.addColorStop(0.68, PALETTE.sandWarm);
    sandGrad.addColorStop(1, PALETTE.sandWet);
    ctx.fillStyle = sandGrad;
    ctx.fillRect(0, 1580, WORLD_WIDTH, 420); // clip fill below smooth edge
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    // Re-paint smooth curved meadow-to-sand grassy transition
    ctx.fillStyle = '#d3cf98';
    ctx.beginPath();
    ctx.moveTo(0, 1550);
    ctx.lineTo(WORLD_WIDTH, 1550);
    for (let x = WORLD_WIDTH; x >= 0; x -= 40) {
      ctx.lineTo(x, getCoastlineY(x) - 135 + Math.sin(x * 0.0065) * 12);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Soft sand stipple pebbles & dry-brush warmth on the cove
    for (let i = 0; i < 240; i++) {
      const sx = rng() * WORLD_WIDTH;
      const sy = 1605 + rng() * 140;
      if (sy < getCoastlineY(sx) - 10) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(180, 142, 92, 0.25)' : 'rgba(255, 248, 228, 0.35)';
        ctx.beginPath();
        ctx.arc(sx, sy, 1.5 + rng() * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Layered Turquoise Kamakura Ocean
    ctx.beginPath();
    ctx.moveTo(0, WORLD_HEIGHT);
    for (let x = 0; x <= WORLD_WIDTH; x += 35) {
      ctx.lineTo(x, getCoastlineY(x));
    }
    ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
    ctx.closePath();
    const seaGrad = ctx.createLinearGradient(0, 1720, 0, WORLD_HEIGHT);
    seaGrad.addColorStop(0, PALETTE.seaShallow);
    seaGrad.addColorStop(0.4, PALETTE.seaMid);
    seaGrad.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = seaGrad;
    ctx.fill();

    // 5. Organic Hand-Painted Cream Cobblestone Roads & Plazas
    const drawOrganicPath = (pts, width) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Soft mossy-ochre worn border
      ctx.strokeStyle = 'rgba(154, 134, 96, 0.32)';
      ctx.lineWidth = width + 18;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      // Warm cream packed-stone surface
      ctx.strokeStyle = PALETTE.pathCream;
      ctx.lineWidth = width;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.restore();
    };

    // Main cross-town paths
    drawOrganicPath([{ x: 1400, y: 1020 }, { x: 1400, y: 400 }], 112); // North to Hillside Library
    drawOrganicPath([{ x: 1400, y: 1020 }, { x: 475, y: 1020 }], 104); // West across Canal to Matcha Café
    drawOrganicPath(
      [
        { x: 1400, y: 1020 },
        { x: this.unlockedDistricts.has('market') ? 2480 : 1815, y: 1020 },
      ],
      106
    ); // East to Shotengai Market
    drawOrganicPath(
      [
        { x: 1400, y: 1020 },
        { x: 1400, y: this.unlockedDistricts.has('station') ? 1630 : 1335 },
      ],
      104
    ); // South to Enoden Station & Coast

    // Scenic winding side garden trails (west bamboo hill & north canal loop + beach promenade)
    drawOrganicPath(
      [
        { x: 475, y: 1020 },
        { x: 560, y: 740 },
        { x: 585, y: 500 },
        { x: 1020, y: 455 },
        { x: 1400, y: 430 },
      ],
      56
    );
    drawOrganicPath(
      [
        { x: 585, y: 652 },
        { x: 1080, y: 655 },
        { x: 1400, y: 740 },
      ],
      50
    );
    if (this.unlockedDistricts.has('station')) {
      // Coastal beach promenade connecting station to wooden ocean pier
      drawOrganicPath(
        [
          { x: 1320, y: 1495 },
          { x: 1620, y: 1500 },
          { x: 1894, y: 1635 },
          { x: 1894, y: 1705 },
        ],
        68
      );
    }
    if (this.townLevel >= 4) {
      // Paths to Lv.4 Blossom Neighborhood machiya townhouses
      drawOrganicPath([{ x: 2240, y: 1020 }, { x: 2235, y: 590 }, { x: 2110, y: 565 }], 52);
      drawOrganicPath([{ x: 475, y: 1020 }, { x: 470, y: 1400 }], 52);
    }

    // Central Town Square organic rounded cobblestone plaza
    drawGouacheBlob(ctx, 1400, 1020, 238, 172, 'rgba(156, 134, 96, 0.28)', rng, 0.05, 18);
    drawGouacheBlob(ctx, 1400, 1020, 226, 162, PALETTE.pathCream, rng, 0.04, 18);

    // Matcha Café courtyard + wooden outdoor tea deck
    drawGouacheBlob(ctx, 495, 1035, 158, 102, PALETTE.pathCream, rng, 0.07, 14);
    // Cedar riverside tea terrace right beside Matcha Café
    ctx.fillStyle = PALETTE.woodLight;
    ctx.beginPath();
    ctx.roundRect(578, 865, 142, 92, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(99, 65, 43, 0.28)';
    ctx.lineWidth = 1.6;
    for (let py = 877; py < 955; py += 12) {
      ctx.beginPath();
      ctx.moveTo(582, py);
      ctx.lineTo(716, py);
      ctx.stroke();
    }

    // Hillside Library stone courtyard
    drawGouacheBlob(ctx, 1400, 420, 186, 86, PALETTE.pathCream, rng, 0.06, 14);

    // Shotengai Market courtyard (cobblestone once built, sunlit lot before ★2)
    if (this.unlockedDistricts.has('market')) {
      drawGouacheBlob(ctx, 2240, 1020, 295, 128, PALETTE.pathCream, rng, 0.05, 16);
    } else {
      ctx.save();
      ctx.fillStyle = 'rgba(232, 222, 186, 0.55)';
      ctx.strokeStyle = 'rgba(143, 98, 63, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.roundRect(1940, 865, 520, 250, 24);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Hand-painted cobblestone paving slabs in Central Square & main streets
    const cobbleCols = [PALETTE.pathStoneA, PALETTE.pathStoneB, PALETTE.pathStoneC];
    for (let i = 0; i < 165; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * 195;
      const sx = 1400 + Math.cos(ang) * rad;
      const sy = 1020 + Math.sin(ang) * rad * 0.72;
      ctx.fillStyle = cobbleCols[i % 3];
      ctx.beginPath();
      ctx.roundRect(sx - 12, sy - 7, 18 + rng() * 14, 10 + rng() * 8, 4);
      ctx.fill();
    }

    // Warm Japanese Sunburst Compass Medallion in center of Central Square
    ctx.fillStyle = '#dfcca7';
    ctx.beginPath();
    ctx.ellipse(1400, 1020, 68, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#efe2c6';
    ctx.beginPath();
    ctx.ellipse(1400, 1020, 48, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cf533c';
    ctx.beginPath();
    ctx.ellipse(1400, 1020, 15, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Grand Stone Shrine Staircases carved through the terraced cliff wall
    const drawStoneStairs = (x0, x1, yTop, yBot, steps = 7) => {
      ctx.fillStyle = '#c8bca6';
      ctx.beginPath();
      ctx.roundRect(x0 - 8, yTop - 4, x1 - x0 + 16, yBot - yTop + 10, 6);
      ctx.fill();
      const stepH = (yBot - yTop) / steps;
      for (let i = 0; i < steps; i++) {
        const sy = yTop + i * stepH;
        ctx.fillStyle = i % 2 === 0 ? '#ebe0ca' : '#dfd2b8';
        ctx.fillRect(x0, sy, x1 - x0, stepH - 2);
        ctx.fillStyle = 'rgba(84, 68, 52, 0.22)';
        ctx.fillRect(x0, sy + stepH - 2.5, x1 - x0, 2.5);
      }
      // Stone side railings
      ctx.fillStyle = '#9f9482';
      ctx.fillRect(x0 - 9, yTop - 4, 9, yBot - yTop + 8);
      ctx.fillRect(x1, yTop - 4, 9, yBot - yTop + 8);
    };
    drawStoneStairs(1312, 1488, 540, 622, 7);
    drawStoneStairs(528, 638, 545, 616, 6);
    if (this.unlockedDistricts.has('market')) {
      drawStoneStairs(2175, 2290, 545, 616, 6);
    }

    // 6. Winding Kurashiki Willow Canal (carved cleanly with mossy stone banks!)
    const drawCanalRibbon = (extraWidth, color) => {
      ctx.beginPath();
      for (let y = 0; y <= 1765; y += 22) {
        const cx = getCanalCenterX(y);
        const hw = getCanalHalfWidth(y) + extraWidth;
        if (y === 0) ctx.moveTo(cx - hw, y);
        else ctx.lineTo(cx - hw, y);
      }
      for (let y = 1765; y >= 0; y -= 22) {
        const cx = getCanalCenterX(y);
        const hw = getCanalHalfWidth(y) + extraWidth;
        ctx.lineTo(cx + hw, y);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    drawCanalRibbon(13, '#9a927f'); // stone canal embankment
    drawCanalRibbon(6, '#c8bea7'); // sunlit top curb
    drawCanalRibbon(0, PALETTE.canalShallow);
    drawCanalRibbon(-12, PALETTE.canalMid);
    drawCanalRibbon(-26, PALETTE.canalDeep);

    // 7. Arched Wooden Canal Bridges with Vermilion Lacquer Handrails!
    for (const br of CANAL_BRIDGES) {
      const midY = (br.yMin + br.yMax) * 0.5;
      const cx = getCanalCenterX(midY);
      const hw = getCanalHalfWidth(midY) + 28;
      const bh = br.yMax - br.yMin;
      // Water shadow beneath bridge
      ctx.fillStyle = 'rgba(38, 68, 76, 0.32)';
      ctx.beginPath();
      ctx.roundRect(cx - hw + 6, br.yMin + 10, hw * 2 - 12, bh + 4, 8);
      ctx.fill();
      // Warm cedar plank deck
      ctx.fillStyle = '#cfa06e';
      ctx.beginPath();
      ctx.roundRect(cx - hw, br.yMin, hw * 2, bh, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(99, 65, 43, 0.35)';
      ctx.lineWidth = 1.6;
      for (let px = cx - hw + 10; px < cx + hw - 6; px += 12) {
        ctx.beginPath();
        ctx.moveTo(px, br.yMin + 3);
        ctx.lineTo(px, br.yMax - 3);
        ctx.stroke();
      }
      // Vermilion bridge railings & golden giboshi post caps
      for (const ry of [br.yMin, br.yMax]) {
        ctx.fillStyle = PALETTE.vermilion;
        ctx.fillRect(cx - hw, ry - 9, hw * 2, 5.5);
        for (const px of [cx - hw + 6, cx, cx + hw - 6]) {
          ctx.fillStyle = PALETTE.vermilionDark;
          ctx.fillRect(px - 4, ry - 14, 8, 15);
          ctx.fillStyle = '#f2c863';
          ctx.beginPath();
          ctx.arc(px, ry - 15, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 8. Coastal Kamakura Enoden Railway Track (y = 1562)
    ctx.fillStyle = '#c8beaa';
    ctx.fillRect(0, 1542, WORLD_WIDTH, 40);
    ctx.fillStyle = '#8b684b';
    for (let tx = 10; tx < WORLD_WIDTH; tx += 22) {
      ctx.fillRect(tx, 1546, 8, 32);
    }
    // Planked wooden pedestrian crossing deck to the sandy cove & pier
    ctx.fillStyle = '#d4b384';
    ctx.fillRect(1560, 1542, 120, 40);
    ctx.strokeStyle = 'rgba(92, 58, 34, 0.32)';
    ctx.lineWidth = 1.4;
    for (let px = 1572; px < 1680; px += 12) {
      ctx.beginPath();
      ctx.moveTo(px, 1543);
      ctx.lineTo(px, 1581);
      ctx.stroke();
    }
    // Continuous twin steel rails running smoothly across track & crossing
    ctx.fillStyle = '#6c727a';
    ctx.fillRect(0, 1551, WORLD_WIDTH, 4);
    ctx.fillRect(0, 1570, WORLD_WIDTH, 4);

    // 9. Wooden Kamakura Ocean Pier extending into the turquoise bay!
    const p = OCEAN_PIER_RECT;
    ctx.fillStyle = 'rgba(34, 72, 84, 0.28)';
    ctx.fillRect(p.xMin + 8, p.yMin + 12, p.xMax - p.xMin, p.yMax - p.yMin);
    ctx.fillStyle = '#c99968';
    ctx.beginPath();
    ctx.roundRect(p.xMin, p.yMin, p.xMax - p.xMin, p.yMax - p.yMin, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(92, 58, 34, 0.34)';
    ctx.lineWidth = 1.6;
    for (let py = p.yMin + 10; py < p.yMax - 4; py += 12) {
      ctx.beginPath();
      ctx.moveTo(p.xMin + 3, py);
      ctx.lineTo(p.xMax - 3, py);
      ctx.stroke();
    }
    // Pier mooring posts
    ctx.fillStyle = PALETTE.woodDark;
    for (const py of [p.yMin + 24, p.yMin + 95, p.yMax - 18]) {
      ctx.beginPath();
      ctx.arc(p.xMin + 5, py, 5, 0, Math.PI * 2);
      ctx.arc(p.xMax - 5, py, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 10. Delicate Painterly Grass Tufts & Sunlit Wildflower Speckles Across Meadows
    for (let i = 0; i < 420; i++) {
      const gx = 40 + rng() * (WORLD_WIDTH - 80);
      const gy = 60 + rng() * 1470;
      // Avoid canal water and central plaza core
      if (Math.abs(gx - getCanalCenterX(gy)) < getCanalHalfWidth(gy) + 22) continue;
      if (Math.hypot(gx - 1400, gy - 1020) < 235) continue;
      if (gy > 545 && gy < 625) continue;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(116, 145, 82, 0.55)' : 'rgba(154, 174, 102, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 3, gy - 7);
      ctx.moveTo(gx + 3, gy + 1);
      ctx.lineTo(gx + 6, gy - 6);
      ctx.stroke();
      if (i % 7 === 0) {
        ctx.fillStyle = i % 14 === 0 ? '#fbf0c8' : '#f4b8c8';
        ctx.beginPath();
        ctx.arc(gx + 1, gy - 8, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 11. Subtle Cold-Press Watercolor Paper Grain Overlay Baked Straight Into Terrain!
    const grainPattern = ctx.createPattern(this.paperGrainCanvas, 'repeat');
    if (grainPattern) {
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
  }

  _handleResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const maxDpr = this.ecoMode ? 1.0 : Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.dpr = maxDpr;
    this.canvas.width = Math.floor(w * maxDpr);
    this.canvas.height = Math.floor(h * maxDpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }

  _getCameraTransform() {
    const viewW = this.width / this.zoom;
    const viewH = this.height / this.zoom;
    const halfW = viewW * 0.5;
    const halfH = viewH * 0.5;
    const cx = Math.max(halfW, Math.min(WORLD_WIDTH - halfW, this.camX + this.panOffsetX));
    const cy = Math.max(halfH, Math.min(WORLD_HEIGHT - halfH, this.camY + this.panOffsetY));
    return {
      left: cx - halfW,
      top: cy - halfH,
      viewW,
      viewH,
      cx,
      cy,
    };
  }

  _screenToWorld(sx, sy) {
    const cam = this._getCameraTransform();
    return {
      x: cam.left + sx / this.zoom,
      y: cam.top + sy / this.zoom,
    };
  }

  _bindEvents() {
    this._onResize = () => this._handleResize();
    this._onVisibility = () => {
      this.isTabHidden = document.hidden;
      if (this.isTabHidden) this._stopLoop();
      else if (!this.isPaused) this._startLoop();
    };

    this._onKeyDown = (e) => {
      if (!this.inputEnabled) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const code = e.code;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        this.keys.add(code);
        this.waypoints = [];
        this.clickMarker = null;
        this.panOffsetX = 0;
        this.panOffsetY = 0;
      } else if (code === 'KeyR') {
        this.targetZoom = 1.0;
        this.panOffsetX = 0;
        this.panOffsetY = 0;
      } else if ((code === 'KeyE' || code === 'Space') && this.nearbyNpcId) {
        e.preventDefault();
        this.callbacks.onNpcInteract?.(this.nearbyNpcId);
      }
    };

    this._onKeyUp = (e) => this.keys.delete(e.code);

    this._onPointerDown = (e) => {
      if (!this.inputEnabled || e.button !== 0) return;
      this.dragState = {
        startX: e.clientX,
        startY: e.clientY,
        basePanX: this.panOffsetX,
        basePanY: this.panOffsetY,
        moved: false,
      };
    };

    this._onPointerMove = (e) => {
      if (!this.dragState) return;
      const dx = e.clientX - this.dragState.startX;
      const dy = e.clientY - this.dragState.startY;
      if (Math.hypot(dx, dy) > 8) {
        this.dragState.moved = true;
        this.panOffsetX = Math.max(-520, Math.min(520, this.dragState.basePanX - dx / this.zoom));
        this.panOffsetY = Math.max(-420, Math.min(420, this.dragState.basePanY - dy / this.zoom));
      }
    };

    this._onPointerUp = (e) => {
      if (!this.dragState) return;
      const wasDrag = this.dragState.moved;
      this.dragState = null;
      if (!this.inputEnabled || wasDrag || e.button !== 0) return;

      const rect = this.canvas.getBoundingClientRect();
      const pt = this._screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      this.panOffsetX = 0;
      this.panOffsetY = 0;

      // 1. Check click on Guide Hana
      const hana = HUB_NPCS[0];
      if (Math.hypot(pt.x - hana.position.x, pt.y - (hana.position.y - 18)) < 48) {
        this.waypoints = [{ x: hana.position.x - 42, y: hana.position.y + 18, interactNpcId: hana.id }];
        this.clickMarker = { x: hana.position.x, y: hana.position.y, until: performance.now() + 900 };
        return;
      }

      // 2. Check click on any landmark building or doorway
      for (const isl of ISLANDS) {
        if (!isl.portalPos) continue;
        const nearBuilding =
          Math.hypot(pt.x - isl.center.x, pt.y - isl.center.y) < 120 ||
          Math.hypot(pt.x - isl.portalPos.x, pt.y - isl.portalPos.y) < 68;
        if (nearBuilding) {
          if (!this.unlockedDistricts.has(isl.id)) {
            this._notifyLockedGate(isl.id);
            return;
          }
          this.walkToIslandPortal(isl.id);
          return;
        }
      }

      // 3. Check click on locked gate zone
      const check = evaluateWalkable(pt.x, pt.y, this.unlockedDistricts, this.townLevel);
      if (!check.walkable && check.blockedByIslandId) {
        this._notifyLockedGate(check.blockedByIslandId);
        return;
      }

      // 4. Smart click-to-walk (automatically crosses bridge/stairs if clicking across canal or cliff!)
      this.waypoints = this._buildSmartWaypoints(this.playerX, this.playerY, pt.x, pt.y);
      this.clickMarker = { x: pt.x, y: pt.y, until: performance.now() + 850 };
    };

    this._onWheel = (e) => {
      if (!this.inputEnabled) return;
      e.preventDefault();
      this.targetZoom = Math.max(0.72, Math.min(1.38, this.targetZoom - e.deltaY * 0.0007));
    };

    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
  }

  _buildSmartWaypoints(fromX, fromY, toX, toY) {
    const queue = [];
    const fromWest = fromX < getCanalCenterX(fromY) - 10;
    const toWest = toX < getCanalCenterX(toY) - 10;
    const fromNorth = fromY < 575;
    const toNorth = toY < 575;

    // Cross canal cleanly via the closest arched bridge
    if (fromWest !== toWest) {
      const useNorth = fromY < 800 && toY < 800;
      const brY = useNorth ? 652 : 1020;
      const brX = getCanalCenterX(brY);
      queue.push({ x: fromWest ? brX - 78 : brX + 78, y: brY, interactNpcId: null });
      queue.push({ x: toWest ? brX - 78 : brX + 78, y: brY, interactNpcId: null });
    } else if (fromNorth !== toNorth) {
      // Climb or descend shrine hillside stairs cleanly
      const stairX = fromWest ? 582 : 1400;
      queue.push({ x: stairX, y: fromNorth ? 525 : 640, interactNpcId: null });
      queue.push({ x: stairX, y: toNorth ? 525 : 640, interactNpcId: null });
    }

    queue.push({ x: toX, y: toY, interactNpcId: null });
    return queue;
  }

  _notifyLockedGate(islandId) {
    const now = performance.now();
    if (now - this.lastBlockedToastTime < 1500) return;
    this.lastBlockedToastTime = now;
    this.callbacks.onGateBlocked?.(islandId);
  }

  _startLoop() {
    if (this._rafId !== null || this.isPaused || this.isTabHidden) return;
    this.lastFrameTime = performance.now();
    this._rafId = requestAnimationFrame(this._animate);
  }

  _stopLoop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  setPaused(paused) {
    this.isPaused = Boolean(paused);
    if (this.isPaused) {
      this.keys.clear();
      this._stopLoop();
    } else {
      this._startLoop();
    }
  }

  setEcoMode(enabled) {
    this.ecoMode = Boolean(enabled);
    this._handleResize();
  }

  setAvatar(avatarId) {
    this.avatarId = AVATAR_BY_ID[avatarId] ? avatarId : 'sora';
  }

  setInputEnabled(enabled) {
    this.inputEnabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.waypoints = [];
      this.dragState = null;
    }
  }

  setPreviewMode(preview) {
    this.isPreviewMode = preview;
  }

  setTalkFocus(focused) {
    this.isTalkFocus = focused;
  }

  syncProgress(state, objective = null, celebrateIslandIds = []) {
    this.stateSnapshot = state;
    this.objectiveTarget = objective;
    const prevLevel = this.townLevel;
    this.totalStars = getTotalStars(state);
    this.townLevel = getTownGrowthStage(state).level;

    const nextUnlocked = new Set();
    for (const isl of ISLANDS) {
      if (this.totalStars >= isl.requiredStars) nextUnlocked.add(isl.id);
    }
    this.unlockedDistricts = nextUnlocked;
    this._bakeTerrain();

    if (this.townLevel > prevLevel || celebrateIslandIds.length > 0) {
      for (let i = 0; i < 28; i++) {
        this.celebrationPetals.push({
          x: this.playerX + (Math.random() - 0.5) * 460,
          y: this.playerY + (Math.random() - 0.5) * 260,
          vx: (Math.random() - 0.5) * 55,
          vy: -45 - Math.random() * 55,
          r: 4 + Math.random() * 5,
          life: 1.0,
        });
      }
    }
  }

  walkToIslandPortal(islandId) {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return false;
    if (!this.unlockedDistricts.has(islandId)) {
      this._notifyLockedGate(islandId);
      return false;
    }
    this.panOffsetX = 0;
    this.panOffsetY = 0;
    const target = island.portalPos || island.spawn;
    this.waypoints = this._buildSmartWaypoints(this.playerX, this.playerY, target.x, target.y);
    this.clickMarker = { x: target.x, y: target.y, until: performance.now() + 1200 };
    return true;
  }

  returnFromIsland(islandId) {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return;
    const pos = island.exitPos || ISLAND_BY_ID.plaza.spawn;
    this.playerX = pos.x;
    this.playerY = pos.y;
    this.camX = pos.x;
    this.camY = pos.y - 25;
    this.panOffsetX = 0;
    this.panOffsetY = 0;
    this.waypoints = [];
    this.clickMarker = null;
    this.portalCooldownUntil = performance.now() + 850;
    this._updateDistrictDetection();
  }

  warpToIsland(islandId) {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return false;
    if (!this.unlockedDistricts.has(islandId)) {
      this._notifyLockedGate(islandId);
      return false;
    }
    const pos = island.spawn || ISLAND_BY_ID.plaza.spawn;
    this.playerX = pos.x;
    this.playerY = pos.y;
    this.camX = pos.x;
    this.camY = pos.y - 25;
    this.panOffsetX = 0;
    this.panOffsetY = 0;
    this.waypoints = [];
    this.clickMarker = null;
    this._updateDistrictDetection();
    return true;
  }

  _updateDistrictDetection() {
    const next = detectCurrentDistrict(this.playerX, this.playerY);
    if (next !== this.currentDistrictId) {
      this.currentDistrictId = next;
      this.callbacks.onIslandChange?.(next);
    }
  }

  _animate(now) {
    if (this.isPaused || this.isTabHidden) {
      this._rafId = null;
      return;
    }
    this._rafId = requestAnimationFrame(this._animate);

    const activeMotion =
      this.keys.size > 0 || this.waypoints.length > 0 || this.celebrationPetals.length > 0;
    const minMs = this.ecoMode ? (activeMotion ? 34 : 58) : activeMotion ? 16 : 30;
    const deltaMs = now - this.lastFrameTime;
    if (deltaMs < minMs) return;
    this.lastFrameTime = now;

    const dt = Math.min(deltaMs / 1000, 0.06);
    this.elapsedTime += dt;

    this._updateSimulation(dt, now);
    this._renderScene(now);
  }

  _updateSimulation(dt, now) {
    let dx = 0;
    let dy = 0;
    const speed = 250; // smooth scenic walking speed across 2800x2000 world

    if (this.inputEnabled) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx = (dx / len) * speed;
        dy = (dy / len) * speed;
      } else if (this.waypoints.length > 0) {
        const wp = this.waypoints[0];
        const wx = wp.x - this.playerX;
        const wy = wp.y - this.playerY;
        const dist = Math.hypot(wx, wy);
        const stopDist = wp.interactNpcId ? 24 : 14;
        if (dist <= stopDist) {
          this.waypoints.shift();
          if (this.waypoints.length === 0 && wp.interactNpcId) {
            this.callbacks.onNpcInteract?.(wp.interactNpcId);
          }
        } else {
          dx = (wx / dist) * speed;
          dy = (wy / dist) * speed;
        }
      }
    }

    this.isMoving = false;
    if (dx !== 0 || dy !== 0) {
      const res = resolveMovement(
        this.playerX,
        this.playerY,
        this.playerX + dx * dt,
        this.playerY + dy * dt,
        this.unlockedDistricts,
        this.townLevel
      );

      if (res.blockedByIslandId && !res.moved) {
        this._notifyLockedGate(res.blockedByIslandId);
        this.waypoints = [];
      }

      if (res.moved) {
        const stepDist = Math.hypot(res.x - this.playerX, res.y - this.playerY);
        if (dx < -12) this.playerFacingLeft = true;
        else if (dx > 12) this.playerFacingLeft = false;

        this.playerX = res.x;
        this.playerY = res.y;
        this.isMoving = true;
        this.walkPhase += dt * 11;
        this.stepAccum += stepDist;
        if (this.stepAccum > 58) {
          this.stepAccum = 0;
          this.callbacks.onPlayerStep?.();
        }
        this._updateDistrictDetection();

        if (now > this.portalCooldownUntil) {
          const entered = detectEnteredPortal(this.playerX, this.playerY, this.unlockedDistricts);
          if (entered) {
            this.waypoints = [];
            this.portalCooldownUntil = now + 1200;
            this.callbacks.onEnterIslandScene?.(entered);
          }
        }
      } else if (this.waypoints.length > 0) {
        this.waypoints = [];
      }
    } else {
      this.walkPhase += dt * 2.1;
    }

    // Nearby Guide Hana check
    const hana = HUB_NPCS[0];
    const distHana = Math.hypot(this.playerX - hana.position.x, this.playerY - hana.position.y);
    const nextNpc = distHana < 92 ? hana.id : null;
    if (nextNpc !== this.nearbyNpcId) {
      this.nearbyNpcId = nextNpc;
      this.callbacks.onNearbyNpcChange?.(nextNpc);
    }

    // Smooth camera follow
    const targetX = this.isPreviewMode
      ? 1400 + Math.sin(this.elapsedTime * 0.22) * 140
      : this.playerX;
    const targetY = this.isPreviewMode
      ? 1000 + Math.cos(this.elapsedTime * 0.18) * 80
      : this.playerY - 18;
    const follow = Math.min(1, dt * 6.5);
    this.camX += (targetX - this.camX) * follow;
    this.camY += (targetY - this.camY) * follow;
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 8);

    // Update celebration petals
    for (let i = this.celebrationPetals.length - 1; i >= 0; i--) {
      const p = this.celebrationPetals[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 26 * dt;
      p.life -= dt * 0.55;
      if (p.life <= 0) this.celebrationPetals.splice(i, 1);
    }
  }

  _renderScene(now) {
    const ctx = this.ctx;
    const t = this.elapsedTime;
    const cam = this._getCameraTransform();

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Fast Blit of Pre-Baked 2800x2000 Painterly Gouache Terrain!
    ctx.drawImage(
      this.terrainCache,
      cam.left,
      cam.top,
      cam.viewW,
      cam.viewH,
      0,
      0,
      this.width,
      this.height
    );

    // Switch into World Space for animated water, Y-sorted landmarks, props & characters
    ctx.save();
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-cam.left, -cam.top);

    const pad = 260;
    const inView = (x, y) =>
      x >= cam.left - pad &&
      x <= cam.left + cam.viewW + pad &&
      y >= cam.top - pad &&
      y <= cam.top + cam.viewH + pad;

    // 2. Animated Kurashiki Canal Water Shimmer, Lily Pads & Swimming Koi!
    this._drawAnimatedCanal(ctx, t, cam);

    // 3. Animated Kamakura Ocean Waves & Foam!
    if (cam.top + cam.viewH > 1650) {
      this._drawOceanWaves(ctx, t, cam);
    }

    // 4. Doorway Welcome Glow Rings + Click-to-Walk Ripple
    for (const isl of ISLANDS) {
      if (!isl.portalPos || !this.unlockedDistricts.has(isl.id)) continue;
      if (!inView(isl.portalPos.x, isl.portalPos.y)) continue;
      const isTarget = this.objectiveTarget?.targetIslandId === isl.id;
      const pulse = 1 + Math.sin(t * 3.4) * 0.09;
      ctx.save();
      ctx.strokeStyle = isTarget ? '#e59a24' : 'rgba(92, 74, 54, 0.35)';
      ctx.fillStyle = isTarget ? 'rgba(247, 212, 114, 0.28)' : 'rgba(248, 240, 224, 0.25)';
      ctx.lineWidth = isTarget ? 3.2 : 2;
      ctx.beginPath();
      ctx.ellipse(isl.portalPos.x, isl.portalPos.y, 26 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (this.clickMarker && now < this.clickMarker.until) {
      const rem = (this.clickMarker.until - now) / 850;
      ctx.strokeStyle = `rgba(218, 138, 42, ${rem * 0.85})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(
        this.clickMarker.x,
        this.clickMarker.y,
        (1 - rem) * 26 + 8,
        (1 - rem) * 14 + 5,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    // 5. Collect All Y-Sorted World Objects Inside Camera View!
    const drawables = [];
    const sway = Math.sin(t * 1.4);

    // Trees, Willows, Bamboo, Mossy Boulders
    for (const tr of this.trees) {
      if (!inView(tr.x, tr.y)) continue;
      drawables.push({
        y: tr.y,
        draw: () =>
          drawPainterlyTree(
            ctx,
            tr.x,
            tr.y,
            tr.type,
            tr.scale,
            tr.seed,
            this.ecoMode ? 0 : Math.sin(t * 1.3 + tr.seed)
          ),
      });
    }
    for (const bm of this.bamboos) {
      if (!inView(bm.x, bm.y)) continue;
      drawables.push({
        y: bm.y,
        draw: () =>
          drawBambooCluster(
            ctx,
            bm.x,
            bm.y,
            bm.scale,
            bm.seed,
            this.ecoMode ? 0 : Math.sin(t * 1.6 + bm.seed)
          ),
      });
    }
    for (const bd of this.boulders) {
      if (!inView(bd.x, bd.y)) continue;
      drawables.push({
        y: bd.y,
        draw: () => drawMossBoulder(ctx, bd.x, bd.y, bd.scale, bd.seed),
      });
    }
    for (const hy of this.hydrangeas) {
      if (!inView(hy.x, hy.y)) continue;
      drawables.push({
        y: hy.y,
        draw: () => drawHydrangeaBush(ctx, hy.x, hy.y, hy.tone, hy.scale, hy.seed),
      });
    }

    // --- CENTRAL SQUARE PROPS ---
    if (inView(1315, 965)) {
      drawables.push({ y: 965, draw: () => drawWoodenSignpost(ctx, 1315, 965, 1.05) });
    }
    for (const [bx, by] of [
      [1270, 1110],
      [1530, 1110],
      [665, 960],
      [1745, 1650],
    ]) {
      if (inView(bx, by)) drawables.push({ y: by, draw: () => drawWoodenBench(ctx, bx, by, 0.95) });
    }
    for (const [lx, ly] of [
      [1290, 625],
      [1510, 625],
      [1295, 515],
      [1505, 515],
      [1250, 915],
      [1550, 915],
      [735, 975],
      [1960, 1125],
    ]) {
      if (inView(lx, ly)) drawables.push({ y: ly, draw: () => drawStoneLantern(ctx, lx, ly, 1.0) });
    }

    // --- SHRINE TORII PATH & DISTANT SEA TORII ---
    if (inView(1400, 680)) {
      drawables.push({ y: 680, draw: () => drawToriiGate(ctx, 1400, 680, 1.15, false) });
    }
    if (inView(2260, 1845)) {
      drawables.push({ y: 1845, draw: () => drawToriiGate(ctx, 2260, 1845, 1.25, true) });
    }

    // --- ALWAYS-OPEN LANDMARK 1: HILLSIDE LIBRARY ---
    if (inView(1400, 395)) {
      drawables.push({
        y: 395,
        draw: () =>
          drawPainterlyBuilding(ctx, {
            x: 1400,
            y: 395,
            w: 295,
            h: 118,
            roofH: 74,
            roofTone: 'indigo',
            wallTone: 'plaster',
            norenText: '本',
            norenColor: '#3b5d82',
            windows: 4,
            lanterns: 2,
            seed: 201,
          }),
      });
    }

    // --- ALWAYS-OPEN LANDMARK 2: MATCHA CAFÉ + OUTDOOR TEA TERRACE ---
    if (inView(475, 1005)) {
      drawables.push({
        y: 1005,
        draw: () =>
          drawPainterlyBuilding(ctx, {
            x: 475,
            y: 1005,
            w: 225,
            h: 108,
            roofH: 66,
            roofTone: 'matcha',
            wallTone: 'plaster',
            norenText: '茶',
            norenColor: '#3f7658',
            awningColors: ['#487d5e', '#f6ecda'],
            windows: 3,
            lanterns: 2,
            seed: 202,
          }),
      });
    }
    if (inView(648, 922)) {
      drawables.push({ y: 922, draw: () => drawTeaUmbrellaSet(ctx, 648, 922, 1.05) });
    }
    if (inView(612, 955)) {
      drawables.push({ y: 955, draw: () => drawNappingCat(ctx, 612, 955, '#d6955a', 0.95, t * 2) });
    }

    // --- EAST DISTRICT: SHOTENGAI MARKET (BUILDS AT LV. 2 / ★2!) ---
    if (!this.unlockedDistricts.has('market')) {
      // Friendly wooden survey gate at x = 1790
      if (inView(MARKET_GATE_X, 1020)) {
        drawables.push({
          y: 1025,
          draw: () => this._drawWoodenGate(ctx, MARKET_GATE_X, 1020, '★ 2 Market Street'),
        });
      }
      if (inView(2200, 990)) {
        drawables.push({
          y: 990,
          draw: () => this._drawSurveyLotSign(ctx, 2200, 990, '🚧 Shotengai Lot', 'Builds at ★ 2'),
        });
      }
    } else {
      if (inView(2240, 995)) {
        drawables.push({
          y: 995,
          draw: () =>
            drawPainterlyBuilding(ctx, {
              x: 2240,
              y: 995,
              w: 225,
              h: 110,
              roofH: 66,
              roofTone: 'terracotta',
              wallTone: 'plaster',
              norenText: '市',
              norenColor: '#be4a35',
              awningColors: ['#cf533c', '#f6ecda'],
              windows: 3,
              lanterns: 3,
              seed: 203,
            }),
        });
      }
      if (inView(1988, 960)) {
        drawables.push({
          y: 960,
          draw: () =>
            drawPainterlyBuilding(ctx, {
              x: 1988,
              y: 960,
              w: 175,
              h: 96,
              roofH: 56,
              roofTone: 'indigo',
              wallTone: 'timber',
              norenText: '麺',
              norenColor: '#39557a',
              windows: 2,
              lanterns: 2,
              seed: 204,
            }),
        });
      }
      if (inView(2492, 998)) {
        drawables.push({
          y: 998,
          draw: () =>
            drawPainterlyBuilding(ctx, {
              x: 2492,
              y: 998,
              w: 165,
              h: 94,
              roofH: 54,
              roofTone: 'matcha',
              wallTone: 'plaster',
              norenText: '菓',
              norenColor: '#4c7e5d',
              windows: 2,
              lanterns: 2,
              seed: 205,
            }),
        });
      }
      if (inView(2095, 1005)) {
        drawables.push({ y: 1005, draw: () => drawRedPostbox(ctx, 2095, 1005, 1.05) });
      }
      if (inView(2385, 1008)) {
        drawables.push({ y: 1008, draw: () => drawVendingMachine(ctx, 2385, 1008, '#5a94b6', 1.0) });
      }
      if (inView(1892, 1112)) {
        drawables.push({ y: 1112, draw: () => drawBicycle(ctx, 1892, 1112, '#5a9a82', 1.05) });
      }
      if (inView(2415, 1118)) {
        drawables.push({ y: 1118, draw: () => drawNappingCat(ctx, 2415, 1118, '#6a6562', 1.0, t * 2 + 1) });
      }
    }

    // --- SOUTH COAST: ENODEN STATION & KAMAKURA TRAM (BUILDS AT LV. 3 / ★4!) ---
    if (inView(1400, STATION_GATE_Y)) {
      drawables.push({
        y: STATION_GATE_Y,
        draw: () => {
          drawCrossingGate(ctx, 1400, STATION_GATE_Y, !this.unlockedDistricts.has('station'), 1.0);
          if (!this.unlockedDistricts.has('station')) {
            this._drawGateChip(ctx, 1400, STATION_GATE_Y - 58, '★ 4 Station & Coast');
          }
        },
      });
    }

    if (!this.unlockedDistricts.has('station')) {
      if (inView(1320, 1455)) {
        drawables.push({
          y: 1455,
          draw: () => this._drawSurveyLotSign(ctx, 1320, 1455, '🚧 Enoden Rail Lot', 'Builds at ★ 4'),
        });
      }
    } else {
      if (inView(1320, 1470)) {
        drawables.push({
          y: 1470,
          draw: () =>
            drawPainterlyBuilding(ctx, {
              x: 1320,
              y: 1470,
              w: 220,
              h: 96,
              roofH: 56,
              roofTone: 'indigo',
              wallTone: 'plaster',
              norenText: '駅',
              norenColor: '#375c82',
              windows: 3,
              lanterns: 2,
              seed: 206,
            }),
        });
      }
      if (inView(1192, 1468)) {
        drawables.push({ y: 1468, draw: () => drawVendingMachine(ctx, 1192, 1468, '#d47c8e', 0.95) });
      }
      // Live gliding green-and-cream Kamakura coastal tram!
      const tramX = ((t * 145) % (WORLD_WIDTH + 440)) - 220;
      if (inView(tramX, 1564)) {
        drawables.push({ y: 1564, draw: () => drawEnodenTram(ctx, tramX, 1564, 1.05) });
      }
    }

    // --- LEVEL 4 (★7+): BLOSSOM NEIGHBORHOOD MACHIYA TOWNHOUSES & TEA GAZEBO ---
    if (this.townLevel >= 4) {
      if (inView(2110, 568)) {
        drawables.push({
          y: 568,
          draw: () =>
            drawPainterlyBuilding(ctx, {
              x: 2110,
              y: 568,
              w: 185,
              h: 96,
              roofH: 56,
              roofTone: 'terracotta',
              wallTone: 'timber',
              windows: 3,
              lanterns: 1,
              seed: 207,
            }),
        });
      }
      if (inView(455, 1408)) {
        drawables.push({
          y: 1408,
          draw: () =>
            drawPainterlyBuilding(ctx, {
              x: 455,
              y: 1408,
              w: 188,
              h: 96,
              roofH: 56,
              roofTone: 'indigo',
              wallTone: 'plaster',
              windows: 3,
              lanterns: 1,
              seed: 208,
            }),
        });
      }
      if (inView(1065, 456)) {
        drawables.push({
          y: 456,
          draw: () => drawTeaUmbrellaSet(ctx, 1065, 456, 1.1),
        });
      }
    }

    // --- STROLLING RESIDENTS & SHIBA INU ---
    for (const res of this.residents) {
      if (this.townLevel < res.minLevel) continue;
      const cycle = (Math.sin(t * res.speed + res.phase) + 1) * 0.5;
      const rx = res.from.x + (res.to.x - res.from.x) * cycle;
      const ry = res.from.y + (res.to.y - res.from.y) * cycle;
      const goingBack = Math.cos(t * res.speed + res.phase) < 0;
      if (!inView(rx, ry)) continue;
      drawables.push({
        y: ry,
        draw: () => {
          drawCartoCharacter(ctx, rx, ry, res.appearance, {
            scale: 1.0,
            walkPhase: t * 8 + res.phase,
            isMoving: true,
            flip: goingBack,
          });
          if (res.hasDog) {
            drawShibaInu(ctx, rx + (goingBack ? 28 : -28), ry + 8, 1.0, t * 9, goingBack);
          }
        },
      });
    }

    // --- GUIDE HANA IN CENTRAL SQUARE ---
    const hana = HUB_NPCS[0];
    if (inView(hana.position.x, hana.position.y)) {
      drawables.push({
        y: hana.position.y,
        draw: () =>
          drawCartoCharacter(ctx, hana.position.x, hana.position.y, hana.appearance, {
            scale: 1.08,
            walkPhase: t * 2.2,
            isMoving: false,
            label: 'Hana',
            badge: 'GUIDE',
            badgeColor: '#c96f32',
          }),
      });
    }

    // --- PLAYER TRAVELER AVATAR + GOLDEN WAYFINDING POINTER ---
    const avatar = AVATAR_BY_ID[this.avatarId] || AVATAR_BY_ID.sora;
    drawables.push({
      y: this.playerY,
      draw: () => {
        // Golden compass arrow gently pointing toward the Next Objective
        if (this.objectiveTarget?.targetPos && !this.isPreviewMode && !this.isTalkFocus) {
          const tx = this.objectiveTarget.targetPos.x;
          const ty = this.objectiveTarget.targetPos.y;
          const dist = Math.hypot(tx - this.playerX, ty - this.playerY);
          if (dist > 75) {
            const ang = Math.atan2(ty - this.playerY, tx - this.playerX);
            const ax = this.playerX + Math.cos(ang) * 38;
            const ay = this.playerY - 4 + Math.sin(ang) * 26;
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(ang);
            ctx.fillStyle = '#f2b93b';
            ctx.beginPath();
            ctx.moveTo(11, 0);
            ctx.lineTo(-6, -6.5);
            ctx.lineTo(-2.5, 0);
            ctx.lineTo(-6, 6.5);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fff3c4';
            ctx.beginPath();
            ctx.moveTo(7, 0);
            ctx.lineTo(-2, -3);
            ctx.lineTo(-1, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
        drawCartoCharacter(ctx, this.playerX, this.playerY, avatar, {
          scale: 1.12,
          walkPhase: this.walkPhase,
          isMoving: this.isMoving,
          flip: this.playerFacingLeft,
        });
      },
    });

    // Y-SORT EVERYTHING BACK-TO-FRONT FOR TRUE 2.5D STORYBOOK DEPTH!
    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) {
      item.draw();
    }

    // 6. LEVEL 5 (★10+) MATSURI FESTIVAL LANTERN GARLANDS!
    if (this.townLevel >= 5) {
      this._drawLanternGarland(ctx, 1215, 854, 1585, 854, 8);
      this._drawLanternGarland(ctx, 1985, 920, 2440, 920, 7);
      if (this.unlockedDistricts.has('station')) {
        this._drawLanternGarland(ctx, 1852, 1730, 1936, 1730, 3);
      }
    }

    // 7. Gentle Drifting Sakura Petals + Town Growth Celebration Petals
    if (!this.ecoMode) {
      for (const pt of this.petals) {
        const px = (pt.x + t * pt.speedX + Math.sin(t + pt.phase) * 18) % WORLD_WIDTH;
        const py = (pt.y + t * pt.speedY) % WORLD_HEIGHT;
        if (!inView(px, py)) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pt.rot + t * 0.9);
        ctx.fillStyle = this.townLevel >= 5 ? 'rgba(250, 178, 196, 0.85)' : 'rgba(248, 194, 208, 0.68)';
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.r * 1.4, pt.r * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    for (const cp of this.celebrationPetals) {
      ctx.save();
      ctx.fillStyle = `rgba(246, 152, 180, ${Math.max(0, cp.life * 0.88)})`;
      ctx.beginPath();
      ctx.ellipse(cp.x, cp.y, cp.r * 1.3, cp.r * 0.8, cp.life * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore(); // back to screen space

    // 8. Warm Storybook Landmark Tags (screen-space so text stays razor-sharp!)
    this._drawVisibleLandmarkTags(ctx, cam);

    // 9. Soft Warm Storybook Edge Vignette (gives subtle Carto warmth without heavy blur!)
    const vig = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      Math.min(this.width, this.height) * 0.38,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.78
    );
    vig.addColorStop(0, 'rgba(255, 246, 224, 0)');
    vig.addColorStop(1, 'rgba(96, 74, 48, 0.14)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.restore();
  }

  _drawAnimatedCanal(ctx, t, cam) {
    // Shimmering dry-brush water streaks
    ctx.strokeStyle = 'rgba(248, 242, 228, 0.45)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const y = ((i * 115 + t * 22) % 1680) + 20;
      if (y < cam.top - 50 || y > cam.top + cam.viewH + 50) continue;
      const cx = getCanalCenterX(y) + ((i % 3) - 1) * 14;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx - 2, y + 26);
      ctx.stroke();
    }

    // Swimming koi fish in the canal
    for (const koi of this.koiFish) {
      const ky = koi.yBase + Math.sin(t * koi.speed + koi.phase) * koi.amp;
      if (ky < cam.top - 40 || ky > cam.top + cam.viewH + 40) continue;
      const kx = getCanalCenterX(ky) + koi.offset + Math.cos(t * koi.speed * 1.4) * 6;
      const dir = Math.cos(t * koi.speed + koi.phase) >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      ctx.fillStyle = koi.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(-13, -4 + Math.sin(t * 7 + koi.phase) * 2);
      ctx.lineTo(-13, 4 + Math.sin(t * 7 + koi.phase) * 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Floating pink lotus lily pads
    for (const ly of [320, 760, 1135, 1370, 1580]) {
      if (ly < cam.top - 30 || ly > cam.top + cam.viewH + 30) continue;
      const lx = getCanalCenterX(ly) + (ly % 40 > 20 ? -16 : 18);
      ctx.fillStyle = '#6ba368';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 10, 6.5, 0, 0.35, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5a9be';
      ctx.beginPath();
      ctx.arc(lx + 2, ly - 1.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawOceanWaves(ctx, t, cam) {
    const startX = Math.max(0, Math.floor(cam.left / 40) * 40 - 40);
    const endX = Math.min(WORLD_WIDTH, cam.left + cam.viewW + 60);

    // Soft rhythmic cream shoreline foam
    const foamShift = Math.sin(t * 1.8) * 5;
    ctx.strokeStyle = 'rgba(248, 242, 228, 0.78)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = startX; x <= endX; x += 30) {
      const y = getCoastlineY(x) + 3 + foamShift + Math.sin(x * 0.025 + t * 2) * 2.5;
      if (x === startX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Gentle sunlit wave sparkles further out in Kamakura bay
    ctx.strokeStyle = 'rgba(248, 242, 228, 0.42)';
    ctx.lineWidth = 2.4;
    for (let row = 0; row < 3; row++) {
      for (let x = startX + row * 70; x < endX; x += 155) {
        const wy = getCoastlineY(x) + 46 + row * 52 + Math.sin(t * 1.4 + x * 0.01) * 4;
        ctx.beginPath();
        ctx.moveTo(x, wy);
        ctx.quadraticCurveTo(x + 18, wy - 4, x + 36, wy);
        ctx.stroke();
      }
    }
  }

  _drawWoodenGate(ctx, x, y, label) {
    drawSoftShadow(ctx, x, y + 6, 16, 48, 0.2);
    // Warm timber barricade posts + red rope
    for (const oy of [-46, 46]) {
      ctx.fillStyle = PALETTE.woodMid;
      ctx.beginPath();
      ctx.roundRect(x - 6, y + oy - 36, 12, 40, 4);
      ctx.fill();
    }
    ctx.strokeStyle = '#cf533c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y - 62);
    ctx.quadraticCurveTo(x + 6, y - 14, x, y + 24);
    ctx.stroke();
    this._drawGateChip(ctx, x, y - 82, label);
  }

  _drawGateChip(ctx, x, y, text) {
    ctx.save();
    ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    const w = ctx.measureText(text).width + 22;
    ctx.fillStyle = 'rgba(72, 54, 38, 0.9)';
    ctx.beginPath();
    ctx.roundRect(x - w * 0.5, y - 13, w, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#fce094';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  _drawSurveyLotSign(ctx, x, y, title, sub) {
    // Corner timber survey stakes + charming wooden signboard
    ctx.fillStyle = PALETTE.woodMid;
    ctx.fillRect(x - 4, y - 34, 8, 36);
    ctx.fillStyle = '#f4ead4';
    ctx.beginPath();
    ctx.roundRect(x - 74, y - 68, 148, 42, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 82, 54, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = PALETTE.inkWarm;
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x, y - 54);
    ctx.fillStyle = '#80664c';
    ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(sub, x, y - 38);
  }

  _drawLanternGarland(ctx, x0, y0, x1, y1, count) {
    ctx.strokeStyle = 'rgba(92, 62, 42, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 28, x1, y1);
    ctx.stroke();

    for (let i = 1; i <= count; i++) {
      const f = i / (count + 1);
      const lx = x0 + (x1 - x0) * f;
      const ly = y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * 16;
      const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 18);
      halo.addColorStop(0, 'rgba(255, 214, 120, 0.45)');
      halo.addColorStop(1, 'rgba(255, 214, 120, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#e36348' : '#f4cb6e';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 6.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawVisibleLandmarkTags(ctx, cam) {
    const landmarks = [
      { id: 'library', wx: 1400, wy: 215, sub: 'Always Open' },
      { id: 'cafe', wx: 475, wy: 825 },
      { id: 'market', wx: 2240, wy: 815 },
      { id: 'station', wx: 1320, wy: 1315 },
    ];

    for (const lm of landmarks) {
      const isl = ISLAND_BY_ID[lm.id];
      if (!isl || !this.unlockedDistricts.has(lm.id)) continue;

      const sx = (lm.wx - cam.left) * this.zoom;
      const sy = (lm.wy - cam.top) * this.zoom;
      if (sx < -120 || sx > this.width + 120 || sy < -80 || sy > this.height + 80) continue;

      const isTarget = this.objectiveTarget?.targetIslandId === lm.id;
      let sub = lm.sub;
      if (!sub) {
        const st = getIslandStars(lm.id, this.stateSnapshot || {});
        sub = `★ ${st.earned}/${st.total}`;
      }
      const title = `${isl.icon} ${isl.name}`;
      const subText = isTarget ? `✦ NEXT • ${sub}` : sub;

      ctx.save();
      ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
      const w1 = ctx.measureText(title).width;
      ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
      const w2 = ctx.measureText(subText).width;
      const boxW = Math.max(w1, w2) + 28;
      const boxH = 38;

      const x = Math.max(boxW * 0.5 + 16, Math.min(this.width - boxW * 0.5 - 16, sx));
      const y = Math.max(82, Math.min(this.height - 26, sy));

      ctx.fillStyle = isTarget ? 'rgba(254, 245, 220, 0.96)' : 'rgba(250, 244, 232, 0.94)';
      ctx.strokeStyle = isTarget ? '#d98f24' : 'rgba(104, 78, 52, 0.24)';
      ctx.lineWidth = isTarget ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.roundRect(x - boxW * 0.5, y - boxH * 0.5, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isl.accent;
      ctx.beginPath();
      ctx.roundRect(x - boxW * 0.5 + 5, y - boxH * 0.5 + 7, 4, boxH - 14, 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.inkWarm;
      ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(title, x - boxW * 0.5 + 15, y - 6);

      ctx.fillStyle = isTarget ? '#9c620a' : '#6e5c4a';
      ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(subText, x - boxW * 0.5 + 15, y + 8);
      ctx.restore();
    }
  }

  dispose() {
    this._stopLoop();
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
  }
}
