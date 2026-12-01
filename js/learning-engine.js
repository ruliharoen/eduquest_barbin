/**
 * Lesson Rendering & Interactive Activity Framework (Phase 2).
 * Implements EduQuest's learning flow:
 * Intro & Objective -> Visual Explanation -> Interactive Activity -> Practice -> Challenge -> Completion
 */

import { escapeHtml } from './progress.js';
import { mountQuizEngine } from './quiz-engine.js';
import { playCelebration, playClick, playCorrect, playWrong } from './sound.js';
import { renderVisual } from './visuals.js';

const LESSON_STAGES = [
  { id: 'intro', label: 'Pengantar', icon: '🎯' },
  { id: 'explain', label: 'Belajar', icon: '💡' },
  { id: 'activity', label: 'Main', icon: '🎮' },
  { id: 'practice', label: 'Latihan', icon: '✏️' },
  { id: 'challenge', label: 'Tantangan', icon: '⚡' },
  { id: 'complete', label: 'Selesai', icon: '🎁' }
];

/* ==========================================================================
   Interactive Activity Framework
   ========================================================================== */

function mountCountGroupActivity(container, activity, onDone) {
  const targetCount = Math.max(1, Number(activity.targetCount) || 10);
  const totalItems = Math.max(targetCount, Number(activity.totalItems) || targetCount);
  const itemEmoji = activity.itemEmoji || '🍎';
  const groupSize = Number(activity.groupSize) || 10;
  let pickedIndices = new Set();
  let completed = false;

  function render() {
    const picked = pickedIndices.size;
    const tens = Math.floor(picked / groupSize);
    const ones = picked % groupSize;

    const gridHtml = Array.from({ length: totalItems }, (_, idx) => {
      const isPicked = pickedIndices.has(idx);
      return `
        <button
          type="button"
          class="tap-token ${isPicked ? 'is-picked' : ''}"
          data-token-idx="${idx}"
          aria-pressed="${isPicked ? 'true' : 'false'}"
          aria-label="Benda ${idx + 1}"
          ${completed ? 'disabled' : ''}
        >${escapeHtml(itemEmoji)}</button>
      `;
    }).join('');

    container.innerHTML = `
      <div class="activity-card card">
        <span class="chip chip--xp">🎮 Aktivitas Interaktif</span>
        <h2 class="activity-card__title">${escapeHtml(activity.title || 'Ayo Berhitung!')}</h2>
        <p class="activity-card__desc">${escapeHtml(activity.instructions || `Ketuk tepat ${targetCount} benda untuk menghitung bersama!`)}</p>

        <div class="activity-counter-bar">
          <div class="stat-pill stat-pill--grade">Dipilih: <strong>${picked} / ${targetCount}</strong></div>
          <div class="stat-pill">Puluhan: <strong>${tens}</strong> • Satuan: <strong>${ones}</strong></div>
        </div>

        <div class="tap-grid">${gridHtml}</div>

        <div class="activity-actions">
          <button type="button" class="btn btn--ghost btn--sm" id="act-reset-btn" ${completed ? 'disabled' : ''}>🔄 Ulangi</button>
          <button type="button" class="btn btn--primary" id="act-check-btn" ${completed ? 'disabled' : ''}>Periksa Hitungan ✓</button>
        </div>

        <div id="act-feedback" aria-live="polite"></div>
      </div>
    `;

    container.querySelectorAll('[data-token-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-token-idx'));
        if (pickedIndices.has(idx)) {
          pickedIndices.delete(idx);
        } else {
          pickedIndices.add(idx);
        }
        playClick();
        render();
      });
    });

    container.querySelector('#act-reset-btn')?.addEventListener('click', () => {
      playClick();
      pickedIndices = new Set();
      render();
    });

    container.querySelector('#act-check-btn')?.addEventListener('click', () => {
      const feedbackEl = container.querySelector('#act-feedback');
      if (pickedIndices.size === targetCount) {
        completed = true;
        playCorrect();
        render();
        const freshFeedback = container.querySelector('#act-feedback');
        if (freshFeedback) {
          freshFeedback.innerHTML = `
            <div class="quiz-feedback quiz-feedback--correct" style="margin-top: 1rem;">
              <div class="quiz-feedback__icon">🎉</div>
              <div class="quiz-feedback__body">
                <strong class="quiz-feedback__title">Tepat Sekali!</strong>
                <p class="quiz-feedback__text">${escapeHtml(activity.successMessage || `Kamu berhasil menghitung ${targetCount} (${tens} puluhan dan ${ones} satuan)!`)}</p>
              </div>
              <button type="button" class="btn btn--secondary" id="act-continue-btn">Lanjut ke Latihan →</button>
            </div>
          `;
          freshFeedback.querySelector('#act-continue-btn')?.addEventListener('click', () => {
            playClick();
            onDone();
          });
        }
      } else {
        playWrong();
        if (feedbackEl) {
          feedbackEl.innerHTML = `
            <div class="quiz-feedback quiz-feedback--wrong" style="margin-top: 1rem;">
              <div class="quiz-feedback__icon">💡</div>
              <div class="quiz-feedback__body">
                <strong class="quiz-feedback__title">Hitung lagi yuk!</strong>
                <p class="quiz-feedback__text">Kamu baru memilih ${pickedIndices.size} benda. Coba pilih tepat ${targetCount} benda ya.</p>
              </div>
            </div>
          `;
        }
      }
    });
  }

  render();
}

