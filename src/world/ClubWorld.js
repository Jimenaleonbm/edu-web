import {
  AVATAR_BY_ID,
  HUB_NPCS,
  ROOM_BY_ID,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../data/worldConfig.js';
import { getTotalStars, getTownGrowthStage } from '../engine/gameState.js';
import { OUTLINE, drawClubCharacter, drawRoomBackdrop } from './clubArt.js';
import {
  clampToRoomFloor,
  findHoveredHotspot,
  getDepthScale,
  resolveRoomMovement,
} from './roomBounds.js';

/**
 * Club Penguin-style Room-by-Room 2D Vector Stage Engine (zero WebGL, ice-cold laptop!).
 * Features perspective depth-scaling walking, hover-opening doorways, interactive props,
 * floating Japanese speech bubbles, emotes, and live dressed-up Wardrobe characters.
 */
export class ClubWorld {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-label', 'KotoSky Club Penguin Japanese town stage');
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    this.currentRoomId = 'town_square';
    this.playerX = ROOM_BY_ID.town_square.spawn.x;
    this.playerY = ROOM_BY_ID.town_square.spawn.y;
    this.playerFacingLeft = false;
    this.walkPhase = 0;
    this.isMoving = false;
    this.stepAccum = 0;

    this.avatarId = 'sora';
    this.equipped = { hat: 'sakura_pin', eyewear: 'none', neck: 'none', outfit: 'default' };
    this.totalStars = 0;
    this.townLevel = 1;
    this.objectiveTarget = null;

    this.inputEnabled = false;
    this.isPreviewMode = true;
    this.ecoMode = false;
    this.isPaused = false;
    this.isTabHidden = typeof document !== 'undefined' && document.hidden;

    this.keys = new Set();
    this.walkTarget = null; // { x, y, onArrive }
    this.clickMarker = null;
    this.hoveredHotspot = null;
    this.pointerStage = { x: 640, y: 360 };
    this.camStageX = this.playerX;
    this.panStageX = 0;
    this.dragState = null;
    this.inConversation = false;

    // Live floating Club Penguin speech bubbles & emotes
    this.playerSpeech = null; // { text, until }
    this.playerEmote = null; // { id, until }
    this.npcSpeeches = new Map(); // npcId -> { text, until }
    this.npcEmotes = new Map(); // npcId -> { id, until }
    this.propFlash = null; // { id, until }

    // Ambient drifting sakura petals
    this.petals = [];
    for (let i = 0; i < 18; i++) {
      this.petals.push({
        x: (i * 97) % STAGE_WIDTH,
        y: (i * 53) % STAGE_HEIGHT,
        r: 3 + (i % 3) * 1.4,
        vx: 14 + (i % 4) * 5,
        vy: 12 + (i % 3) * 5,
        phase: i * 0.7,
      });
    }

    this.elapsedTime = 0;
    this.lastFrameTime = 0;
    this._rafId = null;

    this._handleResize();
    this._bindEvents();
    this._animate = this._animate.bind(this);
    this._startLoop();
  }

  _handleResize() {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const w = Math.round(this.container.clientWidth || vv?.width || window.innerWidth);
    const h = Math.round(this.container.clientHeight || vv?.height || window.innerHeight);
    const maxDpr = this.ecoMode ? 1.0 : Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, w);
    this.height = Math.max(1, h);
    this.dpr = maxDpr;
    this.canvas.width = Math.floor(this.width * maxDpr);
    this.canvas.height = Math.floor(this.height * maxDpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  /**
   * Universal responsive stage transform across Desktop Web, Ultrawide, Mobile Landscape & Mobile Portrait:
   * - Landscape / Desktop (width > height): fits the full 1280x720 room cleanly without cropping doorways or roofs
   *   (clubArt extends sky/hills/floors seamlessly across ultrawide wings!).
   * - Mobile Portrait (width <= height): shows ~620-700 stage units horizontally so the room feels spacious
   *   and never zoomed-in, with smooth horizontal camera follow + touch swipe panning across the full room!
   */
  _getStageTransform() {
    const isPortrait = this.width <= this.height;
    if (!isPortrait) {
      const scale = Math.min(this.width / STAGE_WIDTH, this.height / STAGE_HEIGHT);
      const offsetX = (this.width - STAGE_WIDTH * scale) * 0.5;
      const offsetY = (this.height - STAGE_HEIGHT * scale) * 0.5;
      return {
        scale,
        offsetX,
        offsetY,
        isPortrait: false,
        canPanLeft: false,
        canPanRight: false,
      };
    }

    // Mobile portrait: balanced room framing between top HUD and bottom dock!
    let scale;
    let offsetY;
    if (this.inConversation) {
      // Fit both characters + comic speech bubble cleanly inside the upper 44% above the dialogue sheet
      scale = Math.max(0.5, Math.min(this.width / 540, (this.height * 0.42) / 360, 0.72));
      const topBarReserve = Math.min(115, this.height * 0.14);
      // Place NPC (y=382) & bubble (y~240) right below topBarReserve
      offsetY = topBarReserve - 165 * scale;
    } else {
      scale = Math.max(this.width / 740, Math.min(this.height / 1180, 0.64));
      offsetY = (this.height - STAGE_HEIGHT * scale) * 0.5;
    }

    const viewStageW = this.width / scale;
    const halfViewW = viewStageW * 0.5;
    const targetX = this.inConversation ? 610 : this.camStageX + this.panStageX;
    const clampedCamX =
      viewStageW >= STAGE_WIDTH
        ? STAGE_WIDTH * 0.5
        : Math.max(halfViewW, Math.min(STAGE_WIDTH - halfViewW, targetX));

    const offsetX = this.width * 0.5 - clampedCamX * scale;
    return {
      scale,
      offsetX,
      offsetY,
      isPortrait: true,
      canPanLeft: !this.inConversation && viewStageW < STAGE_WIDTH && clampedCamX > halfViewW + 24,
      canPanRight: !this.inConversation && viewStageW < STAGE_WIDTH && clampedCamX < STAGE_WIDTH - halfViewW - 24,
    };
  }

  _screenToStage(sx, sy) {
    const { scale, offsetX, offsetY } = this._getStageTransform();
    return {
      x: (sx - offsetX) / scale,
      y: (sy - offsetY) / scale,
    };
  }

  _bindEvents() {
    this._onResize = () => this._handleResize();
    this._onOrientationChange = () => setTimeout(() => this._handleResize(), 120);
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
        this.walkTarget = null;
        this.panStageX = 0;
      }
    };

    this._onKeyUp = (e) => this.keys.delete(e.code);

    this._onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      // Support smooth horizontal touch/mouse drag panning on narrow/portrait mobile screens
      if (this.dragState && this.inputEnabled) {
        const dx = e.clientX - this.dragState.startX;
        const dy = e.clientY - this.dragState.startY;
        if (Math.hypot(dx, dy) > 10) {
          this.dragState.moved = true;
          const { scale, isPortrait } = this._getStageTransform();
          if (isPortrait) {
            const viewStageW = this.width / scale;
            const maxPan = Math.max(0, (STAGE_WIDTH - viewStageW) * 0.7);
            this.panStageX = Math.max(-maxPan, Math.min(maxPan, this.dragState.basePanX - dx / scale));
          }
        }
        return;
      }

      const pt = this._screenToStage(sx, sy);
      this.pointerStage = pt;
      if (!this.inputEnabled || e.pointerType === 'touch') {
        this.hoveredHotspot = null;
        this.canvas.style.cursor = 'default';
        return;
      }
      this.hoveredHotspot = findHoveredHotspot(this.currentRoomId, pt.x, pt.y, this.totalStars);
      this.canvas.style.cursor = this.hoveredHotspot ? 'pointer' : 'crosshair';
    };

    this._onPointerDown = (e) => {
      if (!this.inputEnabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.dragState = {
        startX: e.clientX,
        startY: e.clientY,
        basePanX: this.panStageX,
        moved: false,
        pointerType: e.pointerType,
      };
    };

    this._onPointerUp = (e) => {
      if (!this.dragState) return;
      const wasDrag = this.dragState.moved;
      this.dragState = null;
      if (!this.inputEnabled || wasDrag) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      // Tapping the left/right portrait edge chevrons pans smoothly toward room exits!
      const transform = this._getStageTransform();
      if (transform.isPortrait && !this.inConversation && Math.abs(sy - this.height * 0.52) < 36) {
        const viewStageW = this.width / transform.scale;
        const maxPan = Math.max(0, (STAGE_WIDTH - viewStageW) * 0.7);
        if (transform.canPanLeft && sx < 48) {
          this.panStageX = Math.max(-maxPan, this.panStageX - 280);
          return;
        }
        if (transform.canPanRight && sx > this.width - 48) {
          this.panStageX = Math.min(maxPan, this.panStageX + 280);
          return;
        }
      }

      const pt = this._screenToStage(sx, sy);
      this.panStageX = 0;
      const hit = findHoveredHotspot(this.currentRoomId, pt.x, pt.y, this.totalStars);

      if (hit) {
        if (hit.type === 'exit') {
          if (hit.locked) {
            this.callbacks.onGateBlocked?.(hit.data.islandId, hit.data.requiredStars);
            return;
          }
          const dest = clampToRoomFloor(this.currentRoomId, hit.data.walkTo.x, hit.data.walkTo.y);
          this.clickMarker = { x: dest.x, y: dest.y, until: performance.now() + 700 };
          this.walkTarget = {
            x: dest.x,
            y: dest.y,
            onArrive: () => this.callbacks.onRequestRoomChange?.(hit.data.targetRoomId, hit.data.targetSpawn),
          };
          return;
        }

        if (hit.type === 'npc') {
          const dest = clampToRoomFloor(this.currentRoomId, hit.data.talkSpot.x, hit.data.talkSpot.y);
          this.clickMarker = { x: dest.x, y: dest.y, until: performance.now() + 700 };
          this.walkTarget = {
            x: dest.x,
            y: dest.y,
            onArrive: () => this.callbacks.onNpcInteract?.(hit.data),
          };
          return;
        }

        if (hit.type === 'prop') {
          this.propFlash = { id: hit.data.id, until: performance.now() + 1400 };
          this.callbacks.onPropInteract?.(hit.data);
          return;
        }
      }

      // Tap anywhere on floor -> walk smoothly to clamped floor spot!
      const dest = clampToRoomFloor(this.currentRoomId, pt.x, pt.y);
      this.walkTarget = { x: dest.x, y: dest.y, onArrive: null };
      this.clickMarker = { x: dest.x, y: dest.y, until: performance.now() + 750 };
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onOrientationChange);
    window.visualViewport?.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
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

  setEquipped(equipped) {
    this.equipped = { ...this.equipped, ...(equipped || {}) };
  }

  setInputEnabled(enabled) {
    this.inputEnabled = Boolean(enabled);
    if (!this.inputEnabled) {
      this.keys.clear();
      this.walkTarget = null;
      this.hoveredHotspot = null;
    }
  }

  setPreviewMode(preview) {
    this.isPreviewMode = Boolean(preview);
  }

  setConversationFocus(active) {
    this.inConversation = Boolean(active);
    if (this.inConversation) this.panStageX = 0;
  }

  syncProgress(state, objective = null) {
    this.totalStars = getTotalStars(state);
    this.townLevel = getTownGrowthStage(state).level;
    this.objectiveTarget = objective;
    if (state.equipped) this.setEquipped(state.equipped);
  }

  enterRoom(roomId, spawnOverride = null) {
    const room = ROOM_BY_ID[roomId];
    if (!room) return;
    this.currentRoomId = roomId;
    const sp = spawnOverride || room.spawn;
    const clamped = clampToRoomFloor(roomId, sp.x, sp.y);
    this.playerX = clamped.x;
    this.playerY = clamped.y;
    this.camStageX = clamped.x;
    this.panStageX = 0;
    this.walkTarget = null;
    this.clickMarker = null;
    this.hoveredHotspot = null;
    this.npcSpeeches.clear();
    this.npcEmotes.clear();
    this.callbacks.onRoomChanged?.(room);
  }

  sayPlayerBubble(text, durationMs = 3400) {
    this.playerSpeech = { text, until: performance.now() + durationMs };
  }

  triggerPlayerEmote(emoteId, bubbleText = null, durationMs = 2600) {
    this.playerEmote = { id: emoteId, until: performance.now() + durationMs };
    if (bubbleText) this.sayPlayerBubble(bubbleText, durationMs);
  }

  sayNpcBubble(npcId, text, durationMs = 4500) {
    if (!npcId) return;
    this.npcSpeeches.set(npcId, { text, until: performance.now() + durationMs });
  }

  triggerNpcEmote(npcId, emoteId, durationMs = 2400) {
    if (!npcId) return;
    this.npcEmotes.set(npcId, { id: emoteId, until: performance.now() + durationMs });
  }

  clearConversationBubbles() {
    this.npcSpeeches.clear();
    this.npcEmotes.clear();
  }

  _animate(now) {
    if (this.isPaused || this.isTabHidden) {
      this._rafId = null;
      return;
    }
    this._rafId = requestAnimationFrame(this._animate);

    const active =
      this.keys.size > 0 ||
      this.walkTarget !== null ||
      this.dragState !== null ||
      this.playerEmote !== null ||
      this.propFlash !== null;
    const minMs = this.ecoMode ? (active ? 34 : 62) : active ? 16 : 30;
    const deltaMs = now - this.lastFrameTime;
    if (deltaMs < minMs) return;
    this.lastFrameTime = now;

    const dt = Math.min(deltaMs / 1000, 0.06);
    this.elapsedTime += dt;

    this._update(dt, now);
    this._render(now);
  }

  _update(dt, now) {
    if (this.playerSpeech && now > this.playerSpeech.until) this.playerSpeech = null;
    if (this.playerEmote && now > this.playerEmote.until) this.playerEmote = null;
    if (this.propFlash && now > this.propFlash.until) this.propFlash = null;

    for (const [id, entry] of this.npcSpeeches.entries()) {
      if (now > entry.until) this.npcSpeeches.delete(id);
    }
    for (const [id, entry] of this.npcEmotes.entries()) {
      if (now > entry.until) this.npcEmotes.delete(id);
    }

    let dx = 0;
    let dy = 0;
    const speed = 290;

    if (this.inputEnabled) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx = (dx / len) * speed;
        dy = (dy / len) * speed;
      } else if (this.walkTarget) {
        const wx = this.walkTarget.x - this.playerX;
        const wy = this.walkTarget.y - this.playerY;
        const dist = Math.hypot(wx, wy);
        if (dist <= 14) {
          const cb = this.walkTarget.onArrive;
          this.walkTarget = null;
          cb?.();
        } else {
          dx = (wx / dist) * speed;
          dy = (wy / dist) * speed;
        }
      }
    }

    this.isMoving = false;
    if (dx !== 0 || dy !== 0) {
      const res = resolveRoomMovement(
        this.currentRoomId,
        this.playerX,
        this.playerY,
        this.playerX + dx * dt,
        this.playerY + dy * dt
      );
      if (res.moved) {
        const step = Math.hypot(res.x - this.playerX, res.y - this.playerY);
        if (dx < -10) this.playerFacingLeft = true;
        else if (dx > 10) this.playerFacingLeft = false;
        this.playerX = res.x;
        this.playerY = res.y;
        this.isMoving = true;
        this.walkPhase += dt * 12;
        this.stepAccum += step;
        if (this.stepAccum > 62) {
          this.stepAccum = 0;
          this.callbacks.onPlayerStep?.();
        }
      } else if (this.walkTarget) {
        const cb = this.walkTarget.onArrive;
        this.walkTarget = null;
        cb?.();
      }
    } else {
      this.walkPhase += dt * 2.5;
    }

    // Smooth horizontal camera follow for portrait mobile screens
    const targetCamX = this.isPreviewMode ? 640 : this.playerX;
    this.camStageX += (targetCamX - this.camStageX) * Math.min(1, dt * 7);
  }

  _render(now) {
    const ctx = this.ctx;
    const t = this.elapsedTime;
    const { scale, offsetX, offsetY } = this._getStageTransform();
    const room = ROOM_BY_ID[this.currentRoomId];
    if (!room) return;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Seamless top sky / interior ceiling + bottom ground/floor extension on tall portrait phones!
    const topFill =
      room.id === 'cafe_interior'
        ? '#f5e4c4'
        : room.id === 'market_interior'
          ? '#fae8cf'
          : room.id === 'library_interior'
            ? '#efe3cc'
            : room.id === 'station_interior'
              ? '#2f5d8c'
              : '#5bb9f5';
    const bottomFill =
      room.id === 'cafe_interior'
        ? '#d9a46c'
        : room.id === 'market_interior'
          ? '#e2b982'
          : room.id === 'library_interior'
            ? '#d49e66'
            : room.id === 'station_interior'
              ? '#e3dfd5'
              : room.id === 'beach_station'
                ? '#f8e3b2'
                : '#f7ebd2';

    const splitY = Math.max(0, Math.min(this.height, offsetY + STAGE_HEIGHT * 0.55 * scale));
    ctx.fillStyle = topFill;
    ctx.fillRect(0, 0, this.width, splitY + 4);
    ctx.fillStyle = bottomFill;
    ctx.fillRect(0, splitY, this.width, this.height - splitY);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // 1. Draw the wide-angle Club Penguin room illustration!
    drawRoomBackdrop(ctx, this.currentRoomId, {
      t,
      hoveredId: this.hoveredHotspot?.id || null,
      totalStars: this.totalStars,
      townLevel: this.townLevel,
      propFlash: this.propFlash?.id || null,
    });

    // 2. Click-to-walk target ripple ring on floor
    if (this.clickMarker && now < this.clickMarker.until) {
      const rem = (this.clickMarker.until - now) / 750;
      ctx.strokeStyle = `rgba(255, 214, 77, ${rem})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(
        this.clickMarker.x,
        this.clickMarker.y,
        (1 - rem) * 28 + 10,
        (1 - rem) * 12 + 5,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    // 3. Y-Sorted Characters in Room (with authentic Club Penguin depth scaling!)
    const actors = [];

    for (const npc of room.npcs || []) {
      const appearance =
        npc.appearance || HUB_NPCS.find((h) => h.id === npc.id)?.appearance || AVATAR_BY_ID.sora;
      const npcScale = getDepthScale(this.currentRoomId, npc.y);
      const isHovered = this.hoveredHotspot?.id === npc.id;
      const sp = this.npcSpeeches.get(npc.id);
      const em = this.npcEmotes.get(npc.id);
      actors.push({
        y: npc.y,
        draw: () =>
          drawClubCharacter(ctx, npc.x, npc.y, appearance, {
            scale: npcScale * (isHovered ? 1.06 : 1.0),
            walkPhase: t * 2.4,
            isMoving: false,
            emote: em?.id || (isHovered ? 'wave' : null),
            label: npc.name,
            badge: npc.badge,
            badgeColor: npc.badgeColor,
            speech: sp?.text || null,
          }),
      });
    }

    // Player character with live Wardrobe & speech/emote bubbles!
    const avatar = AVATAR_BY_ID[this.avatarId] || AVATAR_BY_ID.sora;
    const playerScale = getDepthScale(this.currentRoomId, this.playerY);
    actors.push({
      y: this.playerY,
      draw: () =>
        drawClubCharacter(ctx, this.playerX, this.playerY, avatar, {
          scale: playerScale,
          walkPhase: this.walkPhase,
          isMoving: this.isMoving,
          flip: this.playerFacingLeft,
          emote: this.playerEmote?.id || null,
          equipped: this.equipped,
          label: avatar.name,
          speech: this.playerSpeech?.text || null,
        }),
    });

    actors.sort((a, b) => a.y - b.y);
    for (const actor of actors) actor.draw();

    // 4. Gentle Sakura Petals in Outdoor Rooms
    if (!room.isInterior && !this.ecoMode) {
      for (const p of this.petals) {
        const px = (p.x + t * p.vx + Math.sin(t + p.phase) * 18) % STAGE_WIDTH;
        const py = (p.y + t * p.vy) % STAGE_HEIGHT;
        ctx.fillStyle = 'rgba(255, 190, 212, 0.85)';
        ctx.beginPath();
        ctx.ellipse(px, py, p.r * 1.4, p.r * 0.85, t + p.phase, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Crisp Club Penguin Floating Hover Tooltip near Cursor
    if (this.hoveredHotspot && this.inputEnabled) {
      const label = this.hoveredHotspot.label;
      ctx.save();
      ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
      const w = ctx.measureText(label).width + 24;
      const hx = Math.max(w * 0.5 + 16, Math.min(STAGE_WIDTH - w * 0.5 - 16, this.pointerStage.x));
      const hy = Math.max(46, this.pointerStage.y - 26);

      ctx.beginPath();
      ctx.roundRect(hx - w * 0.5, hy - 16, w, 32, 16);
      ctx.fillStyle = this.hoveredHotspot.locked ? '#fff1df' : '#fffdf4';
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = OUTLINE;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, hx, hy + 0.5);
      ctx.restore();
    }

    ctx.restore();

    // Subtle edge pan arrows on portrait mobile so users immediately see they can swipe/walk left or right!
    const { canPanLeft, canPanRight } = this._getStageTransform();
    if (this.inputEnabled && !this.isPreviewMode && (canPanLeft || canPanRight)) {
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      const midY = this.height * 0.52;
      const drawEdgeArrow = (cx, sym) => {
        ctx.fillStyle = 'rgba(255, 252, 244, 0.82)';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, midY, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = OUTLINE;
        ctx.font = '800 16px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sym, cx, midY + 0.5);
      };
      if (canPanLeft) drawEdgeArrow(22, '‹');
      if (canPanRight) drawEdgeArrow(this.width - 22, '›');
      ctx.restore();
    }
  }

  dispose() {
    this._stopLoop();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onOrientationChange);
    window.visualViewport?.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
  }
}
