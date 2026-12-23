import './styles/main.css';
import {
  EMOTES,
  HUB_NPCS,
  ISLAND_BY_ID,
  QUICK_PHRASES,
  ROOM_BY_ID,
  TOTAL_COLLECTABLE_STARS,
  WARDROBE_BY_ID,
} from './data/worldConfig.js';
import { getGuideHanaMessage } from './data/japaneseContent.js';
import {
  archivePhrases,
  equipWardrobeItem,
  getNextObjective,
  getTotalStars,
  getTownGrowthStage,
  isWardrobeItemUnlocked,
  loadState,
  markLessonStudied,
  recordScenarioCompletion,
  resetState,
  saveState,
  setArchiveNote,
  toggleMasteredPhrase,
} from './engine/gameState.js';
import { escapeHtml, formatJapaneseHtml } from './engine/japaneseFormatter.js';
import { audioEngine } from './engine/audioEngine.js';
import { ClubWorld } from './world/ClubWorld.js';
import { SceneController } from './ui/SceneController.js';
import { LibraryController } from './ui/LibraryController.js';
import { ClubModals } from './ui/ClubModals.js';

let state = loadState();
let currentRoomId = 'town_square';
let guideOpen = false;
let transitioning = false;
let pendingTownGrowthStage = null;
let pendingWardrobeUnlocks = [];

const worldCanvasEl = document.getElementById('world-canvas');
const hudEl = document.getElementById('hud');
const clubDockEl = document.getElementById('club-dock');
const sceneFadeEl = document.getElementById('scene-fade');
const guideCardEl = document.getElementById('guide-card');
const toastContainerEl = document.getElementById('toast-container');

const welcomeOverlayEl = document.getElementById('welcome-overlay');
const btnStartAdventure = document.getElementById('btn-start-adventure');

const islandSceneEl = document.getElementById('island-scene');
const libraryModalEl = document.getElementById('library-modal');
const libraryContentEl = document.getElementById('library-content');
const mapModalEl = document.getElementById('map-modal');
const wardrobeModalEl = document.getElementById('wardrobe-modal');

const hudIslandBadge = document.getElementById('hud-island-badge');
const hudIslandIcon = document.getElementById('hud-island-icon');
const hudIslandName = document.getElementById('hud-island-name');
const hudStarCounter = document.getElementById('hud-star-counter');
const hudStarCount = document.getElementById('hud-star-count');
const hudTownLevel = document.getElementById('hud-town-level');
const btnNextObjective = document.getElementById('btn-next-objective');
const nextObjectiveLabel = document.getElementById('next-objective-label');

const btnOpenArchive = document.getElementById('btn-open-archive');
const hudArchiveCount = document.getElementById('hud-archive-count');
const btnMenu = document.getElementById('btn-menu');
const menuPopoverEl = document.getElementById('menu-popover');
const menuScriptToggleEl = document.getElementById('menu-script-toggle');
const btnSpeechSpeed = document.getElementById('btn-speech-speed');
const btnAudioMute = document.getElementById('btn-audio-mute');
const btnEcoMode = document.getElementById('btn-eco-mode');
const btnResetProgress = document.getElementById('btn-reset-progress');

const btnDockMap = document.getElementById('btn-dock-map');
const btnDockPhrases = document.getElementById('btn-dock-phrases');
const phrasePopoverEl = document.getElementById('phrase-popover');
const dockEmotesEl = document.getElementById('dock-emotes');
const btnDockWardrobe = document.getElementById('btn-dock-wardrobe');

function persist(nextState) {
  state = nextState;
  saveState(state);
}

