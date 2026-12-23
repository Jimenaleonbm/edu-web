import { describe, expect, it } from 'vitest';
import {
  AVATAR_PRESETS,
  HUB_NPCS,
  ISLANDS,
  PORTRAITS,
  ROOMS,
  SCENARIO_ENTRIES,
  TOTAL_COLLECTABLE_STARS,
  WARDROBE_ITEMS,
} from '../src/data/worldConfig.js';
import {
  PHRASE_BY_ID,
  SCENARIOS,
  STUDY_MODULES,
  getGuideHanaMessage,
} from '../src/data/japaneseContent.js';
import {
  archivePhrases,
  calculateStars,
  checkSentenceOrder,
  createInitialState,
  equipWardrobeItem,
  getIslandStars,
  getNextObjective,
  getTotalStars,
  getTownGrowthStage,
  isIslandUnlocked,
  isWardrobeItemUnlocked,
  loadState,
  markLessonStudied,
  recordScenarioCompletion,
  resetState,
  saveState,
  setArchiveNote,
  toggleMasteredPhrase,
} from '../src/engine/gameState.js';
import {
  SCRIPT_MODES,
  formatJapaneseHtml,
  formatTileHtml,
  getSpeechText,
} from '../src/engine/japaneseFormatter.js';
import {
  clampToRoomFloor,
  findHoveredHotspot,
  getDepthScale,
  isPointInRoomFloor,
  resolveRoomMovement,
} from '../src/world/roomBounds.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('World configuration, Ghibli portraits & Day-1 curriculum integrity', () => {
  it('defines 5 islands, 1 Plaza guide, 3 hand-painted travelers, 7 portraits, and 12 collectable stars', () => {
    expect(ISLANDS.map((i) => i.id)).toEqual(['plaza', 'library', 'cafe', 'market', 'station']);
    expect(HUB_NPCS).toHaveLength(1);
    expect(HUB_NPCS[0].portrait).toBeTruthy();
    expect(AVATAR_PRESETS).toHaveLength(3);
    expect(AVATAR_PRESETS.every((a) => Boolean(a.portrait))).toBe(true);
    expect(Object.keys(PORTRAITS)).toHaveLength(7);
    expect(TOTAL_COLLECTABLE_STARS).toBe(12);
  });

  it('validates Warm-Up cards, 4-turn Day-1 main scenarios, 3-prompt drills, and phrase links', () => {
    const entryIds = new Set(SCENARIO_ENTRIES.map((s) => s.id));
    for (const [scenarioId, scenario] of Object.entries(SCENARIOS)) {
      expect(entryIds.has(scenarioId)).toBe(true);
      const isMain = scenarioId.endsWith('_main');
      expect(scenario.turns.length).toBe(isMain ? 4 : 3);

      if (isMain) {
        expect(Array.isArray(scenario.warmup)).toBe(true);
        expect(scenario.warmup.length).toBeGreaterThanOrEqual(3);
        for (const w of scenario.warmup) {
          expect(PHRASE_BY_ID[w.phraseId]).toBeDefined();
          expect(w.words.length).toBeGreaterThanOrEqual(1);
        }
      }

      for (const turn of scenario.turns) {
        for (const pid of turn.phraseIds || []) {
          expect(PHRASE_BY_ID[pid], `Missing phrase ${pid} in ${scenarioId}`).toBeDefined();
        }
        if (turn.type === 'choice') {
          expect(turn.choices.filter((c) => c.correct).length).toBe(1);
        } else if (turn.type === 'builder') {
          const tileIds = new Set(turn.tiles.map((t) => t.id));
          for (const expectedId of turn.expectedOrder) {
            expect(tileIds.has(expectedId)).toBe(true);
          }
        }
      }
    }

    for (const mod of STUDY_MODULES) {
      for (const pid of mod.examples) {
        expect(PHRASE_BY_ID[pid]).toBeDefined();
      }
    }

    expect(getGuideHanaMessage(0).ctaIslandId).toBe('cafe');
    expect(getGuideHanaMessage(2).ctaIslandId).toBe('market');
    expect(getGuideHanaMessage(4).ctaIslandId).toBe('station');
    expect(getGuideHanaMessage(12).ctaIslandId).toBe('library');
  });
});

