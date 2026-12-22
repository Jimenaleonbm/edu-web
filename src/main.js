import './styles/main.css';
import {
  AVATAR_PRESETS,
  HUB_NPCS,
  ISLANDS,
  ISLAND_BY_ID,
  TOTAL_COLLECTABLE_STARS,
} from './data/worldConfig.js';
import { getGuideHanaMessage } from './data/japaneseContent.js';
import {
  archivePhrases,
  getIslandStars,
  getNextObjective,
  getTotalStars,
  getTownGrowthStage,
  isIslandUnlocked,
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
import { TownWorld } from './world/TownWorld.js';
import { SceneController } from './ui/SceneController.js';
import { LibraryController } from './ui/LibraryController.js';

let state = loadState();
let currentIslandId = 'plaza';
let nearbyNpcId = null;
let guideOpen = false;
let pendingCelebrateIslands = [];
let pendingTownGrowthStage = null;
let transitioning = false;

const worldCanvasEl = document.getElementById('world-canvas');
const hudEl = document.getElementById('hud');
const sceneFadeEl = document.getElementById('scene-fade');
const interactPromptEl = document.getElementById('interact-prompt');
const interactLabelEl = document.getElementById('interact-label');
const btnInteractNow = document.getElementById('btn-interact-now');
const guideCardEl = document.getElementById('guide-card');
const toastContainerEl = document.getElementById('toast-container');

const welcomeOverlayEl = document.getElementById('welcome-overlay');
const btnStartAdventure = document.getElementById('btn-start-adventure');

const islandSceneEl = document.getElementById('island-scene');
const libraryModalEl = document.getElementById('library-modal');
const libraryContentEl = document.getElementById('library-content');

const hudIslandBadge = document.getElementById('hud-island-badge');
const hudIslandIcon = document.getElementById('hud-island-icon');
const hudIslandName = document.getElementById('hud-island-name');
const fastTravelPopoverEl = document.getElementById('fast-travel-popover');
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
const menuAvatarPickerEl = document.getElementById('menu-avatar-picker');
const btnResetProgress = document.getElementById('btn-reset-progress');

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
  fastTravelPopoverEl.classList.add('hidden');
  menuPopoverEl.classList.add('hidden');
  hudIslandBadge.setAttribute('aria-expanded', 'false');
  btnMenu.setAttribute('aria-expanded', 'false');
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
  }, 220);
}

let world;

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
  onComplete: ({ scenarioId, mistakes, hintsUsed, phraseIds }) => {
    const prevStage = getTownGrowthStage(state);
    const res = recordScenarioCompletion(state, { scenarioId, mistakes, hintsUsed, phraseIds });
    persist(res.state);
    if (res.newlyUnlockedIslands.length > 0) {
      pendingCelebrateIslands.push(...res.newlyUnlockedIslands.map((i) => i.id));
    }
    const nextStage = getTownGrowthStage(res.state);
    if (nextStage.level > prevStage.level) {
      pendingTownGrowthStage = nextStage;
    }
    renderHud();
    return res;
  },
  onExit: (islandId) => {
    withFadeTransition(() => {
      hudEl.classList.remove('hidden');
      if (islandId) world.returnFromIsland(islandId);
      const celebrate = [...pendingCelebrateIslands];
      pendingCelebrateIslands = [];
      const grownStage = pendingTownGrowthStage;
      pendingTownGrowthStage = null;
      const objective = getNextObjective(state);
      world.syncProgress(state, objective, celebrate);
      // Resume 2D isometric town canvas only now that we're back on the map
      world.setPaused(false);
      world.setInputEnabled(true);
      renderHud();
      updateInteractPrompt();

      if (grownStage || celebrate.length > 0) {
        audioEngine.playStarUnlock(state.sfxEnabled);
      }
      if (grownStage) {
        showToast(
          `🏡 Town Lv. ${grownStage.level}: ${grownStage.name}! ${grownStage.summary}`,
          'celebration'
        );
      } else if (celebrate.length > 0) {
        celebrate.forEach((id) => {
          const isl = ISLAND_BY_ID[id];
          if (isl) showToast(`★ ${isl.name} is now open in your town!`, 'celebration');
        });
      }
    });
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
  onClose: ({ fromPortal } = {}) => {
    if (fromPortal) {
      withFadeTransition(() => {
        hudEl.classList.remove('hidden');
        world.returnFromIsland('library');
        world.setPaused(false);
        world.setInputEnabled(true);
        renderHud();
        updateInteractPrompt();
      });
    } else {
      world.setPaused(false);
      if (state.started && !islandScene.isOpen() && !guideOpen) {
        world.setInputEnabled(true);
      }
      renderHud();
    }
  },
});

