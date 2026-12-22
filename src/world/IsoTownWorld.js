import {
  AVATAR_BY_ID,
  HUB_NPCS,
  ISLANDS,
  ISLAND_BY_ID,
} from '../data/worldConfig.js';
import { getIslandStars, getTotalStars, getTownGrowthStage } from '../engine/gameState.js';
import {
  INK,
  drawBicycle,
  drawCrossingGate,
  drawIsoBox,
  drawIsoPerson,
  drawIsoQuad,
  drawIsoTree,
  drawJapaneseRoof,
  drawRedPostbox,
  drawShibaDog,
  drawStreetLamp,
  drawStripedAwning,
  drawToriiArch,
  drawVendingMachine,
  isoToScreen,
  screenToIso,
} from './isoDraw.js';
import {
  detectCurrentDistrict,
  detectEnteredPortal,
  evaluateWalkable,
  resolveMovement,
} from './townBounds.js';

/**
 * Ice-cold pure HTML5 2D Canvas Isometric Town Engine (zero WebGL / zero Three.js!).
 * Inspired by Kamakura & Kurashiki in a crisp ligne-claire pastel illustration style.
 * The town physically grows across 5 levels as the player collects Stars!
 */
export class IsoTownWorld {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-label', 'KotoSky 2.5D isometric Japanese town');
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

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
    this.playerU = 0;
    this.playerV = 0.7;
    this.playerFacingLeft = false;
    this.walkPhase = 0;
    this.isMoving = false;
    this.avatarId = 'sora';
    this.currentDistrictId = 'plaza';
    this.nearbyNpcId = null;

    // Smooth camera pan & zoom
    this.camU = 0;
    this.camV = 0.2;
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.dragState = null;

    this.clickMarker = null; // { u, v, until }
    this.portalCooldownUntil = 0;
    this.lastBlockedToastTime = 0;
    this.growthBounceUntil = 0;
    this.celebrationBubbles = [];
    this.petals = [];

    this.elapsedTime = 0;
    this.lastFrameTime = 0;
    this._rafId = null;

