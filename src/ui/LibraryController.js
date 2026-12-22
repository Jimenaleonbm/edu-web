import { ISLAND_BY_ID, SCENE_IMAGES } from '../data/worldConfig.js';
import { KANA_ROWS, PHRASES, PHRASE_BY_ID, STUDY_MODULES } from '../data/japaneseContent.js';
import { escapeHtml, formatJapaneseHtml } from '../engine/japaneseFormatter.js';

export class LibraryController {
  constructor(backdropEl, contentEl, { getState, audio, onMarkStudied, onToggleMastered, onSaveNote, onClose }) {
    this.backdropEl = backdropEl;
    this.contentEl = contentEl;
    this.getState = getState;
    this.audio = audio;
    this.onMarkStudied = onMarkStudied;
    this.onToggleMastered = onToggleMastered;
    this.onSaveNote = onSaveNote;
    this.onClose = onClose;

    this.activeTab = 'study';
    this.kanaScript = 'hiragana';
    this.archiveFilter = 'all';
    this.archiveSearch = '';
    this.flashcardMode = false;
    this.flashcardIndex = 0;
    this.flashcardFlipped = false;
    this.openState = false;
    this.openedFromPortal = false;
  }

  isOpen() {
    return this.openState;
  }

  open(initialTab = 'study', { fromPortal = false } = {}) {
    this.activeTab = initialTab;
    this.flashcardMode = false;
    this.openState = true;
    this.openedFromPortal = fromPortal;
    this.backdropEl.classList.remove('hidden');
    this.render();
  }

  close() {
    const wasPortal = this.openedFromPortal;
    this.audio.stopSpeech();
    this.openState = false;
    this.openedFromPortal = false;
    this.backdropEl.classList.add('hidden');
    this.onClose?.({ fromPortal: wasPortal });
  }

  render() {
    if (!this.openState) return;
    const state = this.getState();
    const archivedCount = (state.archivedPhraseIds || []).length;
    const studiedCount = (state.studiedLessonIds || []).length;

    const bodyHtml =
      this.activeTab === 'study'
        ? this._renderStudyTab(state)
        : this.activeTab === 'kana'
          ? this._renderKanaTab()
          : this._renderArchiveTab(state);

    this.contentEl.innerHTML = `
      <div class="library-hero" style="background-image:url('${SCENE_IMAGES.library}')">
        <div class="library-hero-scrim"></div>
        <div class="library-hero-content">
          <div>
            <h2>📚 Hillside Library &amp; Learning Archive</h2>
            <p>Study core Japanese patterns, tap Kana to hear pronunciation, and review archived phrases.</p>
          </div>
          <button type="button" class="scene-back-btn" data-lib-action="close" id="btn-close-library">
            ← Town Map
          </button>
        </div>
      </div>

      <div class="library-tabs" role="tablist">
        <button type="button" role="tab" class="lib-tab ${this.activeTab === 'study' ? 'active' : ''}" data-lib-tab="study" id="tab-lib-study">
          Study Guides (${studiedCount}/${STUDY_MODULES.length})
        </button>
        <button type="button" role="tab" class="lib-tab ${this.activeTab === 'kana' ? 'active' : ''}" data-lib-tab="kana" id="tab-lib-kana">
          Kana Sound Chart
        </button>
        <button type="button" role="tab" class="lib-tab ${this.activeTab === 'archive' ? 'active' : ''}" data-lib-tab="archive" id="tab-lib-archive">
          Learning Archive (${archivedCount}/${PHRASES.length})
        </button>
      </div>

      <div class="library-body">
        ${bodyHtml}
      </div>
    `;

    this._bindEvents();
  }