function showToast(message, variant = 'default') {
  const el = document.createElement('div');
  el.className = `toast ${variant}`;
  el.textContent = message;
  toastContainerEl.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function closePopovers() {
  menuPopoverEl.classList.add('hidden');
  phrasePopoverEl.classList.add('hidden');
  btnMenu.setAttribute('aria-expanded', 'false');
  btnDockPhrases.setAttribute('aria-expanded', 'false');
}

function withFadeTransition(callback) {
  if (transitioning) return;
  transitioning = true;
  sceneFadeEl.classList.add('active');
  setTimeout(() => {
    callback();
    setTimeout(() => {
      sceneFadeEl.classList.remove('active');
      transitioning = false;
    }, 80);
  }, 200);
}

function updateInputAvailability() {
  const busy =
    !state.started ||
    guideOpen ||
    islandScene.isOpen() ||
    library.isOpen() ||
    clubModals.isOpen();
  world.setInputEnabled(!busy);
}

let world;

function getRoomNpcIdForIsland(islandId) {
  const room = ROOM_BY_ID[currentRoomId];
  const npc = (room?.npcs || []).find((n) => n.scenarioIslandId === islandId);
  return npc?.id || null;
}

const islandScene = new SceneController(islandSceneEl, {
  getState: () => state,
  audio: audioEngine,
  onUpdateSettings: (patch) => {
    persist({ ...state, ...patch });
    renderHud();
  },
  onArchivePhrases: (phraseIds) => {
    persist(archivePhrases(state, phraseIds));
    renderHud();
  },
  onNpcSpeak: (islandId, text, emote) => {
    const npcId = getRoomNpcIdForIsland(islandId);
    if (npcId) {
      world.sayNpcBubble(npcId, text, 5000);
      if (emote) world.triggerNpcEmote(npcId, emote, 1800);
    }
  },
  onPlayerReact: (emote, text) => {
    world.triggerPlayerEmote(emote, text, 2600);
  },
  onComplete: ({ scenarioId, mistakes, hintsUsed, phraseIds }) => {
    const prevStage = getTownGrowthStage(state);
    const res = recordScenarioCompletion(state, { scenarioId, mistakes, hintsUsed, phraseIds });
    persist(res.state);
    const nextStage = getTownGrowthStage(res.state);
    if (nextStage.level > prevStage.level) {
      pendingTownGrowthStage = nextStage;
    }
    if (res.newlyUnlockedWardrobe?.length) {
      pendingWardrobeUnlocks.push(...res.newlyUnlockedWardrobe);
    }
    world.syncProgress(state, getNextObjective(state));
    renderHud();
    return res;
  },
  onExit: () => {
    hudEl.classList.remove('hidden');
    clubDockEl.classList.remove('hidden');
    world.setConversationFocus(false);
    world.clearConversationBubbles();
    world.syncProgress(state, getNextObjective(state));
    updateInputAvailability();
    renderHud();

    if (pendingTownGrowthStage) {
      const stage = pendingTownGrowthStage;
      pendingTownGrowthStage = null;
      audioEngine.playStarUnlock(state.sfxEnabled);
      showToast(`🏡 Town Lv. ${stage.level}: ${stage.name}! ${stage.summary}`, 'celebration');
    }
    if (pendingWardrobeUnlocks.length > 0) {
      const names = pendingWardrobeUnlocks.map((it) => `${it.icon} ${it.name}`).join(', ');
      pendingWardrobeUnlocks = [];
      showToast(`🎒 Wardrobe Unlocked: ${names}!`, 'celebration');
    }
  },
});

const library = new LibraryController(libraryModalEl, libraryContentEl, {
  getState: () => state,
  audio: audioEngine,
  onMarkStudied: (lessonId) => {
    persist(markLessonStudied(state, lessonId));
    audioEngine.playCorrect(state.sfxEnabled);
  },
  onToggleMastered: (phraseId) => {
    persist(toggleMasteredPhrase(state, phraseId));
  },
  onSaveNote: (phraseId, note) => {
    persist(setArchiveNote(state, phraseId, note));
  },
  onClose: () => {
    world.setPaused(false);
    updateInputAvailability();
    renderHud();
  },
});

const clubModals = new ClubModals(mapModalEl, wardrobeModalEl, {
  getState: () => state,
  getCurrentRoomId: () => currentRoomId,
  onTravelRoom: (roomId) => {
    const room = ROOM_BY_ID[roomId];
    if (!room) return;
    if (getTotalStars(state) < (room.requiredStars || 0)) {
      audioEngine.playBlocked(state.sfxEnabled);
      showToast(`🔒 ${room.name} unlocks at ★ ${room.requiredStars}!`);
      return;
    }
    clubModals.close(false);
    travelToRoom(roomId);
  },
  onSelectAvatar: (avatarId) => {
    persist({ ...state, avatarId });
    world.setAvatar(avatarId);
    audioEngine.playCorrect(state.sfxEnabled);
  },
  onEquipItem: (itemId) => {
    const item = WARDROBE_BY_ID[itemId];
    if (!item) return;
    if (!isWardrobeItemUnlocked(itemId, state)) {
      audioEngine.playBlocked(state.sfxEnabled);
      showToast(`🔒 ${item.name} unlocks at ★ ${item.requiredStars}!`);
      return;
    }
    persist(equipWardrobeItem(state, itemId));
    world.setEquipped(state.equipped);
    audioEngine.playCorrect(state.sfxEnabled);
  },
  onClose: () => {
    updateInputAvailability();
  },
});

// Club Penguin Room-by-Room Stage Bootstrap (zero WebGL, ice-cold!)
world = new ClubWorld(worldCanvasEl, {
  onRoomChanged: (room) => {
    currentRoomId = room.id;
    renderHud();
  },
  onRequestRoomChange: (targetRoomId, targetSpawn) => {
    travelToRoom(targetRoomId, targetSpawn);
  },
  onNpcInteract: (npc) => {
    if (npc.action === 'guide') {
      openGuideHana();
    } else if (npc.action === 'scenario' && npc.scenarioIslandId) {
      openInRoomConversation(npc.scenarioIslandId);
    }
  },
  onPropInteract: (prop) => {
    if (prop.libraryTab) {
      openLibraryModal(prop.libraryTab);
      return;
    }
    audioEngine.playCorrect(state.sfxEnabled);
    if (prop.bubble) {
      world.triggerPlayerEmote('cheer', prop.bubble, 2800);
    }
    if (prop.jpPhrase) {
      audioEngine.speakJapanese(prop.jpPhrase, { enabled: state.audioEnabled, rateMode: state.speechRate });
    }
  },
  onGateBlocked: (islandId, requiredStars) => {
    const isl = ISLAND_BY_ID[islandId];
    audioEngine.playBlocked(state.sfxEnabled);
    const need = Math.max(0, (requiredStars || isl?.requiredStars || 2) - getTotalStars(state));
    showToast(
      `🔒 ${isl?.name || 'This street'} unlocks at ★ ${requiredStars || isl?.requiredStars} (${need} more ${need === 1 ? 'Star' : 'Stars'})`
    );
  },
  onPlayerStep: () => audioEngine.playStep(state.sfxEnabled),
});

world.setEcoMode(state.ecoMode);
world.setAvatar(state.avatarId);
world.setEquipped(state.equipped);
world.syncProgress(state, getNextObjective(state));

function travelToRoom(targetRoomId, targetSpawn = null, afterArrive = null) {
  const room = ROOM_BY_ID[targetRoomId];
  if (!room) return;
  if (getTotalStars(state) < (room.requiredStars || 0)) {
    audioEngine.playBlocked(state.sfxEnabled);
    showToast(`🔒 ${room.name} unlocks at ★ ${room.requiredStars}!`);
    return;
  }
  closePopovers();
  closeGuideHana();
  audioEngine.playWarp(state.sfxEnabled);

  withFadeTransition(() => {
    world.enterRoom(targetRoomId, targetSpawn);
    renderHud();
    updateInputAvailability();
    afterArrive?.();
  });
}

function openInRoomConversation(islandId) {
  closePopovers();
  closeGuideHana();
  clubModals.close(false);
  audioEngine.playOpenDialogue(state.sfxEnabled);
  // Keep ClubWorld running smoothly in the background so characters & bubbles react live!
  hudEl.classList.add('hidden');
  clubDockEl.classList.add('hidden');
  world.setConversationFocus(true);
  islandScene.openIsland(islandId, 'main');
  updateInputAvailability();
}

function openLibraryModal(tab = null) {
  closePopovers();
  closeGuideHana();
  clubModals.close(false);
  if (islandScene.isOpen()) return;
  world.setPaused(true);
  const startTab = tab || ((state.archivedPhraseIds || []).length > 0 ? 'archive' : 'study');
  library.open(startTab, { fromPortal: false });
  updateInputAvailability();
}

function openGuideHana() {
  if (islandScene.isOpen() || library.isOpen()) return;
  closePopovers();
  guideOpen = true;
  updateInputAvailability();
  audioEngine.playOpenDialogue(state.sfxEnabled);

  const hana = HUB_NPCS[0];
  const tip = getGuideHanaMessage(getTotalStars(state));
  world.sayNpcBubble('plaza_guide', tip.jp.romaji, 5000);
  world.triggerNpcEmote('plaza_guide', 'wave', 2200);

  guideCardEl.innerHTML = `
    <div class="guide-card-row">
      <div class="guide-portrait-wrap">
        <img src="${hana.portrait}" alt="Hana" class="portrait-art" />
      </div>
      <div style="flex:1;min-width:0;">
        <div class="scene-speaker-chip" style="color:${hana.appearance.outfit}">Hana • Town Guide</div>
        ${formatJapaneseHtml(tip.jp, state.scriptMode)}
        <div class="en-translation">${escapeHtml(tip.jp.en)}</div>
      </div>
    </div>
    <div class="guide-actions">
      <button type="button" class="secondary-btn" id="btn-guide-close">Got it</button>
      <button type="button" class="primary-btn" id="btn-guide-go">${escapeHtml(tip.ctaLabel)}</button>
    </div>
  `;
  guideCardEl.classList.remove('hidden');

  audioEngine.speakJapanese(tip.jp, { enabled: state.audioEnabled, rateMode: state.speechRate });

  document.getElementById('btn-guide-close')?.addEventListener('click', () => closeGuideHana());
  document.getElementById('btn-guide-go')?.addEventListener('click', () => {
    closeGuideHana();
    const isl = ISLAND_BY_ID[tip.ctaIslandId];
    if (isl?.roomId) travelToRoom(isl.exteriorRoomId || isl.roomId);
  });
}

function closeGuideHana() {
  if (!guideOpen) return;
  guideOpen = false;
  audioEngine.stopSpeech();
  guideCardEl.classList.add('hidden');
  guideCardEl.innerHTML = '';
  updateInputAvailability();
}

function renderClubDockControls() {
  phrasePopoverEl.innerHTML = QUICK_PHRASES.map(
    (p) => `
      <button type="button" class="phrase-item-btn" data-quick-phrase="${p.id}">
        <span><strong>${escapeHtml(p.romaji)}</strong> <span style="opacity:0.7;">${escapeHtml(p.kana)}</span></span>
        <small>${escapeHtml(p.en)}</small>
      </button>
    `
  ).join('');

  phrasePopoverEl.querySelectorAll('[data-quick-phrase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const phrase = QUICK_PHRASES.find((p) => p.id === btn.dataset.quickPhrase);
      closePopovers();
      if (!phrase) return;
      world.triggerPlayerEmote('wave', `${phrase.romaji}\n${phrase.kana}`, 3200);
      audioEngine.speakJapanese(phrase, { enabled: state.audioEnabled, rateMode: state.speechRate });
    });
  });

  dockEmotesEl.innerHTML = EMOTES.map(
    (em) => `
      <button type="button" class="dock-emote-btn" data-emote-id="${em.id}" title="${escapeHtml(em.label)}">
        ${em.icon}
      </button>
    `
  ).join('');

  dockEmotesEl.querySelectorAll('[data-emote-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const em = EMOTES.find((e) => e.id === btn.dataset.emoteId);
      if (!em) return;
      audioEngine.playCorrect(state.sfxEnabled);
      world.triggerPlayerEmote(em.id, em.bubble, 2400);
    });
  });
}