function mountMatchPairsActivity(container, activity, onDone) {
  const pairs = Array.isArray(activity.pairs) ? activity.pairs : [];
  if (pairs.length === 0) {
    onDone();
    return;
  }

  const leftItems = pairs.map((p, idx) => ({ id: String(idx), text: p.left, emoji: p.leftEmoji || '' }));
  const rightItems = [...pairs.map((p, idx) => ({ id: String(idx), text: p.right, emoji: p.rightEmoji || '' }))].reverse();

  let selectedLeftId = null;
  const matchedIds = new Set();
  let feedbackText = '';
  let feedbackOk = false;

  function render() {
    const allMatched = matchedIds.size === pairs.length;

    container.innerHTML = `
      <div class="activity-card card">
        <span class="chip chip--xp">🎮 Aktivitas Mencocokkan</span>
        <h2 class="activity-card__title">${escapeHtml(activity.title || 'Cocokkan Pasangan')}</h2>
        <p class="activity-card__desc">${escapeHtml(activity.instructions || 'Ketuk satu kartu di kiri, lalu ketuk pasangannya di kanan!')}</p>

        <div class="match-columns">
          <div class="match-col">
            ${leftItems
              .map((item) => {
                const isMatched = matchedIds.has(item.id);
                const isSelected = selectedLeftId === item.id;
                return `
                  <button
                    type="button"
                    class="match-tile ${isMatched ? 'is-matched' : ''} ${isSelected ? 'is-selected' : ''}"
                    data-left-id="${escapeHtml(item.id)}"
                    ${isMatched ? 'disabled' : ''}
                  >
                    ${item.emoji ? `<span aria-hidden="true">${escapeHtml(item.emoji)}</span>` : ''}
                    <span>${escapeHtml(item.text)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
          <div class="match-col">
            ${rightItems
              .map((item) => {
                const isMatched = matchedIds.has(item.id);
                return `
                  <button
                    type="button"
                    class="match-tile ${isMatched ? 'is-matched' : ''}"
                    data-right-id="${escapeHtml(item.id)}"
                    ${isMatched ? 'disabled' : ''}
                  >
                    ${item.emoji ? `<span aria-hidden="true">${escapeHtml(item.emoji)}</span>` : ''}
                    <span>${escapeHtml(item.text)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        ${feedbackText ? `
          <div class="quiz-feedback ${feedbackOk ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}" style="margin-top: 1rem;" role="status" aria-live="polite">
            <div class="quiz-feedback__icon">${feedbackOk ? '🎉' : '💡'}</div>
            <div class="quiz-feedback__body">
              <strong class="quiz-feedback__title">${escapeHtml(feedbackText)}</strong>
            </div>
            ${allMatched ? '<button type="button" class="btn btn--secondary" id="act-continue-btn">Lanjut ke Latihan →</button>' : ''}
          </div>
        ` : ''}
      </div>
    `;

    container.querySelectorAll('[data-left-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedLeftId = btn.getAttribute('data-left-id');
        feedbackText = '';
        playClick();
        render();
      });
    });

    container.querySelectorAll('[data-right-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!selectedLeftId) {
          feedbackText = 'Pilih dulu satu kartu di sebelah kiri ya!';
          feedbackOk = false;
          render();
          return;
        }
        const rightId = btn.getAttribute('data-right-id');
        if (rightId === selectedLeftId) {
          matchedIds.add(rightId);
          selectedLeftId = null;
          feedbackOk = true;
          feedbackText = matchedIds.size === pairs.length
            ? (activity.successMessage || 'Hore! Semua pasangan berhasil dicocokkan!')
            : 'Cocok! Ayo lanjutkan pasangan berikutnya.';
          playCorrect();
        } else {
          selectedLeftId = null;
          feedbackOk = false;
          feedbackText = 'Belum cocok, coba perhatikan lagi dan pilih pasangan yang tepat!';
          playWrong();
        }
        render();
      });
    });

    container.querySelector('#act-continue-btn')?.addEventListener('click', () => {
      playClick();
      onDone();
    });
  }

  render();
}

