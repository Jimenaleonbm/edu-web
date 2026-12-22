import {
  AVATAR_BY_ID,
  ISLAND_BY_ID,
  SCENARIO_ENTRY_BY_ID,
} from '../data/worldConfig.js';
import { SCENARIOS } from '../data/japaneseContent.js';
import { checkSentenceOrder } from '../engine/gameState.js';
import {
  escapeHtml,
  formatJapaneseHtml,
  formatTileHtml,
} from '../engine/japaneseFormatter.js';
import { renderCharacterPortraitSvg } from './portraitRenderer.js';

export class SceneController {
  constructor(rootEl, { getState, audio, onUpdateSettings, onArchivePhrases, onComplete, onExit }) {
    this.rootEl = rootEl;
    this.getState = getState;
    this.audio = audio;
    this.onUpdateSettings = onUpdateSettings;
    this.onArchivePhrases = onArchivePhrases;
    this.onComplete = onComplete;
    this.onExit = onExit;

    this.session = null;
  }

  isOpen() {
    return this.session !== null;
  }

  getActiveIslandId() {
    return this.session?.island?.id || null;
  }

  openIsland(islandId, mode = 'main') {
    const island = ISLAND_BY_ID[islandId];
    if (!island || island.type !== 'scenario') return;

    const scenarioId = mode === 'bonus' ? island.bonusScenarioId : island.mainScenarioId;
    const scenario = SCENARIOS[scenarioId];
    const npc = SCENARIO_ENTRY_BY_ID[scenarioId];
    if (!scenario || !npc) return;

    this.session = {
      island,
      mode,
      scenarioId,
      scenario,
      npc,
      turnIndex: 0,
      mistakes: 0,
      hintsUsed: 0,
      turnPassed: false,
      feedback: null,
      wrongChoiceIds: new Set(),
      selectedTileIds: [],
      hintedTileId: null,
      collectedPhraseIds: new Set(),
      npcExpression: 'neutral',
      playerExpression: 'neutral',
      summary: null,
    };

    this.rootEl.classList.remove('hidden');
    this.render();
    this._speakCurrentLine();
  }

  close() {
    const islandId = this.session?.island?.id || null;
    this.audio.stopSpeech();
    this.session = null;
    this.rootEl.classList.add('hidden');
    this.rootEl.innerHTML = '';
    this.onExit?.(islandId);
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

    if (choice.correct) {
      this.session.turnPassed = true;
      this.session.npcExpression = 'happy';
      this.session.playerExpression = 'happy';
      const phraseIds = turn.phraseIds || [];
      phraseIds.forEach((id) => this.session.collectedPhraseIds.add(id));
      if (phraseIds.length) this.onArchivePhrases?.(phraseIds);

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
      this.session.npcExpression = 'oops';
      this.session.playerExpression = 'oops';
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
    if (this.session.hintedTileId === tileId) this.session.hintedTileId = null;
    this.session.feedback = null;
    this.session.npcExpression = 'neutral';
    this.session.playerExpression = 'neutral';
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
      this.session.npcExpression = 'happy';
      this.session.playerExpression = 'happy';
      const phraseIds = turn.phraseIds || [];
      phraseIds.forEach((id) => this.session.collectedPhraseIds.add(id));
      if (phraseIds.length) this.onArchivePhrases?.(phraseIds);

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
      this.session.npcExpression = 'oops';
      this.session.playerExpression = 'oops';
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
      const result = this.onComplete?.({
        scenarioId: this.session.scenarioId,
        mistakes: this.session.mistakes,
        hintsUsed: this.session.hintsUsed,
        phraseIds: Array.from(this.session.collectedPhraseIds),
      });
      this.session.npcExpression = 'celebrate';
      this.session.playerExpression = 'celebrate';
      this.session.summary = result || { starsEarned: 1, newlyUnlockedIslands: [] };
      this.render();
      return;
    }

    this.session.turnIndex = nextIdx;
    this.session.turnPassed = false;
    this.session.feedback = null;
    this.session.wrongChoiceIds = new Set();
    this.session.selectedTileIds = [];
    this.session.hintedTileId = null;
    this.session.npcExpression = 'neutral';
    this.session.playerExpression = 'neutral';
    this.render();
    this._speakCurrentLine();
  }

