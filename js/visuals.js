/**
 * Deterministic, safe visual & SVG illustration builder for EduQuest lessons and quizzes.
 * Converts structured JSON visual descriptors into child-friendly visuals without raw HTML in JSON.
 */

import { escapeHtml } from './progress.js';

const SHAPE_SVGS = {
  circle: `
    <svg viewBox="0 0 80 80" class="shape-svg" aria-label="Lingkaran">
      <circle cx="40" cy="40" r="30" fill="#2864DC" stroke="#1C4BB0" stroke-width="4"/>
    </svg>
  `,
  triangle: `
    <svg viewBox="0 0 80 80" class="shape-svg" aria-label="Segitiga">
      <polygon points="40,10 70,68 10,68" fill="#FFD45A" stroke="#D9A418" stroke-width="4" stroke-linejoin="round"/>
    </svg>
  `,
  square: `
    <svg viewBox="0 0 80 80" class="shape-svg" aria-label="Persegi">
      <rect x="12" y="12" width="56" height="56" rx="8" fill="#58C77A" stroke="#3EA35D" stroke-width="4"/>
    </svg>
  `,
  rectangle: `
    <svg viewBox="0 0 100 80" class="shape-svg" aria-label="Persegi Panjang">
      <rect x="8" y="18" width="84" height="44" rx="8" fill="#FF9B54" stroke="#DF772E" stroke-width="4"/>
    </svg>
  `,
  star: `
    <svg viewBox="0 0 80 80" class="shape-svg" aria-label="Bintang">
      <polygon points="40,8 49,28 71,31 55,46 59,68 40,57 21,68 25,46 9,31 31,28" fill="#FFD45A" stroke="#D9A418" stroke-width="3.5" stroke-linejoin="round"/>
    </svg>
  `
};

function renderTenRodSvg() {
  const cells = Array.from({ length: 10 }, (_, idx) => {
    const y = 4 + idx * 14;
    return `<rect x="4" y="${y}" width="24" height="12" rx="3" fill="#2864DC" stroke="#FFFFFF" stroke-width="1.5"/>`;
  }).join('');
  return `<svg viewBox="0 0 32 148" class="ten-rod-svg" aria-label="1 batang puluhan">${cells}</svg>`;
}

function renderUnitCubeSvg() {
  return `
    <svg viewBox="0 0 28 28" class="unit-cube-svg" aria-label="1 balok satuan">
      <rect x="2" y="2" width="24" height="24" rx="5" fill="#FF9B54" stroke="#DF772E" stroke-width="2.5"/>
    </svg>
  `;
}