function mountSequenceBuilderActivity(container, activity, onDone) {
  const tiles = Array.isArray(activity.tiles) ? activity.tiles : [];
  const targetSequence = Array.isArray(activity.targetSequence) ? activity.targetSequence : [];
  let chosenIndices = [];
  let completed = false;
  let errorMsg = '';

  function render() {
    const builtText = chosenIndices.map((idx) => tiles[idx]).join(activity.joinWith ?? ' ');

    container.innerHTML = `
      <div class="activity-card card">
        <span class="chip chip--xp">🎮 Aktivitas Susun Urutan</span>
        <h2 class="activity-card__title">${escapeHtml(activity.title || 'Susun Urutan')}</h2>
        <p class="activity-card__desc">${escapeHtml(activity.instructions || 'Ketuk kepingan secara berurutan.')}</p>

        <div class="sequence-tray" aria-live="polite">
          ${builtText ? `<strong>${escapeHtml(builtText)}</strong>` : '<span class="form-hint">Ketuk kartu di bawah untuk menyusun...</span>'}
        </div>

        <div class="sequence-tiles">
          ${tiles
            .map((tile, idx) => {
              const used = chosenIndices.includes(idx);
              return `
                <button
                  type="button"
                  class="btn ${used ? 'btn--ghost' : 'btn--yellow'} btn--sm"
                  data-tile-idx="${idx}"
                  ${used || completed ? 'disabled' : ''}
                >${escapeHtml(tile)}</button>
              `;
            })
            .join('')}
        </div>

        <div class="activity-actions">
          <button type="button" class="btn btn--ghost btn--sm" id="seq-reset-btn" ${completed ? 'disabled' : ''}>🔄 Ulangi</button>
          <button type="button" class="btn btn--primary" id="seq-check-btn" ${completed || chosenIndices.length === 0 ? 'disabled' : ''}>Periksa Susunan ✓</button>
        </div>

        ${completed ? `
          <div class="quiz-feedback quiz-feedback--correct" style="margin-top: 1rem;">
            <div class="quiz-feedback__icon">🎉</div>
            <div class="quiz-feedback__body">
              <strong class="quiz-feedback__title">Susunan Benar!</strong>
              <p class="quiz-feedback__text">${escapeHtml(activity.successMessage || 'Hebat! Urutannya sudah tepat.')}</p>
            </div>
            <button type="button" class="btn btn--secondary" id="act-continue-btn">Lanjut ke Latihan →</button>
          </div>
        ` : errorMsg ? `
          <div class="quiz-feedback quiz-feedback--wrong" style="margin-top: 1rem;">
            <div class="quiz-feedback__icon">💡</div>
            <div class="quiz-feedback__body">
              <strong class="quiz-feedback__title">Coba susun lagi ya!</strong>
              <p class="quiz-feedback__text">${escapeHtml(errorMsg)}</p>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    container.querySelectorAll('[data-tile-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        chosenIndices.push(Number(btn.getAttribute('data-tile-idx')));
        errorMsg = '';
        playClick();
        render();
      });
    });

    container.querySelector('#seq-reset-btn')?.addEventListener('click', () => {
      chosenIndices = [];
      errorMsg = '';
      playClick();
      render();
    });

    container.querySelector('#seq-check-btn')?.addEventListener('click', () => {
      const chosenValues = chosenIndices.map((idx) => tiles[idx]);
      const isMatch = chosenValues.length === targetSequence.length
        && chosenValues.every((val, i) => val === targetSequence[i]);

      if (isMatch) {
        completed = true;
        errorMsg = '';
        playCorrect();
      } else {
        errorMsg = 'Urutannya belum pas. Tekan Ulangi lalu susun pelan-pelan ya.';
        playWrong();
      }
      render();
    });

    container.querySelector('#act-continue-btn')?.addEventListener('click', () => {
      playClick();
      onDone();
    });
  }

  render();
}

