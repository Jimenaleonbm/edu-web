import { NPC_BY_ID } from '../data/worldConfig.js';
import { SCENARIOS } from '../data/japaneseContent.js';
import { checkSentenceOrder } from '../engine/gameState.js';
import {
  SCRIPT_MODES,
  escapeHtml,
  formatJapaneseHtml,
  formatTileHtml,
} from '../engine/japaneseFormatter.js';

export class DialogueController {
  constructor(rootEl, { getState, audio, onUpdateSettings, onArchivePhrases, onComplete, onClose, onWarpToIsland }) {
    this.rootEl = rootEl;
    this.getState = getState;
    this.audio = audio;
    this.onUpdateSettings = onUpdateSettings;
    this.onArchivePhrases = onArchivePhrases;
    this.onComplete = onComplete;
    this.onClose = onClose;
    this.onWarpToIsland = onWarpToIsland;

    this.session = null;
  }

  isOpen() {
    return this.session !== null;
  }

  open(npcId) {
    const scenario = SCENARIOS[npcId];
    const npc = NPC_BY_ID[npcId];
    if (!scenario || !npc) return;

    this.session = {
      npcId,
      npc,
      scenario,
      turnIndex: 0,
      mistakes: 0,
      hintsUsed: 0,
      turnPassed: false,
      feedback: null, // { ok: boolean, npcJp, tip, newlyArchivedCount }
      selectedChoiceId: null,
      wrongChoiceIds: new Set(),
      selectedTileIds: [],
      hintedTileId: null,
      collectedPhraseIds: new Set(),
      summary: null, // populated when scenario finishes
    };

    this.rootEl.classList.remove('hidden');
    this.render();
    this._speakCurrentLine();
  }

  close() {
    this.audio.stopSpeech();
    this.session = null;
    this.rootEl.classList.add('hidden');
    this.rootEl.innerHTML = '';
    this.onClose?.();
  }

  _speakCurrentLine(forceRateMode = null) {
    if (!this.session || this.session.summary) return;
    const turn = this.session.scenario.turns[this.session.turnIndex];
    const state = this.getState();
    this.audio.speakJapanese(turn.npcLine, {
      enabled: state.audioEnabled,
      rateMode: forceRateMode || state.speechRate,
    });
  }

  _handleChoiceClick(choiceId) {
    if (!this.session || this.session.turnPassed) return;
    const state = this.getState();
    const turn = this.session.scenario.turns[this.session.turnIndex];
    const choice = turn.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    this.session.selectedChoiceId = choiceId;

    if (choice.correct) {
      this.session.turnPassed = true;
      const phraseIds = turn.phraseIds || [];
      phraseIds.forEach((id) => this.session.collectedPhraseIds.add(id));
      if (phraseIds.length) {
        this.onArchivePhrases?.(phraseIds);
      }
      this.session.feedback = {
        ok: true,
        npcJp: choice.feedbackJp,
        tip: choice.tip,
        archivedCount: phraseIds.length,
      };
      this.audio.playCorrect(state.sfxEnabled);
      this.audio.speakJapanese(choice.feedbackJp, {
        enabled: state.audioEnabled,
        rateMode: state.speechRate,
      });
    } else {
      this.session.mistakes += 1;
      this.session.wrongChoiceIds.add(choiceId);
      this.session.feedback = {
        ok: false,
        npcJp: choice.feedbackJp,
        tip: choice.tip,
        archivedCount: 0,
      };
      this.audio.playGentleMistake(state.sfxEnabled);
      this.audio.speakJapanese(choice.feedbackJp, {
        enabled: state.audioEnabled,
        rateMode: state.speechRate,
      });
    }

    this.render();
  }

  _handleAddTile(tileId) {
    if (!this.session || this.session.turnPassed) return;
    if (this.session.selectedTileIds.includes(tileId)) return;
    this.session.selectedTileIds.push(tileId);
    if (this.session.hintedTileId === tileId) {
      this.session.hintedTileId = null;
    }
    this.session.feedback = null;
    this.render();
  }

  _handleRemoveTile(tileId) {
    if (!this.session || this.session.turnPassed) return;
    this.session.selectedTileIds = this.session.selectedTileIds.filter((id) => id !== tileId);
    this.session.feedback = null;
    this.render();
  }