  render() {
    if (!this.session) return;
    const state = this.getState();
    const { island, mode, scenario, npc, summary } = this.session;
    const avatar = AVATAR_BY_ID[state.avatarId] || AVATAR_BY_ID.sora;

    const mainEarned = state.scenarioResults?.[island.mainScenarioId]?.stars || 0;
    const bonusEarned = state.scenarioResults?.[island.bonusScenarioId]?.stars || 0;
    const progressPct = summary
      ? 100
      : Math.round(((this.session.turnIndex + (this.session.turnPassed ? 1 : 0)) / scenario.turns.length) * 100);

    const cardHtml = summary
      ? this._renderSummaryCard(island, mode, scenario, npc, summary)
      : this._renderTurnCard(state, scenario, npc);

    this.rootEl.innerHTML = `
      <div class="scene-backdrop" style="background-image:url('${island.sceneImage}')"></div>
      <div class="scene-scrim"></div>

      <div class="scene-layout">
        <header class="scene-topbar">
          <div class="scene-topbar-left">
            <button type="button" class="scene-back-btn" data-scene-action="exit" id="btn-scene-back">
              ← Sky Hub
            </button>
            <div class="scene-title-pill">
              <span>${island.icon}</span>
              <strong>${escapeHtml(island.name)}</strong>
            </div>
            <div class="scene-mode-switch" role="tablist" aria-label="Activity mode">
              <button type="button" class="mode-pill ${mode === 'main' ? 'active' : ''}" data-scene-mode="main" id="btn-scene-mode-main">
                Story ★ ${mainEarned}/3
              </button>
              <button type="button" class="mode-pill ${mode === 'bonus' ? 'active' : ''}" data-scene-mode="bonus" id="btn-scene-mode-bonus">
                Bonus Drill ★ ${bonusEarned}/1
              </button>
            </div>
          </div>

          <div class="scene-topbar-right">
            <div class="scene-progress-wrap" aria-label="Progress">
              <span class="scene-progress-label">${summary ? 'Done' : `${this.session.turnIndex + 1} / ${scenario.turns.length}`}</span>
              <div class="scene-progress-track">
                <div class="scene-progress-fill" style="width:${progressPct}%"></div>
              </div>
            </div>
            <button type="button" class="scene-icon-btn ${state.showEnglish ? 'active' : ''}" data-scene-action="toggle-en" id="btn-scene-en">
              ${state.showEnglish ? 'EN On' : 'EN Off'}
            </button>
            <button type="button" class="scene-icon-btn" data-scene-action="replay" title="Replay Japanese voice">🔊</button>
            <button type="button" class="scene-icon-btn" data-scene-action="replay-slow" title="Play slowly">🐢</button>
          </div>
        </header>

        <div class="scene-stage">
          <div class="stage-character left ${this.session.turnPassed ? 'reacting' : ''}">
            ${renderCharacterPortraitSvg(avatar, { expression: this.session.playerExpression, flip: false })}
            <span class="stage-nametag">${escapeHtml(avatar.name)}</span>
          </div>

          <div class="stage-character right ${!this.session.turnPassed ? 'speaking' : 'reacting'}">
            ${renderCharacterPortraitSvg(npc.appearance, { expression: this.session.npcExpression, flip: true })}
            <span class="stage-nametag">${escapeHtml(npc.name)} • ${escapeHtml(npc.jpName)}</span>
          </div>
        </div>

        <section class="scene-dialogue-card" aria-live="polite">
          ${cardHtml}
        </section>
      </div>
    `;

    this._bindEvents();
  }