function mountClassifyBinsActivity(container, activity, onDone) {
  const bins = Array.isArray(activity.bins) ? activity.bins : [];
  const items = Array.isArray(activity.items) ? activity.items : [];
  if (bins.length === 0 || items.length === 0) {
    onDone();
    return;
  }

  let currentIdx = 0;
  let feedbackText = '';
  let feedbackOk = false;

  function render() {
    const doneAll = currentIdx >= items.length;
    const currentItem = items[currentIdx];

    container.innerHTML = `
      <div class="activity-card card">
        <span class="chip chip--xp">🎮 Aktivitas Kelompokkan</span>
        <h2 class="activity-card__title">${escapeHtml(activity.title || 'Kelompokkan Benda')}</h2>
        <p class="activity-card__desc">${escapeHtml(activity.instructions || 'Pilih kotak yang sesuai untuk setiap benda.')}</p>

        ${!doneAll ? `
          <div class="classify-focus">
            <div class="classify-focus__emoji" aria-hidden="true">${escapeHtml(currentItem.emoji || '⭐')}</div>
            <div class="classify-focus__label">${escapeHtml(currentItem.label)}</div>
            <span class="chip">Kartu ${currentIdx + 1} dari ${items.length}</span>
          </div>

          <div class="classify-bins">
            ${bins
              .map(
                (bin) => `
                  <button type="button" class="btn btn--ghost classify-bin-btn" data-bin-id="${escapeHtml(bin.id)}">
                    <span style="font-size:1.4rem;" aria-hidden="true">${escapeHtml(bin.emoji || '📦')}</span>
                    <span>${escapeHtml(bin.label)}</span>
                  </button>
                `
              )
              .join('')}
          </div>
        ` : ''}

        ${feedbackText ? `
          <div class="quiz-feedback ${feedbackOk ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}" style="margin-top: 1rem;" role="status" aria-live="polite">
            <div class="quiz-feedback__icon">${feedbackOk ? '🎉' : '💡'}</div>
            <div class="quiz-feedback__body">
              <strong class="quiz-feedback__title">${escapeHtml(feedbackText)}</strong>
            </div>
            ${doneAll ? '<button type="button" class="btn btn--secondary" id="act-continue-btn">Lanjut ke Latihan →</button>' : ''}
          </div>
        ` : ''}
      </div>
    `;

    container.querySelectorAll('[data-bin-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pickedBin = btn.getAttribute('data-bin-id');
        if (pickedBin === currentItem.binId) {
          currentIdx += 1;
          feedbackOk = true;
          feedbackText = currentIdx >= items.length
            ? (activity.successMessage || 'Keren! Semua kartu berhasil kamu kelompokkan dengan tepat!')
            : (currentItem.feedback || 'Benar! Lanjut ke kartu berikutnya.');
          playCorrect();
        } else {
          feedbackOk = false;
          feedbackText = 'Hmm, coba pikirkan lagi. Termasuk kelompok mana benda ini?';
          playWrong();
        }
        render();
      });
    });

    container.querySelector('#act-continue-btn')?.addEventListener('click', () => {
      playClick();
      onDone();
    });
  }

  render();
}

