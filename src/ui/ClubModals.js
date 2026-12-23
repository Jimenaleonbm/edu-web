import {
  AVATAR_BY_ID,
  AVATAR_PRESETS,
  ROOMS,
  TOTAL_COLLECTABLE_STARS,
  WARDROBE_ITEMS,
} from '../data/worldConfig.js';
import {
  getTotalStars,
  getTownGrowthStage,
  isWardrobeItemUnlocked,
} from '../engine/gameState.js';
import { escapeHtml } from '../engine/japaneseFormatter.js';
import { drawClubCharacter } from '../world/clubArt.js';

/**
 * Renders and manages Club Penguin's two signature interactive modals:
 * 1. Illustrated Coastal Town Map Modal (click any unlocked room pin to jump straight there!)
 * 2. Player Card & Wardrobe Modal (live dressed-up chibi preview + Star-unlocked hats/coats/glasses!)
 */
export class ClubModals {
  constructor(mapModalEl, wardrobeModalEl, { getState, getCurrentRoomId, onTravelRoom, onSelectAvatar, onEquipItem, onClose }) {
    this.mapModalEl = mapModalEl;
    this.wardrobeModalEl = wardrobeModalEl;
    this.getState = getState;
    this.getCurrentRoomId = getCurrentRoomId;
    this.onTravelRoom = onTravelRoom;
    this.onSelectAvatar = onSelectAvatar;
    this.onEquipItem = onEquipItem;
    this.onClose = onClose;

    this.activeModal = null; // 'map' | 'wardrobe' | null
    this.activeSlot = 'hat';
  }

  isOpen() {
    return this.activeModal !== null;
  }

  openMap() {
    this.close(false);
    this.activeModal = 'map';
    this.mapModalEl.classList.remove('hidden');
    this.renderMap();
  }

  openWardrobe() {
    this.close(false);
    this.activeModal = 'wardrobe';
    this.wardrobeModalEl.classList.remove('hidden');
    this.renderWardrobe();
  }

  close(notify = true) {
    if (!this.activeModal) return;
    this.activeModal = null;
    this.mapModalEl.classList.add('hidden');
    this.wardrobeModalEl.classList.add('hidden');
    this.mapModalEl.innerHTML = '';
    this.wardrobeModalEl.innerHTML = '';
    if (notify) this.onClose?.();
  }