// Painterly 3x Scrolling Coastal Japanese Town Bootstrap (zero WebGL, ice-cold laptop!)
world = new TownWorld(worldCanvasEl, {
  onIslandChange: (islandId) => {
    currentIslandId = islandId;
    renderHud();
  },
  onNearbyNpcChange: (npcId) => {
    nearbyNpcId = npcId;
    updateInteractPrompt();
  },
  onNpcInteract: () => openGuideHana(),
  onEnterIslandScene: (islandId) => enterIslandScene(islandId),
  onGateBlocked: (islandId) => {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return;
    audioEngine.playBlocked(state.sfxEnabled);
    const need = Math.max(0, island.requiredStars - getTotalStars(state));
    showToast(
      `🔒 ${island.name} builds at ★ ${island.requiredStars} (${need} more ${need === 1 ? 'Star' : 'Stars'})`
    );
  },
  onPlayerStep: () => audioEngine.playStep(state.sfxEnabled),
});

world.setEcoMode(state.ecoMode);
world.setAvatar(state.avatarId);
world.syncProgress(state, getNextObjective(state));

function enterIslandScene(islandId) {
  const island = ISLAND_BY_ID[islandId];
  if (!island || !isIslandUnlocked(islandId, state)) return;
  closePopovers();
  closeGuideHana();
  world.setInputEnabled(false);
  interactPromptEl.classList.add('hidden');
  audioEngine.playWarp(state.sfxEnabled);

  withFadeTransition(() => {
    hudEl.classList.add('hidden');
    // Pause 2D town canvas loop completely while inside illustrated scenes or Library
    world.setPaused(true);
    if (island.type === 'library') {
      const startTab = (state.archivedPhraseIds || []).length > 0 ? 'archive' : 'study';
      library.open(startTab, { fromPortal: true });
    } else {
      islandScene.openIsland(islandId, 'main');
    }
  });
}

function openGuideHana() {
  if (islandScene.isOpen() || library.isOpen()) return;
  closePopovers();
  guideOpen = true;
  world.setInputEnabled(false);
  world.setTalkFocus(true);
  interactPromptEl.classList.add('hidden');
  audioEngine.playOpenDialogue(state.sfxEnabled);

  const hana = HUB_NPCS[0];
  const tip = getGuideHanaMessage(getTotalStars(state));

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
    world.walkToIslandPortal(tip.ctaIslandId);
  });
}

function closeGuideHana() {
  if (!guideOpen) return;
  guideOpen = false;
  audioEngine.stopSpeech();
  guideCardEl.classList.add('hidden');
  guideCardEl.innerHTML = '';
  world.setTalkFocus(false);
  if (state.started && !islandScene.isOpen() && !library.isOpen()) {
    world.setInputEnabled(true);
    updateInteractPrompt();
  }
}

function renderWelcome() {
  const earned = getTotalStars(state);
  btnStartAdventure.textContent =
    earned > 0 ? `Continue (★ ${earned} / ${TOTAL_COLLECTABLE_STARS})` : 'Play';
}

function renderHud() {
  const island = ISLAND_BY_ID[currentIslandId] || ISLAND_BY_ID.plaza;
  const stage = getTownGrowthStage(state);
  hudIslandIcon.textContent = island.icon;
  hudIslandName.textContent = island.name;
  hudStarCount.textContent = String(getTotalStars(state));
  if (hudTownLevel) {
    hudTownLevel.textContent = `Lv. ${stage.level}`;
  }
  if (hudStarCounter) {
    hudStarCounter.title = `Town Lv. ${stage.level}: ${stage.name} — ${stage.summary}`;
  }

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

  renderFastTravelPopover();
  renderMenuAvatarPicker();
}

