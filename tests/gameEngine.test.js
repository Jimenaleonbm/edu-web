import { describe, expect, it } from 'vitest';
import {
  HUB_NPCS,
  ISLANDS,
  SCENARIO_ENTRIES,
  TOTAL_COLLECTABLE_STARS,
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
  getIslandStars,
  getNextObjective,
  getTotalStars,
  isIslandUnlocked,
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
  detectCurrentIsland,
  detectEnteredPortal,
  evaluateWalkable,
  resolveMovement,
} from '../src/world/walkableBounds.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('World configuration & brisk curriculum integrity', () => {
  it('defines 5 islands, 1 single Plaza guide NPC, always-open Sky Library, and 12 collectable stars', () => {
    expect(ISLANDS.map((i) => i.id)).toEqual(['plaza', 'library', 'cafe', 'market', 'station']);
    expect(HUB_NPCS).toHaveLength(1);
    expect(HUB_NPCS[0].id).toBe('plaza_guide');
    expect(TOTAL_COLLECTABLE_STARS).toBe(12);

    const library = ISLANDS.find((i) => i.id === 'library');
    expect(library.requiredStars).toBe(0);
    expect(library.type).toBe('library');
  });

  it('validates all brisk 4-turn main scenarios, 3-prompt bonus drills, and phrase references', () => {
    const entryIds = new Set(SCENARIO_ENTRIES.map((s) => s.id));
    for (const [scenarioId, scenario] of Object.entries(SCENARIOS)) {
      expect(entryIds.has(scenarioId)).toBe(true);
      const isMain = scenarioId.endsWith('_main');
      expect(scenario.turns.length).toBe(isMain ? 4 : 3);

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
  it('starts pointing to Matcha Café, unlocks Market at ★2 and Station at ★4', () => {
    let state = createInitialState();
    expect(isIslandUnlocked('plaza', state)).toBe(true);
    expect(isIslandUnlocked('library', state)).toBe(true);
    expect(isIslandUnlocked('cafe', state)).toBe(true);
    expect(isIslandUnlocked('market', state)).toBe(false);
    expect(isIslandUnlocked('station', state)).toBe(false);
    expect(getNextObjective(state).targetIslandId).toBe('cafe');

    // Complete Matcha Café main with 0 mistakes -> 3★ -> unlocks Market (requires 2)
    const r1 = recordScenarioCompletion(state, {
      scenarioId: 'cafe_main',
      mistakes: 0,
      hintsUsed: 0,
      phraseIds: ['p_hitori_desu', 'p_matcha_kudasai'],
    });
    state = r1.state;
    expect(r1.starsEarned).toBe(3);
    expect(getTotalStars(state)).toBe(3);
    expect(r1.newlyUnlockedIslands.map((i) => i.id)).toEqual(['market']);
    expect(getNextObjective(state).targetIslandId).toBe('market');

    // Complete Matcha Café bonus (+1★ = 4 total) -> unlocks Sky Station (requires 4)
    const r2 = recordScenarioCompletion(state, {
      scenarioId: 'cafe_side',
      mistakes: 0,
      hintsUsed: 0,
      phraseIds: ['p_okaikei'],
    });
    state = r2.state;
    expect(getTotalStars(state)).toBe(4);
    expect(r2.newlyUnlockedIslands.map((i) => i.id)).toEqual(['station']);
    expect(isIslandUnlocked('station', state)).toBe(true);
    expect(getIslandStars('cafe', state)).toEqual({ earned: 4, total: 4 });
  });

  it('scores main scenarios (1-3★) and side drills (1★) accurately', () => {
    expect(calculateStars('main', 0, 0)).toBe(3);
    expect(calculateStars('main', 1, 1)).toBe(2);
    expect(calculateStars('main', 3, 0)).toBe(1);
    expect(calculateStars('side', 2, 1)).toBe(1);
  });
});

describe('Sentence builder & Japanese multi-script formatter', () => {
  it('checks sentence order and formats Romaji+Kana, Furigana ruby, and Pure Japanese', () => {
    expect(checkSentenceOrder(['a', 'b', 'c'], ['a', 'b', 'c']).isCorrect).toBe(true);
    expect(checkSentenceOrder(['a', 'c', 'b'], ['a', 'b', 'c'])).toEqual({
      isCorrect: false,
      firstMismatchIndex: 1,
    });

    const sample = PHRASE_BY_ID.p_matcha_kudasai.jp;
    expect(formatJapaneseHtml(sample, SCRIPT_MODES.ROMAJI_KANA)).toContain('Matcha rate o hitotsu kudasai.');
    expect(formatJapaneseHtml(sample, SCRIPT_MODES.FURIGANA)).toContain('<ruby>抹茶<rt>まっちゃ</rt></ruby>');
    expect(formatJapaneseHtml(sample, SCRIPT_MODES.PURE)).toContain('抹茶ラテを一つください。');
    expect(getSpeechText(sample)).toBe('抹茶ラテを一つください。');
    expect(
      formatTileHtml(
        { kana: 'ひとつ', romaji: 'hitotsu', kanji: '一つ', furigana: [{ text: '一つ', rt: 'ひとつ' }] },
        SCRIPT_MODES.FURIGANA
      )
    ).toContain('<ruby>一つ<rt>ひとつ</rt></ruby>');
  });
});

describe('Walkable bounds, Star Gate barriers & Mario 64 entrance portals', () => {
  it('blocks locked Star Gates and detects portal entry on unlocked satellite islands', () => {
    const initialUnlocked = new Set(['plaza', 'library', 'cafe']);

    // Stepping onto Matcha Café or Sky Library entrance portal triggers scene entry
    expect(detectEnteredPortal(-18.8, 0, initialUnlocked)).toBe('cafe');
    expect(detectEnteredPortal(0, -18.8, initialUnlocked)).toBe('library');

    // Bridge exit spot safely sits outside portal trigger radius
    expect(detectEnteredPortal(-13.6, 0, initialUnlocked)).toBeNull();

    // Locked Local Market portal cannot trigger and its bridge Star Gate blocks walking
    expect(detectEnteredPortal(18.8, 0, initialUnlocked)).toBeNull();
    const blocked = resolveMovement(9.6, 0, 11.2, 0, initialUnlocked);
    expect(blocked.moved).toBe(false);
    expect(blocked.blockedByIslandId).toBe('market');

    // Once unlocked, East bridge and Market portal work cleanly
    const afterUnlock = new Set(['plaza', 'library', 'cafe', 'market']);
    expect(evaluateWalkable(12, 0, afterUnlock).walkable).toBe(true);
    expect(detectEnteredPortal(18.8, 0, afterUnlock)).toBe('market');
    expect(detectCurrentIsland(24, 0)).toBe('market');
  });
});

describe('Learning Archive & localStorage persistence', () => {
  it('persists archived phrases, mastered toggles, study notes, and studied guides', () => {
    const mem = createMemoryStorage();
    let state = createInitialState();
    state = archivePhrases(state, ['p_hitori_desu', 'p_matcha_kudasai']);
    state = toggleMasteredPhrase(state, 'p_hitori_desu');
    state = setArchiveNote(state, 'p_matcha_kudasai', 'Hitotsu = one!');
    state = markLessonStudied(state, 'lesson_desu_masu');

    saveState(state, mem);
    const loaded = loadState(mem);
    expect(loaded.archivedPhraseIds).toEqual(['p_hitori_desu', 'p_matcha_kudasai']);
    expect(loaded.masteredPhraseIds).toEqual(['p_hitori_desu']);
    expect(loaded.archiveNotes.p_matcha_kudasai).toBe('Hitotsu = one!');
    expect(loaded.studiedLessonIds).toEqual(['lesson_desu_masu']);

    const wiped = resetState(mem);
    expect(wiped.archivedPhraseIds).toEqual([]);
  });
});
