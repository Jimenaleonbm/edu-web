import './styles/main.css';
import {
  AVATAR_PRESETS,
  ISLANDS,
  ISLAND_BY_ID,
  NPC_BY_ID,
  TOTAL_COLLECTABLE_STARS,
} from './data/worldConfig.js';
import {
  archivePhrases,
  getIslandStars,
  getTotalStars,
  isIslandUnlocked,
  loadState,
  markLessonStudied,
  recordScenarioCompletion,
  resetState,
  saveState,
  setArchiveNote,
  toggleMasteredPhrase,
} from './engine/gameState.js';
import { audioEngine } from './engine/audioEngine.js';
import { SkyWorld } from './world/SkyWorld.js';
import { DialogueController } from './ui/DialogueController.js';
import { LibraryController } from './ui/LibraryController.js';

let state = loadState();
let currentIslandId = 'plaza';
let nearbyNpcId = null;

// DOM references
const worldCanvasEl = document.getElementById('world-canvas');
const hudEl = document.getElementById('hud');
const warpBarEl = document.getElementById('warp-bar');
const interactPromptEl = document.getElementById('interact-prompt');
const interactLabelEl = document.getElementById('interact-label');
const btnInteractNow = document.getElementById('btn-interact-now');
const toastContainerEl = document.getElementById('toast-container');

const welcomeOverlayEl = document.getElementById('welcome-overlay');
const avatarPickerEl = document.getElementById('avatar-picker');
const welcomeScriptPickerEl = document.getElementById('welcome-script-picker');
const btnStartAdventure = document.getElementById('btn-start-adventure');

const dialogueSheetEl = document.getElementById('dialogue-sheet');
const libraryModalEl = document.getElementById('library-modal');
const libraryContentEl = document.getElementById('library-content');

const settingsModalEl = document.getElementById('settings-modal');
const settingsAvatarPickerEl = document.getElementById('settings-avatar-picker');
const btnSettings = document.getElementById('btn-settings');
const btnCloseSettings = document.getElementById('btn-close-settings');
const btnResetProgress = document.getElementById('btn-reset-progress');

const hudIslandIcon = document.getElementById('hud-island-icon');
const hudIslandName = document.getElementById('hud-island-name');
const hudIslandSub = document.getElementById('hud-island-sub');
const hudStarCount = document.getElementById('hud-star-count');
const hudArchiveCount = document.getElementById('hud-archive-count');
const btnOpenArchive = document.getElementById('btn-open-archive');
const hudScriptToggleEl = document.getElementById('hud-script-toggle');
const btnSpeechSpeed = document.getElementById('btn-speech-speed');
const speechSpeedLabel = document.getElementById('speech-speed-label');
const btnAudioMute = document.getElementById('btn-audio-mute');
const audioMuteLabel = document.getElementById('audio-mute-label');

function persist(nextState) {
  state = nextState;
  saveState(state);
}

function showToast(message, variant = 'default') {
  const el = document.createElement('div');
  el.className = `toast ${variant}`;
  el.textContent = message;
  toastContainerEl.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3400);
}

// =========================================================================
// CONTROLLERS
// =========================================================================
let world;

