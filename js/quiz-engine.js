/**
 * Reusable Quiz Engine for EduQuest.
 * Supports:
 * - multiple-choice
 * - true-false
 * - image-based questions (visual prompts and/or visual options)
 * Provides immediate feedback, kid-friendly explanations, score calculation, and retry support.
 */

import { escapeHtml } from './progress.js';
import { playClick, playCorrect, playWrong } from './sound.js';
import { renderOptionVisual, renderVisual } from './visuals.js';

function normalizeQuestion(raw, index) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const type = ['multiple-choice', 'true-false', 'image-based'].includes(raw.type)
    ? raw.type
    : 'multiple-choice';

  let options = Array.isArray(raw.options) ? raw.options : [];
  if (type === 'true-false' && options.length === 0) {
    options = [
      { id: 'true', label: 'Benar', emoji: '✅' },
      { id: 'false', label: 'Salah', emoji: '❌' }
    ];
  }

  const normalizedOptions = options.map((opt, optIdx) => {
    if (typeof opt === 'string') {
      return { id: String(optIdx), label: opt };
    }
    return {
      id: opt.id !== undefined ? String(opt.id) : String(optIdx),
      label: typeof opt.label === 'string' ? opt.label : '',
      emoji: typeof opt.emoji === 'string' ? opt.emoji : '',
      shape: typeof opt.shape === 'string' ? opt.shape : ''
    };
  });

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `q-${index + 1}`,
    type,
    prompt: typeof raw.prompt === 'string' ? raw.prompt : 'Pilih jawaban yang tepat:',
    englishHint: typeof raw.englishHint === 'string' ? raw.englishHint : '',
    visual: raw.visual || null,
    options: normalizedOptions,
    correctAnswer: raw.correctAnswer !== undefined ? String(raw.correctAnswer) : '',
    explanation: typeof raw.explanation === 'string' && raw.explanation
      ? raw.explanation
      : 'Hebat! Terus berlatih ya.'
  };
}