function mountInteractiveActivity(container, activity, onDone) {
  if (!activity || !activity.type || activity.type === 'phase2-preview') {
    container.innerHTML = `
      <div class="activity-card card">
        <span class="chip chip--xp">🎮 Aktivitas Interaktif</span>
        <h2 class="activity-card__title">${escapeHtml(activity?.title || 'Aktivitas Topik')}</h2>
        <p class="activity-card__desc">${escapeHtml(activity?.description || 'Aktivitas interaktif lengkap untuk topik ini akan hadir pada Fase 4.')}</p>
        <div class="notice-banner" role="note">
          <span style="font-size:1.35rem;" aria-hidden="true">🛠️</span>
          <div>
            <strong>Konten Topik Ini Sedang Dilengkapi (Fase 4)</strong>
            <p class="section__subtitle">Untuk mencoba alur pelajaran &amp; kuis lengkap saat ini, buka topik <strong>Bilangan dan Nilai Tempat</strong> di Matematika.</p>
          </div>
        </div>
        <div style="margin-top: 1.25rem;">
          <button type="button" class="btn btn--primary" id="act-skip-btn">Lanjut ke Tahap Berikutnya →</button>
        </div>
      </div>
    `;
    container.querySelector('#act-skip-btn')?.addEventListener('click', () => {
      playClick();
      onDone();
    });
    return;
  }

  switch (activity.type) {
    case 'count-group':
      mountCountGroupActivity(container, activity, onDone);
      break;
    case 'match-pairs':
      mountMatchPairsActivity(container, activity, onDone);
      break;
    case 'sequence-builder':
      mountSequenceBuilderActivity(container, activity, onDone);
      break;
    case 'classify-bins':
      mountClassifyBinsActivity(container, activity, onDone);
      break;
    default:
      onDone();
  }
}

/* ==========================================================================
   Main Lesson Runner
   ========================================================================== */

