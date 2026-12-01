/**
 * Progress calculations and Progress page rendering (Phase 3).
 */

import { getAllBadgesWithStatus, getLevelProgress } from './gamification.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getSubjectProgress(topics, state) {
  const safeTopics = Array.isArray(topics) ? topics : [];
  const completedSet = new Set(state?.completedTopics || []);
  const total = safeTopics.length;
  const completed = safeTopics.filter((topic) => completedSet.has(topic.id)).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    completed,
    total,
    percent
  };
}

export function renderProgressView({ state, activeGrade, catalog, topicsBySubject, onOpenProfile, onResetProgress }) {
  const levelInfo = getLevelProgress(state.xp);
  const displayName = state.nickname || 'Petualang';
  const gradeLabel = activeGrade?.label || 'Kelas 1';
  const gradePhase = activeGrade?.phase || 'Fase A';
  const allTopics = Object.values(topicsBySubject).flat();
  const totalTopics = allTopics.length;
  const completedSet = new Set(state.completedTopics || []);
  const completedInGrade = allTopics.filter((t) => completedSet.has(t.id)).length;
  const totalCompletedAllGrades = completedSet.size;
  const badgesWithStatus = getAllBadgesWithStatus(state, topicsBySubject);
  const earnedBadgesCount = badgesWithStatus.filter((b) => b.earned).length;
  const quizEntries = Object.entries(state.quizResults || {});

  const subjectRowsHtml = (catalog?.subjects || [])
    .map((subject) => {
      const topics = topicsBySubject[subject.id] || [];
      const progress = getSubjectProgress(topics, state);
      const trackModifier = subject.accentColor === 'orange'
        ? 'progress-track--orange'
        : subject.accentColor === 'blue'
          ? 'progress-track--blue'
          : '';

      return `
        <div class="card">
          <div class="subject-card__top">
            <div class="subject-card__icon" aria-hidden="true">${escapeHtml(subject.icon)}</div>
            <div>
              <h3>${escapeHtml(subject.name)}</h3>
              <p class="subject-card__en">${progress.completed} dari ${progress.total} topik selesai</p>
            </div>
          </div>
          <div class="progress-track ${trackModifier}" style="margin-top: 1rem;" role="progressbar" aria-valuenow="${progress.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres ${escapeHtml(subject.name)}">
            <div class="progress-track__fill" style="width: ${progress.percent}%;"></div>
          </div>
        </div>
      `;
    })
    .join('');

  const badgesHtml = badgesWithStatus
    .map(
      (badge) => `
        <article class="badge-card ${badge.earned ? 'is-earned' : 'is-locked'}">
          <div class="badge-card__icon" aria-hidden="true">${badge.earned ? escapeHtml(badge.icon) : '🔒'}</div>
          <h3 class="badge-card__name">${escapeHtml(badge.name)}</h3>
          <p class="badge-card__desc">${escapeHtml(badge.description)}</p>
        </article>
      `
    )
    .join('');

  const quizHistoryHtml = quizEntries.length > 0
    ? quizEntries
      .map(([topicId, entry]) => `
        <div class="quiz-history-row">
          <div>
            <strong>${escapeHtml(entry.topicTitle || topicId)}</strong>
            <p class="form-hint">${escapeHtml(entry.subjectName || 'Kelas 1')}</p>
          </div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <span class="chip">✏️ Latihan: ${entry.bestPracticePercent ?? 0}%</span>
            <span class="chip chip--xp">⚡ Tantangan: ${entry.bestChallengePercent ?? 0}%</span>
          </div>
        </div>
      `)
      .join('')
    : '<div class="empty-state"><p>Belum ada riwayat kuis. Yuk selesaikan satu topik belajar!</p></div>';

  const html = `
    <section class="section">
      <div class="page-header">
        <a href="#/" class="back-link">← Kembali ke Beranda</a>
        <div>
          <h1 class="section__title">🏆 Progres Belajarmu</h1>
          <p class="section__subtitle">Pantau bintang XP, level, koleksi lencana, dan skor kuismu.</p>
        </div>
      </div>

      <div class="card" style="margin-bottom: 1.5rem;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem;">
          <div style="display:flex; align-items:center; gap:1rem;">
            <span style="font-size:2.6rem;" aria-hidden="true">${escapeHtml(state.avatar)}</span>
            <div>
              <h2>Halo, ${escapeHtml(displayName)}!</h2>
              <p class="section__subtitle">${escapeHtml(gradeLabel)} (${escapeHtml(gradePhase)}) • Level ${levelInfo.level} (${escapeHtml(levelInfo.title)})</p>
            </div>
          </div>
          <button type="button" class="btn btn--ghost btn--sm" id="progress-edit-profile-btn">
            ✏️ Ubah Profil
          </button>
        </div>

        <div style="margin-top: 1.25rem;">
          <div class="subject-card__progress-meta">
            <span>Menuju Level ${levelInfo.level + 1}</span>
            <span>${levelInfo.currentLevelXp} / ${levelInfo.neededForNextLevel} XP</span>
          </div>
          <div class="progress-track" role="progressbar" aria-valuenow="${levelInfo.percent}" aria-valuemin="0" aria-valuemax="100">
            <div class="progress-track__fill" style="width: ${levelInfo.percent}%;"></div>
          </div>
        </div>
      </div>

      <div class="grid grid--stats" style="margin-bottom: 1.5rem;">
        <div class="stat-tile">
          <div class="stat-tile__icon" aria-hidden="true">⭐</div>
          <div class="stat-tile__value">${state.xp}</div>
          <div class="stat-tile__label">Total XP</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile__icon" aria-hidden="true">🚀</div>
          <div class="stat-tile__value">Level ${levelInfo.level}</div>
          <div class="stat-tile__label">${escapeHtml(levelInfo.title)}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile__icon" aria-hidden="true">✅</div>
          <div class="stat-tile__value">${completedInGrade}/${totalTopics}</div>
          <div class="stat-tile__label">Topik ${escapeHtml(gradeLabel)} (${totalCompletedAllGrades} Total)</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile__icon" aria-hidden="true">🏅</div>
          <div class="stat-tile__value">${earnedBadgesCount}/${badgesWithStatus.length}</div>
          <div class="stat-tile__label">Lencana Terbuka</div>
        </div>
      </div>

      <h2 class="section__title" style="margin-bottom: 1rem;">📚 Progres per Mata Pelajaran</h2>
      <div class="grid grid--subjects" style="margin-bottom: 1.75rem;">
        ${subjectRowsHtml}
      </div>

      <h2 class="section__title" style="margin-bottom: 1rem;">🏅 Koleksi Lencana</h2>
      <div class="badges-grid" style="margin-bottom: 1.75rem;">
        ${badgesHtml}
      </div>

      <h2 class="section__title" style="margin-bottom: 1rem;">📝 Riwayat Skor Kuis</h2>
      <div class="quiz-history-list" style="margin-bottom: 1.75rem;">
        ${quizHistoryHtml}
      </div>

      <div class="card">
        <h2 style="font-size: 1.15rem; margin-bottom: 0.5rem;">💾 Penyimpanan Lokal &amp; Reset</h2>
        <p class="section__subtitle" style="margin-bottom: 1rem;">
          Semua progres belajarmu disimpan secara lokal di browser dan perangkat ini. Jika kamu ingin memulai ulang dari awal, gunakan tombol di bawah ini.
        </p>
        <div style="display:flex; gap:0.75rem; flex-wrap:wrap; align-items:center;">
          <button type="button" class="btn btn--danger btn--sm" id="reset-progress-btn">
            🔄 Reset Progres Belajar
          </button>
          <span id="reset-confirm-msg" class="form-hint" aria-live="polite"></span>
        </div>
      </div>
    </section>
  `;

  return {
    html,
    bindEvents(container) {
      const editBtn = container.querySelector('#progress-edit-profile-btn');
      if (editBtn) {
        editBtn.addEventListener('click', onOpenProfile);
      }

      const resetBtn = container.querySelector('#reset-progress-btn');
      const confirmMsg = container.querySelector('#reset-confirm-msg');
      let armed = false;

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (!armed) {
            armed = true;
            resetBtn.textContent = '⚠️ Klik Sekali Lagi untuk Konfirmasi Reset';
            if (confirmMsg) {
              confirmMsg.textContent = 'Semua XP, level, lencana, dan topik selesai akan kembali ke awal.';
            }
            return;
          }
          onResetProgress();
        });
      }
    }
  };
}