  _handleBuilderHint() {
    if (!this.session || this.session.turnPassed) return;
    const turn = this.session.scenario.turns[this.session.turnIndex];
    if (turn.type !== 'builder') return;

    // Trim any misplaced tail tiles so the hint highlights the exact next needed tile
    let prefixLen = 0;
    while (
      prefixLen < this.session.selectedTileIds.length &&
      this.session.selectedTileIds[prefixLen] === turn.expectedOrder[prefixLen]
    ) {
      prefixLen++;
    }
    this.session.selectedTileIds = this.session.selectedTileIds.slice(0, prefixLen);
    const nextExpected = turn.expectedOrder[prefixLen];
    if (nextExpected) {
      this.session.hintedTileId = nextExpected;
      this.session.hintsUsed += 1;
    }
    this.render();
  }

  _handleBuilderCheck() {
    if (!this.session || this.session.turnPassed) return;
    const state = this.getState();
    const turn = this.session.scenario.turns[this.session.turnIndex];
    const check = checkSentenceOrder(this.session.selectedTileIds, turn.expectedOrder);

    if (check.isCorrect) {
      this.session.turnPassed = true;
      const phraseIds = turn.phraseIds || [];
      phraseIds.forEach((id) => this.session.collectedPhraseIds.add(id));
      if (phraseIds.length) {
        this.onArchivePhrases?.(phraseIds);
      }
      this.session.feedback = {
        ok: true,
        npcJp: turn.successFeedbackJp,
        tip: turn.tip,
        archivedCount: phraseIds.length,
      };
      this.audio.playCorrect(state.sfxEnabled);
      this.audio.speakJapanese(turn.successFeedbackJp, {
        enabled: state.audioEnabled,
        rateMode: state.speechRate,
      });
    } else {
      this.session.mistakes += 1;
      this.session.feedback = {
        ok: false,
        npcJp: turn.wrongFeedbackJp,
        tip: turn.tip,
        archivedCount: 0,
      };
      this.audio.playGentleMistake(state.sfxEnabled);
      this.audio.speakJapanese(turn.wrongFeedbackJp, {
        enabled: state.audioEnabled,
        rateMode: state.speechRate,
      });
    }
    this.render();
  }

  _handleNextTurn() {
    if (!this.session) return;
    const nextIdx = this.session.turnIndex + 1;
    if (nextIdx >= this.session.scenario.turns.length) {
      // Finish scenario & award stars!
      const result = this.onComplete?.({
        npcId: this.session.npcId,
        mistakes: this.session.mistakes,
        hintsUsed: this.session.hintsUsed,
        phraseIds: Array.from(this.session.collectedPhraseIds),
      });
      this.session.summary = result || { starsEarned: 1, newlyUnlockedIslands: [] };
      this.render();
      return;
    }

    this.session.turnIndex = nextIdx;
    this.session.turnPassed = false;
    this.session.feedback = null;
    this.session.selectedChoiceId = null;
    this.session.wrongChoiceIds = new Set();
    this.session.selectedTileIds = [];
    this.session.hintedTileId = null;
    this.render();
    this._speakCurrentLine();
  }