const dialogue = new DialogueController(dialogueSheetEl, {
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
  onComplete: ({ npcId, mistakes, hintsUsed, phraseIds }) => {
    const res = recordScenarioCompletion(state, { npcId, mistakes, hintsUsed, phraseIds });
    persist(res.state);
    const unlockedIds = res.newlyUnlockedIslands.map((i) => i.id);
    world.syncProgress(state, unlockedIds);
    renderHud();
    renderWarpBar();

    if (res.newlyUnlockedIslands.length > 0) {
      audioEngine.playStarUnlock(state.sfxEnabled);
      res.newlyUnlockedIslands.forEach((isl) => {
        showToast(`★ Star Gate Unlocked! ${isl.name} bridge is now open!`, 'celebration');
      });
    }
    return res;
  },
  onClose: () => {
    world.setInputEnabled(true);
    updateInteractPrompt();
  },
  onWarpToIsland: (islandId) => {
    if (world.warpToIsland(islandId)) {
      audioEngine.playWarp(state.sfxEnabled);
      renderWarpBar();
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
    if (state.started && !dialogue.isOpen()) {
      world.setInputEnabled(true);
    }
    renderHud();
  },
});

// =========================================================================
// 3D WORLD BOOTSTRAP
// =========================================================================
world = new SkyWorld(worldCanvasEl, {
  onIslandChange: (islandId) => {
    currentIslandId = islandId;
    renderHud();
    renderWarpBar();
  },
  onNearbyNpcChange: (npcId) => {
    nearbyNpcId = npcId;
    updateInteractPrompt();
  },
  onNpcInteract: (npcId) => {
    openNpcInteraction(npcId);
  },
  onGateBlocked: (islandId) => {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return;
    audioEngine.playBlocked(state.sfxEnabled);
    const need = Math.max(0, island.requiredStars - getTotalStars(state));
    showToast(
      `🔒 ${island.name} needs ★ ${island.requiredStars} (${need} more ${need === 1 ? 'Star' : 'Stars'})!`
    );
  },
  onPlayerStep: () => {
    audioEngine.playStep(state.sfxEnabled);
  },
});

world.setAvatar(state.avatarId);
world.syncProgress(state);

function openNpcInteraction(npcId) {
  const npc = NPC_BY_ID[npcId];
  if (!npc) return;

  audioEngine.playOpenDialogue(state.sfxEnabled);
  world.setInputEnabled(false);
  interactPromptEl.classList.add('hidden');

  if (npc.role === 'study') {
    library.open('study');
  } else if (npc.role === 'archive') {
    library.open('archive');
  } else {
    dialogue.open(npcId);
  }
}

// =========================================================================
// RENDERERS (WELCOME, HUD, WARP BAR, SETTINGS)
// =========================================================================
function renderAvatarPicker(containerEl, onSelect) {
  containerEl.innerHTML = AVATAR_PRESETS.map(
    (preset) => `
      <button type="button" class="avatar-card ${state.avatarId === preset.id ? 'active' : ''}" data-avatar-id="${preset.id}">
        <div class="avatar-swatch" style="background:${preset.outfit};border-color:${preset.accent}">
          ${preset.jpName.charAt(0)}
        </div>
        <strong>${preset.name}</strong>
        <span>${preset.tagline}</span>
      </button>
    `
  ).join('');

  containerEl.querySelectorAll('[data-avatar-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onSelect(btn.dataset.avatarId);
    });
  });
}

function renderWelcome() {
  renderAvatarPicker(avatarPickerEl, (avatarId) => {
    persist({ ...state, avatarId });
    world.setAvatar(avatarId);
    renderWelcome();
  });

  welcomeScriptPickerEl.querySelectorAll('[data-script]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.script === state.scriptMode);
  });

  const earned = getTotalStars(state);
  btnStartAdventure.textContent =
    earned > 0 ? `Continue Journey (★ ${earned} / ${TOTAL_COLLECTABLE_STARS})` : 'Begin Adventure';
}

function renderHud() {
  const island = ISLAND_BY_ID[currentIslandId] || ISLAND_BY_ID.plaza;
  hudIslandIcon.textContent = island.icon;
  hudIslandName.textContent = island.name;
  hudIslandSub.textContent = island.jpName;

  hudStarCount.textContent = String(getTotalStars(state));
  hudArchiveCount.textContent = String((state.archivedPhraseIds || []).length);

  hudScriptToggleEl.querySelectorAll('[data-script]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.script === state.scriptMode);
  });

  speechSpeedLabel.textContent = state.speechRate === 'slow' ? '🐢 Slow' : '🔊 1x';
  audioMuteLabel.textContent = state.audioEnabled ? 'Audio On' : 'Muted';
}

function renderWarpBar() {
  warpBarEl.innerHTML = ISLANDS.map((island) => {
    const unlocked = isIslandUnlocked(island.id, state);
    const active = currentIslandId === island.id;
    const stars = getIslandStars(island.id, state);

    let trailing = '';
    if (!unlocked) {
      trailing = `<span class="warp-lock-tag">🔒 ★${island.requiredStars}</span>`;
    } else if (island.type === 'library') {
      trailing = `<span style="font-size:0.72rem;opacity:0.75;">Open</span>`;
    } else {
      trailing = `<span class="warp-star-tag">★ ${stars.earned}/${stars.total}</span>`;
    }

    return `
      <button type="button" class="warp-pill ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-warp-id="${island.id}" id="warp-${island.id}">
        <span>${island.icon}</span>
        <span>${island.name}</span>
        ${trailing}
      </button>
    `;
  }).join('');

  warpBarEl.querySelectorAll('[data-warp-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (dialogue.isOpen() || library.isOpen()) return;
      const targetId = btn.dataset.warpId;
      if (world.warpToIsland(targetId)) {
        audioEngine.playWarp(state.sfxEnabled);
        renderWarpBar();
      }
    });
  });
}

