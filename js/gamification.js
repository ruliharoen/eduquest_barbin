/**
 * Gamification Engine for EduQuest (Phase 3).
 * Handles XP, level progression, badge definitions, milestone evaluation,
 * and duplicate-XP-farming prevention.
 */

import { loadState, saveState } from './storage.js';

const XP_PER_LEVEL = 100;

export const LEVEL_TITLES = [
  'Penjelajah Pemula',
  'Sahabat Bintang',
  'Pemburu Ilmu',
  'Juara Cilik',
  'Master EduQuest'
];

export const BADGE_CATALOG = [
  {
    id: 'first-step',
    name: 'Langkah Pertama',
    icon: '🌟',
    description: 'Menyelesaikan 1 topik belajar pertamamu.',
    category: 'milestone'
  },
  {
    id: 'diligent-learner',
    name: 'Pelajar Rajin',
    icon: '🔥',
    description: 'Menyelesaikan 3 topik belajar.',
    category: 'milestone'
  },
  {
    id: 'math-explorer-1',
    name: 'Penjelajah Angka',
    icon: '🔢',
    description: 'Menyelesaikan topik Bilangan dan Nilai Tempat.',
    category: 'topic'
  },
  {
    id: 'math-explorer-2',
    name: 'Jagoan Hitung',
    icon: '➕',
    description: 'Menyelesaikan topik Penjumlahan dan Pengurangan.',
    category: 'topic'
  },
  {
    id: 'math-explorer-3',
    name: 'Detektif Bentuk',
    icon: '🔺',
    description: 'Menyelesaikan topik Bangun Datar dan Pola Sederhana.',
    category: 'topic'
  },
  {
    id: 'bi-explorer-1',
    name: 'Sahabat Huruf',
    icon: '🔤',
    description: 'Menyelesaikan topik Huruf dan Bunyi.',
    category: 'topic'
  },
  {
    id: 'bi-explorer-2',
    name: 'Pembaca Hebat',
    icon: '💬',
    description: 'Menyelesaikan topik Membaca Kata dan Kalimat Sederhana.',
    category: 'topic'
  },
  {
    id: 'bi-explorer-3',
    name: 'Pendongeng Cilik',
    icon: '📚',
    description: 'Menyelesaikan topik Memahami Cerita Pendek.',
    category: 'topic'
  },
  {
    id: 'ipas-explorer-1',
    name: 'Penjaga Tubuh Sehat',
    icon: '🧍',
    description: 'Menyelesaikan topik Bagian Tubuh Manusia dan Fungsinya.',
    category: 'topic'
  },
  {
    id: 'ipas-explorer-2',
    name: 'Sahabat Alam',
    icon: '🦋',
    description: 'Menyelesaikan topik Hewan dan Tumbuhan.',
    category: 'topic'
  },
  {
    id: 'ipas-explorer-3',
    name: 'Pahlawan Bumi',
    icon: '🌍',
    description: 'Menyelesaikan topik Lingkungan dan Makhluk Hidup.',
    category: 'topic'
  },
  {
    id: 'subject-star-mathematics',
    name: 'Bintang Matematika',
    icon: '🧮',
    description: 'Menyelesaikan semua topik Matematika Kelas 1.',
    category: 'milestone'
  },
  {
    id: 'subject-star-bahasa-indonesia',
    name: 'Bintang Bahasa',
    icon: '📖',
    description: 'Menyelesaikan semua topik Bahasa Indonesia Kelas 1.',
    category: 'milestone'
  },
  {
    id: 'subject-star-ipas',
    name: 'Bintang IPAS',
    icon: '🌱',
    description: 'Menyelesaikan semua topik IPAS Kelas 1.',
    category: 'milestone'
  },
  {
    id: 'grade-1-champion',
    name: 'Juara Kelas 1',
    icon: '👑',
    description: 'Menyelesaikan seluruh topik Kelas 1!',
    category: 'milestone'
  },
  {
    id: 'grade-2-champion',
    name: 'Juara Kelas 2',
    icon: '👑',
    description: 'Menyelesaikan seluruh topik Kelas 2!',
    category: 'milestone'
  },
  {
    id: 'grade-3-champion',
    name: 'Juara Kelas 3',
    icon: '👑',
    description: 'Menyelesaikan seluruh topik Kelas 3!',
    category: 'milestone'
  },
  {
    id: 'grade-4-champion',
    name: 'Juara Kelas 4',
    icon: '👑',
    description: 'Menyelesaikan seluruh topik Kelas 4!',
    category: 'milestone'
  },
  {
    id: 'grade-5-champion',
    name: 'Juara Kelas 5',
    icon: '👑',
    description: 'Menyelesaikan seluruh topik Kelas 5!',
    category: 'milestone'
  },
  {
    id: 'grade-6-champion',
    name: 'Juara Kelas 6',
    icon: '👑',
    description: 'Menyelesaikan seluruh topik Kelas 6!',
    category: 'milestone'
  }
];

