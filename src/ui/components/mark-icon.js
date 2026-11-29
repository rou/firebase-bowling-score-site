// ストライク・スペアの絵（010 の FR-901・FR-912、research.md の R901・R902・R905）。
// 色ではなく形で見分ける: ストライクは星、スペアは / の向きの三角。塗りは置かれた場所の文字の色（currentColor）。
// SVG は createElementNS で作る（el() は HTML の要素を作るため。innerHTML は使わない）。パスは定数で、利用者の入力を含まない。
import { el } from '../dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** @type {Record<'strike' | 'spare', string>} */
const PATHS = {
  strike: 'M12 1.6 L14.7 8.88 L22.46 9.2 L16.37 14.02 L18.47 21.5 L12 17.2 L5.53 21.5 L7.63 14.02 L1.54 9.2 L9.3 8.88 Z',
  spare: 'M2 22 L22 22 L22 2 Z',
};

/** 記号の名前（画面の名前と、読み上げで使う） */
export const MARK_NAMES = { strike: 'ストライク', spare: 'スペア' };

/**
 * スコア表の記号（frameMarks の値）を、絵の種類にする（data-model.md の 1）。
 * @param {unknown} mark
 * @returns {'strike' | 'spare' | null}
 */
export function markKind(mark) {
  if (mark === 'X') return 'strike';
  if (mark === '/') return 'spare';
  return null;
}

/**
 * 絵を作る。読み上げからは外す（意味は、置かれた所の名前や aria-label で伝える）。
 * @param {'strike' | 'spare'} kind
 * @returns {SVGSVGElement}
 */
export function markIcon(kind) {
  const d = PATHS[kind];
  if (!d) throw new Error(`unknown mark kind: ${kind}`);
  const svg = /** @type {SVGSVGElement} */ (document.createElementNS(SVG_NS, 'svg'));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'mark-icon');
  svg.setAttribute('data-icon', kind);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

/** スコア表の下に置く凡例（FR-909）。絵は飾りで、名前の文字で伝える */
export function markLegend() {
  const item = (icon, text) => el('span', { class: 'mark-legend-item' }, icon, text);
  return el('p', { class: 'mark-legend', 'data-testid': 'mark-legend' },
    item(markIcon('strike'), MARK_NAMES.strike),
    item(markIcon('spare'), MARK_NAMES.spare),
    item(el('span', { class: 'mark-legend-dash' }, '-'), '0 本'));
}