function updateInteractPrompt() {
  if (!state.started || !nearbyNpcId || dialogue.isOpen() || library.isOpen()) {
    interactPromptEl.classList.add('hidden');
    return;
  }
  const npc = NPC_BY_ID[nearbyNpcId];
  if (!npc) return;

  const verb =
    npc.role === 'study'
      ? `Study with ${npc.name}`
      : npc.role === 'archive'
        ? `Open Archive with ${npc.name}`
        : `Talk to ${npc.name}`;
  interactLabelEl.textContent = verb;
  interactPromptEl.classList.remove('hidden');
}

function startExperience() {
  persist({ ...state, started: true });
  welcomeOverlayEl.classList.add('hidden');
  hudEl.classList.remove('hidden');
  warpBarEl.classList.remove('hidden');
  world.setPreviewMode(false);
  world.setInputEnabled(true);
  renderHud();
  renderWarpBar();
  updateInteractPrompt();
  showToast('Welcome to KotoSky! Talk to Hana or visit the Sky Library (North) & Café (West).');
}

// =========================================================================
// UI EVENT WIRING
// =========================================================================
welcomeScriptPickerEl.querySelectorAll('[data-script]').forEach((btn) => {
  btn.addEventListener('click', () => {
    persist({ ...state, scriptMode: btn.dataset.script });
    renderWelcome();
  });
});

btnStartAdventure.addEventListener('click', () => {
  audioEngine.playOpenDialogue(state.sfxEnabled);
  startExperience();
});

btnInteractNow.addEventListener('click', () => {
  if (nearbyNpcId) openNpcInteraction(nearbyNpcId);
});

hudScriptToggleEl.querySelectorAll('[data-script]').forEach((btn) => {
  btn.addEventListener('click', () => {
    persist({ ...state, scriptMode: btn.dataset.script });
    renderHud();
    if (dialogue.isOpen()) dialogue.render();
    if (library.isOpen()) library.render();
  });
});

btnSpeechSpeed.addEventListener('click', () => {
  const nextRate = state.speechRate === 'normal' ? 'slow' : 'normal';
  persist({ ...state, speechRate: nextRate });
  renderHud();
  showToast(nextRate === 'slow' ? '🐢 Japanese voice set to Slow (0.68x)' : '🔊 Japanese voice set to Normal (1x)');
});

btnAudioMute.addEventListener('click', () => {
  const nextAudio = !state.audioEnabled;
  persist({ ...state, audioEnabled: nextAudio, sfxEnabled: nextAudio });
  if (!nextAudio) audioEngine.stopSpeech();
  renderHud();
});

btnOpenArchive.addEventListener('click', () => {
  if (dialogue.isOpen()) return;
  world.setInputEnabled(false);
  library.open((state.archivedPhraseIds || []).length > 0 ? 'archive' : 'study');
});

btnSettings.addEventListener('click', () => {
  if (dialogue.isOpen() || library.isOpen()) return;
  world.setInputEnabled(false);
  renderAvatarPicker(settingsAvatarPickerEl, (avatarId) => {
    persist({ ...state, avatarId });
    world.setAvatar(avatarId);
    renderAvatarPicker(settingsAvatarPickerEl, () => {});
    settingsModalEl.classList.add('hidden');
    world.setInputEnabled(true);
    showToast('Avatar updated!');
  });
  settingsModalEl.classList.remove('hidden');
});

btnCloseSettings.addEventListener('click', () => {
  settingsModalEl.classList.add('hidden');
  if (state.started) world.setInputEnabled(true);
});

btnResetProgress.addEventListener('click', () => {
  state = resetState();
  world.setAvatar(state.avatarId);
  world.syncProgress(state);
  world.warpToIsland('plaza');
  settingsModalEl.classList.add('hidden');
  renderHud();
  renderWarpBar();
  world.setInputEnabled(true);
  showToast('All progress reset — fresh journey started!');
});

// Close modals on Escape key
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (library.isOpen()) {
    library.close();
  } else if (dialogue.isOpen()) {
    dialogue.close();
  } else if (!settingsModalEl.classList.contains('hidden')) {
    settingsModalEl.classList.add('hidden');
    if (state.started) world.setInputEnabled(true);
  }
});

// Initial welcome render
renderWelcome();
renderHud();
renderWarpBar();