function renderWelcome() {
  const earned = getTotalStars(state);
  btnStartAdventure.textContent =
    earned > 0 ? `Continue (★ ${earned} / ${TOTAL_COLLECTABLE_STARS})` : 'Play';
}

function renderHud() {
  const room = ROOM_BY_ID[currentRoomId] || ROOM_BY_ID.town_square;
  const stage = getTownGrowthStage(state);
  hudIslandIcon.textContent = room.icon;
  hudIslandName.textContent = room.name;
  hudStarCount.textContent = String(getTotalStars(state));
  hudTownLevel.textContent = `Lv. ${stage.level}`;
  hudStarCounter.title = `Town Lv. ${stage.level}: ${stage.name} — ${stage.summary}`;

  const archivedCount = (state.archivedPhraseIds || []).length;
  hudArchiveCount.textContent = String(archivedCount);
  hudArchiveCount.classList.toggle('hidden', archivedCount === 0);

  const objective = getNextObjective(state);
  nextObjectiveLabel.textContent = `Next: ${objective.label}`;

  menuScriptToggleEl.querySelectorAll('[data-script]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.script === state.scriptMode);
  });
  btnSpeechSpeed.textContent = state.speechRate === 'slow' ? '🐢 Voice: Slow' : '🔊 Voice: 1x';
  btnAudioMute.textContent = state.audioEnabled ? 'Audio: On' : 'Audio: Muted';
  btnEcoMode.textContent = state.ecoMode ? '🍃 Eco Mode: On (Coolest)' : '🍃 Eco Mode: Off';
  btnEcoMode.classList.toggle('eco-active', Boolean(state.ecoMode));
}