export function calculateLevel(xp) {
  const safeXp = Math.max(0, Number(xp) || 0);
  return Math.floor(safeXp / XP_PER_LEVEL) + 1;
}

export function getLevelTitle(level) {
  const idx = Math.min(Math.max(0, (Number(level) || 1) - 1), LEVEL_TITLES.length - 1);
  return LEVEL_TITLES[idx];
}

export function getLevelProgress(xp) {
  const safeXp = Math.max(0, Number(xp) || 0);
  const level = calculateLevel(safeXp);
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  const percent = Math.round((currentLevelXp / XP_PER_LEVEL) * 100);

  return {
    level,
    title: getLevelTitle(level),
    currentLevelXp,
    neededForNextLevel: XP_PER_LEVEL,
    percent
  };
}

export function getBadgeById(badgeId) {
  return BADGE_CATALOG.find((badge) => badge.id === badgeId) || null;
}

export function getAllBadgesWithStatus(state, topicsBySubject = {}) {
  const earnedSet = new Set(state?.badges || []);
  const catalogIds = new Set(BADGE_CATALOG.map((b) => b.id));
  const baseList = BADGE_CATALOG.map((badge) => ({
    ...badge,
    earned: earnedSet.has(badge.id)
  }));

  // Include topic badges from the currently selected grade if not already in BADGE_CATALOG
  const currentTopics = Object.values(topicsBySubject || {}).flat();
  const extraBadges = [];
  currentTopics.forEach((topic) => {
    const bid = topic?.rewards?.badgeId;
    if (bid && !catalogIds.has(bid)) {
      catalogIds.add(bid);
      extraBadges.push({
        id: bid,
        name: topic.rewards?.badgeName || topic.title,
        icon: topic.icon || '🏅',
        description: `Menyelesaikan topik ${topic.title}.`,
        category: 'topic',
        earned: earnedSet.has(bid)
      });
    }
  });

  // Also include any previously earned badges from other grades
  earnedSet.forEach((bid) => {
    if (!catalogIds.has(bid)) {
      catalogIds.add(bid);
      extraBadges.push({
        id: bid,
        name: bid.replace(/-/g, ' '),
        icon: '🏅',
        description: 'Lencana topik yang sudah diraih.',
        category: 'topic',
        earned: true
      });
    }
  });

  return [...baseList, ...extraBadges];
}

function evaluateMilestoneBadges(completedTopics, topicsBySubject, gradeId = 'grade-1') {
  const completedSet = new Set(completedTopics);
  const earned = [];

  if (completedSet.size >= 1) {
    earned.push('first-step');
  }
  if (completedSet.size >= 3) {
    earned.push('diligent-learner');
  }

  const subjectKeys = ['mathematics', 'bahasa-indonesia', 'ipas'];
  let allTotal = 0;
  let allDone = 0;

  subjectKeys.forEach((subjectId) => {
    const list = Array.isArray(topicsBySubject?.[subjectId]) ? topicsBySubject[subjectId] : [];
    if (list.length > 0) {
      allTotal += list.length;
      const doneInSubject = list.filter((t) => completedSet.has(t.id)).length;
      allDone += doneInSubject;
      if (doneInSubject === list.length) {
        earned.push(`subject-star-${subjectId}`);
      }
    }
  });

  if (allTotal > 0 && allDone === allTotal) {
    earned.push(`${gradeId}-champion`);
  }

  return earned;
}

