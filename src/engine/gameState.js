import { ISLANDS, ISLAND_BY_ID, NPC_BY_ID } from '../data/worldConfig.js';
import { SCRIPT_MODES } from './japaneseFormatter.js';

export const STORAGE_KEY = 'kotosky_jp_state_v1';

export function createInitialState() {
  return {
    started: false,
    avatarId: 'sora',
    scriptMode: SCRIPT_MODES.ROMAJI_KANA,
    showEnglish: true,
    audioEnabled: true,
    speechRate: 'normal', // 'normal' | 'slow'
    sfxEnabled: true,
    scenarioResults: {}, // { [npcId]: { stars, bestMistakes, bestHints, completedAt } }
    announcedUnlockedIslands: ['plaza', 'library', 'cafe'],
    archivedPhraseIds: [],
    masteredPhraseIds: [],
    studiedLessonIds: [],
    archiveNotes: {}, // { [phraseId]: string }
  };
}

/**
 * Pure star scoring for Main Scenarios (1-3 stars) and Side Practice (1 star).
 */
export function calculateStars(npcRole, mistakes = 0, hintsUsed = 0) {
  if (npcRole === 'side') {
    return 1;
  }
  if (npcRole !== 'main') {
    return 0;
  }
  const penalty = Math.max(0, mistakes) + Math.max(0, hintsUsed);
  if (penalty === 0) return 3;
  if (penalty <= 2) return 2;
  return 1;
}

export function getTotalStars(state) {
  return Object.entries(state.scenarioResults || {}).reduce((sum, [npcId, res]) => {
    const npc = NPC_BY_ID[npcId];
    const cap = npc ? npc.maxStars : 3;
    return sum + Math.min(cap, Math.max(0, res?.stars || 0));
  }, 0);
}

export function getIslandStars(islandId, state) {
  let earned = 0;
  let total = 0;
  for (const npc of Object.values(NPC_BY_ID)) {
    if (npc.islandId === islandId && npc.maxStars > 0) {
      total += npc.maxStars;
      earned += Math.min(npc.maxStars, state.scenarioResults?.[npc.id]?.stars || 0);
    }
  }
  return { earned, total };
}

export function isIslandUnlocked(islandId, state) {
  const island = ISLAND_BY_ID[islandId];
  if (!island) return false;
  return getTotalStars(state) >= island.requiredStars;
}

export function getNewlyUnlockedIslands(prevStars, nextStars, alreadyAnnounced = []) {
  return ISLANDS.filter(
    (island) =>
      island.requiredStars > 0 &&
      prevStars < island.requiredStars &&
      nextStars >= island.requiredStars &&
      !alreadyAnnounced.includes(island.id)
  );
}

/**
 * Checks whether the player's ordered tile IDs match the expected Japanese sentence order.
 */
export function checkSentenceOrder(selectedTileIds, expectedTileIds) {
  if (!Array.isArray(selectedTileIds) || !Array.isArray(expectedTileIds)) {
    return { isCorrect: false, firstMismatchIndex: 0 };
  }
  if (selectedTileIds.length !== expectedTileIds.length) {
    let firstMismatchIndex = 0;
    while (
      firstMismatchIndex < selectedTileIds.length &&
      firstMismatchIndex < expectedTileIds.length &&
      selectedTileIds[firstMismatchIndex] === expectedTileIds[firstMismatchIndex]
    ) {
      firstMismatchIndex++;
    }
    return { isCorrect: false, firstMismatchIndex };
  }
  for (let i = 0; i < expectedTileIds.length; i++) {
    if (selectedTileIds[i] !== expectedTileIds[i]) {
      return { isCorrect: false, firstMismatchIndex: i };
    }
  }
  return { isCorrect: true, firstMismatchIndex: -1 };
}

/**
 * Records a completed scenario, merges best star rating, archives unlocked phrases,
 * and returns any newly unlocked Star Gate islands.
 */
