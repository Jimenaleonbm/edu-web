import { describe, expect, it } from 'vitest';
import { ISLANDS, NPCS, TOTAL_COLLECTABLE_STARS } from '../src/data/worldConfig.js';
import { PHRASE_BY_ID, SCENARIOS, STUDY_MODULES } from '../src/data/japaneseContent.js';
import {
  archivePhrases,
  calculateStars,
  checkSentenceOrder,
  createInitialState,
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
} from '../src/engine/gameState.js';
import {
  SCRIPT_MODES,
  formatJapaneseHtml,
  formatTileHtml,
  getSpeechText,
} from '../src/engine/japaneseFormatter.js';
import { detectCurrentIsland, evaluateWalkable, resolveMovement } from '../src/world/walkableBounds.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('Japanese curriculum & world configuration integrity', () => {
  it('defines 5 islands including always-open Sky Library and 16 collectable stars', () => {
    expect(ISLANDS.map((i) => i.id)).toEqual(['plaza', 'library', 'cafe', 'market', 'station']);
    expect(TOTAL_COLLECTABLE_STARS).toBe(16);

    const library = ISLANDS.find((i) => i.id === 'library');
    expect(library.requiredStars).toBe(0);
    expect(library.type).toBe('library');
  });

  it('validates every scenario turn, phrase reference, and sentence builder tile', () => {
    const npcIds = new Set(NPCS.map((n) => n.id));
    for (const [npcId, scenario] of Object.entries(SCENARIOS)) {
      expect(npcIds.has(npcId)).toBe(true);
      expect(scenario.turns.length).toBeGreaterThanOrEqual(3);

      for (const turn of scenario.turns) {
        for (const pid of turn.phraseIds || []) {
          expect(PHRASE_BY_ID[pid], `Missing phrase ${pid} in ${npcId}`).toBeDefined();
        }
        if (turn.type === 'choice') {
          const correctChoices = turn.choices.filter((c) => c.correct);
          expect(correctChoices.length).toBe(1);
        } else if (turn.type === 'builder') {
          const tileIds = new Set(turn.tiles.map((t) => t.id));
          expect(turn.expectedOrder.length).toBeGreaterThanOrEqual(3);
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
  });
});

describe('Star scoring & Mario 64 Star Gate progression', () => {
  it('calculates stars accurately for main and side scenarios', () => {
    expect(calculateStars('main', 0, 0)).toBe(3);
    expect(calculateStars('main', 1, 0)).toBe(2);
    expect(calculateStars('main', 1, 1)).toBe(2);
    expect(calculateStars('main', 3, 0)).toBe(1);
    expect(calculateStars('side', 4, 2)).toBe(1);
    expect(calculateStars('study', 0, 0)).toBe(0);
  });

  it('starts with Plaza, Sky Library, and Café open while locking Market (★2) and Station (★4)', () => {
    const state = createInitialState();
    expect(isIslandUnlocked('plaza', state)).toBe(true);
    expect(isIslandUnlocked('library', state)).toBe(true);
    expect(isIslandUnlocked('cafe', state)).toBe(true);
    expect(isIslandUnlocked('market', state)).toBe(false);
    expect(isIslandUnlocked('station', state)).toBe(false);
  });

  it('unlocks Market at 2 stars and Station at 4 stars without duplicate announcements', () => {
    let state = createInitialState();

    // Complete Plaza main with 0 mistakes -> 3 stars -> unlocks Market (requires 2)
    const r1 = recordScenarioCompletion(state, {
      npcId: 'plaza_main',
      mistakes: 0,
      hintsUsed: 0,
      phraseIds: ['p_konnichiwa', 'p_watashi_wa'],
    });
    state = r1.state;
    expect(r1.starsEarned).toBe(3);
    expect(getTotalStars(state)).toBe(3);
    expect(r1.newlyUnlockedIslands.map((i) => i.id)).toEqual(['market']);
    expect(isIslandUnlocked('market', state)).toBe(true);
    expect(isIslandUnlocked('station', state)).toBe(false);
    expect(state.archivedPhraseIds).toContain('p_konnichiwa');

    // Replaying Plaza main with worse score keeps best stars and does not re-announce Market
    const r2 = recordScenarioCompletion(state, {
      npcId: 'plaza_main',
      mistakes: 5,
      hintsUsed: 1,
      phraseIds: ['p_konnichiwa'],
    });
    state = r2.state;
    expect(getTotalStars(state)).toBe(3);
    expect(r2.newlyUnlockedIslands).toEqual([]);

    // Complete Plaza side (+1 star = 4 total) -> unlocks Sky Station (requires 4)
    const r3 = recordScenarioCompletion(state, {
      npcId: 'plaza_side',
      mistakes: 0,
      hintsUsed: 0,
      phraseIds: ['p_ohayou'],
    });
    state = r3.state;
    expect(getTotalStars(state)).toBe(4);
    expect(r3.newlyUnlockedIslands.map((i) => i.id)).toEqual(['station']);
    expect(isIslandUnlocked('station', state)).toBe(true);
    expect(getIslandStars('plaza', state)).toEqual({ earned: 4, total: 4 });
  });
});

describe('Sentence builder & Japanese formatter', () => {
  it('checks sentence tile ordering and identifies first mismatch', () => {
    expect(checkSentenceOrder(['a', 'b', 'c'], ['a', 'b', 'c'])).toEqual({
      isCorrect: true,
      firstMismatchIndex: -1,
    });
    expect(checkSentenceOrder(['a', 'c', 'b'], ['a', 'b', 'c'])).toEqual({
      isCorrect: false,
      firstMismatchIndex: 1,
    });
    expect(checkSentenceOrder(['a', 'b'], ['a', 'b', 'c'])).toEqual({
      isCorrect: false,
      firstMismatchIndex: 2,
    });
  });

  it('formats Romaji+Kana, Furigana ruby HTML, and Pure Japanese safely', () => {
    const sample = PHRASE_BY_ID.p_watashi_wa.jp;
    const romajiHtml = formatJapaneseHtml(sample, SCRIPT_MODES.ROMAJI_KANA);
    expect(romajiHtml).toContain('わたしは りょこうしゃ です。');
    expect(romajiHtml).toContain('Watashi wa ryokousha desu.');

    const furiganaHtml = formatJapaneseHtml(sample, SCRIPT_MODES.FURIGANA);
    expect(furiganaHtml).toContain('<ruby>私<rt>わたし</rt></ruby>');
    expect(furiganaHtml).toContain('<ruby>旅行者<rt>りょこうしゃ</rt></ruby>');

    const pureHtml = formatJapaneseHtml(sample, SCRIPT_MODES.PURE);
    expect(pureHtml).toContain('私は旅行者です。');
    expect(pureHtml).not.toContain('<rt>');
    expect(getSpeechText(sample)).toBe('私は旅行者です。');

    const tileHtml = formatTileHtml(
      { kana: 'わたし', romaji: 'watashi', kanji: '私', furigana: [{ text: '私', rt: 'わたし' }] },
      SCRIPT_MODES.FURIGANA
    );
    expect(tileHtml).toContain('<ruby>私<rt>わたし</rt></ruby>');
  });
});

describe('Walkable bounds & Star Gate collision', () => {
  it('blocks crossing locked East/South Star Gates and opens them once unlocked', () => {
    const initialUnlocked = new Set(['plaza', 'library', 'cafe']);

    // Can walk freely across North bridge to Sky Library & West bridge to Matcha Café
    expect(evaluateWalkable(0, -12, initialUnlocked).walkable).toBe(true);
    expect(evaluateWalkable(-12, 0, initialUnlocked).walkable).toBe(true);

    // Can approach the East Star Gate on the Plaza side, but blocked past x = 10.6
    expect(evaluateWalkable(9.2, 0, initialUnlocked).walkable).toBe(true);
    const blockedMarket = evaluateWalkable(11.5, 0, initialUnlocked);
    expect(blockedMarket.walkable).toBe(false);
    expect(blockedMarket.blockedByIslandId).toBe('market');

    // Movement resolver stops at locked gate and reports blocked island
    const moveRes = resolveMovement(9.6, 0, 11.2, 0, initialUnlocked);
    expect(moveRes.moved).toBe(false);
    expect(moveRes.blockedByIslandId).toBe('market');

    // Once Market is unlocked, crossing the East bridge succeeds
    const afterUnlock = new Set(['plaza', 'library', 'cafe', 'market']);
    expect(evaluateWalkable(12, 0, afterUnlock).walkable).toBe(true);
    expect(detectCurrentIsland(24, 0)).toBe('market');
    expect(detectCurrentIsland(0, -24)).toBe('library');
  });
});

describe('Learning Archive & localStorage persistence', () => {
  it('persists archived phrases, mastered flags, personal notes, and studied lessons', () => {
    const mem = createMemoryStorage();
    let state = createInitialState();
    state = archivePhrases(state, ['p_konnichiwa', 'p_matcha_kudasai']);
    state = toggleMasteredPhrase(state, 'p_konnichiwa');
    state = setArchiveNote(state, 'p_matcha_kudasai', 'Say hitotsu for one!');
    state = markLessonStudied(state, 'lesson_desu_masu');

    saveState(state, mem);
    const loaded = loadState(mem);

    expect(loaded.archivedPhraseIds).toEqual(['p_konnichiwa', 'p_matcha_kudasai']);
    expect(loaded.masteredPhraseIds).toEqual(['p_konnichiwa']);
    expect(loaded.archiveNotes.p_matcha_kudasai).toBe('Say hitotsu for one!');
    expect(loaded.studiedLessonIds).toEqual(['lesson_desu_masu']);

    const wiped = resetState(mem);
    expect(wiped.archivedPhraseIds).toEqual([]);
    expect(loadState(mem).archivedPhraseIds).toEqual([]);
  });
});