export function renderVisual(visual) {
  if (!visual || typeof visual !== 'object') {
    return '';
  }

  const captionHtml = visual.caption
    ? `<p class="visual-box__caption">${escapeHtml(visual.caption)}</p>`
    : '';

  switch (visual.type) {
    case 'emoji-grid': {
      const count = Number.isFinite(visual.count) ? Math.max(0, Math.min(30, visual.count)) : 0;
      const emoji = visual.emoji || '🍎';
      const items = Array.isArray(visual.items)
        ? visual.items
        : Array.from({ length: count }, () => emoji);

      const groupBy = Number.isFinite(visual.groupBy) && visual.groupBy > 0 ? visual.groupBy : 0;
      let innerHtml = '';

      if (groupBy > 0 && items.length > groupBy) {
        const groups = [];
        for (let i = 0; i < items.length; i += groupBy) {
          groups.push(items.slice(i, i + groupBy));
        }
        innerHtml = `
          <div class="visual-groups">
            ${groups
              .map(
                (group, idx) => `
                  <div class="visual-group-box">
                    <span class="visual-group-box__tag">${group.length === groupBy ? `${groupBy} (Puluhan)` : `${group.length} (Satuan)`}</span>
                    <div class="emoji-cluster">
                      ${group.map((item) => `<span class="emoji-token" aria-hidden="true">${escapeHtml(item)}</span>`).join('')}
                    </div>
                    <span class="sr-only">Kelompok ${idx + 1} berisi ${group.length} benda</span>
                  </div>
                `
              )
              .join('')}
          </div>
        `;
      } else {
        innerHtml = `
          <div class="emoji-cluster">
            ${items.map((item) => `<span class="emoji-token" aria-hidden="true">${escapeHtml(item)}</span>`).join('')}
          </div>
        `;
      }

      return `<div class="visual-box">${innerHtml}${captionHtml}</div>`;
    }

    case 'place-value': {
      const tens = Math.max(0, Math.min(5, Number(visual.tens) || 0));
      const ones = Math.max(0, Math.min(9, Number(visual.ones) || 0));
      const total = tens * 10 + ones;
      const hideTotal = Boolean(visual.hideTotal);

      return `
        <div class="visual-box">
          <div class="place-value-board">
            <div class="place-value-col">
              <div class="place-value-col__label">${hideTotal ? 'Puluhan' : `Puluhan (${tens})`}</div>
              <div class="place-value-col__blocks">
                ${tens > 0 ? Array.from({ length: tens }, () => renderTenRodSvg()).join('') : '<span class="form-hint">0</span>'}
              </div>
            </div>
            <div class="place-value-plus" aria-hidden="true">+</div>
            <div class="place-value-col">
              <div class="place-value-col__label">${hideTotal ? 'Satuan' : `Satuan (${ones})`}</div>
              <div class="place-value-col__blocks place-value-col__blocks--ones">
                ${ones > 0 ? Array.from({ length: ones }, () => renderUnitCubeSvg()).join('') : '<span class="form-hint">0</span>'}
              </div>
            </div>
            <div class="place-value-equals" aria-hidden="true">=</div>
            <div class="place-value-total">${hideTotal ? '?' : total}</div>
          </div>
          ${captionHtml}
        </div>
      `;
    }

    case 'addition-scene': {
      const leftCount = Math.max(0, Math.min(15, Number(visual.left?.count) || 0));
      const rightCount = Math.max(0, Math.min(15, Number(visual.right?.count) || 0));
      const leftEmoji = visual.left?.emoji || '🟡';
      const rightEmoji = visual.right?.emoji || '🔵';
      const operator = visual.operator || '+';

      return `
        <div class="visual-box">
          <div class="math-scene">
            <div class="math-scene__group">
              ${Array.from({ length: leftCount }, () => `<span class="emoji-token">${escapeHtml(leftEmoji)}</span>`).join('')}
            </div>
            <span class="math-scene__op">${escapeHtml(operator)}</span>
            <div class="math-scene__group">
              ${Array.from({ length: rightCount }, () => `<span class="emoji-token">${escapeHtml(rightEmoji)}</span>`).join('')}
            </div>
          </div>
          ${captionHtml}
        </div>
      `;
    }

    case 'shapes-svg': {
      const shapes = Array.isArray(visual.shapes) ? visual.shapes : [];
      return `
        <div class="visual-box">
          <div class="shapes-row">
            ${shapes
              .map((shapeItem) => {
                const key = typeof shapeItem === 'string' ? shapeItem : shapeItem?.shape;
                const label = typeof shapeItem === 'object' ? shapeItem?.label : '';
                const svg = SHAPE_SVGS[key] || '';
                return `
                  <div class="shape-tile">
                    ${svg}
                    ${label ? `<span class="shape-tile__label">${escapeHtml(label)}</span>` : ''}
                  </div>
                `;
              })
              .join('')}
          </div>
          ${captionHtml}
        </div>
      `;
    }

    case 'comparison-cards': {
      const cards = Array.isArray(visual.cards) ? visual.cards : [];
      return `
        <div class="visual-box">
          <div class="visual-cards-grid">
            ${cards
              .map(
                (card) => `
                  <div class="visual-mini-card">
                    <div class="visual-mini-card__icon" aria-hidden="true">${escapeHtml(card.emoji || '⭐')}</div>
                    <div class="visual-mini-card__label">${escapeHtml(card.label || '')}</div>
                    ${card.english ? `<div class="visual-mini-card__en">${escapeHtml(card.english)}</div>` : ''}
                  </div>
                `
              )
              .join('')}
          </div>
          ${captionHtml}
        </div>
      `;
    }

    case 'scene-card': {
      return `
        <div class="visual-box visual-box--scene">
          <div class="scene-card__emoji" aria-hidden="true">${escapeHtml(visual.emoji || '🌟')}</div>
          ${visual.title ? `<p class="scene-card__title">${escapeHtml(visual.title)}</p>` : ''}
          ${visual.subtitle ? `<p class="scene-card__subtitle">${escapeHtml(visual.subtitle)}</p>` : ''}
          ${captionHtml}
        </div>
      `;
    }

    default:
      return '';
  }
}

export function renderOptionVisual(option) {
  if (!option || typeof option !== 'object') {
    return '';
  }
  if (option.shape && SHAPE_SVGS[option.shape]) {
    return `<span class="option-visual">${SHAPE_SVGS[option.shape]}</span>`;
  }
  if (option.emoji) {
    return `<span class="option-emoji" aria-hidden="true">${escapeHtml(option.emoji)}</span>`;
  }
  return '';
}