function renderFastTravelPopover() {
  fastTravelPopoverEl.innerHTML = ISLANDS.map((isl) => {
    const unlocked = isIslandUnlocked(isl.id, state);
    let badge = '';
    if (!unlocked) {
      badge = `<span class="fast-travel-lock">🔒 ★${isl.requiredStars}</span>`;
    } else if (isl.type === 'scenario') {
      const st = getIslandStars(isl.id, state);
      badge = `<span class="fast-travel-tag">★ ${st.earned}/${st.total}</span>`;
    } else if (isl.type === 'library') {
      badge = `<span style="font-size:0.74rem;color:var(--accent-sky);">Always Open</span>`;
    } else {
      badge = `<span style="font-size:0.74rem;color:var(--ink-muted);">Hub</span>`;
    }
    return `
      <button type="button" class="fast-travel-item ${unlocked ? '' : 'locked'}" data-travel-id="${isl.id}" id="travel-${isl.id}">
        <span>${isl.icon} ${escapeHtml(isl.name)}</span>
        ${badge}
      </button>
    `;
  }).join('');

  fastTravelPopoverEl.querySelectorAll('[data-travel-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.travelId;
      closePopovers();
      if (!isIslandUnlocked(targetId, state)) {
        const isl = ISLAND_BY_ID[targetId];
        audioEngine.playBlocked(state.sfxEnabled);
        showToast(`🔒 ${isl.name} unlocks at ★ ${isl.requiredStars}!`);
        return;
      }
      if (targetId === 'plaza') {
        world.warpToIsland('plaza');
        audioEngine.playWarp(state.sfxEnabled);
      } else {
        enterIslandScene(targetId);
      }
    });
  });
}

function renderMenuAvatarPicker() {
  menuAvatarPickerEl.innerHTML = AVATAR_PRESETS.map(
    (preset) => `
      <button type="button" class="avatar-card ${state.avatarId === preset.id ? 'active' : ''}" data-avatar-id="${preset.id}">
        <img src="${preset.portrait}" alt="${escapeHtml(preset.name)}" class="avatar-thumb" />
        <strong>${preset.name}</strong>
      </button>
    `
  ).join('');

  menuAvatarPickerEl.querySelectorAll('[data-avatar-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const avatarId = btn.dataset.avatarId;
      persist({ ...state, avatarId });
      world.setAvatar(avatarId);
      renderMenuAvatarPicker();
      showToast(`Switched traveler to ${AVATAR_PRESETS.find((a) => a.id === avatarId)?.name}!`);
    });
  });
}

function updateInteractPrompt() {
  if (!state.started || !nearbyNpcId || guideOpen || islandScene.isOpen() || library.isOpen()) {
    interactPromptEl.classList.add('hidden');
    return;
  }
  interactLabelEl.textContent = 'Ask Hana for Directions';
  interactPromptEl.classList.remove('hidden');
}

function startExperience() {
  persist({ ...state, started: true });
  welcomeOverlayEl.classList.add('hidden');
  hudEl.classList.remove('hidden');
  world.setPreviewMode(false);
  world.setInputEnabled(true);
  world.syncProgress(state, getNextObjective(state));
  renderHud();
  updateInteractPrompt();
}

btnStartAdventure.addEventListener('click', () => {
  audioEngine.playOpenDialogue(state.sfxEnabled);
  startExperience();
});

btnInteractNow.addEventListener('click', () => {
  if (nearbyNpcId) openGuideHana();
});

hudIslandBadge.addEventListener('click', (e) => {
  e.stopPropagation();
  const isHidden = fastTravelPopoverEl.classList.contains('hidden');
  closePopovers();
  if (isHidden) {
    fastTravelPopoverEl.classList.remove('hidden');
    hudIslandBadge.setAttribute('aria-expanded', 'true');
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
  if (obj?.targetIslandId) world.walkToIslandPortal(obj.targetIslandId);
});

btnOpenArchive.addEventListener('click', () => {
  closePopovers();
  closeGuideHana();
  if (islandScene.isOpen()) return;
  world.setInputEnabled(false);
  world.setPaused(true);
  library.open((state.archivedPhraseIds || []).length > 0 ? 'archive' : 'study', { fromPortal: false });
});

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
  showToast(nextEco ? '🍃 Eco Mode On — ultra-lightweight 2D canvas' : 'Eco Mode Off — full 60fps illustrated town');
});

btnResetProgress.addEventListener('click', () => {
  state = resetState();
  closePopovers();
  world.setEcoMode(state.ecoMode);
  world.setAvatar(state.avatarId);
  world.syncProgress(state, getNextObjective(state));
  world.warpToIsland('plaza');
  renderHud();
  showToast('Progress reset — ready for a fresh journey!');
});

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  closePopovers();
  if (library.isOpen()) library.close();
  else if (guideOpen) closeGuideHana();
  else if (islandScene.isOpen()) islandScene.close();
});

renderWelcome();
renderHud();