function startExperience() {
  persist({ ...state, started: true });
  welcomeOverlayEl.classList.add('hidden');
  hudEl.classList.remove('hidden');
  clubDockEl.classList.remove('hidden');
  world.setPreviewMode(false);
  world.syncProgress(state, getNextObjective(state));
  updateInputAvailability();
  renderHud();
}

btnStartAdventure.addEventListener('click', () => {
  audioEngine.playOpenDialogue(state.sfxEnabled);
  startExperience();
});

hudIslandBadge.addEventListener('click', () => {
  closePopovers();
  closeGuideHana();
  clubModals.openMap();
  updateInputAvailability();
});

btnDockMap.addEventListener('click', () => {
  closePopovers();
  closeGuideHana();
  clubModals.openMap();
  updateInputAvailability();
});

btnDockWardrobe.addEventListener('click', () => {
  closePopovers();
  closeGuideHana();
  clubModals.openWardrobe();
  updateInputAvailability();
});

btnDockPhrases.addEventListener('click', (e) => {
  e.stopPropagation();
  const isHidden = phrasePopoverEl.classList.contains('hidden');
  closePopovers();
  if (isHidden) {
    phrasePopoverEl.classList.remove('hidden');
    btnDockPhrases.setAttribute('aria-expanded', 'true');
  }
});

