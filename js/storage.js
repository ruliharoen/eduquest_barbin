/**
 * Safe LocalStorage persistence layer for EduQuest.
 * Stores only non-sensitive local learning progress on the current browser/device.
 */

const STORAGE_KEY = 'eduquest_progress_v1';

export const AVATAR_OPTIONS = ['🦊', '🐼', '🦁', '🐰', '🦉', '🐸', '🐯', '🐨'];

export function createDefaultState() {
  return {
    version: 1,
    nickname: '',
    avatar: '🦊',
    selectedGrade: 'grade-1',
    soundEnabled: true,
    xp: 0,
    level: 1,
    completedTopics: [],
    badges: [],
    quizResults: {},
    lastActivity: null
  };
}

function sanitizeState(raw) {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  return {
    version: 1,
    nickname: typeof raw.nickname === 'string' ? raw.nickname.trim().slice(0, 20) : defaults.nickname,
    avatar: AVATAR_OPTIONS.includes(raw.avatar) ? raw.avatar : defaults.avatar,
    selectedGrade: typeof raw.selectedGrade === 'string' && raw.selectedGrade ? raw.selectedGrade : defaults.selectedGrade,
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : defaults.soundEnabled,
    xp: Number.isFinite(raw.xp) && raw.xp >= 0 ? Math.floor(raw.xp) : defaults.xp,
    level: Number.isFinite(raw.level) && raw.level >= 1 ? Math.floor(raw.level) : defaults.level,
    completedTopics: Array.isArray(raw.completedTopics)
      ? Array.from(new Set(raw.completedTopics.filter((id) => typeof id === 'string')))
      : [],
    badges: Array.isArray(raw.badges)
      ? Array.from(new Set(raw.badges.filter((id) => typeof id === 'string')))
      : [],
    quizResults: raw.quizResults && typeof raw.quizResults === 'object' && !Array.isArray(raw.quizResults) ? raw.quizResults : {},
    lastActivity: raw.lastActivity && typeof raw.lastActivity === 'object' ? raw.lastActivity : null
  };
}

export function loadState() {
  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      return createDefaultState();
    }
    const parsed = JSON.parse(serialized);
    return sanitizeState(parsed);
  } catch (error) {
    console.warn('Gagal membaca progres lokal, menggunakan data awal:', error);
    return createDefaultState();
  }
}

export function saveState(state) {
  const safeState = sanitizeState(state);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeState));
  } catch (error) {
    console.warn('Gagal menyimpan progres ke LocalStorage:', error);
  }
  return safeState;
}

export function updateState(updater) {
  const current = loadState();
  const next = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
  return saveState(next);
}

export function resetState() {
  const fresh = createDefaultState();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('Gagal menghapus progres lokal:', error);
  }
  return fresh;
}
