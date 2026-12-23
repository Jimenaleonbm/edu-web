import {
  ISLANDS,
  ISLAND_BY_ID,
  SCENARIO_ENTRIES,
  SCENARIO_ENTRY_BY_ID,
  TOTAL_COLLECTABLE_STARS,
  TOWN_GROWTH_STAGES,
  WARDROBE_BY_ID,
  WARDROBE_ITEMS,
} from '../data/worldConfig.js';
import { SCRIPT_MODES } from './japaneseFormatter.js';

export const STORAGE_KEY = 'kotosky_jp_state_v2';

export function createInitialState() {
  return {
    started: false,
    avatarId: 'sora',
    equipped: {
      hat: 'sakura_pin',
      eyewear: 'none',
      neck: 'none',
      outfit: 'default',
    },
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

export function isWardrobeItemUnlocked(itemId, state) {
  const item = WARDROBE_BY_ID[itemId];
  if (!item) return false;
  return getTotalStars(state) >= item.requiredStars;
}

export function getNewlyUnlockedWardrobeItems(prevStars, nextStars) {
  return WARDROBE_ITEMS.filter(
    (item) => item.requiredStars > 0 && prevStars < item.requiredStars && nextStars >= item.requiredStars
  );
}

export function equipWardrobeItem(state, itemId) {
  const item = WARDROBE_BY_ID[itemId];
  if (!item || !isWardrobeItemUnlocked(itemId, state)) return state;
  return {
    ...state,
    equipped: {
      ...(state.equipped || createInitialState().equipped),
      [item.slot]: item.value,
    },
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
      label: 'Visit Matcha Café',
      detail: 'Walk to Canal Walk and enter Matcha Café to meet Barista Aoi',
      targetIslandId: 'cafe',
      targetRoomId: 'cafe_interior',
    };
  }

  if (totalStars < ISLAND_BY_ID.market.requiredStars) {
    return {
      label: 'Earn 1 more ★ at Matcha Café',
      detail: 'Try the Quick Café Drill to open Shotengai Street',
      targetIslandId: 'cafe',
      targetRoomId: 'cafe_interior',
    };
  }

  if (marketMainStars === 0) {
    return {
      label: 'Visit Shotengai Market',
      detail: 'Shotengai Street is open! Meet Shopkeeper Taro',
      targetIslandId: 'market',
      targetRoomId: 'market_interior',
    };
  }

  if (totalStars < ISLAND_BY_ID.station.requiredStars) {
    return {
      label: `Reach ★ ${ISLAND_BY_ID.station.requiredStars} for Enoden Station`,
      detail: 'Practice a Quick Drill at Café or Shotengai',
      targetIslandId: 'market',
      targetRoomId: 'market_interior',
    };
  }

  if (stationMainStars === 0) {
    return {
      label: 'Visit Enoden Station',
      detail: 'Kamakura Beach & Enoden Station are open!',
      targetIslandId: 'station',
      targetRoomId: 'station_interior',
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
        targetRoomId: isl.roomId,
      };
    }
  }

  return {
    label: 'Review in Hillside Library',
    detail: `All ${TOTAL_COLLECTABLE_STARS} ★ earned — test yourself with Flashcards!`,
    targetIslandId: 'library',
    targetRoomId: 'library_interior',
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
    return {
      state,
      starsEarned: 0,
      bestStars: 0,
      isNewBest: false,
      newlyUnlockedIslands: [],
      newlyUnlockedWardrobe: [],
    };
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
  const newlyUnlockedWardrobe = getNewlyUnlockedWardrobeItems(prevStars, nextTotalStars);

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
    newlyUnlockedWardrobe,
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
      equipped: {
        ...base.equipped,
        ...(parsed.equipped && typeof parsed.equipped === 'object' ? parsed.equipped : {}),
      },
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
