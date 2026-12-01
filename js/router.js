/**
 * Hash-based client router for EduQuest.
 * Uses hash URLs (#/...) so navigation and browser refresh work reliably
 * on GitHub Pages repository subpaths without server-side rewrites.
 */

export function parseHashRoute(hashValue = window.location.hash) {
  const raw = (hashValue || '#/').replace(/^#/, '');
  const normalized = raw.startsWith('/') ? raw : `/${raw}`;
  const segments = normalized.split('/').filter(Boolean);

  if (segments.length === 0) {
    return { name: 'home', params: {}, navKey: 'home' };
  }

  if (segments[0] === 'subjects' && segments[1]) {
    return {
      name: 'topics',
      params: { subjectId: decodeURIComponent(segments[1]) },
      navKey: 'subjects'
    };
  }

  if (segments[0] === 'subjects') {
    return { name: 'subjects', params: {}, navKey: 'subjects' };
  }

  if (segments[0] === 'lesson' && segments[1]) {
    return {
      name: 'lesson',
      params: { topicId: decodeURIComponent(segments[1]) },
      navKey: 'subjects'
    };
  }

  if (segments[0] === 'progress') {
    return { name: 'progress', params: {}, navKey: 'progress' };
  }

  return { name: 'home', params: {}, navKey: 'home' };
}

export function navigateTo(hashPath) {
  const target = hashPath.startsWith('#') ? hashPath : `#${hashPath}`;
  if (window.location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  window.location.hash = target;
}

export function updateActiveNav(navKey) {
  const links = document.querySelectorAll('[data-nav]');
  links.forEach((link) => {
    const isMatch = link.getAttribute('data-nav') === navKey;
    link.classList.toggle('is-active', isMatch);
    if (isMatch) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

export function initRouter(onRouteChange) {
  const handleChange = () => {
    const route = parseHashRoute(window.location.hash);
    updateActiveNav(route.navKey);
    onRouteChange(route);
  };

  window.addEventListener('hashchange', handleChange);
  handleChange();

  return () => window.removeEventListener('hashchange', handleChange);
}