export function mountLessonEngine(container, { topic, subject, isCompleted = false, onLessonComplete = () => {} }) {
  if (!container) return;

  if (!topic || !subject) {
    container.innerHTML = `
      <section class="empty-state">
        <h1>Topik Tidak Ditemukan</h1>
        <p class="section__subtitle" style="margin: 0.75rem 0 1.25rem;">
          Maaf, topik belajar yang kamu cari belum tersedia.
        </p>
        <a href="#/subjects" class="btn btn--primary">Kembali ke Mata Pelajaran</a>
      </section>
    `;
    return;
  }

  const learningCards = Array.isArray(topic.learningContent) ? topic.learningContent : [];
  const practiceQuestions = Array.isArray(topic.practiceQuestions) ? topic.practiceQuestions : [];
  const challengeQuestions = Array.isArray(topic.challengeQuestions) ? topic.challengeQuestions : [];

  const session = {
    stageIndex: 0,
    explainIndex: 0,
    practiceResult: null,
    challengeResult: null,
    completionRewardResult: null
  };

  function renderStageStepper() {
    return `
      <div class="lesson-stepper" aria-label="Tahapan Belajar">
        ${LESSON_STAGES.map((stage, idx) => {
          const statusClass = idx < session.stageIndex
            ? 'is-done'
            : idx === session.stageIndex
              ? 'is-active'
              : '';
          return `
            <div class="lesson-step ${statusClass}">
              <span class="lesson-step__dot" aria-hidden="true">${idx < session.stageIndex ? '✓' : stage.icon}</span>
              <span class="lesson-step__label">${escapeHtml(stage.label)}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderIntroStage(stageEl) {
    const objectives = Array.isArray(topic.learningObjectives) ? topic.learningObjectives : [];
    const objectivesHtml = objectives.length
      ? objectives.map((obj) => `<li>${escapeHtml(obj)}</li>`).join('')
      : '<li>Memahami konsep dasar topik ini dengan menyenangkan.</li>';

    stageEl.innerHTML = `
      <article class="card lesson-intro-card">
        <div class="topic-card__badges">
          <span class="chip">${escapeHtml(subject.icon)} ${escapeHtml(subject.name)}</span>
          ${isCompleted
            ? '<span class="chip chip--done">✅ Sudah Selesai (XP Diklaim)</span>'
            : `<span class="chip chip--xp">⭐ +${topic.rewards?.xp ?? 50} XP</span>`}
          <span class="chip">⏱️ ~${topic.estimatedMinutes || 8} menit</span>
        </div>

        <h1 class="lesson-title">${escapeHtml(topic.icon || '📘')} ${escapeHtml(topic.title)}</h1>
        ${topic.englishTitle ? `<p class="topic-card__en" style="margin-bottom: 1rem;">${escapeHtml(topic.englishTitle)}</p>` : ''}

        <div class="mascot-bubble">
          <img src="./assets/images/mascot-kiko.svg" alt="Maskot Kiko" class="mascot-bubble__img" width="68" height="68">
          <div class="mascot-bubble__text">
            <strong>Kiko berkata:</strong>
            <p>${escapeHtml(topic.introduction || topic.description)}</p>
          </div>
        </div>

        <div class="topic-card__objective" style="margin: 1.25rem 0;">
          <strong>🎯 Tujuan Belajar:</strong>
          <ul style="margin: 0.5rem 0 0; padding-left: 1.25rem;">
            ${objectivesHtml}
          </ul>
        </div>

        <button type="button" class="btn btn--primary btn--full" id="start-lesson-btn">
          Mulai Belajar Sekarang! 🚀
        </button>
      </article>
    `;

    stageEl.querySelector('#start-lesson-btn')?.addEventListener('click', () => {
      playClick();
      session.stageIndex = learningCards.length > 0 ? 1 : 2;
      render();
    });
  }

  function renderExplainStage(stageEl) {
    const card = learningCards[session.explainIndex];
    if (!card) {
      session.stageIndex = 2;
      render();
      return;
    }

    const isLastCard = session.explainIndex >= learningCards.length - 1;
    const vocabHtml = Array.isArray(card.vocabulary) && card.vocabulary.length > 0
      ? `
        <div class="vocab-strip">
          ${card.vocabulary
            .map((v) => `<span class="chip">🇮🇩 <strong>${escapeHtml(v.id)}</strong> • 🇬🇧 ${escapeHtml(v.en)}</span>`)
            .join(' ')}
        </div>
      `
      : '';

    stageEl.innerHTML = `
      <article class="card explain-card">
        <div class="quiz-card__top">
          <span class="chip">💡 Penjelasan Visual</span>
          <span class="quiz-card__counter">Kartu ${session.explainIndex + 1} dari ${learningCards.length}</span>
        </div>

        <h2 class="explain-card__title">${escapeHtml(card.title || topic.title)}</h2>
        <p class="explain-card__text">${escapeHtml(card.text || '')}</p>

        ${card.visual ? renderVisual(card.visual) : ''}
        ${vocabHtml}

        ${card.tip ? `
          <div class="local-notice-box" style="margin-top: 1rem;">
            <span aria-hidden="true">💡</span>
            <p><strong>Ingat ya:</strong> ${escapeHtml(card.tip)}</p>
          </div>
        ` : ''}

        <div class="explain-card__nav">
          <button type="button" class="btn btn--ghost" id="explain-prev-btn">
            ← Sebelumnya
          </button>
          <button type="button" class="btn btn--primary" id="explain-next-btn">
            ${isLastCard ? 'Lanjut ke Aktivitas Seru 🎮' : 'Berikutnya →'}
          </button>
        </div>
      </article>
    `;

    stageEl.querySelector('#explain-prev-btn')?.addEventListener('click', () => {
      playClick();
      if (session.explainIndex > 0) {
        session.explainIndex -= 1;
      } else {
        session.stageIndex = 0;
      }
      render();
    });

    stageEl.querySelector('#explain-next-btn')?.addEventListener('click', () => {
      playClick();
      if (!isLastCard) {
        session.explainIndex += 1;
      } else {
        session.stageIndex = 2;
      }
      render();
    });
  }

  function renderCompleteStage(stageEl) {
    playCelebration();
    const pScore = session.practiceResult;
    const cScore = session.challengeResult;

    if (!session.completionRewardResult) {
      session.completionRewardResult = onLessonComplete({
        topicId: topic.id,
        subjectId: subject.id,
        practiceResult: pScore,
        challengeResult: cScore
      }) || {
        xpAwarded: 0,
        alreadyCompleted: false,
        leveledUp: false,
        newLevel: 1,
        newlyUnlockedBadges: []
      };
    }

    const reward = session.completionRewardResult;
    const badgesHtml = Array.isArray(reward.newlyUnlockedBadges) && reward.newlyUnlockedBadges.length > 0
      ? `
        <div class="unlocked-badges-box">
          <h2 style="font-size: 1.15rem; margin-bottom: 0.75rem;">🏅 Lencana Baru Terbuka!</h2>
          <div class="unlocked-badges-grid">
            ${reward.newlyUnlockedBadges
              .map(
                (badge) => `
                  <div class="badge-pop-card">
                    <div class="badge-pop-card__icon" aria-hidden="true">${escapeHtml(badge.icon)}</div>
                    <div class="badge-pop-card__name">${escapeHtml(badge.name)}</div>
                    <div class="badge-pop-card__desc">${escapeHtml(badge.description)}</div>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
      `
      : '';

    const levelUpHtml = reward.leveledUp
      ? `
        <div class="levelup-banner" role="status" aria-live="polite">
          <span style="font-size: 1.8rem;" aria-hidden="true">🚀</span>
          <div>
            <strong>Naik ke Level ${reward.newLevel}!</strong>
            <p class="section__subtitle">Hebat sekali! Kiko bangga padamu!</p>
          </div>
        </div>
      `
      : '';

    stageEl.innerHTML = `
      <article class="card quiz-summary completion-card">
        <div class="completion-celebration" aria-hidden="true">
          <span class="confetti-star confetti-star--1">⭐</span>
          <span class="confetti-star confetti-star--2">🎉</span>
          <span class="confetti-star confetti-star--3">✨</span>
          <span class="confetti-star confetti-star--4">🌟</span>
        </div>

        <div class="quiz-summary__emoji completion-trophy" aria-hidden="true">🏆</div>
        <span class="chip chip--done">Topik Selesai!</span>
        <h1 class="quiz-summary__title">Hore! Kamu Menyelesaikan "${escapeHtml(topic.title)}"</h1>
        <p class="section__subtitle" style="margin-bottom: 1.25rem;">
          ${reward.alreadyCompleted
            ? 'Topik ini sudah pernah kamu selesaikan sebelumnya. Mengulang belajar membuatmu makin mahir!'
            : 'Kerja bagus! Kamu sudah melewati materi, aktivitas bermain, latihan, dan tantangan!'}
        </p>

        ${levelUpHtml}

        <div class="grid grid--stats" style="max-width: 560px; margin: 0 auto 1.25rem; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));">
          <div class="stat-tile">
            <div class="stat-tile__icon">✏️</div>
            <div class="stat-tile__value">${pScore && pScore.totalCount ? `${pScore.correctCount}/${pScore.totalCount}` : 'Selesai'}</div>
            <div class="stat-tile__label">Skor Latihan</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile__icon">⚡</div>
            <div class="stat-tile__value">${cScore && cScore.totalCount ? `${cScore.correctCount}/${cScore.totalCount}` : 'Selesai'}</div>
            <div class="stat-tile__label">Skor Tantangan</div>
          </div>
          <div class="stat-tile ${reward.xpAwarded > 0 ? 'stat-tile--highlight' : ''}">
            <div class="stat-tile__icon">⭐</div>
            <div class="stat-tile__value">${reward.xpAwarded > 0 ? `+${reward.xpAwarded} XP` : '0 XP'}</div>
            <div class="stat-tile__label">${reward.alreadyCompleted ? 'XP Sudah Diklaim' : 'XP Didapat!'}</div>
          </div>
        </div>

        ${badgesHtml}

        <div class="quiz-summary__actions" style="margin-top: 1.25rem;">
          <button type="button" class="btn btn--ghost" id="lesson-replay-btn">🔄 Ulangi Topik</button>
          <a href="#/progress" class="btn btn--yellow">🏆 Lihat Progres</a>
          <a href="#/subjects/${encodeURIComponent(subject.id)}" class="btn btn--primary">Pilih Topik Lain →</a>
        </div>
      </article>
    `;

    stageEl.querySelector('#lesson-replay-btn')?.addEventListener('click', () => {
      playClick();
      session.stageIndex = 0;
      session.explainIndex = 0;
      session.practiceResult = null;
      session.challengeResult = null;
      session.completionRewardResult = null;
      render();
    });
  }

  function render() {
    container.innerHTML = `
      <section class="section">
        <div class="page-header">
          <a href="#/subjects/${encodeURIComponent(subject.id)}" class="back-link">
            ← Kembali ke Topik ${escapeHtml(subject.name)}
          </a>
        </div>
        ${renderStageStepper()}
        <div id="lesson-stage-outlet"></div>
      </section>
    `;

    const stageEl = container.querySelector('#lesson-stage-outlet');
    const currentStage = LESSON_STAGES[session.stageIndex]?.id || 'intro';

    switch (currentStage) {
      case 'intro':
        renderIntroStage(stageEl);
        break;
      case 'explain':
        renderExplainStage(stageEl);
        break;
      case 'activity':
        mountInteractiveActivity(stageEl, topic.interactiveActivity, () => {
          session.stageIndex = 3;
          render();
        });
        break;
      case 'practice':
        mountQuizEngine(stageEl, {
          title: 'Latihan Soal',
          badgeLabel: 'Latihan',
          mode: 'practice',
          questions: practiceQuestions,
          continueLabel: 'Lanjut ke Tantangan ⚡',
          onComplete: (result) => {
            session.practiceResult = result;
            session.stageIndex = 4;
            render();
          }
        });
        break;
      case 'challenge':
        mountQuizEngine(stageEl, {
          title: 'Tantangan Bintang',
          badgeLabel: 'Tantangan',
          mode: 'challenge',
          questions: challengeQuestions,
          continueLabel: 'Selesaikan Pelajaran 🎁',
          onComplete: (result) => {
            session.challengeResult = result;
            session.stageIndex = 5;
            render();
          }
        });
        break;
      case 'complete':
        renderCompleteStage(stageEl);
        break;
      default:
        renderIntroStage(stageEl);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  render();
}
