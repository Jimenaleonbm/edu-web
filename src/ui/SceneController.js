import {
  AVATAR_BY_ID,
  ISLAND_BY_ID,
  SCENARIO_ENTRY_BY_ID,
} from '../data/worldConfig.js';
import { PHRASE_BY_ID, SCENARIOS } from '../data/japaneseContent.js';
import { checkSentenceOrder } from '../engine/gameState.js';
import {
  escapeHtml,
  formatJapaneseHtml,
  formatTileHtml,
} from '../engine/japaneseFormatter.js';

export class SceneController {
  constructor(
    rootEl,
    {
      getState,
      audio,
      onUpdateSettings,
      onArchivePhrases,
      onComplete,
      onExit,
      onNpcSpeak,
      onPlayerReact,
    }
  ) {
    this.rootEl = rootEl;
    this.getState = getState;
    this.audio = audio;
    this.onUpdateSettings = onUpdateSettings;
    this.onArchivePhrases = onArchivePhrases;
    this.onComplete = onComplete;
    this.onExit = onExit;
    this.onNpcSpeak = onNpcSpeak;
    this.onPlayerReact = onPlayerReact;

    this.session = null;
  }

  isOpen() {
    return this.session !== null;
  }

  openIsland(islandId, mode = 'main', { skipWarmup = false } = {}) {
    const island = ISLAND_BY_ID[islandId];
    if (!island || island.type !== 'scenario') return;

    const scenarioId = mode === 'bonus' ? island.bonusScenarioId : island.mainScenarioId;
    const scenario = SCENARIOS[scenarioId];
    const npc = SCENARIO_ENTRY_BY_ID[scenarioId];
    if (!scenario || !npc) return;

    const hasWarmup = !skipWarmup && Array.isArray(scenario.warmup) && scenario.warmup.length > 0;

    this.session = {
      island,
      mode,
      scenarioId,
      scenario,
      npc,
      phase: hasWarmup ? 'warmup' : 'chat', // 'warmup' | 'chat' | 'summary'
      turnIndex: 0,
      mistakes: 0,
      hintsUsed: 0,
      turnPassed: false,
      feedback: null,
      wrongChoiceIds: new Set(),
      selectedTileIds: [],
      hintedTileId: null,
      collectedPhraseIds: new Set(),
      npcMood: 'neutral', // 'neutral' | 'happy' | 'oops' | 'celebrate'
      playerMood: 'neutral',
      summary: null,
    };

    this.rootEl.classList.remove('hidden');
    this.render();
    if (hasWarmup) {
      this.onNpcSpeak?.(islandId, `Konnichiwa!\nLet's practice!`, 'wave');
    } else {
      this._speakCurrentLine();
    }
  }

  close() {
    const islandId = this.session?.island?.id || null;
    this.audio.stopSpeech();
    this.session = null;
    this.rootEl.classList.add('hidden');
    this.rootEl.innerHTML = '';
    this.onExit?.(islandId);
  }

  _startChatFromWarmup() {
    if (!this.session) return;
    this.session.phase = 'chat';
    this.render();
    this._speakCurrentLine();
  }

  _speakCurrentLine(forceRateMode = null) {
    if (!this.session || this.session.phase !== 'chat') return;
    const turn = this.session.scenario.turns[this.session.turnIndex];
    const state = this.getState();
    this.onNpcSpeak?.(this.session.island.id, `${turn.npcLine.romaji}\n${turn.npcLine.kana}`, 'wave');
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
      this.session.npcMood = 'happy';
      this.session.playerMood = 'happy';
      const phraseIds = turn.phraseIds || [];
      phraseIds.forEach((id) => this.session.collectedPhraseIds.add(id));
      if (phraseIds.length) this.onArchivePhrases?.(phraseIds);

      this.session.feedback = {
        ok: true,
        npcJp: choice.feedbackJp,
        tip: choice.tip,
        archivedCount: phraseIds.length,
      };
      this.onPlayerReact?.('cheer', `${choice.jp.romaji}`);
      this.onNpcSpeak?.(this.session.island.id, `${choice.feedbackJp.romaji}`, 'cheer');
      this.audio.playCorrect(state.sfxEnabled);
      this.audio.speakJapanese(choice.feedbackJp, {
        enabled: state.audioEnabled,
        rateMode: state.speechRate,
      });
    } else {
      this.session.mistakes += 1;
      this.session.wrongChoiceIds.add(choiceId);
      this.session.npcMood = 'oops';
      this.session.playerMood = 'oops';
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
    this.session.npcMood = 'neutral';
    this.session.playerMood = 'neutral';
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
      this.session.npcMood = 'happy';
      this.session.playerMood = 'happy';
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
      this.session.npcMood = 'oops';
      this.session.playerMood = 'oops';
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
      this.session.phase = 'summary';
      this.session.npcMood = 'celebrate';
      this.session.playerMood = 'celebrate';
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
    this.session.npcMood = 'neutral';
    this.session.playerMood = 'neutral';
    this.render();
    this._speakCurrentLine();
  }