    // Initialize gentle floating petals / editorial pink bubbles (nod to image_2.png!)
    for (let i = 0; i < 16; i++) {
      this.petals.push({
        u: (Math.random() - 0.5) * 12,
        v: (Math.random() - 0.5) * 12,
        alt: 20 + Math.random() * 90,
        r: 3 + (i % 4) * 1.4,
        speed: 0.25 + (i % 3) * 0.14,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Strolling neighborhood townsfolk (unlocked as town grows!)
    this.residents = [
      {
        minLevel: 2,
        path: [
          { u: 2.6, v: -0.75 },
          { u: 4.4, v: -0.75 },
        ],
        speed: 0.42,
        phase: 0.1,
        appearance: { hair: '#2c303a', outfit: '#e38a54', accent: '#fff4d9', skin: '#fde0c5' },
        hasDog: false,
      },
      {
        minLevel: 3,
        path: [
          { u: -0.75, v: 2.6 },
          { u: -0.75, v: 4.3 },
        ],
        speed: 0.36,
        phase: 2.2,
        appearance: { hair: '#4a3022', outfit: '#5a8ab8', accent: '#f7d674', skin: '#f6d6b8' },
        hasDog: false,
      },
      {
        minLevel: 4,
        path: [
          { u: -4.2, v: 0.78 },
          { u: -1.8, v: 0.78 },
        ],
        speed: 0.34,
        phase: 4.1,
        appearance: { hair: '#2b2420', outfit: '#579c78', accent: '#fce7be', skin: '#fde0c5' },
        hasDog: true,
      },
    ];

    this._handleResize();
    this._bindEvents();
    this._animate = this._animate.bind(this);
    this._startLoop();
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

  _getProjectionMetrics() {
    const baseScale = Math.min(this.width / 1160, this.height / 690);
    const z = Math.max(0.66, baseScale) * this.zoom;
    const tw = 56 * z;
    const th = 28 * z;
    const panX = this.panOffsetX || 0;
    const panY = this.panOffsetY || 0;
    const ox = this.width * 0.5 - (this.camU - this.camV) * tw + panX;
    const oy = this.height * 0.56 - (this.camU + this.camV) * th + panY;
    return { ox, oy, tw, th, z };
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
        basePanX: this.panOffsetX || 0,
        basePanY: this.panOffsetY || 0,
        moved: false,
      };
    };

    this._onPointerMove = (e) => {
      if (!this.dragState) return;
      const dx = e.clientX - this.dragState.startX;
      const dy = e.clientY - this.dragState.startY;
      if (Math.hypot(dx, dy) > 8) {
        this.dragState.moved = true;
        this.panOffsetX = Math.max(-220, Math.min(220, this.dragState.basePanX + dx));
        this.panOffsetY = Math.max(-160, Math.min(160, this.dragState.basePanY + dy));
      }
    };

    this._onPointerUp = (e) => {
      if (!this.dragState) return;
      const wasDrag = this.dragState.moved;
      this.dragState = null;
      if (!this.inputEnabled || wasDrag || e.button !== 0) return;

      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const { ox, oy, tw, th } = this._getProjectionMetrics();
      this.panOffsetX = 0;
      this.panOffsetY = 0;
      const iso = screenToIso(sx, sy, ox, oy, tw, th);

      // 1. Check click on Guide Hana
      const hana = HUB_NPCS[0];
      const hanaPos = isoToScreen(hana.position.u, hana.position.v, ox, oy, tw, th);
      if (Math.hypot(sx - hanaPos.x, sy - (hanaPos.y - 24)) < 38) {
        const dist = Math.hypot(this.playerU - hana.position.u, this.playerV - hana.position.v);
        if (dist <= 1.65) {
          this.waypoints = [];
          this.callbacks.onNpcInteract?.(hana.id);
        } else {
          this.waypoints = [{ u: hana.position.u - 0.5, v: hana.position.v + 0.5, interactNpcId: hana.id }];
          this.clickMarker = { u: hana.position.u, v: hana.position.v, until: performance.now() + 900 };
        }
        return;
      }

      // 2. Check click on any district building or portal area
      for (const island of ISLANDS) {
        if (!island.portalPos) continue;
        const cPos = isoToScreen(island.center.u, island.center.v, ox, oy, tw, th);
        const pPos = isoToScreen(island.portalPos.u, island.portalPos.v, ox, oy, tw, th);
        if (Math.hypot(sx - cPos.x, sy - (cPos.y - 26)) < 72 || Math.hypot(sx - pPos.x, sy - pPos.y) < 42) {
          this.walkToIslandPortal(island.id);
          return;
        }
      }

      // 3. Click walkable street / square
      const evalRes = evaluateWalkable(iso.u, iso.v, this.unlockedDistricts);
      if (evalRes.walkable) {
        this.waypoints = [{ u: iso.u, v: iso.v, interactNpcId: null }];
        this.clickMarker = { u: iso.u, v: iso.v, until: performance.now() + 1100 };
      } else if (evalRes.blockedByIslandId) {
        this._notifyLockedGate(evalRes.blockedByIslandId);
      }
    };

    this._onWheel = (e) => {
      if (!this.inputEnabled) return;
      this.targetZoom = Math.min(1.38, Math.max(0.76, this.targetZoom - e.deltaY * 0.0005));
    };

    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: true });
  }

  _startLoop() {
    if (this._rafId || this.isPaused || this.isTabHidden) return;
    this.lastFrameTime = performance.now();
    this._rafId = requestAnimationFrame(this._animate);
  }

  _stopLoop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _notifyLockedGate(islandId) {
    const now = performance.now();
    if (now - this.lastBlockedToastTime < 1400) return;
    this.lastBlockedToastTime = now;
    this.callbacks.onGateBlocked?.(islandId);
  }

  setEcoMode(enabled) {
    this.ecoMode = Boolean(enabled);
    this._handleResize();
  }

  setPaused(paused) {
    this.isPaused = Boolean(paused);
    if (this.isPaused) this._stopLoop();
    else if (!this.isTabHidden) this._startLoop();
  }

  setAvatar(avatarId) {
    this.avatarId = avatarId;
  }

  setInputEnabled(enabled) {
    this.inputEnabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.waypoints = [];
      this.clickMarker = null;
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

    if (this.townLevel > prevLevel || celebrateIslandIds.length > 0) {
      this.growthBounceUntil = performance.now() + 1400;
      for (let i = 0; i < 18; i++) {
        this.celebrationBubbles.push({
          u: (Math.random() - 0.5) * 8,
          v: (Math.random() - 0.5) * 8,
          alt: 10,
          r: 8 + Math.random() * 14,
          vy: 28 + Math.random() * 34,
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
    if (!island.portalPos) {
      this.waypoints = [{ u: 0, v: 0.7, interactNpcId: null }];
      this.clickMarker = { u: 0, v: 0.7, until: performance.now() + 900 };
      return true;
    }

    const queue = [];
    const onSameStreet =
      (islandId === 'library' && Math.abs(this.playerU) <= 0.9 && this.playerV <= 0.5) ||
      (islandId === 'station' && Math.abs(this.playerU) <= 0.9 && this.playerV >= -0.5) ||
      (islandId === 'cafe' && Math.abs(this.playerV) <= 0.9 && this.playerU <= 0.5) ||
      (islandId === 'market' && Math.abs(this.playerV) <= 0.9 && this.playerU >= -0.5);

    if (!onSameStreet && Math.hypot(this.playerU, this.playerV) > 1.0) {
      queue.push({ u: 0, v: 0, interactNpcId: null });
    }
    queue.push({ u: island.portalPos.u, v: island.portalPos.v, interactNpcId: null });
    this.waypoints = queue;
    this.clickMarker = { u: island.portalPos.u, v: island.portalPos.v, until: performance.now() + 1200 };
    return true;
  }

  returnFromIsland(islandId) {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return;
    const pos = island.exitPos || { u: 0, v: 0.7 };
    this.playerU = pos.u;
    this.playerV = pos.v;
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
    const pos = island.spawn || { u: 0, v: 0.7 };
    this.playerU = pos.u;
    this.playerV = pos.v;
    this.waypoints = [];
    this.clickMarker = null;
    this._updateDistrictDetection();
    return true;
  }

  _updateDistrictDetection() {
    const next = detectCurrentDistrict(this.playerU, this.playerV);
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

    const activeMotion = this.keys.size > 0 || this.waypoints.length > 0 || this.celebrationBubbles.length > 0;
    const minMs = this.ecoMode ? (activeMotion ? 34 : 58) : activeMotion ? 16 : 32;
    const deltaMs = now - this.lastFrameTime;
    if (deltaMs < minMs) return;
    this.lastFrameTime = now;

    const dt = Math.min(deltaMs / 1000, 0.06);
    this.elapsedTime += dt;

    this._updateSimulation(dt, now);
    this._renderScene(now);
  }

  _updateSimulation(dt, now) {
    let du = 0;
    let dv = 0;
    const speed = 3.25;

    if (this.inputEnabled) {
      // Intuitive screen-aligned WASD mapped to isometric (u, v) axes!
      let sx = 0;
      let sy = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) sy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) sy += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) sx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) sx += 1;

      if (sx !== 0 || sy !== 0) {
        const len = Math.hypot(sx, sy);
        sx /= len;
        sy /= len;
        // Convert screen direction to isometric grid delta
        du = (sx + sy) * 0.72 * speed;
        dv = (sy - sx) * 0.72 * speed;
      } else if (this.waypoints.length > 0) {
        const wp = this.waypoints[0];
        const dx = wp.u - this.playerU;
        const dy = wp.v - this.playerV;
        const dist = Math.hypot(dx, dy);
        const stopDist = wp.interactNpcId ? 0.45 : 0.16;
        if (dist <= stopDist) {
          this.waypoints.shift();
          if (this.waypoints.length === 0 && wp.interactNpcId) {
            this.callbacks.onNpcInteract?.(wp.interactNpcId);
          }
        } else {
          du = (dx / dist) * speed;
          dv = (dy / dist) * speed;
        }
      }
    }

    this.isMoving = false;
    if (du !== 0 || dv !== 0) {
      const res = resolveMovement(
        this.playerU,
        this.playerV,
        this.playerU + du * dt,
        this.playerV + dv * dt,
        this.unlockedDistricts
      );
      if (res.blockedByIslandId && !res.moved) {
        this.waypoints = [];
        this.clickMarker = null;
        this._notifyLockedGate(res.blockedByIslandId);
      }
      if (res.moved) {
        const screenDx = (res.u - this.playerU) - (res.v - this.playerV);
        if (Math.abs(screenDx) > 0.002) this.playerFacingLeft = screenDx < 0;
        this.playerU = res.u;
        this.playerV = res.v;
        this.isMoving = true;
        this.walkPhase += dt * 13;
        this.callbacks.onPlayerStep?.();
      }
    } else {
      this.walkPhase += dt * 2.5;
    }

    this._updateDistrictDetection();

    // Portal entry check
    if (this.inputEnabled && now > this.portalCooldownUntil) {
      const entered = detectEnteredPortal(this.playerU, this.playerV, this.unlockedDistricts);
      if (entered) {
        this.waypoints = [];
        this.clickMarker = null;
        this.callbacks.onEnterIslandScene?.(entered);
      }
    }

    // Guide Hana proximity
    const hana = HUB_NPCS[0];
    const hanaDist = Math.hypot(this.playerU - hana.position.u, this.playerV - hana.position.v);
    const nextNearby = hanaDist < 1.65 ? hana.id : null;
    if (nextNearby !== this.nearbyNpcId) {
      this.nearbyNpcId = nextNearby;
      this.callbacks.onNearbyNpcChange?.(nextNearby);
    }

    // Smooth camera follow / talk focus
    const desiredCamU = this.isPreviewMode ? 0 : this.isTalkFocus ? (this.playerU + hana.position.u) * 0.5 : this.playerU * 0.62;
    const desiredCamV = this.isPreviewMode ? 0.1 : this.isTalkFocus ? (this.playerV + hana.position.v) * 0.5 : this.playerV * 0.62;
    const desiredZoom = this.isPreviewMode ? 0.96 : this.isTalkFocus ? 1.32 : this.targetZoom;

    this.camU += (desiredCamU - this.camU) * Math.min(1, dt * 6);
    this.camV += (desiredCamV - this.camV) * Math.min(1, dt * 6);
    this.zoom += (desiredZoom - this.zoom) * Math.min(1, dt * 6);

    // Update celebration pink bubbles
    for (let i = this.celebrationBubbles.length - 1; i >= 0; i--) {
      const b = this.celebrationBubbles[i];
      b.alt += b.vy * dt;
      b.life -= dt * 0.62;
      if (b.life <= 0) this.celebrationBubbles.splice(i, 1);
    }
  }

  _renderScene(now) {
    const ctx = this.ctx;
    const t = this.elapsedTime;
    const { ox, oy, tw, th, z } = this._getProjectionMetrics();
    const proj = (u, v) => isoToScreen(u, v, ox, oy, tw, th);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Editorial sunlit Japanese sky + rolling pastel green Kamakura hills backdrop (image.png + image_2.png blend!)
    const sky = ctx.createLinearGradient(0, 0, 0, this.height);
    sky.addColorStop(0, '#9cd4f5');
    sky.addColorStop(0.36, '#daf0fc');
    sky.addColorStop(0.55, '#f5f1e6');
    sky.addColorStop(1, '#ede7d8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);

    // Soft floating storybook clouds + distant Mount Fuji silhouette in top sky strip
    const fujiX = this.width * 0.22;
    const fujiBaseY = this.height * 0.34;
    ctx.save();
    ctx.fillStyle = 'rgba(130, 165, 206, 0.32)';
    ctx.beginPath();
    ctx.moveTo(fujiX - 150, fujiBaseY);
    ctx.quadraticCurveTo(fujiX - 48, fujiBaseY - 46, fujiX - 24, fujiBaseY - 92);
    ctx.lineTo(fujiX + 24, fujiBaseY - 92);
    ctx.quadraticCurveTo(fujiX + 48, fujiBaseY - 46, fujiX + 150, fujiBaseY);
    ctx.closePath();
    ctx.fill();
    // Snow cap on Mt. Fuji
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(fujiX - 24, fujiBaseY - 92);
    ctx.lineTo(fujiX + 24, fujiBaseY - 92);
    ctx.lineTo(fujiX + 42, fujiBaseY - 62);
    ctx.lineTo(fujiX + 16, fujiBaseY - 70);
    ctx.lineTo(fujiX, fujiBaseY - 58);
    ctx.lineTo(fujiX - 18, fujiBaseY - 69);
    ctx.lineTo(fujiX - 42, fujiBaseY - 62);
    ctx.closePath();
    ctx.fill();
    // Gentle rolling Kamakura coastal hills behind the town slab
    ctx.fillStyle = 'rgba(176, 214, 152, 0.38)';
    ctx.beginPath();
    ctx.moveTo(0, this.height * 0.44);
    ctx.quadraticCurveTo(this.width * 0.18, this.height * 0.32, this.width * 0.38, this.height * 0.4);
    ctx.quadraticCurveTo(this.width * 0.64, this.height * 0.28, this.width, this.height * 0.39);
    ctx.lineTo(this.width, this.height);
    ctx.lineTo(0, this.height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 5; i++) {
      const clx = ((i * 250 + t * (8 + i * 2)) % (this.width + 180)) - 90;
      const cly = 38 + (i % 3) * 24;
      ctx.beginPath();
      ctx.ellipse(clx, cly, 44, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(clx + 24, cly - 6, 28, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Main Isometric Town Ground Slab (like a crafted tabletop town block!)
    const slabSize = 6.7;
    const g00 = proj(-slabSize, -slabSize);
    const g10 = proj(slabSize, -slabSize);
    const g11 = proj(slabSize, slabSize);
    const g01 = proj(-slabSize, slabSize);
    const slabH = 22 * z;

    // Slab earth sides
    drawIsoQuad(
      ctx,
      [g01, g11, { x: g11.x, y: g11.y + slabH }, { x: g01.x, y: g01.y + slabH }],
      '#d9cda8',
      INK,
      1.6
    );
    drawIsoQuad(
      ctx,
      [g11, g10, { x: g10.x, y: g10.y + slabH }, { x: g11.x, y: g11.y + slabH }],
      '#bfb08a',
      INK,
      1.6
    );
    // Lush sunlit Japanese hillside grass top
    drawIsoQuad(ctx, [g00, g10, g11, g01], '#b4d88c', INK, 1.6);

    // Subtle pastel garden turf patches in the 4 quadrant blocks
    const drawBlockTurf = (u0, v0, u1, v1, col) => {
      drawIsoQuad(ctx, [proj(u0, v0), proj(u1, v0), proj(u1, v1), proj(u0, v1)], col, 'rgba(38,43,56,0.12)', 1);
    };
    drawBlockTurf(-6.2, -6.2, -1.6, -1.6, '#c4e39e');
    drawBlockTurf(1.6, -6.2, 6.2, -1.6, this.townLevel >= 2 ? '#f4ecd8' : '#cce4a6');
    drawBlockTurf(-6.2, 1.6, -1.6, 6.2, this.townLevel >= 4 ? '#c9e6a3' : '#bedc97');
    drawBlockTurf(1.6, 1.6, 6.2, 6.2, this.townLevel >= 3 ? '#eee8dc' : '#c6e0a0');

    // 3. Shimmering Kurashiki / Kamakura Canal cutting along the West Café side (u = -3.1)
    drawIsoQuad(
      ctx,
      [proj(-3.55, -6.65), proj(-2.65, -6.65), proj(-2.65, 6.65), proj(-3.55, 6.65)],
      '#78c7e8',
      INK,
      1.3
    );
    // Stone canal bank edges + animated water ripples + floating lily pads
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.6 * z;
    for (let i = 0; i < 8; i++) {
      const rv = -5.8 + ((i * 1.6 + t * 0.45) % 11.4);
      const r0 = proj(-3.2, rv);
      const r1 = proj(-3.0, rv + 0.55);
      ctx.beginPath();
      ctx.moveTo(r0.x, r0.y);
      ctx.lineTo(r1.x, r1.y);
      ctx.stroke();
    }
    for (const [lu, lv] of [[-3.15, -3.5], [-2.95, 2.5], [-3.2, 4.4]]) {
      const lp = proj(lu, lv);
      ctx.fillStyle = '#6db36c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(lp.x, lp.y, 7 * z, 4 * z, 0, 0.3, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f9a8c4';
      ctx.beginPath();
      ctx.arc(lp.x + 1.5 * z, lp.y - 1 * z, 2.2 * z, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Crisp Sidewalks & Lilac-Slate Japanese Asphalt Streets (inspired by image_2.png!)
    const drawRoad = (u0, v0, u1, v1) => {
      // Cream sidewalk border
      drawIsoQuad(
        ctx,
        [proj(u0 - 0.32, v0 - 0.32), proj(u1 + 0.32, v0 - 0.32), proj(u1 + 0.32, v1 + 0.32), proj(u0 - 0.32, v1 + 0.32)],
        '#f4efe2',
        INK,
        1.1
      );
      // Editorial lilac-slate street
      drawIsoQuad(
        ctx,
        [proj(u0, v0), proj(u1, v0), proj(u1, v1), proj(u0, v1)],
        '#726b7d',
        'rgba(38,43,56,0.35)',
        1.0
      );
    };

    // North-South Avenue
    drawRoad(-0.88, -5.0, 0.88, this.unlockedDistricts.has('station') ? 5.0 : 2.5);
    // West-East Canal Street
    drawRoad(-5.0, -0.88, this.unlockedDistricts.has('market') ? 5.0 : 2.5, 0.88);

    // Central Town Square Cobblestone Plaza + Japanese Compass Medallion
    drawIsoQuad(
      ctx,
      [proj(-2.15, -2.15), proj(2.15, -2.15), proj(2.15, 2.15), proj(-2.15, 2.15)],
      '#f7efe0',
      INK,
      1.4
    );
    drawIsoQuad(
      ctx,
      [proj(-1.55, -1.55), proj(1.55, -1.55), proj(1.55, 1.55), proj(-1.55, 1.55)],
      '#efe2c8',
      'rgba(38,43,56,0.22)',
      1.0
    );
    // Subtle Japanese paving stone grid lines & central compass medallion
    ctx.strokeStyle = 'rgba(130, 114, 92, 0.24)';
    ctx.lineWidth = 1;
    for (const g of [-0.75, 0, 0.75]) {
      const a1 = proj(g, -1.55);
      const a2 = proj(g, 1.55);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(a2.x, a2.y);
      ctx.stroke();
      const b1 = proj(-1.55, g);
      const b2 = proj(1.55, g);
      ctx.beginPath();
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.stroke();
    }
    const sqCenter = proj(0, 0);
    ctx.fillStyle = '#e5d3b3';
    ctx.strokeStyle = 'rgba(38, 43, 56, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(sqCenter.x, sqCenter.y, 26 * z, 13 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d44235';
    ctx.beginPath();
    ctx.ellipse(sqCenter.x, sqCenter.y, 10 * z, 5 * z, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bold white Japanese Zebra Crosswalks around Central Square (image_2.png iconic look!)
    const drawCrosswalk = (u0, v0, u1, v1, alongU) => {
      for (let i = 0; i < 4; i++) {
        const f0 = 0.08 + i * 0.24;
        const f1 = f0 + 0.14;
        if (alongU) {
          drawIsoQuad(
            ctx,
            [
              proj(u0 + (u1 - u0) * f0, v0),
              proj(u0 + (u1 - u0) * f1, v0),
              proj(u0 + (u1 - u0) * f1, v1),
              proj(u0 + (u1 - u0) * f0, v1),
            ],
            '#ffffff'
          );
        } else {
          drawIsoQuad(
            ctx,
            [
              proj(u0, v0 + (v1 - v0) * f0),
              proj(u1, v0 + (v1 - v0) * f0),
              proj(u1, v0 + (v1 - v0) * f1),
              proj(u0, v0 + (v1 - v0) * f1),
            ],
            '#ffffff'
          );
        }
      }
    };
    drawCrosswalk(-0.75, -2.65, 0.75, -2.25, true);
    drawCrosswalk(-2.65, -0.75, -2.25, 0.75, false);
    drawCrosswalk(2.25, -0.75, 2.65, 0.75, false);
    drawCrosswalk(-0.75, 2.25, 0.75, 2.65, true);

    // Wooden arched canal footbridge leading West to Matcha Café (with planks & vermilion rails!)
    drawIsoQuad(
      ctx,
      [proj(-3.75, -1.1), proj(-2.45, -1.1), proj(-2.45, 1.1), proj(-3.75, 1.1)],
      '#d6a66e',
      INK,
      1.4
    );
    ctx.strokeStyle = 'rgba(72, 46, 22, 0.35)';
    ctx.lineWidth = 1.1;
    for (let p = -3.55; p <= -2.65; p += 0.22) {
      const bp0 = proj(p, -1.06);
      const bp1 = proj(p, 1.06);
      ctx.beginPath();
      ctx.moveTo(bp0.x, bp0.y);
      ctx.lineTo(bp1.x, bp1.y);
      ctx.stroke();
    }
    // Red lacquer bridge handrails
    for (const rv of [-1.1, 1.1]) {
      const rA = proj(-3.75, rv);
      const rB = proj(-2.45, rv);
      ctx.strokeStyle = '#c84630';
      ctx.lineWidth = 3.2 * z;
      ctx.beginPath();
      ctx.moveTo(rA.x, rA.y - 8 * z);
      ctx.lineTo(rB.x, rB.y - 8 * z);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      for (const pu of [-3.7, -3.1, -2.5]) {
        const pp = proj(pu, rv);
        ctx.beginPath();
        ctx.moveTo(pp.x, pp.y);
        ctx.lineTo(pp.x, pp.y - 9 * z);
        ctx.stroke();
      }
    }

    // 5. Enoden Railway Track along the South edge (appears at Town Level 3 / ★4!)
    if (this.unlockedDistricts.has('station')) {
      drawIsoQuad(
        ctx,
        [proj(-6.5, 5.75), proj(6.5, 5.75), proj(6.5, 6.45), proj(-6.5, 6.45)],
        '#c9c4b8',
        INK,
        1.1
      );
      // Rails
      [5.94, 6.26].forEach((rv) => {
        const a = proj(-6.5, rv);
        const b = proj(6.5, rv);
        ctx.strokeStyle = '#4e5866';
        ctx.lineWidth = 2.2 * z;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });
    }

    // 6. Glowing Welcome Mats / Entrance Portals on unlocked locations
    for (const isl of ISLANDS) {
      if (!isl.portalPos || !this.unlockedDistricts.has(isl.id)) continue;
      const isTarget = this.objectiveTarget?.targetIslandId === isl.id;
      const p = proj(isl.portalPos.u, isl.portalPos.v);
      const pulse = 1 + Math.sin(t * (isTarget ? 4.5 : 2.5)) * 0.08;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = isTarget ? 'rgba(242, 184, 48, 0.34)' : 'rgba(255, 246, 214, 0.55)';
      ctx.strokeStyle = isTarget ? '#e59a18' : isl.accent;
      ctx.lineWidth = isTarget ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26 * z * pulse, 13 * z * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Click-to-walk destination ring
    if (this.clickMarker && now < this.clickMarker.until) {
      const mp = proj(this.clickMarker.u, this.clickMarker.v);
      ctx.strokeStyle = '#e5a01d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(mp.x, mp.y, 14 * z, 7 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // =========================================================================
    // 7. COLLECT ALL DEPTH-SORTED 2.5D OBJECTS (Buildings, Trees, Props, People!)
    // =========================================================================
    const drawables = [];
    const bounceScale = now < this.growthBounceUntil ? 1 + Math.sin(((this.growthBounceUntil - now) / 1400) * Math.PI * 3) * 0.04 : 1;

    // --- NORTH: HILLSIDE LIBRARY BOOKSHOP (Always Built) ---
    drawables.push({
      depth: -5.4,
      draw: () => {
        drawIsoBox(ctx, proj, -1.6, -6.2, 1.6, -4.75, 56 * z, {
          left: '#fbf2df',
          right: '#ebe0c9',
          top: '#fff8ec',
        }, { windows: true, winCols: 4, winRows: 2, slats: 6 });
        drawJapaneseRoof(ctx, proj, -1.6, -6.2, 1.6, -4.75, 56 * z, 28 * z, {
          main: '#3a628c',
          dark: '#2c4c6e',
          gable: '#f2e6cf',
        }, 'u');
        this._drawBuildingTag(ctx, proj(0, -5.5), 104 * z, '📚 Hillside Library', 'Always Open', '#2c5e8a', this.objectiveTarget?.targetIslandId === 'library');
      },
    });
    drawables.push({
      depth: -3.5,
      draw: () => drawToriiArch(ctx, proj, 0, -3.5, 'v', z * 0.88),
    });

    // --- WEST: CANAL-SIDE MATCHA CAFÉ (Always Built) ---
    drawables.push({
      depth: -5.1,
      draw: () => {
        drawIsoBox(ctx, proj, -6.2, -2.2, -4.65, -0.55, 48 * z, {
          left: '#fff6e4',
          right: '#eedfc2',
          top: '#fffaf0',
        }, { windows: true, winCols: 3, winRows: 1, slats: 5 });
        drawStripedAwning(ctx, proj, -6.1, -4.75, -0.55, 22 * z, 0.55, '#2f855a', '#fffaf0');
        drawJapaneseRoof(ctx, proj, -6.2, -2.2, -4.65, -0.55, 48 * z, 24 * z, {
          main: '#31805a',
          dark: '#246345',
          gable: '#f7ebd4',
        }, 'u');
        const st = this.stateSnapshot ? getIslandStars('cafe', this.stateSnapshot) : { earned: 0, total: 4 };
        this._drawBuildingTag(
          ctx,
          proj(-5.4, -1.4),
          94 * z,
          '🍵 Matcha Café',
          `★ ${st.earned}/${st.total}`,
          '#2f7d57',
          this.objectiveTarget?.targetIslandId === 'cafe'
        );
      },
    });

    // --- EAST: SHOTENGAI MARKET (Grows into existence at ★ 2!) ---
    if (this.unlockedDistricts.has('market')) {
      drawables.push({
        depth: 3.4,
        draw: () => {
          ctx.save();
          if (this.townLevel === 2 && bounceScale !== 1) {
            const c = proj(5.3, -1.4);
            ctx.translate(c.x, c.y);
            ctx.scale(bounceScale, bounceScale);
            ctx.translate(-c.x, -c.y);
          }
          // Main Souvenir Shop
          drawIsoBox(ctx, proj, 4.5, -2.4, 6.2, -0.65, 46 * z, {
            left: '#fae8cc',
            right: '#ebd3b0',
            top: '#fff2db',
          }, { windows: true, winCols: 3, winRows: 1, slats: 6 });
          drawStripedAwning(ctx, proj, 4.55, 6.1, -0.65, 21 * z, 0.55, '#d44838', '#fff5de');
          drawJapaneseRoof(ctx, proj, 4.5, -2.4, 6.2, -0.65, 46 * z, 22 * z, {
            main: '#cf4836',
            dark: '#a63628',
            gable: '#f5e1c2',
          }, 'u');
          // Neighboring Indigo Florist Shop
          drawIsoBox(ctx, proj, 2.8, -3.5, 4.2, -1.8, 38 * z, {
            left: '#e8f1f8',
            right: '#d2e2f0',
            top: '#f4f9fd',
          }, { windows: true, winCols: 2, winRows: 1, slats: 4 });
          drawJapaneseRoof(ctx, proj, 2.8, -3.5, 4.2, -1.8, 38 * z, 18 * z, {
            main: '#3c6896',
            dark: '#2c4f75',
            gable: '#e4eef7',
          }, 'u');

          const st = this.stateSnapshot ? getIslandStars('market', this.stateSnapshot) : { earned: 0, total: 4 };
          this._drawBuildingTag(
            ctx,
            proj(5.3, -1.5),
            92 * z,
            '🏮 Shotengai Market',
            `★ ${st.earned}/${st.total}`,
            '#c84630',
            this.objectiveTarget?.targetIslandId === 'market'
          );
          ctx.restore();
        },
      });
      // Real Japan Street Details that bloom with Market Street!
      drawables.push({ depth: 2.3, draw: () => drawRedPostbox(ctx, proj(3.1, -1.1), z * 1.1) });
      drawables.push({ depth: 5.1, draw: () => drawVendingMachine(ctx, proj(4.1, 1.35), z * 1.05, '#6ec3e8') });
      drawables.push({ depth: 4.5, draw: () => drawBicycle(ctx, proj(3.2, 1.3), z * 1.05, '#59a684') });
    } else {
      // Staked grassy construction lot + ★ 2 Torii Gate before Market unlocks!
      drawables.push({
        depth: 2.45,
        draw: () => drawToriiArch(ctx, proj, 2.45, 0, 'u', z * 0.92, '★ 2 Market'),
      });
      drawables.push({
        depth: 4.0,
        draw: () => {
          drawIsoQuad(ctx, [proj(3.8, -2.0), proj(5.9, -2.0), proj(5.9, 1.4), proj(3.8, 1.4)], 'rgba(242, 232, 206, 0.65)', 'rgba(38,43,56,0.35)', 1.2);
          this._drawBuildingTag(ctx, proj(4.8, -0.3), 18 * z, '🚧 Market Lot', 'Builds at ★ 2', '#9e6808', false);
        },
      });
    }

    // --- SOUTH: ENODEN TRAIN STATION & LIVE GLIDING TRAM (Grows at ★ 4!) ---
    if (this.unlockedDistricts.has('station')) {
      drawables.push({
        depth: 6.0,
        draw: () => {
          drawIsoBox(ctx, proj, -1.8, 4.45, 1.8, 5.65, 42 * z, {
            left: '#edf2f7',
            right: '#d6e0eb',
            top: '#f8fafc',
          }, { windows: true, winCols: 4, winRows: 1, slats: 6 });
          drawJapaneseRoof(ctx, proj, -1.8, 4.45, 1.8, 5.65, 42 * z, 20 * z, {
            main: '#355c87',
            dark: '#254366',
            gable: '#e4ecf5',
          }, 'u');
          const st = this.stateSnapshot ? getIslandStars('station', this.stateSnapshot) : { earned: 0, total: 4 };
          this._drawBuildingTag(
            ctx,
            proj(0, 5.0),
            88 * z,
            '🚆 Enoden Station',
            `★ ${st.earned}/${st.total}`,
            '#3b6ea5',
            this.objectiveTarget?.targetIslandId === 'station'
          );
        },
      });

      // Live gliding Kamakura Enoden green-and-cream 2-car tram!
      const trainU = Math.sin(t * 0.42) * 3.8;
      drawables.push({
        depth: trainU + 6.1,
        draw: () => {
          drawIsoBox(ctx, proj, trainU - 1.35, 5.82, trainU + 1.35, 6.38, 22 * z, {
            left: '#2f7d57',
            right: '#246143',
            top: '#f7f1db',
          }, { windows: true, winCols: 4, winRows: 1, winColor: '#d9f2ff' });
          // Cream Enoden stripe along front face
          const s0 = proj(trainU - 1.35, 6.38);
          const s1 = proj(trainU + 1.35, 6.38);
          ctx.strokeStyle = '#f5e8c2';
          ctx.lineWidth = 4 * z;
          ctx.beginPath();
          ctx.moveTo(s0.x, s0.y - 7 * z);
          ctx.lineTo(s1.x, s1.y - 7 * z);
          ctx.stroke();
        },
      });
    } else {
      // Striped Japanese Railway Crossing Gate (★ 4) before Station unlocks!
      drawables.push({
        depth: 2.45,
        draw: () => drawCrossingGate(ctx, proj(0, 2.45), z * 1.05, '★ 4 Station'),
      });
      drawables.push({
        depth: 5.0,
        draw: () => {
          drawIsoQuad(ctx, [proj(-1.8, 3.8), proj(1.8, 3.8), proj(1.8, 5.8), proj(-1.8, 5.8)], 'rgba(232, 238, 244, 0.6)', 'rgba(38,43,56,0.3)', 1.2);
          this._drawBuildingTag(ctx, proj(0, 4.8), 18 * z, '🚧 Rail Lot', 'Builds at ★ 4', '#2c5e8a', false);
        },
      });
    }

    // --- LEVEL 4+ BLOSSOM NEIGHBORHOOD: COZY MACHIYA TOWNHOUSES & PARK (at ★ 7!) ---
    if (this.townLevel >= 4) {
      drawables.push({
        depth: -4.2,
        draw: () => {
          // Pastel Mint Machiya Townhouse (NW corner)
          drawIsoBox(ctx, proj, -5.8, -5.6, -4.3, -4.2, 42 * z, {
            left: '#d8f0e1',
            right: '#bfe0cc',
            top: '#ebf8f0',
          }, { windows: true, winCols: 2, winRows: 2, slats: 4 });
          drawJapaneseRoof(ctx, proj, -5.8, -5.6, -4.3, -4.2, 42 * z, 18 * z, {
            main: '#647d96',
            dark: '#4d6378',
            gable: '#e3f4ea',
          }, 'u');
        },
      });
      drawables.push({
        depth: 6.4,
        draw: () => {
          // Pastel Coral Bakery Townhouse (SE corner)
          drawIsoBox(ctx, proj, 3.3, 2.5, 5.2, 4.1, 44 * z, {
            left: '#fce2dc',
            right: '#eccbc4',
            top: '#fff0ed',
          }, { windows: true, winCols: 3, winRows: 2, slats: 5 });
          drawJapaneseRoof(ctx, proj, 3.3, 2.5, 5.2, 4.1, 44 * z, 19 * z, {
            main: '#c96857',
            dark: '#a14f41',
            gable: '#fae6e1',
          }, 'u');
        },
      });
      drawables.push({ depth: 4.2, draw: () => drawVendingMachine(ctx, proj(-4.6, 2.3), z * 1.0, '#f29b9b') });
    }

    // --- TREES & STREETLAMPS ACROSS TOWN ---
    const sway = this.ecoMode ? 0 : Math.sin(t * 1.8) * 2;
    const treeCoords = [
      [-2.1, -3.5, true],
      [2.1, -3.5, true],
      [-5.6, 2.0, false],
      [-4.2, 3.4, true],
      [5.5, 2.4, false],
      [-2.2, 2.2, true],
      [2.2, 2.2, false],
      [-4.4, -3.8, false],
      [3.6, -4.8, true],
    ];
    treeCoords.forEach(([tu, tv, isSakura]) => {
      drawables.push({
        depth: tu + tv,
        draw: () => drawIsoTree(ctx, proj(tu, tv), { scale: z * 1.02, sakura: isSakura, sway }),
      });
    });

    const lampCoords = [
      [-1.75, -1.75],
      [1.75, -1.75],
      [-1.75, 1.75],
      [1.75, 1.75],
    ];
    lampCoords.forEach(([lu, lv]) => {
      drawables.push({
        depth: lu + lv,
        draw: () => drawStreetLamp(ctx, proj(lu, lv), z * 0.95, this.townLevel >= 5),
      });
    });

    // --- STROLLING NEIGHBORHOOD TOWNSFOLK (unlock with Town Level!) ---
    for (const res of this.residents) {
      if (this.townLevel < res.minLevel) continue;
      const frac = (Math.sin(t * res.speed + res.phase) + 1) * 0.5;
      const ru = res.path[0].u + (res.path[1].u - res.path[0].u) * frac;
      const rv = res.path[0].v + (res.path[1].v - res.path[0].v) * frac;
      drawables.push({
        depth: ru + rv,
        draw: () => {
          drawIsoPerson(ctx, proj(ru, rv), res.appearance, {
            scale: z * 0.88,
            walkPhase: t * 8 + res.phase,
            isMoving: true,
          });
          if (res.hasDog) {
            drawShibaDog(ctx, proj(ru + 0.42, rv + 0.25), z * 0.95, t * 8);
          }
        },
      });
    }

    // --- GUIDE HANA IN CENTRAL SQUARE ---
    const hana = HUB_NPCS[0];
    drawables.push({
      depth: hana.position.u + hana.position.v,
      draw: () =>
        drawIsoPerson(ctx, proj(hana.position.u, hana.position.v), hana.appearance, {
          scale: z * 1.04,
          walkPhase: t * 2.2,
          isMoving: false,
          label: 'Hana',
          badge: 'GUIDE',
          badgeColor: '#d97724',
        }),
    });

    // --- PLAYER TRAVELER AVATAR + GOLDEN 2.5D WAYFINDING POINTER ---
    const avatar = AVATAR_BY_ID[this.avatarId] || AVATAR_BY_ID.sora;
    drawables.push({
      depth: this.playerU + this.playerV,
      draw: () => {
        const pPos = proj(this.playerU, this.playerV);
        // Golden compass arrow orbiting near player's feet pointing to next goal!
        if (this.objectiveTarget?.targetPos && !this.isPreviewMode && !this.isTalkFocus) {
          const targetScreen = proj(this.objectiveTarget.targetPos.u, this.objectiveTarget.targetPos.v);
          const dist = Math.hypot(targetScreen.x - pPos.x, targetScreen.y - pPos.y);
          if (dist > 54) {
            const ang = Math.atan2(targetScreen.y - pPos.y, targetScreen.x - pPos.x);
            const ax = pPos.x + Math.cos(ang) * 28 * z;
            const ay = pPos.y + Math.sin(ang) * 16 * z;
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(ang);
            ctx.fillStyle = '#ffd24d';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(9 * z, 0);
            ctx.lineTo(-5 * z, -5.5 * z);
            ctx.lineTo(-2.5 * z, 0);
            ctx.lineTo(-5 * z, 5.5 * z);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
        drawIsoPerson(ctx, pPos, avatar, {
          scale: z * 1.08,
          walkPhase: this.walkPhase,
          isMoving: this.isMoving,
          flip: this.playerFacingLeft,
        });
      },
    });

    // Y-SORT ALL OBJECTS BACK-TO-FRONT FOR TRUE 2.5D DEPTH!
    drawables.sort((a, b) => a.depth - b.depth);
    for (const item of drawables) {
      item.draw();
    }

    // 8. LEVEL 5 FESTIVAL LANTERN GARLANDS & SIGNATURE DRIFTING PINK SAKURA PETALS / BUBBLES!
    if (this.townLevel >= 5) {
      const la = proj(-1.8, -1.8);
      const lb = proj(1.8, -1.8);
      for (let i = 0; i <= 6; i++) {
        const f = i / 6;
        const lx = la.x + (lb.x - la.x) * f;
        const ly = la.y + (lb.y - la.y) * f - 48 * z + Math.sin(f * Math.PI) * 10 * z;
        ctx.fillStyle = i % 2 === 0 ? '#f05a4f' : '#ffe27a';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 5 * z, 6.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (!this.ecoMode) {
      for (const pt of this.petals) {
        const p = proj(pt.u + Math.sin(t * pt.speed + pt.phase) * 0.6, pt.v);
        const py = p.y - pt.alt * z + ((t * 14 * pt.speed) % (90 * z));
        ctx.fillStyle = this.townLevel >= 5 ? 'rgba(244, 114, 182, 0.34)' : 'rgba(255, 179, 200, 0.72)';
        ctx.beginPath();
        ctx.arc(p.x, py, pt.r * z, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Celebratory floating pink editorial bubbles (direct homage to image_2.png!)
    for (const b of this.celebrationBubbles) {
      const p = proj(b.u, b.v);
      ctx.save();
      ctx.fillStyle = `rgba(240, 102, 168, ${Math.max(0, b.life * 0.42)})`;
      ctx.strokeStyle = `rgba(214, 62, 134, ${Math.max(0, b.life * 0.7)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y - b.alt * z, b.r * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  _drawBuildingTag(ctx, basePos, heightOffset, title, sub, accentColor, isTarget) {
    const subText = isTarget ? `✦ NEXT • ${sub}` : sub;

    ctx.save();
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    const w1 = ctx.measureText(title).width;
    ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
    const w2 = ctx.measureText(subText).width;
    const boxW = Math.max(w1, w2) + 28;
    const boxH = 38;

    // Keep every building pill comfortably inside viewport margins and below the top HUD
    const marginX = 16;
    const minY = 82;
    const maxY = this.height - 26;
    const x = Math.max(boxW / 2 + marginX, Math.min(this.width - boxW / 2 - marginX, basePos.x));
    const y = Math.max(minY, Math.min(maxY, basePos.y - heightOffset));

    ctx.fillStyle = isTarget ? 'rgba(254, 245, 223, 0.97)' : 'rgba(251, 248, 241, 0.95)';
    ctx.strokeStyle = isTarget ? '#e5a01d' : 'rgba(38, 43, 56, 0.22)';
    ctx.lineWidth = isTarget ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    // Small accent bar on left
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(x - boxW / 2 + 5, y - boxH / 2 + 7, 4, boxH - 14, 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(title, x - boxW / 2 + 15, y - 6);

    ctx.fillStyle = isTarget ? '#9e6808' : '#546072';
    ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(subText, x - boxW / 2 + 15, y + 8);
    ctx.restore();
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