/**
 * Awards XP and badges for completing a topic, reading directly from LocalStorage
 * to prevent duplicate XP farming via refresh or repeated submissions.
 */
export function awardTopicCompletion({
  topic,
  subject,
  gradeId = 'grade-1',
  practiceResult,
  challengeResult,
  topicsBySubject
}) {
  const currentState = loadState();
  const previousLevel = calculateLevel(currentState.xp);
  const alreadyCompleted = currentState.completedTopics.includes(topic.id);

  // Merge quiz results (keep best percentage, record latest counts)
  const existingQuiz = currentState.quizResults[topic.id] || {};
  const nextPracticePct = practiceResult?.totalCount
    ? Math.max(existingQuiz.bestPracticePercent || 0, practiceResult.percentage || 0)
    : existingQuiz.bestPracticePercent || 0;
  const nextChallengePct = challengeResult?.totalCount
    ? Math.max(existingQuiz.bestChallengePercent || 0, challengeResult.percentage || 0)
    : existingQuiz.bestChallengePercent || 0;

  const updatedQuizResults = {
    ...currentState.quizResults,
    [topic.id]: {
      topicTitle: topic.title,
      subjectName: subject?.name || '',
      practiceCorrect: practiceResult?.correctCount ?? existingQuiz.practiceCorrect ?? 0,
      practiceTotal: practiceResult?.totalCount ?? existingQuiz.practiceTotal ?? 0,
      bestPracticePercent: nextPracticePct,
      challengeCorrect: challengeResult?.correctCount ?? existingQuiz.challengeCorrect ?? 0,
      challengeTotal: challengeResult?.totalCount ?? existingQuiz.challengeTotal ?? 0,
      bestChallengePercent: nextChallengePct,
      completedAt: existingQuiz.completedAt || new Date().toISOString(),
      lastAttemptAt: new Date().toISOString()
    }
  };

  if (alreadyCompleted) {
    const savedState = saveState({
      ...currentState,
      quizResults: updatedQuizResults
    });

    return {
      state: savedState,
      alreadyCompleted: true,
      xpAwarded: 0,
      previousLevel,
      newLevel: previousLevel,
      leveledUp: false,
      newlyUnlockedBadges: []
    };
  }

  const xpReward = Math.max(0, Number(topic?.rewards?.xp) || 50);
  const nextXp = currentState.xp + xpReward;
  const newLevel = calculateLevel(nextXp);
  const nextCompletedTopics = [...currentState.completedTopics, topic.id];

  // Collect topic badge + milestone badges
  const existingBadges = new Set(currentState.badges);
  const candidateBadgeIds = [];
  if (topic?.rewards?.badgeId) {
    candidateBadgeIds.push(topic.rewards.badgeId);
  }
  candidateBadgeIds.push(...evaluateMilestoneBadges(nextCompletedTopics, topicsBySubject, gradeId));

  const newlyUnlockedBadges = [];
  candidateBadgeIds.forEach((badgeId) => {
    if (!existingBadges.has(badgeId)) {
      existingBadges.add(badgeId);
      const badgeObj = getBadgeById(badgeId) || {
        id: badgeId,
        name: topic?.rewards?.badgeName || 'Lencana Baru',
        icon: '🏅',
        description: `Menyelesaikan topik ${topic.title}.`
      };
      newlyUnlockedBadges.push(badgeObj);
    }
  });

  const savedState = saveState({
    ...currentState,
    xp: nextXp,
    level: newLevel,
    completedTopics: nextCompletedTopics,
    badges: Array.from(existingBadges),
    quizResults: updatedQuizResults
  });

  return {
    state: savedState,
    alreadyCompleted: false,
    xpAwarded: xpReward,
    previousLevel,
    newLevel,
    leveledUp: newLevel > previousLevel,
    newlyUnlockedBadges
  };
}