  renderMap() {
    const state = this.getState();
    const totalStars = getTotalStars(state);
    const stage = getTownGrowthStage(state);
    const currentRoomId = this.getCurrentRoomId();

    const pinsHtml = ROOMS.map((room) => {
      const unlocked = totalStars >= (room.requiredStars || 0);
      const isHere = room.id === currentRoomId;
      return `
        <button
          type="button"
          class="map-pin ${unlocked ? '' : 'locked'} ${isHere ? 'here' : ''}"
          style="left:${room.mapPin.x}%;top:${room.mapPin.y}%;"
          data-map-room="${room.id}"
          id="map-pin-${room.id}"
        >
          <span class="map-pin-icon">${unlocked ? room.icon : '🔒'}</span>
          <span class="map-pin-text">
            <strong>${escapeHtml(room.name)}</strong>
            <small>${unlocked ? (isHere ? 'You are here' : room.isInterior ? 'Interior' : 'Outdoor') : `★ ${room.requiredStars} to open`}</small>
          </span>
        </button>
      `;
    }).join('');

    this.mapModalEl.innerHTML = `
      <div class="club-modal-card map-modal-card" role="dialog" aria-label="KotoSky Town Map">
        <div class="club-modal-header">
          <div>
            <h2>🗺️ KotoSky Town Map</h2>
            <p>Town Lv. ${stage.level}: <strong>${escapeHtml(stage.name)}</strong> • ★ ${totalStars} / ${TOTAL_COLLECTABLE_STARS}</p>
          </div>
          <button type="button" class="club-close-btn" id="btn-close-map" aria-label="Close map">✕</button>
        </div>

        <div class="illustrated-map-canvas">
          <div class="map-bg-hills"></div>
          <div class="map-bg-canal"></div>
          <div class="map-bg-sea">
            <span class="map-sea-label">Kamakura Bay 🌊</span>
          </div>
          <div class="map-roads-h"></div>
          <div class="map-roads-v"></div>
          ${pinsHtml}
        </div>
      </div>
    `;

    this.mapModalEl.querySelector('#btn-close-map')?.addEventListener('click', () => this.close());
    this.mapModalEl.addEventListener('click', (e) => {
      if (e.target === this.mapModalEl) this.close();
    });
    this.mapModalEl.querySelectorAll('[data-map-room]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const roomId = btn.dataset.mapRoom;
        this.onTravelRoom?.(roomId);
      });
    });
  }

  renderWardrobe() {
    const state = this.getState();
    const totalStars = getTotalStars(state);
    const stage = getTownGrowthStage(state);
    const avatar = AVATAR_BY_ID[state.avatarId] || AVATAR_BY_ID.sora;
    const equipped = state.equipped || { hat: 'none', eyewear: 'none', neck: 'none', outfit: 'default' };

    const slots = [
      { id: 'hat', label: '🎩 Hats & Hoods' },
      { id: 'eyewear', label: '👓 Eyewear' },
      { id: 'neck', label: '🧣 Scarves' },
      { id: 'outfit', label: '👘 Outfits' },
    ];

    const slotItems = WARDROBE_ITEMS.filter((it) => it.slot === this.activeSlot);

    this.wardrobeModalEl.innerHTML = `
      <div class="club-modal-card wardrobe-modal-card" role="dialog" aria-label="Traveler Player Card and Wardrobe">
        <div class="club-modal-header">
          <div>
            <h2>🎒 Traveler Player Card &amp; Wardrobe</h2>
            <p>Earn Stars in Japanese chats to unlock hats, glasses, haori &amp; mascot hoods!</p>
          </div>
          <button type="button" class="club-close-btn" id="btn-close-wardrobe" aria-label="Close wardrobe">✕</button>
        </div>

        <div class="wardrobe-layout">
          <div class="player-card-stage">
            <div class="player-card-name">${escapeHtml(avatar.name)}</div>
            <canvas id="wardrobe-preview-canvas" width="220" height="220"></canvas>
            <div class="player-card-stats">
              <span>★ ${totalStars} / ${TOTAL_COLLECTABLE_STARS}</span>
              <span>Town Lv. ${stage.level}</span>
            </div>
            <div class="wardrobe-avatar-row">
              ${AVATAR_PRESETS.map(
                (a) => `
                <button type="button" class="mini-avatar-pill ${state.avatarId === a.id ? 'active' : ''}" data-pick-avatar="${a.id}">
                  <img src="${a.portrait}" alt="${escapeHtml(a.name)}" />
                  <span>${escapeHtml(a.name)}</span>
                </button>
              `
              ).join('')}
            </div>
          </div>

          <div class="wardrobe-closet">
            <div class="wardrobe-slot-tabs">
              ${slots
                .map(
                  (sl) => `
                <button type="button" class="slot-tab ${this.activeSlot === sl.id ? 'active' : ''}" data-slot-tab="${sl.id}">
                  ${sl.label}
                </button>
              `
                )
                .join('')}
            </div>
            <div class="wardrobe-items-grid">
              ${slotItems
                .map((item) => {
                  const unlocked = isWardrobeItemUnlocked(item.id, state);
                  const active = equipped[item.slot] === item.value;
                  return `
                    <button
                      type="button"
                      class="wardrobe-item-btn ${active ? 'equipped' : ''} ${unlocked ? '' : 'locked'}"
                      data-equip-id="${item.id}"
                      id="wardrobe-${item.id}"
                    >
                      <span class="wardrobe-item-icon">${unlocked ? item.icon : '🔒'}</span>
                      <strong>${escapeHtml(item.name)}</strong>
                      <small>${active ? 'Equipped ✓' : unlocked ? 'Tap to wear' : `Unlocks at ★ ${item.requiredStars}`}</small>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    // Render live Flash-vector chibi preview inside Player Card canvas!
    const canvas = this.wardrobeModalEl.querySelector('#wardrobe-preview-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const grad = ctx.createRadialGradient(110, 110, 20, 110, 110, 105);
      grad.addColorStop(0, '#fff9e6');
      grad.addColorStop(1, '#cbe9ff');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(110, 110, 102, 0, Math.PI * 2);
      ctx.fill();
      drawClubCharacter(ctx, 110, 178, avatar, {
        scale: 1.55,
        walkPhase: 0.5,
        isMoving: false,
        equipped,
      });
    }

    this.wardrobeModalEl.querySelector('#btn-close-wardrobe')?.addEventListener('click', () => this.close());
    this.wardrobeModalEl.addEventListener('click', (e) => {
      if (e.target === this.wardrobeModalEl) this.close();
    });
    this.wardrobeModalEl.querySelectorAll('[data-slot-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeSlot = btn.dataset.slotTab;
        this.renderWardrobe();
      });
    });
    this.wardrobeModalEl.querySelectorAll('[data-pick-avatar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onSelectAvatar?.(btn.dataset.pickAvatar);
        this.renderWardrobe();
      });
    });
    this.wardrobeModalEl.querySelectorAll('[data-equip-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onEquipItem?.(btn.dataset.equipId);
        this.renderWardrobe();
      });
    });
  }
}