export function mountQuizEngine(container, config) {
  const {
    title = 'Kuis Latihan',
    badgeLabel = 'Latihan',
    mode = 'practice',
    questions: rawQuestions = [],
    passThreshold = 60,
    continueLabel = 'Lanjut →',
    onComplete = () => {}
  } = config || {};

  const questions = (Array.isArray(rawQuestions) ? rawQuestions : [])
    .map(normalizeQuestion)
    .filter(Boolean);

  if (!container) return;

  if (questions.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>Belum Ada Soal</h2>
        <p class="section__subtitle" style="margin: 0.75rem 0 1.25rem;">
          Soal untuk bagian ${escapeHtml(title)} sedang disiapkan.
        </p>
        <button type="button" class="btn btn--primary" id="quiz-skip-btn">${escapeHtml(continueLabel)}</button>
      </div>
    `;
    container.querySelector('#quiz-skip-btn')?.addEventListener('click', () => {
      onComplete({ correctCount: 0, totalCount: 0, percentage: 100, passed: true, answers: [] });
    });
    return;
  }

  const state = {
    currentIndex: 0,
    selectedOptionId: null,
    isAnswered: false,
    correctCount: 0,
    answers: [],
    finished: false
  };

  function resetQuiz() {
    state.currentIndex = 0;
    state.selectedOptionId = null;
    state.isAnswered = false;
    state.correctCount = 0;
    state.answers = [];
    state.finished = false;
    render();
  }

  function renderSummary() {
    const totalCount = questions.length;
    const percentage = Math.round((state.correctCount / totalCount) * 100);
    const passed = percentage >= passThreshold;

    const emoji = percentage === 100 ? '🏆' : passed ? '🌟' : '💪';
    const headline = percentage === 100
      ? 'Sempurna! Semua Benar!'
      : passed
        ? 'Bagus Sekali! Kamu Berhasil!'
        : 'Ayo Coba Lagi, Kamu Pasti Bisa!';

    container.innerHTML = `
      <div class="quiz-summary card">
        <div class="quiz-summary__emoji" aria-hidden="true">${emoji}</div>
        <span class="chip ${passed ? 'chip--done' : 'chip--xp'}">${escapeHtml(badgeLabel)} Selesai</span>
        <h2 class="quiz-summary__title">${escapeHtml(headline)}</h2>
        <p class="quiz-summary__score">
          Skor Kamu: <strong>${state.correctCount} / ${totalCount}</strong> (${percentage}%)
        </p>

        <div class="progress-track" style="max-width: 360px; margin: 0 auto 1.25rem;">
          <div class="progress-track__fill" style="width: ${percentage}%;"></div>
        </div>

        <div class="quiz-summary__actions">
          <button type="button" class="btn btn--ghost" id="quiz-retry-btn">🔄 Ulangi ${escapeHtml(badgeLabel)}</button>
          <button type="button" class="btn btn--secondary" id="quiz-finish-btn">${escapeHtml(continueLabel)}</button>
        </div>
      </div>
    `;

    container.querySelector('#quiz-retry-btn')?.addEventListener('click', () => {
      playClick();
      resetQuiz();
    });

    container.querySelector('#quiz-finish-btn')?.addEventListener('click', () => {
      playClick();
      onComplete({
        correctCount: state.correctCount,
        totalCount,
        percentage,
        passed,
        mode,
        answers: state.answers
      });
    });
  }

  function renderQuestion() {
    const q = questions[state.currentIndex];
    const progressPercent = Math.round(((state.currentIndex + (state.isAnswered ? 1 : 0)) / questions.length) * 100);
    const isCorrect = state.isAnswered && state.selectedOptionId === q.correctAnswer;
    const isImageGrid = q.type === 'image-based' && q.options.some((opt) => opt.shape || (opt.emoji && !opt.label));

    const optionsHtml = q.options
      .map((opt) => {
        const classes = ['quiz-option'];
        if (isImageGrid) classes.push('quiz-option--visual');
        if (q.type === 'true-false') classes.push('quiz-option--tf');

        if (state.isAnswered) {
          if (opt.id === q.correctAnswer) {
            classes.push('is-correct');
          } else if (opt.id === state.selectedOptionId) {
            classes.push('is-wrong');
          } else {
            classes.push('is-dimmed');
          }
        } else if (opt.id === state.selectedOptionId) {
          classes.push('is-selected');
        }

        return `
          <button
            type="button"
            class="${classes.join(' ')}"
            data-option-id="${escapeHtml(opt.id)}"
            ${state.isAnswered ? 'disabled' : ''}
          >
            ${renderOptionVisual(opt)}
            ${opt.label ? `<span class="quiz-option__label">${escapeHtml(opt.label)}</span>` : ''}
          </button>
        `;
      })
      .join('');

    const feedbackHtml = state.isAnswered
      ? `
        <div class="quiz-feedback ${isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}" role="status" aria-live="polite">
          <div class="quiz-feedback__icon" aria-hidden="true">${isCorrect ? '🎉' : '💡'}</div>
          <div class="quiz-feedback__body">
            <strong class="quiz-feedback__title">
              ${isCorrect ? 'Hebat! Jawabanmu Benar!' : 'Belum Tepat, Yuk Lihat Penjelasannya!'}
            </strong>
            <p class="quiz-feedback__text">${escapeHtml(q.explanation)}</p>
          </div>
          <button type="button" class="btn ${isCorrect ? 'btn--secondary' : 'btn--primary'}" id="quiz-next-btn">
            ${state.currentIndex < questions.length - 1 ? 'Soal Berikutnya →' : 'Lihat Hasil →'}
          </button>
        </div>
      `
      : '';

    container.innerHTML = `
      <div class="quiz-card card">
        <div class="quiz-card__top">
          <span class="chip ${mode === 'challenge' ? 'chip--xp' : ''}">${escapeHtml(badgeLabel)}</span>
          <span class="quiz-card__counter">Soal ${state.currentIndex + 1} dari ${questions.length}</span>
        </div>

        <div class="progress-track" style="margin-bottom: 1.25rem;" role="progressbar" aria-valuenow="${progressPercent}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-track__fill" style="width: ${progressPercent}%;"></div>
        </div>

        <h2 class="quiz-card__prompt">${escapeHtml(q.prompt)}</h2>
        ${q.englishHint ? `<p class="quiz-card__en">${escapeHtml(q.englishHint)}</p>` : ''}

        ${q.visual ? renderVisual(q.visual) : ''}

        <div class="quiz-options ${q.type === 'true-false' ? 'quiz-options--tf' : ''} ${isImageGrid ? 'quiz-options--visual' : ''}">
          ${optionsHtml}
        </div>

        ${feedbackHtml}
      </div>
    `;

    if (!state.isAnswered) {
      container.querySelectorAll('[data-option-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pickedId = btn.getAttribute('data-option-id');
          state.selectedOptionId = pickedId;
          state.isAnswered = true;
          const correct = pickedId === q.correctAnswer;
          if (correct) {
            state.correctCount += 1;
            playCorrect();
          } else {
            playWrong();
          }
          state.answers.push({
            questionId: q.id,
            selected: pickedId,
            correct
          });
          render();
        });
      });
    } else {
      container.querySelector('#quiz-next-btn')?.addEventListener('click', () => {
        playClick();
        if (state.currentIndex < questions.length - 1) {
          state.currentIndex += 1;
          state.selectedOptionId = null;
          state.isAnswered = false;
        } else {
          state.finished = true;
        }
        render();
      });
    }
  }

  function render() {
    if (state.finished) {
      renderSummary();
    } else {
      renderQuestion();
    }
  }

  render();
}
