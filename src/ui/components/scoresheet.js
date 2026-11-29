// スコア表（FR-019、FR-020、research.md の R6）。1 人 1 行。名前と合計の列を固定し、
// フレームの部分だけを表の中で横にスクロールさせる。
import { el } from '../dom.js';
import { analyze, frameMarks, nextRoll } from '../../score/bowling.js';
import { markIcon, markKind, MARK_NAMES } from './mark-icon.js';

/** マスの読み上げ（記号の代わりに名前。010 の FR-908） */
const spoken = (m) => (markKind(m) ? MARK_NAMES[markKind(m)] : m);

/** マスの記号。ストライク・スペアは絵にする（FR-907、data-model.md の 3） */
function markCell(m) {
  const kind = markKind(m);
  return el('span', { class: `mk${kind ? ' hit' : ''}`, 'data-mark': m }, kind ? markIcon(kind) : m);
}

/**
 * @param {{playerId: string, name: string, family: string, rolls: number[], handicap: number, lane: string|null, pending?: boolean}[]} entries
 * @param {{ currentPlayerId?: string|null, onSelect?: (playerId: string) => void, onFrame?: (playerId: string, frame: number) => void,
 *   selectedFrame?: {playerId: string, frame: number} | null, caption?: string }} [opts]
 */
export function scoreSheet(entries, opts = {}) {
  const head = el('tr', {},
    el('th', { class: 'c-name', scope: 'col' }, '名前'),
    Array.from({ length: 10 }, (_, i) => el('th', { scope: 'col' }, String(i + 1))),
    el('th', { class: 'c-total', scope: 'col' }, '合計'));

  const rows = entries.map((e) => {
    const a = analyze(e.rolls);
    const n = nextRoll(e.rolls);
    const on = opts.currentPlayerId === e.playerId;
    const cells = a.frames.map((f, k) => {
      const marks = frameMarks(k, f.rolls);
      const cur = (on && !n.done && n.frame === k)
        || (opts.selectedFrame && opts.selectedFrame.playerId === e.playerId && opts.selectedFrame.frame === k);
      const label = `${k + 1} フレーム: ${marks.filter(Boolean).map(spoken).join(' ') || '未投球'}${f.cumulative !== null ? `、累計 ${f.cumulative}` : ''}`;
      const td = el('td', { class: `fr${k === 9 ? ' f10' : ''}${cur ? ' cur' : ''}`, 'data-frame': k, 'aria-label': label },
        el('div', { class: 'marks', 'aria-hidden': 'true' }, marks.map(markCell)),
        el('div', { class: 'cum', 'aria-hidden': 'true' }, f.cumulative ?? ''));
      if (opts.onFrame) {
        td.tabIndex = 0;
        td.setAttribute('role', 'button');
        td.addEventListener('click', (ev) => { ev.stopPropagation(); opts.onFrame(e.playerId, k); });
        td.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); opts.onFrame(e.playerId, k); } });
      }
      return td;
    });
    const nameCell = el('th', { class: 'c-name', scope: 'row' },
      opts.onSelect
        ? el('button', { type: 'button', class: 'nm-btn', 'aria-pressed': on ? 'true' : 'false', 'aria-label': `${e.name} を入力する人にする` },
          el('span', { class: 'nm' }, e.name))
        : el('span', { class: 'nm' }, e.name),
      el('small', {}, `${e.family}${e.handicap ? `・ハンデ ${e.handicap}` : ''}${e.pending ? '・送信待ち' : ''}`));
    const tr = el('tr', {
      class: `${on ? 'on' : ''}${opts.onSelect ? ' selectable' : ''}`,
      'data-player': e.playerId,
    }, nameCell, cells, el('td', { class: 'c-total', 'data-total': e.playerId }, String(a.total)));
    if (opts.onSelect) tr.addEventListener('click', () => opts.onSelect(e.playerId));
    return tr;
  });

  return el('div', { class: 'sheet-scroll', role: 'region', 'aria-label': opts.caption ?? 'スコア表', tabindex: '0' },
    el('table', { class: 'sheet' },
      opts.caption ? el('caption', { class: 'visually-hidden' }, opts.caption) : null,
      el('thead', {}, head),
      el('tbody', {}, rows)));
}

/** 入力中のフレームが見える位置まで、表を横にスクロールする（FR-020a） */
export function scrollToCurrent(container) {
  const cur = container.querySelector('td.fr.cur');
  if (!cur) return;
  const scroller = cur.closest('.sheet-scroll');
  if (!scroller) return;
  const name = scroller.querySelector('tbody .c-name');
  const total = scroller.querySelector('tbody .c-total');
  const left = cur.offsetLeft - (name ? name.offsetWidth : 0) - 4;
  const right = cur.offsetLeft + cur.offsetWidth + (total ? total.offsetWidth : 0) + 4 - scroller.clientWidth;
  if (scroller.scrollLeft > left) scroller.scrollLeft = left;
  else if (scroller.scrollLeft < right) scroller.scrollLeft = right;
}