  render() {
    if (!this.session) return;
    const state = this.getState();
    const { npc, scenario, summary } = this.session;

    if (summary) {
      this._renderSummary(state, npc, scenario, summary);
      return;
    }

    const turn = scenario.turns[this.session.turnIndex];
    const pipsHtml = scenario.turns
      .map((_, i) => {
        const cls = i < this.session.turnIndex ? 'done' : i === this.session.turnIndex ? 'current' : '';
        return `<span class="turn-pip ${cls}" aria-hidden="true"></span>`;
      })
      .join('');

    const scriptButtons = [
      { mode: SCRIPT_MODES.ROMAJI_KANA, label: 'Romaji' },
      { mode: SCRIPT_MODES.FURIGANA, label: 'Furigana' },
      { mode: SCRIPT_MODES.PURE, label: '日本語' },
    ]
      .map(
        (s) =>
          `<button type="button" class="tool-chip ${state.scriptMode === s.mode ? 'active' : ''}" data-action="script" data-mode="${s.mode}">${s.label}</button>`
      )
      .join('');

    let interactionHtml = '';
    if (turn.type === 'choice') {
      const choicesHtml = turn.choices
        .map((c) => {
          let stateClass = '';
          if (this.session.turnPassed && c.correct) stateClass = 'correct';
          else if (this.session.wrongChoiceIds.has(c.id)) stateClass = 'wrong';
          return `
            <button type="button" class="choice-btn ${stateClass}" data-action="choice" data-choice-id="${c.id}" ${this.session.turnPassed ? 'disabled' : ''}>
              ${formatJapaneseHtml(c.jp, state.scriptMode)}
              ${state.showEnglish ? `<span class="choice-en">${escapeHtml(c.jp.en)}</span>` : ''}
            </button>
          `;
        })
        .join('');

      interactionHtml = `
        <p class="prompt-caption"><span>${escapeHtml(turn.prompt)}</span></p>
        <div class="choices-list">${choicesHtml}</div>
      `;
    } else if (turn.type === 'builder') {
      const tileMap = Object.fromEntries(turn.tiles.map((t) => [t.id, t]));
      const trayHtml =
        this.session.selectedTileIds.length === 0
          ? `<span class="builder-placeholder">Tap Japanese blocks below in order to build: “${escapeHtml(turn.targetEn)}”</span>`
          : this.session.selectedTileIds
              .map(
                (id) => `
                  <button type="button" class="word-tile selected" data-action="remove-tile" data-tile-id="${id}" ${this.session.turnPassed ? 'disabled' : ''}>
                    ${formatTileHtml(tileMap[id], state.scriptMode)}
                  </button>
                `
              )
              .join('');

      const bankHtml = turn.tiles
        .map((tile) => {
          const used = this.session.selectedTileIds.includes(tile.id);
          const hinted = this.session.hintedTileId === tile.id;
          return `
            <button type="button" class="word-tile ${used ? 'used' : ''} ${hinted ? 'hinted' : ''}" data-action="add-tile" data-tile-id="${tile.id}" ${used || this.session.turnPassed ? 'disabled' : ''}>
              ${formatTileHtml(tile, state.scriptMode)}
            </button>
          `;
        })
        .join('');

      interactionHtml = `
        <p class="prompt-caption">
          <span>🧩 ${escapeHtml(turn.prompt)}</span>
          <span>Target: <em>${escapeHtml(turn.targetEn)}</em></span>
        </p>
        <div class="builder-tray" id="builder-tray">${trayHtml}</div>
        <div class="builder-bank" id="builder-bank">${bankHtml}</div>
        ${
          this.session.turnPassed
            ? ''
            : `
          <div class="builder-actions">
            <div style="display:flex;gap:8px;">
              <button type="button" class="secondary-btn" data-action="builder-hint">💡 Hint</button>
              <button type="button" class="secondary-btn" data-action="builder-clear">Clear</button>
            </div>
            <button type="button" class="primary-btn" data-action="builder-check" ${this.session.selectedTileIds.length === 0 ? 'disabled' : ''}>
              Check Sentence
            </button>
          </div>
        `
        }
      `;
    }

    let feedbackHtml = '';
    if (this.session.feedback) {
      const fb = this.session.feedback;
      const isLast = this.session.turnIndex === scenario.turns.length - 1;
      feedbackHtml = `
        <div class="feedback-box ${fb.ok ? 'success' : 'gentle-wrong'}">
          <div class="feedback-npc">
            ${formatJapaneseHtml(fb.npcJp, state.scriptMode)}
            ${state.showEnglish ? `<div class="choice-en">${escapeHtml(fb.npcJp.en)}</div>` : ''}
          </div>
          <p class="feedback-tip"><strong>${fb.ok ? 'Nice!' : 'Tip:'}</strong> ${escapeHtml(fb.tip)}</p>
          ${
            fb.ok
              ? `
            <div class="feedback-footer">
              <span class="archived-tag">
                ${fb.archivedCount > 0 ? `📖 Archived ${fb.archivedCount} phrase${fb.archivedCount > 1 ? 's' : ''} to Sky Library` : '✓ Great response'}
              </span>
              <button type="button" class="primary-btn" data-action="next-turn" id="btn-dialogue-next">
                ${isLast ? 'Finish & Claim Stars ★' : 'Continue →'}
              </button>
            </div>
          `
              : ''
          }
        </div>
      `;
    }

    this.rootEl.innerHTML = `
      <div class="dialogue-top">
        <div class="speaker-meta">
          <div class="speaker-badge" style="background:${npc.appearance.outfit}">${escapeHtml(npc.name.charAt(0))}</div>
          <div>
            <div class="speaker-name">${escapeHtml(npc.name)} <span style="font-family:var(--font-jp);font-weight:500;color:var(--ink-secondary);font-size:0.86rem;">(${escapeHtml(npc.jpName)})</span></div>
            <div class="speaker-role">${escapeHtml(scenario.title)}</div>
          </div>
        </div>
        <div class="dialogue-tools">
          <div class="turn-pips" aria-label="Turn ${this.session.turnIndex + 1} of ${scenario.turns.length}">${pipsHtml}</div>
          ${scriptButtons}
          <button type="button" class="tool-chip ${state.showEnglish ? 'active' : ''}" data-action="toggle-en" id="btn-dialogue-en">
            ${state.showEnglish ? 'EN Shown' : 'Show EN'}
          </button>
          <button type="button" class="tool-chip" data-action="replay" title="Replay Japanese voice">🔊 Replay</button>
          <button type="button" class="tool-chip" data-action="replay-slow" title="Play slowly">🐢 Slow</button>
          <button type="button" class="close-btn" data-action="close" aria-label="Close dialogue">✕</button>
        </div>
      </div>

      <div class="npc-bubble">
        ${formatJapaneseHtml(turn.npcLine, state.scriptMode)}
        ${state.showEnglish ? `<div class="en-translation">${escapeHtml(turn.npcLine.en)}</div>` : ''}
      </div>

      ${interactionHtml}
      ${feedbackHtml}
    `;

    this._bindDomActions();
  }