describe('12-Star Mario 64 Star Gate progression & Next Objective guide', () => {
  it('unlocks Market at ★2 and Station at ★4 and updates Next Objective smoothly', () => {
    let state = createInitialState();
    expect(isIslandUnlocked('plaza', state)).toBe(true);
    expect(isIslandUnlocked('library', state)).toBe(true);
    expect(isIslandUnlocked('cafe', state)).toBe(true);
    expect(isIslandUnlocked('market', state)).toBe(false);
    expect(isIslandUnlocked('station', state)).toBe(false);
    expect(getNextObjective(state).targetIslandId).toBe('cafe');

    const r1 = recordScenarioCompletion(state, {
      scenarioId: 'cafe_main',
      mistakes: 0,
      hintsUsed: 0,
      phraseIds: ['p_konnichiwa', 'p_matcha_kudasai'],
    });
    state = r1.state;
    expect(r1.starsEarned).toBe(3);
    expect(getTotalStars(state)).toBe(3);
    expect(r1.newlyUnlockedIslands.map((i) => i.id)).toEqual(['market']);
    expect(getNextObjective(state).targetIslandId).toBe('market');

    const r2 = recordScenarioCompletion(state, {
      scenarioId: 'cafe_side',
      mistakes: 0,
      hintsUsed: 0,
      phraseIds: ['p_mizu_kudasai'],
    });
    state = r2.state;
    expect(getTotalStars(state)).toBe(4);
    expect(r2.newlyUnlockedIslands.map((i) => i.id)).toEqual(['station']);
    expect(getIslandStars('cafe', state)).toEqual({ earned: 4, total: 4 });
  });

  it('scores main scenarios (1-3★) and side drills (1★) accurately', () => {
    expect(calculateStars('main', 0, 0)).toBe(3);
    expect(calculateStars('main', 1, 1)).toBe(2);
    expect(calculateStars('main', 3, 0)).toBe(1);
    expect(calculateStars('side', 2, 1)).toBe(1);
  });
});

describe('Romaji-first beginner formatter & sentence builder', () => {
  it('renders Romaji-first by default and supports Furigana and Pure Japanese modes', () => {
    expect(checkSentenceOrder(['t_matcha', 't_kudasai'], ['t_matcha', 't_kudasai']).isCorrect).toBe(true);
    expect(checkSentenceOrder(['t_kudasai', 't_matcha'], ['t_matcha', 't_kudasai'])).toEqual({
      isCorrect: false,
      firstMismatchIndex: 0,
    });

    const sample = PHRASE_BY_ID.p_matcha_kudasai.jp;
    const romajiFirst = formatJapaneseHtml(sample, SCRIPT_MODES.ROMAJI_KANA);
    expect(romajiFirst).toContain('jp-romaji-hero');
    expect(romajiFirst.indexOf('Matcha, kudasai.')).toBeLessThan(romajiFirst.indexOf('まっちゃ、ください。'));

    expect(formatJapaneseHtml(sample, SCRIPT_MODES.FURIGANA)).toContain('<ruby>抹茶<rt>まっちゃ</rt></ruby>');
    expect(formatJapaneseHtml(sample, SCRIPT_MODES.PURE)).toContain('抹茶、ください。');
    expect(getSpeechText(sample)).toBe('抹茶、ください。');

    const tileRomaji = formatTileHtml(
      { kana: 'まっちゃ', romaji: 'Matcha', kanji: '抹茶', furigana: [{ text: '抹茶', rt: 'まっちゃ' }] },
      SCRIPT_MODES.ROMAJI_KANA
    );
    expect(tileRomaji).toContain('tile-romaji');
    expect(tileRomaji).toContain('Matcha');
  });
});

describe('Growing Japanese Town stages (5 Star-driven tiers)', () => {
  it('advances town growth level smoothly at 0, 2, 4, 7, and 10 Stars', () => {
    const stateWithStars = (stars) => {
      const scenarioResults = {};
      let rem = stars;
      for (const [id, cap] of [
        ['cafe_main', 3],
        ['cafe_side', 1],
        ['market_main', 3],
        ['market_side', 1],
        ['station_main', 3],
        ['station_side', 1],
      ]) {
        if (rem <= 0) break;
        const take = Math.min(cap, rem);
        scenarioResults[id] = { stars: take };
        rem -= take;
      }
      return { ...createInitialState(), scenarioResults };
    };
    expect(getTownGrowthStage(stateWithStars(0)).level).toBe(1);
    expect(getTownGrowthStage(stateWithStars(1)).level).toBe(1);
    expect(getTownGrowthStage(stateWithStars(2)).level).toBe(2);
    expect(getTownGrowthStage(stateWithStars(4)).level).toBe(3);
    expect(getTownGrowthStage(stateWithStars(7)).level).toBe(4);
    expect(getTownGrowthStage(stateWithStars(10)).level).toBe(5);
    expect(getTownGrowthStage(stateWithStars(12)).name).toBe('Matsuri Festival Town!');
  });
});