btnMenu.addEventListener('click', (e) => {
  e.stopPropagation();
  const isHidden = menuPopoverEl.classList.contains('hidden');
  closePopovers();
  if (isHidden) {
    menuPopoverEl.classList.remove('hidden');
    btnMenu.setAttribute('aria-expanded', 'true');
  }
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.popover-anchor')) closePopovers();
});

btnNextObjective.addEventListener('click', () => {
  closePopovers();
  closeGuideHana();
  const obj = getNextObjective(state);
  if (!obj?.targetRoomId) return;
  if (currentRoomId === obj.targetRoomId) {
    // Already inside the room! Start chat with the NPC directly
    if (obj.targetIslandId === 'library') {
      openLibraryModal();
    } else if (obj.targetIslandId) {
      openInRoomConversation(obj.targetIslandId);
    }
    return;
  }
  travelToRoom(obj.targetRoomId);
});

btnOpenArchive.addEventListener('click', () => openLibraryModal());

menuScriptToggleEl.querySelectorAll('[data-script]').forEach((btn) => {
  btn.addEventListener('click', () => {
    persist({ ...state, scriptMode: btn.dataset.script });
    renderHud();
    if (islandScene.isOpen()) islandScene.render();
    if (library.isOpen()) library.render();
  });
});

btnSpeechSpeed.addEventListener('click', () => {
  persist({ ...state, speechRate: state.speechRate === 'normal' ? 'slow' : 'normal' });
  renderHud();
});

btnAudioMute.addEventListener('click', () => {
  const nextAudio = !state.audioEnabled;
  persist({ ...state, audioEnabled: nextAudio, sfxEnabled: nextAudio });
  if (!nextAudio) audioEngine.stopSpeech();
  renderHud();
});

btnEcoMode.addEventListener('click', () => {
  const nextEco = !state.ecoMode;
  persist({ ...state, ecoMode: nextEco });
  world.setEcoMode(nextEco);
  renderHud();
  showToast(nextEco ? '🍃 Eco Mode On — ultra-lightweight 2D stage' : 'Eco Mode Off — full 60fps animations');
});

btnResetProgress.addEventListener('click', () => {
  state = resetState();
  closePopovers();
  world.setEcoMode(state.ecoMode);
  world.setAvatar(state.avatarId);
  world.setEquipped(state.equipped);
  world.syncProgress(state, getNextObjective(state));
  world.enterRoom('town_square');
  renderHud();
  showToast('Progress reset — ready for a fresh journey!');
});

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  closePopovers();
  if (clubModals.isOpen()) clubModals.close();
  else if (library.isOpen()) library.close();
  else if (guideOpen) closeGuideHana();
  else if (islandScene.isOpen()) islandScene.close();
});

renderClubDockControls();
renderWelcome();
renderHud();