  _moodBadge(mood) {
    if (mood === 'celebrate') return '🎉';
    if (mood === 'happy') return '✨';
    if (mood === 'oops') return '💡';
    return '';
  }

  render() {
    if (!this.session) return;
    const state = this.getState();
    const { island, mode, scenario, npc, phase, summary } = this.session;
    const avatar = AVATAR_BY_ID[state.avatarId] || AVATAR_BY_ID.sora;

    const mainEarned = state.scenarioResults?.[island.mainScenarioId]?.stars || 0;
    const bonusEarned = state.scenarioResults?.[island.bonusScenarioId]?.stars || 0;
    const progressPct =
      phase === 'summary'
        ? 100
        : phase === 'warmup'
          ? 8
          : Math.round(((this.session.turnIndex + (this.session.turnPassed ? 1 : 0)) / scenario.turns.length) * 100);

    const progressLabel =
      phase === 'summary'
        ? 'Done'
        : phase === 'warmup'
          ? 'Warm-Up'
          : `${this.session.turnIndex + 1} / ${scenario.turns.length}`;

    let cardHtml = '';
    if (phase === 'warmup') {
      cardHtml = this._renderWarmupCard(state, scenario, npc);
    } else if (phase === 'summary') {
      cardHtml = this._renderSummaryCard(island, mode, scenario, npc, summary);
    } else {
      cardHtml = this._renderTurnCard(state, scenario, npc);
    }

    const playerBadge = this._moodBadge(this.session.playerMood);
    const npcBadge = this._moodBadge(this.session.npcMood);

    this.rootEl.innerHTML = `
      <div class="scene-backdrop" style="background-image:url('${island.sceneImage}')"></div>
      <div class="scene-scrim"></div>

      <div class="scene-layout">
        <header class="scene-topbar">
          <div class="scene-topbar-left">
            <button type="button" class="scene-back-btn" data-scene-action="exit" id="btn-scene-back">
              ← Back to Room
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
                Quick Drill ★ ${bonusEarned}/1
              </button>
            </div>
          </div>

          <div class="scene-topbar-right">
            <div class="scene-progress-wrap" aria-label="Progress">
              <span class="scene-progress-label">${progressLabel}</span>
              <div class="scene-progress-track">
                <div class="scene-progress-fill" style="width:${progressPct}%"></div>
              </div>
            </div>
            <button type="button" class="scene-icon-btn ${state.showEnglish ? 'active' : ''}" data-scene-action="toggle-en" id="btn-scene-en">
              ${state.showEnglish ? 'EN On' : 'EN Off'}
            </button>
            ${
              phase === 'chat'
                ? `
              <button type="button" class="scene-icon-btn" data-scene-action="replay" title="Replay Japanese voice">🔊</button>
              <button type="button" class="scene-icon-btn" data-scene-action="replay-slow" title="Play slowly">🐢</button>
            `
                : ''
            }
          </div>
        </header>

        <div class="scene-stage">
          <div class="stage-character left mood-${this.session.playerMood}">
            <div class="portrait-medallion" style="--ring-accent:${avatar.outfit}">
              <img src="${avatar.portrait}" alt="${escapeHtml(avatar.name)}" class="portrait-art" />
              ${playerBadge ? `<span class="mood-bubble">${playerBadge}</span>` : ''}
            </div>
            <span class="stage-nametag">${escapeHtml(avatar.name)}</span>
          </div>

          <div class="stage-character right ${phase === 'chat' && !this.session.turnPassed ? 'speaking' : ''} mood-${this.session.npcMood}">
            <div class="portrait-medallion" style="--ring-accent:${npc.accent}">
              <img src="${npc.portrait}" alt="${escapeHtml(npc.name)}" class="portrait-art" />
              ${npcBadge ? `<span class="mood-bubble">${npcBadge}</span>` : ''}
            </div>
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

  _renderWarmupCard(state, scenario, npc) {
    const itemsHtml = scenario.warmup
      .map((item) => {
        const phrase = PHRASE_BY_ID[item.phraseId];
        if (!phrase) return '';
        const glossHtml = item.words
          .map(
            (w) => `
              <span class="gloss-chip">
                <strong>${escapeHtml(w.romaji)}</strong>
                <span>${escapeHtml(w.en)}</span>
              </span>
            `
          )
          .join('<span class="gloss-plus">+</span>');

        return `
          <button type="button" class="warmup-tile" data-warmup-speak="${phrase.id}">
            <div class="warmup-top">
              <div>
                ${formatJapaneseHtml(phrase.jp, state.scriptMode)}
                <div class="warmup-en">${escapeHtml(phrase.jp.en)}</div>
              </div>
              <span class="warmup-audio-icon" aria-hidden="true">🔊</span>
            </div>
            <div class="warmup-gloss-row">${glossHtml}</div>
          </button>
        `;
      })
      .join('');

    return `
      <div class="warmup-panel">
        <div class="warmup-header">
          <div>
            <span class="scene-speaker-chip" style="color:${npc.accent}">Quick Warm-Up • Zero Japanese Needed</span>
            <h3 class="warmup-title">Tap any phrase to hear it, then practice with ${escapeHtml(npc.name)}!</h3>
          </div>
          <button type="button" class="primary-btn" data-scene-action="start-chat" id="btn-warmup-start">
            Start Chat →
          </button>
        </div>
        <div class="warmup-grid">${itemsHtml}</div>
      </div>
    `;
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
        ${this.session.turnPassed ? '' : `<div class="builder-bank" id="builder-bank">${bankHtml}</div>`}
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
              Check Answer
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
                ${fb.archivedCount > 0 ? `📖 Saved to Hillside Library Archive` : '✓ Great reply'}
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
        <div class="in-room-speaker-row">
          <img src="${npc.portrait}" alt="${escapeHtml(npc.name)}" class="in-room-portrait-mini" />
          <div style="flex:1;min-width:0;">
            <div class="scene-speaker-chip" style="color:${npc.accent}">${escapeHtml(npc.name)} • ${escapeHtml(npc.jpName)}</div>
            ${formatJapaneseHtml(turn.npcLine, state.scriptMode)}
            ${state.showEnglish ? `<div class="en-translation">${escapeHtml(turn.npcLine.en)}</div>` : ''}
          </div>
        </div>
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
            <strong>🗺️ New Street Unlocked: ${escapeHtml(isl.name)}!</strong>
            <div style="font-size:0.84rem;color:var(--ink-secondary);margin-top:2px;">
              Open the Town Map or walk from Town Square to explore!
            </div>
          </div>
        `
      )
      .join('');