  _renderStudyTab(state) {
    return `
      <div class="lesson-list">
        ${STUDY_MODULES.map((mod) => {
          const studied = (state.studiedLessonIds || []).includes(mod.id);
          const examplesHtml = mod.examples
            .map((pid) => PHRASE_BY_ID[pid])
            .filter(Boolean)
            .map(
              (phrase) => `
                <div class="example-row">
                  <div>
                    ${formatJapaneseHtml(phrase.jp, state.scriptMode)}
                    <div class="example-en">${escapeHtml(phrase.jp.en)}</div>
                  </div>
                  <button type="button" class="tool-chip" data-speak-phrase="${phrase.id}">🔊 Listen</button>
                </div>
              `
            )
            .join('');

          return `
            <article class="lesson-card">
              <div class="lesson-head">
                <div>
                  <h3>${escapeHtml(mod.title)}</h3>
                  <div class="lesson-jp-sub">${escapeHtml(mod.jpSubtitle)}</div>
                </div>
                <button type="button" class="tool-chip ${studied ? 'active' : ''}" data-mark-lesson="${mod.id}">
                  ${studied ? '✓ Studied' : 'Mark Studied'}
                </button>
              </div>
              <p class="lesson-summary">${escapeHtml(mod.summary)}</p>
              <ul class="lesson-rules">
                ${mod.keyRules.map((rule) => `<li>${escapeHtml(rule)}</li>`).join('')}
              </ul>
              <div class="lesson-examples">${examplesHtml}</div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  _renderKanaTab() {
    return `
      <div class="kana-toolbar">
        <div class="segmented-control" role="group" aria-label="Kana script selector">
          <button type="button" class="seg-btn ${this.kanaScript === 'hiragana' ? 'active' : ''}" data-kana-script="hiragana">
            Hiragana (ひらがな)
          </button>
          <button type="button" class="seg-btn ${this.kanaScript === 'katakana' ? 'active' : ''}" data-kana-script="katakana">
            Katakana (カタカナ)
          </button>
        </div>
        <span style="font-size:0.84rem;color:var(--ink-secondary);">Click any character to hear its Japanese pronunciation.</span>
      </div>

      <div class="kana-grid">
        ${KANA_ROWS.map(
          (row) => `
            <div class="kana-row">
              <div class="kana-row-label">${escapeHtml(row.label)}</div>
              ${row.cells
                .map((cell) => {
                  if (!cell) return `<div class="kana-empty"></div>`;
                  const glyph = this.kanaScript === 'hiragana' ? cell.h : cell.k;
                  return `
                    <button type="button" class="kana-cell" data-speak-kana="${escapeHtml(glyph)}">
                      <span class="kana-char">${escapeHtml(glyph)}</span>
                      <span class="kana-romaji">${escapeHtml(cell.r)}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          `
        ).join('')}
      </div>
    `;
  }

  _getFilteredArchivePhrases(state) {
    const unlockedSet = new Set(state.archivedPhraseIds || []);
    const query = this.archiveSearch.trim().toLowerCase();
    return PHRASES.filter((p) => {
      if (!unlockedSet.has(p.id)) return false;
      if (this.archiveFilter !== 'all' && p.islandId !== this.archiveFilter) return false;
      if (!query) return true;
      return (
        p.jp.romaji.toLowerCase().includes(query) ||
        p.jp.kana.includes(query) ||
        p.jp.en.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
      );
    });
  }

  _renderArchiveTab(state) {
    const archivedAll = PHRASES.filter((p) => (state.archivedPhraseIds || []).includes(p.id));
    if (archivedAll.length === 0) {
      return `
        <div class="empty-archive">
          <h3>Your Learning Archive is Ready!</h3>
          <p>Step into Matcha Café across the West bridge to practice your first phrases—everything you learn is archived here automatically.</p>
          <button type="button" class="primary-btn" data-lib-tab="study">Browse Study Guides First</button>
        </div>
      `;
    }

    if (this.flashcardMode) {
      const idx = ((this.flashcardIndex % archivedAll.length) + archivedAll.length) % archivedAll.length;
      const card = archivedAll[idx];
      const isMastered = (state.masteredPhraseIds || []).includes(card.id);
      const island = ISLAND_BY_ID[card.islandId];

      return `
        <div class="flashcard-stage">
          <div style="display:flex;justify-content:space-between;align-items:center;width:min(560px,100%);">
            <button type="button" class="secondary-btn" data-lib-action="exit-flashcards">← Back to Archive</button>
            <span style="font-size:0.84rem;font-weight:700;color:var(--ink-secondary);">Card ${idx + 1} of ${archivedAll.length}</span>
          </div>

          <div class="flashcard-box" data-lib-action="flip-card" role="button" tabindex="0">
            <span class="meta-tag" style="margin-bottom:12px;">${island ? `${island.icon} ${escapeHtml(island.name)}` : ''} • ${escapeHtml(card.category)}</span>
            ${formatJapaneseHtml(card.jp, state.scriptMode)}
            ${
              this.flashcardFlipped
                ? `
                  <div class="flashcard-answer">
                    <strong style="font-size:1.08rem;">${escapeHtml(card.jp.en)}</strong>
                    <p style="margin:8px 0 0;font-size:0.84rem;color:var(--ink-secondary);line-height:1.45;">${escapeHtml(card.grammarNote)}</p>
                  </div>
                `
                : `<p style="margin-top:16px;font-size:0.82rem;color:var(--ink-muted);">Click card to reveal meaning &amp; grammar tip</p>`
            }
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="secondary-btn" data-lib-action="prev-card">← Prev</button>
            <button type="button" class="tool-chip" data-speak-phrase="${card.id}">🔊 Speak</button>
            <button type="button" class="tool-chip ${isMastered ? 'active' : ''}" data-toggle-mastered="${card.id}">
              ${isMastered ? '✓ Mastered' : 'Mark Mastered'}
            </button>
            <button type="button" class="primary-btn" data-lib-action="next-card">Next Card →</button>
          </div>
        </div>
      `;
    }

    const filtered = this._getFilteredArchivePhrases(state);
    const filterButtons = [
      { id: 'all', label: `All (${archivedAll.length})` },
      { id: 'cafe', label: '🍵 Café' },
      { id: 'market', label: '🏮 Market' },
      { id: 'station', label: '🚆 Station' },
    ]
      .map(
        (f) =>
          `<button type="button" class="tool-chip ${this.archiveFilter === f.id ? 'active' : ''}" data-archive-filter="${f.id}">${f.label}</button>`
      )
      .join('');

    return `
      <div class="archive-toolbar">
        <div class="archive-filters">${filterButtons}</div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input type="search" id="archive-search-input" class="search-input" placeholder="Search Japanese or English..." value="${escapeHtml(this.archiveSearch)}" />
          <button type="button" class="primary-btn" data-lib-action="start-flashcards" id="btn-start-flashcards">
            🃏 Flashcard Review
          </button>
        </div>
      </div>

      <div class="archive-list">
        ${
          filtered.length === 0
            ? `<div class="empty-archive"><p>No archived phrases match that filter yet.</p></div>`
            : filtered
                .map((phrase) => {
                  const island = ISLAND_BY_ID[phrase.islandId];
                  const mastered = (state.masteredPhraseIds || []).includes(phrase.id);
                  const note = state.archiveNotes?.[phrase.id] || '';
                  return `
                    <article class="archive-item ${mastered ? 'mastered' : ''}">
                      <div class="archive-item-head">
                        <div>
                          ${formatJapaneseHtml(phrase.jp, state.scriptMode)}
                          <div style="font-size:0.9rem;font-weight:600;margin-top:4px;">${escapeHtml(phrase.jp.en)}</div>
                          <div class="archive-meta-row">
                            <span class="meta-tag">${island ? `${island.icon} ${escapeHtml(island.name)}` : ''}</span>
                            <span class="meta-tag">${escapeHtml(phrase.category)}</span>
                          </div>
                        </div>
                        <div style="display:flex;gap:6px;flex-shrink:0;">
                          <button type="button" class="tool-chip" data-speak-phrase="${phrase.id}">🔊</button>
                          <button type="button" class="tool-chip ${mastered ? 'active' : ''}" data-toggle-mastered="${phrase.id}">
                            ${mastered ? '✓ Mastered' : 'Master'}
                          </button>
                        </div>
                      </div>
                      <p style="margin:8px 0 0;font-size:0.82rem;color:var(--ink-secondary);line-height:1.45;">
                        <strong>Note:</strong> ${escapeHtml(phrase.grammarNote)}
                      </p>
                      <input
                        type="text"
                        class="archive-note-input"
                        data-note-phrase="${phrase.id}"
                        placeholder="Add your own study note (auto-saved)..."
                        value="${escapeHtml(note)}"
                      />
                    </article>
                  `;
                })
                .join('')
        }
      </div>
    `;
  }

  _bindEvents() {
    const state = this.getState();

    this.contentEl.querySelector('[data-lib-action="close"]')?.addEventListener('click', () => this.close());

    this.contentEl.querySelectorAll('[data-lib-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.libTab;
        this.flashcardMode = false;
        this.render();
      });
    });

    this.contentEl.querySelectorAll('[data-mark-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onMarkStudied?.(btn.dataset.markLesson);
        this.render();
      });
    });

    this.contentEl.querySelectorAll('[data-kana-script]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.kanaScript = btn.dataset.kanaScript;
        this.render();
      });
    });

    this.contentEl.querySelectorAll('[data-speak-kana]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.speakJapanese(btn.dataset.speakKana, { enabled: true, rateMode: state.speechRate });
      });
    });

    this.contentEl.querySelectorAll('[data-speak-phrase]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const phrase = PHRASE_BY_ID[btn.dataset.speakPhrase];
        if (phrase) this.audio.speakJapanese(phrase.jp, { enabled: true, rateMode: state.speechRate });
      });
    });

    this.contentEl.querySelectorAll('[data-archive-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.archiveFilter = btn.dataset.archiveFilter;
        this.render();
      });
    });

    const searchEl = this.contentEl.querySelector('#archive-search-input');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        this.archiveSearch = e.target.value;
        const caret = e.target.selectionStart;
        this.render();
        const nextInput = this.contentEl.querySelector('#archive-search-input');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(caret, caret);
        }
      });
    }

    this.contentEl.querySelectorAll('[data-toggle-mastered]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onToggleMastered?.(btn.dataset.toggleMastered);
        this.render();
      });
    });

    this.contentEl.querySelectorAll('[data-note-phrase]').forEach((input) => {
      input.addEventListener('change', (e) => {
        this.onSaveNote?.(input.dataset.notePhrase, e.target.value);
      });
    });

    this.contentEl.querySelector('[data-lib-action="start-flashcards"]')?.addEventListener('click', () => {
      this.flashcardMode = true;
      this.flashcardIndex = 0;
      this.flashcardFlipped = false;
      this.render();
    });

    this.contentEl.querySelector('[data-lib-action="exit-flashcards"]')?.addEventListener('click', () => {
      this.flashcardMode = false;
      this.render();
    });

    this.contentEl.querySelector('[data-lib-action="flip-card"]')?.addEventListener('click', () => {
      this.flashcardFlipped = !this.flashcardFlipped;
      this.render();
    });

    this.contentEl.querySelector('[data-lib-action="next-card"]')?.addEventListener('click', () => {
      this.flashcardIndex += 1;
      this.flashcardFlipped = false;
      this.render();
    });

    this.contentEl.querySelector('[data-lib-action="prev-card"]')?.addEventListener('click', () => {
      this.flashcardIndex -= 1;
      this.flashcardFlipped = false;
      this.render();
    });
  }
}