  _renderTurnCard(state, scenario, npc) {
    const turn = scenario.turns[this.session.turnIndex];

    let bodyHtml = '';
    if (turn.type === 'choice') {
      const visibleChoices = this.session.turnPassed
        ? turn.choices.filter((c) => c.correct)
        : turn.choices;
      const choicesHtml = visibleChoices
        .map((c) => {
          let cls = '';
          if (this.session.turnPassed && c.correct) cls = 'correct';
          else if (this.session.wrongChoiceIds.has(c.id)) cls = 'wrong';
          return `
            <button type="button" class="choice-btn ${cls}" data-scene-choice="${c.id}" ${this.session.turnPassed ? 'disabled' : ''}>
              ${formatJapaneseHtml(c.jp, state.scriptMode)}
              ${state.showEnglish ? `<span class="choice-en">${escapeHtml(c.jp.en)}</span>` : ''}
            </button>
          `;
        })
        .join('');

      bodyHtml = `
        <p class="prompt-caption"><span>${escapeHtml(turn.prompt)}</span></p>
        <div class="choices-list">${choicesHtml}</div>
      `;
    } else if (turn.type === 'builder') {
      const tileMap = Object.fromEntries(turn.tiles.map((t) => [t.id, t]));
      const trayHtml =
        this.session.selectedTileIds.length === 0
          ? `<span class="builder-placeholder">Tap the blocks in order to say: “${escapeHtml(turn.targetEn)}”</span>`
          : this.session.selectedTileIds
              .map(
                (id) => `
                  <button type="button" class="word-tile selected" data-scene-remove-tile="${id}" ${this.session.turnPassed ? 'disabled' : ''}>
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
            <button type="button" class="word-tile ${used ? 'used' : ''} ${hinted ? 'hinted' : ''}" data-scene-add-tile="${tile.id}" ${used || this.session.turnPassed ? 'disabled' : ''}>
              ${formatTileHtml(tile, state.scriptMode)}
            </button>
          `;
        })
        .join('');

      bodyHtml = `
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
              <button type="button" class="secondary-btn" data-scene-action="builder-hint">💡 Hint</button>
              <button type="button" class="secondary-btn" data-scene-action="builder-clear">Clear</button>
            </div>
            <button type="button" class="primary-btn" data-scene-action="builder-check" ${this.session.selectedTileIds.length === 0 ? 'disabled' : ''}>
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
                ${fb.archivedCount > 0 ? `📖 Saved ${fb.archivedCount} phrase${fb.archivedCount > 1 ? 's' : ''} to Sky Library` : '✓ Great reply'}
              </span>
              <button type="button" class="primary-btn" data-scene-action="next-turn" id="btn-scene-next">
                ${isLast ? 'Finish & Claim ★' : 'Next →'}
              </button>
            </div>
          `
              : ''
          }
        </div>
      `;
    }

    return `
      <div class="scene-npc-line">
        <div class="scene-speaker-chip" style="color:${npc.appearance.outfit}">${escapeHtml(npc.name)}</div>
        ${formatJapaneseHtml(turn.npcLine, state.scriptMode)}
        ${state.showEnglish ? `<div class="en-translation">${escapeHtml(turn.npcLine.en)}</div>` : ''}
      </div>
      ${bodyHtml}
      ${feedbackHtml}
    `;
  }

  _renderSummaryCard(island, mode, scenario, npc, summary) {
    const maxStars = npc.maxStars || 1;
    const filled = '★'.repeat(summary.starsEarned);
    const empty = '☆'.repeat(Math.max(0, maxStars - summary.starsEarned));

    const gateBanners = (summary.newlyUnlockedIslands || [])
      .map(
        (isl) => `
          <div class="gate-unlock-banner">
            <div>
              <strong>✨ New Bridge Unlocked: ${escapeHtml(isl.name)}!</strong>
              <div style="font-size:0.84rem;color:var(--ink-secondary);margin-top:2px;">
                Return to the Sky Hub to watch the ★ ${isl.requiredStars} Star Gate open!
              </div>
            </div>
          </div>
        `
      )
      .join('');

    const otherMode = mode === 'main' ? 'bonus' : 'main';
    const otherLabel = mode === 'main' ? 'Try Bonus Drill (+1 ★)' : 'Play Main Story';

    return `
      <div class="summary-card">
        <div class="summary-stars">${filled}${empty}</div>
        <h2 class="summary-title">${escapeHtml(scenario.title)} Complete!</h2>
        <p class="summary-sub">
          Earned <strong>${summary.starsEarned} / ${maxStars} ★</strong>
          ${this.session.collectedPhraseIds.size > 0 ? `• ${this.session.collectedPhraseIds.size} phrases archived in Sky Library!` : ''}
        </p>
        ${gateBanners}
        <div class="summary-actions">
          <button type="button" class="secondary-btn" data-scene-mode="${otherMode}">${otherLabel}</button>
          <button type="button" class="primary-btn" data-scene-action="exit" id="btn-summary-return">
            Return to Sky Hub →
          </button>
        </div>
      </div>
    `;
  }

  _bindEvents() {
    this.rootEl.querySelectorAll('[data-scene-action]').forEach((el) => {
      el.addEventListener('click', () => {
        const action = el.dataset.sceneAction;
        if (action === 'exit') this.close();
        else if (action === 'replay') this._speakCurrentLine('normal');
        else if (action === 'replay-slow') this._speakCurrentLine('slow');
        else if (action === 'toggle-en') {
          const st = this.getState();
          this.onUpdateSettings?.({ showEnglish: !st.showEnglish });
          this.render();
        } else if (action === 'builder-hint') this._handleBuilderHint();
        else if (action === 'builder-clear') {
          this.session.selectedTileIds = [];
          this.session.feedback = null;
          this.render();
        } else if (action === 'builder-check') this._handleBuilderCheck();
        else if (action === 'next-turn') this._handleNextTurn();
      });
    });

    this.rootEl.querySelectorAll('[data-scene-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!this.session) return;
        this.openIsland(this.session.island.id, el.dataset.sceneMode);
      });
    });

    this.rootEl.querySelectorAll('[data-scene-choice]').forEach((el) => {
      el.addEventListener('click', () => this._handleChoiceClick(el.dataset.sceneChoice));
    });

    this.rootEl.querySelectorAll('[data-scene-add-tile]').forEach((el) => {
      el.addEventListener('click', () => this._handleAddTile(el.dataset.sceneAddTile));
    });

    this.rootEl.querySelectorAll('[data-scene-remove-tile]').forEach((el) => {
      el.addEventListener('click', () => this._handleRemoveTile(el.dataset.sceneRemoveTile));
    });
  }
}