  _renderSummary(state, npc, scenario, summary) {
    const maxStars = npc.maxStars || 1;
    const filled = '★'.repeat(summary.starsEarned);
    const empty = '☆'.repeat(Math.max(0, maxStars - summary.starsEarned));

    const gateBanners = (summary.newlyUnlockedIslands || [])
      .map(
        (island) => `
          <div class="gate-unlock-banner">
            <div>
              <strong>✨ Star Gate Unlocked: ${escapeHtml(island.name)}!</strong>
              <div style="font-size:0.84rem;color:var(--ink-secondary);margin-top:2px;">
                The glowing ★ ${island.requiredStars} bridge barrier is now open!
              </div>
            </div>
            <button type="button" class="primary-btn" data-action="warp-island" data-island-id="${island.id}">
              Visit ${escapeHtml(island.name)} →
            </button>
          </div>
        `
      )
      .join('');

    this.rootEl.innerHTML = `
      <div class="summary-card">
        <div class="summary-stars" aria-label="Earned ${summary.starsEarned} out of ${maxStars} stars">${filled}${empty}</div>
        <h2 class="summary-title">${escapeHtml(scenario.title)} Complete!</h2>
        <p class="summary-sub">
          You earned <strong>${summary.starsEarned} / ${maxStars} ★</strong>
          (${this.session.mistakes} ${this.session.mistakes === 1 ? 'retry' : 'retries'}, ${this.session.hintsUsed} ${this.session.hintsUsed === 1 ? 'hint' : 'hints'}).
          ${this.session.collectedPhraseIds.size > 0 ? `${this.session.collectedPhraseIds.size} phrases saved to your Sky Library Archive!` : ''}
        </p>
        ${gateBanners}
        <div class="summary-actions">
          <button type="button" class="secondary-btn" data-action="replay-scenario">Practice Again</button>
          <button type="button" class="primary-btn" data-action="close" id="btn-summary-done">Back to Island</button>
        </div>
      </div>
    `;

    this._bindDomActions();
  }

  _bindDomActions() {
    this.rootEl.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', () => {
        const action = el.dataset.action;
        if (action === 'close') {
          this.close();
        } else if (action === 'choice') {
          this._handleChoiceClick(el.dataset.choiceId);
        } else if (action === 'add-tile') {
          this._handleAddTile(el.dataset.tileId);
        } else if (action === 'remove-tile') {
          this._handleRemoveTile(el.dataset.tileId);
        } else if (action === 'builder-hint') {
          this._handleBuilderHint();
        } else if (action === 'builder-clear') {
          this.session.selectedTileIds = [];
          this.session.feedback = null;
          this.render();
        } else if (action === 'builder-check') {
          this._handleBuilderCheck();
        } else if (action === 'next-turn') {
          this._handleNextTurn();
        } else if (action === 'replay') {
          this._speakCurrentLine('normal');
        } else if (action === 'replay-slow') {
          this._speakCurrentLine('slow');
        } else if (action === 'toggle-en') {
          const st = this.getState();
          this.onUpdateSettings?.({ showEnglish: !st.showEnglish });
          this.render();
        } else if (action === 'script') {
          this.onUpdateSettings?.({ scriptMode: el.dataset.mode });
          this.render();
        } else if (action === 'replay-scenario') {
          this.open(this.session.npcId);
        } else if (action === 'warp-island') {
          const islandId = el.dataset.islandId;
          this.close();
          this.onWarpToIsland?.(islandId);
        }
      });
    });
  }
}
