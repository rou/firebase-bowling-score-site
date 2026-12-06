// ストライク・スペアの絵（010 の FR-901・FR-912、research.md の R901・R902・R905）。
// 色ではなく形で見分ける: ストライクは左右の 2 つの三角（手書きの記録用紙の形。011 の R1001）、スペアは / の向きの三角。
// 塗りは置かれた場所の文字の色（currentColor。011 で印も文字の色にした）。
// SVG は createElementNS で作る（el() は HTML の要素を作るため。innerHTML は使わない）。パスは定数で、利用者の入力を含まない。
import { el } from '../dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** @type {Record<'strike' | 'spare', string>} */
const PATHS = {
  strike: 'M2 2 L12 12 L2 22 Z M22 2 L12 12 L22 22 Z',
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
  if (!PATHS[kind]) throw new Error(`unknown mark kind: ${kind}`);
  const svg = /** @type {SVGSVGElement} */ (document.createElementNS(SVG_NS, 'svg'));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'mark-icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.append(document.createElementNS(SVG_NS, 'path'));
  setMarkKind(svg, kind);
  return svg;
}

/**
 * markIcon() が作った絵の種類を、要素を替えずに替える（013 の R1203）。押している途中の絵が消えないように。
 * @param {SVGSVGElement} svg
 * @param {'strike' | 'spare'} kind
 */
export function setMarkKind(svg, kind) {
  const d = PATHS[kind];
  if (!d) throw new Error(`unknown mark kind: ${kind}`);
  svg.setAttribute('data-icon', kind);
  svg.querySelector('path').setAttribute('d', d);
}

/** スコア表の下に置く凡例（FR-909）。絵は飾りで、名前の文字で伝える */
export function markLegend() {
  const item = (icon, text) => el('span', { class: 'mark-legend-item' }, icon, text);
  return el('p', { class: 'mark-legend', 'data-testid': 'mark-legend' },
    item(markIcon('strike'), MARK_NAMES.strike),
    item(markIcon('spare'), MARK_NAMES.spare),
    item(el('span', { class: 'mark-legend-dash' }, '-'), '0 本'));
}
