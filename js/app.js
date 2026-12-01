/**
 * EduQuest Main Application Entry Point (Phase 1: Foundation)
 */

import { AVATAR_OPTIONS, loadState, resetState, updateState } from './storage.js';
import { awardTopicCompletion, getLevelProgress } from './gamification.js';
import { escapeHtml, getSubjectProgress, renderProgressView } from './progress.js';
import { mountLessonEngine } from './learning-engine.js';
import { initRouter, navigateTo } from './router.js';
import { playClick, setSoundEnabled } from './sound.js';

const appState = {
  progress: loadState(),
  catalog: null,
  topicsBySubject: {},
  gradeFeedbackMessage: '',
  deferredInstallPrompt: null,
  isInstalledStandalone: window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
};

const dom = {
  view: document.getElementById('app-view'),
  main: document.getElementById('main-content'),
  soundToggleBtn: document.getElementById('sound-toggle-btn'),
  soundToggleIcon: document.getElementById('sound-toggle-icon'),
  headerGradeLabel: document.getElementById('header-grade-label'),
  headerXpLabel: document.getElementById('header-xp-label'),
  headerAvatarEmoji: document.getElementById('header-avatar-emoji'),
  headerStudentName: document.getElementById('header-student-name'),
  headerProfileBtn: document.getElementById('header-profile-btn'),
  profileModal: document.getElementById('profile-modal'),
  closeProfileModal: document.getElementById('close-profile-modal'),
  profileForm: document.getElementById('profile-form'),
  nicknameInput: document.getElementById('nickname-input'),
  avatarPicker: document.getElementById('avatar-picker')
};