describe('Club Penguin 8-room floor bounds, perspective depth scaling, hotspots & Wardrobe', () => {
  it('validates 8 interconnected rooms, perspective depth scaling, floor clamping, and hover locks', () => {
    expect(ROOMS).toHaveLength(8);
    expect(WARDROBE_ITEMS.length).toBeGreaterThanOrEqual(12);

    // Perspective depth scaling: character is larger in foreground (high y) than background (low y)
    const backScale = getDepthScale('town_square', 410);
    const frontScale = getDepthScale('town_square', 610);
    expect(frontScale).toBeGreaterThan(backScale);

    // Floor clamping keeps clicks on sky safely inside the room floor
    const clamped = clampToRoomFloor('cafe_interior', 640, 100);
    expect(isPointInRoomFloor('cafe_interior', clamped.x, clamped.y)).toBe(true);

    // Fountain center in Town Square is blocked while open plaza is walkable
    expect(isPointInRoomFloor('town_square', 640, 465)).toBe(false);
    expect(isPointInRoomFloor('town_square', 640, 560)).toBe(true);

    const mv = resolveRoomMovement('town_square', 640, 560, 680, 560);
    expect(mv.moved).toBe(true);

    // Hover hotspot locks Shotengai exit at 0★ and unlocks it at 2★
    const lockedEast = findHoveredHotspot('town_square', 1150, 480, 0);
    expect(lockedEast?.type).toBe('exit');
    expect(lockedEast?.locked).toBe(true);

    const unlockedEast = findHoveredHotspot('town_square', 1150, 480, 2);
    expect(unlockedEast?.locked).toBe(false);

    // Hovering Barista Aoi inside Matcha Café returns the scenario NPC
    const aoiHit = findHoveredHotspot('cafe_interior', 685, 355, 0);
    expect(aoiHit?.type).toBe('npc');
    expect(aoiHit?.data.scenarioIslandId).toBe('cafe');
  });

  it('unlocks Wardrobe items with Stars and persists equipped items', () => {
    let state = createInitialState();
    expect(isWardrobeItemUnlocked('sakura_pin', state)).toBe(true);
    expect(isWardrobeItemUnlocked('matcha_beret', state)).toBe(false);

    const res = recordScenarioCompletion(state, {
      scenarioId: 'cafe_main',
      mistakes: 0,
      hintsUsed: 0,
      phraseIds: ['p_konnichiwa'],
    });
    state = res.state; // 3 ★ earned
    expect(res.newlyUnlockedWardrobe.map((w) => w.id)).toContain('matcha_beret');
    expect(isWardrobeItemUnlocked('matcha_beret', state)).toBe(true);

    state = equipWardrobeItem(state, 'matcha_beret');
    expect(state.equipped.hat).toBe('matcha_beret');
  });
});

describe('Eco Mode, Archive & localStorage persistence', () => {
  it('persists ecoMode, archived phrases, mastered flags, and notes', () => {
    const mem = createMemoryStorage();
    let state = { ...createInitialState(), ecoMode: true };
    state = archivePhrases(state, ['p_konnichiwa', 'p_matcha_kudasai']);
    state = toggleMasteredPhrase(state, 'p_konnichiwa');
    state = setArchiveNote(state, 'p_matcha_kudasai', 'Say item then kudasai!');
    state = markLessonStudied(state, 'lesson_kudasai');

    saveState(state, mem);
    const loaded = loadState(mem);
    expect(loaded.ecoMode).toBe(true);
    expect(loaded.archivedPhraseIds).toEqual(['p_konnichiwa', 'p_matcha_kudasai']);
    expect(loaded.masteredPhraseIds).toEqual(['p_konnichiwa']);
    expect(loaded.archiveNotes.p_matcha_kudasai).toBe('Say item then kudasai!');
    expect(loaded.studiedLessonIds).toEqual(['lesson_kudasai']);

    const wiped = resetState(mem);
    expect(wiped.ecoMode).toBe(false);
    expect(wiped.archivedPhraseIds).toEqual([]);
  });
});