export function recordScenarioCompletion(state, { npcId, mistakes = 0, hintsUsed = 0, phraseIds = [] }) {
  const npc = NPC_BY_ID[npcId];
  if (!npc) {
    return { state, starsEarned: 0, isNewBest: false, newlyUnlockedIslands: [] };
  }

  const prevStars = getTotalStars(state);
  const starsEarned = calculateStars(npc.role, mistakes, hintsUsed);
  const prevResult = state.scenarioResults?.[npcId];
  const bestStars = Math.max(prevResult?.stars || 0, starsEarned);
  const isNewBest = bestStars > (prevResult?.stars || 0);

  const nextResults = {
    ...state.scenarioResults,
    [npcId]: {
      stars: bestStars,
      bestMistakes: prevResult ? Math.min(prevResult.bestMistakes, mistakes) : mistakes,
      bestHints: prevResult ? Math.min(prevResult.bestHints, hintsUsed) : hintsUsed,
      completedAt: new Date().toISOString(),
    },
  };

  const mergedArchive = Array.from(new Set([...(state.archivedPhraseIds || []), ...phraseIds]));

  const tentativeState = {
    ...state,
    scenarioResults: nextResults,
    archivedPhraseIds: mergedArchive,
  };

  const nextTotalStars = getTotalStars(tentativeState);
  const newlyUnlockedIslands = getNewlyUnlockedIslands(
    prevStars,
    nextTotalStars,
    state.announcedUnlockedIslands || []
  );

  const nextState = {
    ...tentativeState,
    announcedUnlockedIslands: Array.from(
      new Set([
        ...(state.announcedUnlockedIslands || []),
        ...newlyUnlockedIslands.map((i) => i.id),
      ])
    ),
  };

  return {
    state: nextState,
    starsEarned,
    bestStars,
    isNewBest,
    newlyUnlockedIslands,
  };
}

export function archivePhrases(state, phraseIds = []) {
  if (!phraseIds.length) return state;
  const merged = Array.from(new Set([...(state.archivedPhraseIds || []), ...phraseIds]));
  if (merged.length === (state.archivedPhraseIds || []).length) return state;
  return { ...state, archivedPhraseIds: merged };
}

export function toggleMasteredPhrase(state, phraseId) {
  const list = state.masteredPhraseIds || [];
  const exists = list.includes(phraseId);
  return {
    ...state,
    masteredPhraseIds: exists ? list.filter((id) => id !== phraseId) : [...list, phraseId],
  };
}

export function setArchiveNote(state, phraseId, noteText) {
  const trimmed = String(noteText || '').slice(0, 240);
  const nextNotes = { ...(state.archiveNotes || {}) };
  if (trimmed.trim()) {
    nextNotes[phraseId] = trimmed;
  } else {
    delete nextNotes[phraseId];
  }
  return { ...state, archiveNotes: nextNotes };
}

export function markLessonStudied(state, lessonId) {
  const list = state.studiedLessonIds || [];
  if (list.includes(lessonId)) return state;
  return { ...state, studiedLessonIds: [...list, lessonId] };
}

export function saveState(state, storage = globalThis.localStorage) {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function loadState(storage = globalThis.localStorage) {
  const base = createInitialState();
  if (!storage) return base;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      ...base,
      ...parsed,
      scenarioResults: { ...(parsed.scenarioResults || {}) },
      announcedUnlockedIslands: Array.isArray(parsed.announcedUnlockedIslands)
        ? parsed.announcedUnlockedIslands
        : base.announcedUnlockedIslands,
      archivedPhraseIds: Array.isArray(parsed.archivedPhraseIds) ? parsed.archivedPhraseIds : [],
      masteredPhraseIds: Array.isArray(parsed.masteredPhraseIds) ? parsed.masteredPhraseIds : [],
      studiedLessonIds: Array.isArray(parsed.studiedLessonIds) ? parsed.studiedLessonIds : [],
      archiveNotes: parsed.archiveNotes && typeof parsed.archiveNotes === 'object' ? parsed.archiveNotes : {},
    };
  } catch {
    return base;
  }
}

export function resetState(storage = globalThis.localStorage) {
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return createInitialState();
}