    const wardrobeBanners = (summary.newlyUnlockedWardrobe || [])
      .map(
        (item) => `
          <div class="gate-unlock-banner" style="background:#fff0f6;border-color:#e06384;">
            <strong>🎒 Wardrobe Unlocked: ${item.icon} ${escapeHtml(item.name)}!</strong>
            <div style="font-size:0.84rem;color:var(--ink-secondary);margin-top:2px;">
              Open your Wardrobe in the bottom toolbar to try it on!
            </div>
          </div>
        `
      )
      .join('');

    const otherMode = mode === 'main' ? 'bonus' : 'main';
    const otherLabel = mode === 'main' ? 'Try Quick Bonus Drill (+1 ★)' : 'Play Main Story';

    return `
      <div class="summary-card">
        <div class="summary-stars">${filled}${empty}</div>
        <h2 class="summary-title">${escapeHtml(scenario.title)} Complete!</h2>
        <p class="summary-sub">
          Earned <strong>${summary.starsEarned} / ${maxStars} ★</strong>
          ${this.session.collectedPhraseIds.size > 0 ? `• ${this.session.collectedPhraseIds.size} phrases saved to Hillside Library!` : ''}
        </p>
        ${gateBanners}
        ${wardrobeBanners}
        <div class="summary-actions">
          <button type="button" class="secondary-btn" data-scene-mode="${otherMode}">${otherLabel}</button>
          <button type="button" class="primary-btn" data-scene-action="exit" id="btn-summary-return">
            Back to Room →
          </button>
        </div>
      </div>
    `;
  }

  _bindEvents() {
    const state = this.getState();

    this.rootEl.querySelectorAll('[data-warmup-speak]').forEach((el) => {
      el.addEventListener('click', () => {
        const phrase = PHRASE_BY_ID[el.dataset.warmupSpeak];
        if (phrase) {
          this.audio.speakJapanese(phrase.jp, { enabled: true, rateMode: state.speechRate });
        }
      });
    });

    this.rootEl.querySelectorAll('[data-scene-action]').forEach((el) => {
      el.addEventListener('click', () => {
        const action = el.dataset.sceneAction;
        if (action === 'exit') this.close();
        else if (action === 'start-chat') this._startChatFromWarmup();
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
