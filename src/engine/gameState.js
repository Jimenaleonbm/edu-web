import {
  ISLANDS,
  ISLAND_BY_ID,
  SCENARIO_ENTRIES,
  SCENARIO_ENTRY_BY_ID,
  TOTAL_COLLECTABLE_STARS,
  TOWN_GROWTH_STAGES,
} from '../data/worldConfig.js';
import { SCRIPT_MODES } from './japaneseFormatter.js';

export const STORAGE_KEY = 'kotosky_jp_state_v2';

export function createInitialState() {
  return {
    started: false,
    avatarId: 'sora',
    scriptMode: SCRIPT_MODES.ROMAJI_KANA,
    showEnglish: true,
    audioEnabled: true,
    speechRate: 'normal', // 'normal' | 'slow'
    sfxEnabled: true,
    ecoMode: false,
    scenarioResults: {}, // { [scenarioId]: { stars, bestMistakes, bestHints, completedAt } }
    announcedUnlockedIslands: ['plaza', 'library', 'cafe'],
    archivedPhraseIds: [],
    masteredPhraseIds: [],
    studiedLessonIds: [],
    archiveNotes: {},
  };
}

export function calculateStars(role, mistakes = 0, hintsUsed = 0) {
  if (role === 'side') return 1;
  if (role !== 'main') return 0;
  const penalty = Math.max(0, mistakes) + Math.max(0, hintsUsed);
  if (penalty === 0) return 3;
  if (penalty <= 2) return 2;
  return 1;
}

export function getTotalStars(state) {
  return Object.entries(state.scenarioResults || {}).reduce((sum, [id, res]) => {
    const entry = SCENARIO_ENTRY_BY_ID[id];
    const cap = entry ? entry.maxStars : 3;
    return sum + Math.min(cap, Math.max(0, res?.stars || 0));
  }, 0);
}

export function getTownGrowthStage(state) {
  const stars = getTotalStars(state);
  let active = TOWN_GROWTH_STAGES[0];
  for (const stage of TOWN_GROWTH_STAGES) {
    if (stars >= stage.minStars) active = stage;
  }
  return active;
}

export function getIslandStars(islandId, state) {
  let earned = 0;
  let total = 0;
  for (const entry of SCENARIO_ENTRIES) {
    if (entry.islandId === islandId) {
      total += entry.maxStars;
      earned += Math.min(entry.maxStars, state.scenarioResults?.[entry.id]?.stars || 0);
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
 * Computes the single clearest "Next Step" objective for the player and 3D wayfinding arrow.
 */
export function getNextObjective(state) {
  const totalStars = getTotalStars(state);
  const cafeMainStars = state.scenarioResults?.cafe_main?.stars || 0;
  const marketMainStars = state.scenarioResults?.market_main?.stars || 0;
  const stationMainStars = state.scenarioResults?.station_main?.stars || 0;

  if (cafeMainStars === 0) {
    return {
      label: 'Enter Matcha Café',
      detail: 'Cross the canal footbridge to order your first drink',
      targetIslandId: 'cafe',
      targetPos: ISLAND_BY_ID.cafe.portalPos,
    };
  }

  if (totalStars < ISLAND_BY_ID.market.requiredStars) {
    return {
      label: 'Earn 1 more ★ at Matcha Café',
      detail: 'Try the Bonus Pastry Drill to build Shotengai Market',
      targetIslandId: 'cafe',
      targetPos: ISLAND_BY_ID.cafe.portalPos,
    };
  }

  if (marketMainStars === 0) {
    return {
      label: 'Enter Shotengai Market',
      detail: 'Your town grew — Market Street is open!',
      targetIslandId: 'market',
      targetPos: ISLAND_BY_ID.market.portalPos,
    };
  }

  if (totalStars < ISLAND_BY_ID.station.requiredStars) {
    return {
      label: `Reach ★ ${ISLAND_BY_ID.station.requiredStars} for Enoden Station`,
      detail: 'Practice a Bonus Drill at Café or Market',
      targetIslandId: 'market',
      targetPos: ISLAND_BY_ID.market.portalPos,
    };
  }

  if (stationMainStars === 0) {
    return {
      label: 'Enter Enoden Station',
      detail: 'South Rail Avenue & the green tram are open!',
      targetIslandId: 'station',
      targetPos: ISLAND_BY_ID.station.portalPos,
    };
  }

  if (totalStars < TOTAL_COLLECTABLE_STARS) {
    const incomplete = ['cafe', 'market', 'station'].find((id) => {
      const s = getIslandStars(id, state);
      return s.earned < s.total;
    });
    if (incomplete) {
      const isl = ISLAND_BY_ID[incomplete];
      return {
        label: `Collect remaining ★ at ${isl.name}`,
        detail: `${totalStars} / ${TOTAL_COLLECTABLE_STARS} Stars collected`,
        targetIslandId: incomplete,
        targetPos: isl.portalPos,
      };
    }
  }

  return {
    label: 'Review in Hillside Library',
    detail: `All ${TOTAL_COLLECTABLE_STARS} ★ earned — test yourself with Flashcards!`,
    targetIslandId: 'library',
    targetPos: ISLAND_BY_ID.library.portalPos,
  };
}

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

export function recordScenarioCompletion(state, { scenarioId, mistakes = 0, hintsUsed = 0, phraseIds = [] }) {
  const entry = SCENARIO_ENTRY_BY_ID[scenarioId];
  if (!entry) {
    return { state, starsEarned: 0, bestStars: 0, isNewBest: false, newlyUnlockedIslands: [] };
  }

  const prevStars = getTotalStars(state);
  const starsEarned = calculateStars(entry.role, mistakes, hintsUsed);
  const prevResult = state.scenarioResults?.[scenarioId];
  const bestStars = Math.max(prevResult?.stars || 0, starsEarned);
  const isNewBest = bestStars > (prevResult?.stars || 0);

  const nextResults = {
    ...state.scenarioResults,
    [scenarioId]: {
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
    // Ignore storage quota errors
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