async function fetchJson(relativePath) {
  const response = await fetch(relativePath);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} saat memuat ${relativePath}`);
  }
  return response.json();
}

function validateTopic(rawTopic, subjectId, index) {
  if (!rawTopic || typeof rawTopic !== 'object') {
    return null;
  }
  return {
    id: typeof rawTopic.id === 'string' && rawTopic.id ? rawTopic.id : `${subjectId}-topic-${index + 1}`,
    subjectId: typeof rawTopic.subjectId === 'string' ? rawTopic.subjectId : subjectId,
    order: Number.isFinite(rawTopic.order) ? rawTopic.order : index + 1,
    icon: typeof rawTopic.icon === 'string' ? rawTopic.icon : '📘',
    title: typeof rawTopic.title === 'string' && rawTopic.title ? rawTopic.title : 'Topik Belajar',
    englishTitle: typeof rawTopic.englishTitle === 'string' ? rawTopic.englishTitle : '',
    description: typeof rawTopic.description === 'string' ? rawTopic.description : '',
    estimatedMinutes: Number.isFinite(rawTopic.estimatedMinutes) ? rawTopic.estimatedMinutes : 8,
    learningObjectives: Array.isArray(rawTopic.learningObjectives) ? rawTopic.learningObjectives : [],
    introduction: typeof rawTopic.introduction === 'string' ? rawTopic.introduction : '',
    learningContent: Array.isArray(rawTopic.learningContent) ? rawTopic.learningContent : [],
    interactiveActivity: rawTopic.interactiveActivity && typeof rawTopic.interactiveActivity === 'object' ? rawTopic.interactiveActivity : null,
    practiceQuestions: Array.isArray(rawTopic.practiceQuestions) ? rawTopic.practiceQuestions : [],
    challengeQuestions: Array.isArray(rawTopic.challengeQuestions) ? rawTopic.challengeQuestions : [],
    rewards: rawTopic.rewards && typeof rawTopic.rewards === 'object' ? rawTopic.rewards : { xp: 50 }
  };
}

async function loadCurriculumData() {
  const catalog = await fetchJson('./data/catalog.json');
  appState.catalog = catalog;

  const activeGrade = (catalog.grades || []).find((g) => g.id === appState.progress.selectedGrade && g.available)
    || (catalog.grades || []).find((g) => g.available);

  if (!activeGrade) {
    throw new Error('Tidak ada kelas aktif yang ditemukan di catalog.json');
  }

  if (activeGrade.id !== appState.progress.selectedGrade) {
    appState.progress = updateState({ selectedGrade: activeGrade.id });
  }

  const subjects = Array.isArray(catalog.subjects) ? catalog.subjects : [];
  const entries = await Promise.all(
    subjects.map(async (subject) => {
      try {
        const subjectData = await fetchJson(`${activeGrade.dataPath}/${subject.file}`);
        const rawTopics = Array.isArray(subjectData.topics) ? subjectData.topics : [];
        const validTopics = rawTopics
          .map((topic, index) => validateTopic(topic, subject.id, index))
          .filter(Boolean);
        return [subject.id, validTopics];
      } catch (error) {
        console.warn(`Gagal memuat topik untuk ${subject.id}:`, error);
        return [subject.id, []];
      }
    })
  );

  appState.topicsBySubject = Object.fromEntries(entries);
}

function getActiveGradeInfo() {
  const grades = appState.catalog?.grades || [];
  return grades.find((g) => g.id === appState.progress.selectedGrade) || grades[0];
}

function findTopicById(topicId) {
  const subjects = appState.catalog?.subjects || [];
  for (const subject of subjects) {
    const topics = appState.topicsBySubject[subject.id] || [];
    const found = topics.find((topic) => topic.id === topicId);
    if (found) {
      return { topic: found, subject };
    }
  }
  return { topic: null, subject: null };
}

function syncHeaderUI() {
  const grade = getActiveGradeInfo();
  const displayName = appState.progress.nickname || 'Petualang';

  if (dom.headerGradeLabel) {
    dom.headerGradeLabel.textContent = grade ? grade.label : 'Kelas 1';
  }
  if (dom.headerXpLabel) {
    const levelInfo = getLevelProgress(appState.progress.xp);
    dom.headerXpLabel.textContent = `Lv.${levelInfo.level} • ${appState.progress.xp} XP`;
  }
  if (dom.headerAvatarEmoji) {
    dom.headerAvatarEmoji.textContent = appState.progress.avatar;
  }
  if (dom.headerStudentName) {
    dom.headerStudentName.textContent = displayName;
  }
  if (dom.soundToggleBtn && dom.soundToggleIcon) {
    const enabled = appState.progress.soundEnabled;
    dom.soundToggleIcon.textContent = enabled ? '🔊' : '🔇';
    dom.soundToggleBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    dom.soundToggleBtn.setAttribute('aria-label', enabled ? 'Matikan efek suara' : 'Aktifkan efek suara');
    dom.soundToggleBtn.title = enabled ? 'Efek suara aktif' : 'Efek suara dimatikan';
  }
}

function renderSubjectCard(subject) {
  const topics = appState.topicsBySubject[subject.id] || [];
  const progress = getSubjectProgress(topics, appState.progress);
  const colorModifier = ['blue', 'green', 'orange'].includes(subject.accentColor)
    ? `subject-card--${subject.accentColor}`
    : 'subject-card--blue';
  const trackModifier = subject.accentColor === 'orange'
    ? 'progress-track--orange'
    : subject.accentColor === 'blue'
      ? 'progress-track--blue'
      : '';
  const btnClass = subject.accentColor === 'green'
    ? 'btn--secondary'
    : subject.accentColor === 'orange'
      ? 'btn--orange'
      : 'btn--primary';

  return `
    <article class="subject-card ${colorModifier}">
      <div class="subject-card__top">
        <div class="subject-card__icon" aria-hidden="true">${escapeHtml(subject.icon)}</div>
        <div>
          <h3 class="subject-card__title">${escapeHtml(subject.name)}</h3>
          <p class="subject-card__en">${escapeHtml(subject.englishName)} • ${topics.length} Topik</p>
        </div>
      </div>

      <p class="subject-card__desc">${escapeHtml(subject.description)}</p>

      <div>
        <div class="subject-card__progress-meta">
          <span>Progres</span>
          <span>${progress.completed}/${progress.total} Topik</span>
        </div>
        <div class="progress-track ${trackModifier}" role="progressbar" aria-valuenow="${progress.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres ${escapeHtml(subject.name)}">
          <div class="progress-track__fill" style="width: ${progress.percent}%;"></div>
        </div>
      </div>

      <a href="#/subjects/${encodeURIComponent(subject.id)}" class="btn ${btnClass} btn--full">
        Pilih Topik →
      </a>
    </article>
  `;
}

function getContinueTarget() {
  const lastId = appState.progress.lastActivity?.topicId;
  if (lastId) {
    const found = findTopicById(lastId);
    if (found.topic && found.subject) {
      return { ...found, isStarter: false };
    }
  }

  const firstSubject = (appState.catalog?.subjects || [])[0];
  const firstTopic = firstSubject ? (appState.topicsBySubject[firstSubject.id] || [])[0] : null;
  if (firstSubject && firstTopic) {
    return { topic: firstTopic, subject: firstSubject, isStarter: true };
  }
  return null;
}

function renderHomeView() {
  const displayName = appState.progress.nickname || 'Petualang';
  const levelInfo = getLevelProgress(appState.progress.xp);
  const activeGrade = getActiveGradeInfo();
  const grades = appState.catalog?.grades || [];
  const subjects = appState.catalog?.subjects || [];
  const continueTarget = getContinueTarget();

  const gradesHtml = grades
    .map((grade) => {
      const isSelected = grade.id === appState.progress.selectedGrade;
      const classes = ['grade-pill'];
      if (isSelected) classes.push('is-selected');
      if (!grade.available) classes.push('is-locked');

      return `
        <button
          type="button"
          class="${classes.join(' ')}"
          data-grade-id="${escapeHtml(grade.id)}"
          data-available="${grade.available ? 'true' : 'false'}"
          aria-pressed="${isSelected ? 'true' : 'false'}"
        >
          <span class="grade-pill__title">${grade.available ? '🎒' : '🔒'} ${escapeHtml(grade.label)}</span>
          <span class="grade-pill__meta">${grade.available ? `${escapeHtml(grade.phase)} • Aktif` : 'Segera Hadir'}</span>
        </button>
      `;
    })
    .join('');

  const continueHtml = continueTarget
    ? `
      <section class="section" aria-labelledby="continue-heading">
        <div class="continue-card">
          <div class="continue-card__info">
            <div class="continue-card__icon" aria-hidden="true">${escapeHtml(continueTarget.topic.icon || continueTarget.subject.icon)}</div>
            <div>
              <p class="continue-card__eyebrow">
                ${continueTarget.isStarter ? '✨ Mulai Petualangan Pertamamu' : '📌 Lanjutkan Belajar'}
              </p>
              <h2 id="continue-heading" class="continue-card__title">${escapeHtml(continueTarget.topic.title)}</h2>
              <p class="continue-card__desc">
                ${escapeHtml(continueTarget.subject.name)} • ${escapeHtml(continueTarget.topic.description)}
              </p>
            </div>
          </div>
          <a href="#/lesson/${encodeURIComponent(continueTarget.topic.id)}" class="btn btn--orange">
            ${continueTarget.isStarter ? 'Mulai Sekarang →' : 'Lanjutkan →'}
          </a>
        </div>
      </section>
    `
    : '';

  const subjectsHtml = subjects.map(renderSubjectCard).join('');
  const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  const showInstallBanner = !appState.isInstalledStandalone && (Boolean(appState.deferredInstallPrompt) || isIos);

  const installBannerHtml = showInstallBanner
    ? `
      <section class="section" aria-label="Pasang Aplikasi EduQuest">
        <div class="install-banner">
          <div class="install-banner__info">
            <span class="install-banner__icon" aria-hidden="true">📲</span>
            <div>
              <strong>Pasang EduQuest di HP Kamu!</strong>
              <p class="section__subtitle">
                ${appState.deferredInstallPrompt
                  ? 'Tambahkan ke layar utama agar langsung bisa dibuka seperti aplikasi tanpa perlu bookmark.'
                  : 'Di iPhone/iPad Safari, ketuk tombol Bagikan (Share) lalu pilih "Tambah ke Layar Utama" (Add to Home Screen).'}
              </p>
            </div>
          </div>
          ${appState.deferredInstallPrompt ? '<button type="button" class="btn btn--primary btn--sm" id="pwa-install-btn">Pasang EduQuest</button>' : ''}
        </div>
      </section>
    `
    : '';

  dom.view.innerHTML = `
    <section class="hero-card" aria-labelledby="hero-title">
      <div class="hero-card__content">
        <span class="hero-card__badge">
          <span aria-hidden="true">${escapeHtml(appState.progress.avatar)}</span>
          <span>${escapeHtml(activeGrade?.label || 'Kelas 1')} • ${escapeHtml(activeGrade?.phase || 'Fase A')}</span>
        </span>
        <h1 id="hero-title" class="hero-card__title">
          Halo, ${escapeHtml(displayName)}! Siap Belajar &amp; Bermain?
        </h1>
        <p class="hero-card__text">
          Ayo jelajahi Matematika, Bahasa Indonesia, dan IPAS lewat cerita seru, aktivitas bermain, dan tantangan bintang!
        </p>
        <div class="hero-card__actions">
          <a href="#/subjects" class="btn btn--yellow">Mulai Belajar 🚀</a>
          <button type="button" class="btn btn--ghost" id="hero-profile-btn">
            ${escapeHtml(appState.progress.avatar)} Ganti Nama / Avatar
          </button>
        </div>
      </div>

      <div class="hero-card__mascot-box">
        <img
          src="./assets/images/mascot-kiko.svg"
          alt="Maskot EduQuest bernama Kiko si burung hantu pintar"
          class="hero-card__mascot"
          width="104"
          height="104"
        >
        <div class="level-mini-card">
          <div class="level-mini-card__row">
            <span>Level ${levelInfo.level}</span>
            <span>${appState.progress.xp} XP</span>
          </div>
          <div class="progress-track" role="progressbar" aria-valuenow="${levelInfo.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres level">
            <div class="progress-track__fill" style="width: ${levelInfo.percent}%;"></div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="grade-heading">
      <div class="section__header">
        <div>
          <h2 id="grade-heading" class="section__title">🎒 Pilih Kelas</h2>
          <p class="section__subtitle">Tersedia lengkap untuk Kelas 1 hingga Kelas 6 SD! Pilih kelasmu sekarang.</p>
        </div>
      </div>
      <div class="grade-strip" role="group" aria-label="Pilihan Kelas">
        ${gradesHtml}
      </div>
      ${appState.gradeFeedbackMessage ? `<p class="form-hint" role="status" style="margin-top:0.5rem; color: var(--color-primary-dark); font-weight:700;">${escapeHtml(appState.gradeFeedbackMessage)}</p>` : ''}
    </section>

    ${continueHtml}

    ${installBannerHtml}

    <section class="section" aria-labelledby="subjects-heading">
      <div class="section__header">
        <div>
          <h2 id="subjects-heading" class="section__title">📚 Mata Pelajaran ${escapeHtml(activeGrade?.label || 'Kelas 1')}</h2>
          <p class="section__subtitle">Pilih pelajaran yang ingin kamu pelajari hari ini.</p>
        </div>
        <a href="#/subjects" class="btn btn--ghost btn--sm">Lihat Semua →</a>
      </div>
      <div class="grid grid--subjects">
        ${subjectsHtml}
      </div>
    </section>
  `;

  const heroProfileBtn = dom.view.querySelector('#hero-profile-btn');
  if (heroProfileBtn) {
    heroProfileBtn.addEventListener('click', openProfileModal);
  }

  const pwaInstallBtn = dom.view.querySelector('#pwa-install-btn');
  if (pwaInstallBtn && appState.deferredInstallPrompt) {
    pwaInstallBtn.addEventListener('click', async () => {
      playClick();
      appState.deferredInstallPrompt.prompt();
      const choice = await appState.deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        appState.deferredInstallPrompt = null;
        renderHomeView();
      }
    });
  }

  dom.view.querySelectorAll('[data-grade-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const gradeId = btn.getAttribute('data-grade-id');
      const isAvailable = btn.getAttribute('data-available') === 'true';

      if (!isAvailable) {
        const gradeObj = (appState.catalog?.grades || []).find((g) => g.id === gradeId);
        appState.gradeFeedbackMessage = `${gradeObj?.label || 'Kelas ini'} sedang disiapkan dan akan segera hadir!`;
        renderHomeView();
        return;
      }

      if (gradeId === appState.progress.selectedGrade) {
        return;
      }

      playClick();
      appState.gradeFeedbackMessage = '';
      appState.progress = updateState({ selectedGrade: gradeId });
      await loadCurriculumData();
      syncHeaderUI();
      renderHomeView();
    });
  });
}

function renderSubjectsView() {
  const activeGrade = getActiveGradeInfo();
  const subjects = appState.catalog?.subjects || [];
  const subjectsHtml = subjects.map(renderSubjectCard).join('');

  dom.view.innerHTML = `
    <section class="section">
      <div class="page-header">
        <a href="#/" class="back-link">← Kembali ke Beranda</a>
        <div>
          <h1 class="section__title">📚 Pilih Mata Pelajaran</h1>
          <p class="section__subtitle">
            ${escapeHtml(activeGrade?.label || 'Kelas 1')} (${escapeHtml(activeGrade?.phase || 'Fase A')}) • Pilih satu pelajaran untuk melihat daftar topik.
          </p>
        </div>
      </div>

      <div class="grid grid--subjects">
        ${subjectsHtml}
      </div>
    </section>
  `;
}

function renderTopicsView(subjectId) {
  const subject = (appState.catalog?.subjects || []).find((s) => s.id === subjectId);
  if (!subject) {
    dom.view.innerHTML = `
      <section class="empty-state">
        <h1>Mata Pelajaran Tidak Ditemukan</h1>
        <p class="section__subtitle" style="margin: 0.75rem 0 1.25rem;">
          Silakan pilih salah satu mata pelajaran yang tersedia.
        </p>
        <a href="#/subjects" class="btn btn--primary">Lihat Mata Pelajaran</a>
      </section>
    `;
    return;
  }

  const topics = appState.topicsBySubject[subject.id] || [];
  const progress = getSubjectProgress(topics, appState.progress);
  const completedSet = new Set(appState.progress.completedTopics);

  const topicsHtml = topics
    .map((topic, index) => {
      const isCompleted = completedSet.has(topic.id);
      const firstObjective = topic.learningObjectives[0] || '';

      return `
        <article class="topic-card">
          <div class="topic-card__main">
            <div class="topic-card__step" aria-hidden="true">${escapeHtml(topic.icon)}</div>
            <div class="topic-card__body">
              <div class="topic-card__badges">
                <span class="chip">Topik ${topic.order || index + 1}</span>
                <span class="chip chip--xp">⭐ +${topic.rewards?.xp ?? 50} XP</span>
                <span class="chip">⏱️ ~${topic.estimatedMinutes} menit</span>
                ${isCompleted ? '<span class="chip chip--done">✅ Selesai</span>' : ''}
              </div>
              <h2 class="topic-card__title">${escapeHtml(topic.title)}</h2>
              ${topic.englishTitle ? `<p class="topic-card__en">${escapeHtml(topic.englishTitle)}</p>` : ''}
              <p class="topic-card__desc">${escapeHtml(topic.description)}</p>
            </div>
          </div>

          ${firstObjective ? `
            <div class="topic-card__objective">
              <strong>🎯 Tujuan:</strong> ${escapeHtml(firstObjective)}
            </div>
          ` : ''}

          <div class="topic-card__footer">
            <span class="form-hint">Berisi penjelasan, aktivitas seru, dan kuis latihan</span>
            <a href="#/lesson/${encodeURIComponent(topic.id)}" class="btn btn--primary btn--sm">
              ${isCompleted ? 'Ulangi Topik →' : 'Buka Topik →'}
            </a>
          </div>
        </article>
      `;
    })
    .join('');

  dom.view.innerHTML = `
    <section class="section">
      <div class="page-header">
        <a href="#/subjects" class="back-link">← Kembali ke Mata Pelajaran</a>
        <div class="subject-banner">
          <div class="subject-banner__icon" aria-hidden="true">${escapeHtml(subject.icon)}</div>
          <div style="flex:1;">
            <h1 style="font-size: 1.65rem;">${escapeHtml(subject.name)}</h1>
            <p class="section__subtitle">${escapeHtml(subject.description)}</p>
            <div class="subject-card__progress-meta" style="margin-top: 0.75rem;">
              <span>Kemajuan Pelajaran</span>
              <span>${progress.completed} dari ${progress.total} Topik (${progress.percent}%)</span>
            </div>
            <div class="progress-track" role="progressbar" aria-valuenow="${progress.percent}" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-track__fill" style="width: ${progress.percent}%;"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid--topics">
        ${topicsHtml || '<div class="empty-state"><p>Belum ada topik untuk pelajaran ini.</p></div>'}
      </div>
    </section>
  `;
}

function renderLessonView(topicId) {
  const { topic, subject } = findTopicById(topicId);
  if (topic && subject) {
    appState.progress = updateState({
      lastActivity: {
        topicId: topic.id,
        subjectId: subject.id,
        title: topic.title,
        visitedAt: new Date().toISOString()
      }
    });
  }

  mountLessonEngine(dom.view, {
    topic,
    subject,
    isCompleted: topic ? appState.progress.completedTopics.includes(topic.id) : false,
    onLessonComplete: ({ practiceResult, challengeResult }) => {
      const rewardResult = awardTopicCompletion({
        topic,
        subject,
        gradeId: appState.progress.selectedGrade,
        practiceResult,
        challengeResult,
        topicsBySubject: appState.topicsBySubject
      });
      appState.progress = rewardResult.state;
      syncHeaderUI();
      return rewardResult;
    }
  });
}

function handleRoute(route) {
  if (!appState.catalog) {
    return;
  }

  switch (route.name) {
    case 'subjects':
      renderSubjectsView();
      break;
    case 'topics':
      renderTopicsView(route.params.subjectId);
      break;
    case 'lesson':
      renderLessonView(route.params.topicId);
      break;
    case 'progress': {
      const view = renderProgressView({
        state: appState.progress,
        activeGrade: getActiveGradeInfo(),
        catalog: appState.catalog,
        topicsBySubject: appState.topicsBySubject,
        onOpenProfile: openProfileModal,
        onResetProgress: () => {
          appState.progress = resetState();
          setSoundEnabled(appState.progress.soundEnabled);
          syncHeaderUI();
          handleRoute(route);
        }
      });
      dom.view.innerHTML = view.html;
      view.bindEvents(dom.view);
      break;
    }
    case 'home':
    default:
      renderHomeView();
      break;
  }

  window.scrollTo({ top: 0, behavior: 'auto' });
}

/* Profile Modal Logic */
let selectedModalAvatar = appState.progress.avatar;

function renderAvatarChoices() {
  if (!dom.avatarPicker) return;
  dom.avatarPicker.innerHTML = AVATAR_OPTIONS.map((emoji) => {
    const isSelected = emoji === selectedModalAvatar;
    return `
      <button
        type="button"
        class="avatar-choice ${isSelected ? 'is-selected' : ''}"
        data-avatar="${emoji}"
        role="radio"
        aria-checked="${isSelected ? 'true' : 'false'}"
        aria-label="Avatar ${emoji}"
      >${emoji}</button>
    `;
  }).join('');

  dom.avatarPicker.querySelectorAll('[data-avatar]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedModalAvatar = btn.getAttribute('data-avatar');
      renderAvatarChoices();
    });
  });
}

function openProfileModal() {
  if (!dom.profileModal) return;
  selectedModalAvatar = appState.progress.avatar;
  if (dom.nicknameInput) {
    dom.nicknameInput.value = appState.progress.nickname;
  }
  renderAvatarChoices();
  dom.profileModal.hidden = false;
  dom.nicknameInput?.focus();
}

function closeProfileModal() {
  if (!dom.profileModal) return;
  dom.profileModal.hidden = true;
}

function setupProfileModal() {
  dom.headerProfileBtn?.addEventListener('click', openProfileModal);
  dom.closeProfileModal?.addEventListener('click', closeProfileModal);

  dom.profileModal?.addEventListener('click', (event) => {
    if (event.target === dom.profileModal) {
      closeProfileModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && dom.profileModal && !dom.profileModal.hidden) {
      closeProfileModal();
    }
  });

  dom.profileForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const nickname = (dom.nicknameInput?.value || '').trim().slice(0, 20);
    appState.progress = updateState({
      nickname,
      avatar: selectedModalAvatar
    });
    syncHeaderUI();
    closeProfileModal();
    // Re-render current route so greeting/profile reflects changes immediately
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

function setupSoundAndPwa() {
  setSoundEnabled(appState.progress.soundEnabled);

  dom.soundToggleBtn?.addEventListener('click', () => {
    const nextEnabled = !appState.progress.soundEnabled;
    appState.progress = updateState({ soundEnabled: nextEnabled });
    setSoundEnabled(nextEnabled);
    syncHeaderUI();
    if (nextEnabled) {
      playClick();
    }
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    appState.deferredInstallPrompt = event;
    if (window.location.hash === '' || window.location.hash === '#/') {
      renderHomeView();
    }
  });

  window.addEventListener('appinstalled', () => {
    appState.deferredInstallPrompt = null;
    appState.isInstalledStandalone = true;
    if (window.location.hash === '' || window.location.hash === '#/') {
      renderHomeView();
    }
  });

  if ('serviceWorker' in navigator && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('Service Worker belum terdaftar:', err);
    });
  }
}

async function bootstrap() {
  syncHeaderUI();
  setupSoundAndPwa();
  setupProfileModal();

  try {
    await loadCurriculumData();
    syncHeaderUI();
    initRouter(handleRoute);
  } catch (error) {
    console.error('Gagal memulai EduQuest:', error);
    dom.view.innerHTML = `
      <section class="empty-state">
        <h1>Ups, Materi Belum Bisa Dimuat</h1>
        <p class="section__subtitle" style="margin: 0.75rem 0 1.25rem;">
          Pastikan aplikasi dibuka melalui server web lokal atau GitHub Pages (bukan langsung dari <code>file://</code>).
        </p>
        <button type="button" class="btn btn--primary" id="retry-load-btn">Coba Lagi</button>
      </section>
    `;
    dom.view.querySelector('#retry-load-btn')?.addEventListener('click', () => {
      navigateTo('#/');
      bootstrap();
    });
  }
}

bootstrap();
