// 閲覧画面（参加用 URL）。全員のスコア表とランキング。この画面では投球を記録できない（FR-009a）。
import { el, setChildren } from '../dom.js';
import { getSession } from '../../data/session.js';
import { gameEntries, lanesOf, familiesOf, gameStarted, laneName } from '../../data/selectors.js';
import { nextRoll } from '../../score/bowling.js';
import { href } from '../../router.js';
import { pageHeader, loadingOrMissing, gameTabs } from '../components/page.js';
import { scoreSheet } from '../components/scoresheet.js';
import { markLegend } from '../components/mark-icon.js';
import { rankingView } from '../components/ranking-view.js';

/** いちばん新しい、投球のあるゲーム（無ければ 1） */
function latestGame(store) {
  let g = 1;
  for (const s of store.state.scores.values()) if (s.rolls.length && s.game > g) g = s.game;
  return Math.min(g, store.state.event.gameCount);
}

export function viewerView(root, route) {
  const { store } = getSession(route.eventId);
  let query = route.query;
  let game = Number(query.get('game')) || null;
  let rankTab = 'players';
  const head = el('div');
  const body = el('div');
  root.append(head, body);

  const setQuery = (patch) => {
    const q = new URLSearchParams(query);
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === '') q.delete(k); else q.set(k, v); }
    location.hash = href('viewer', { eventId: route.eventId, query: Object.fromEntries(q) });
  };

  const filterBar = (state) => {
    const family = query.get('family') ?? '';
    const player = query.get('player') ?? '';
    const famSel = el('select', { id: 'flt-family', 'aria-label': '家族で絞り込む' },
      el('option', { value: '' }, '全員'),
      familiesOf(state.players).map((f) => el('option', { value: f, selected: f === family }, f)));
    famSel.addEventListener('change', () => setQuery({ family: famSel.value, player: null }));
    const pool = state.players.filter((p) => !family || p.family === family);
    const plSel = el('select', { id: 'flt-player', 'aria-label': 'メンバーで絞り込む' },
      el('option', { value: '' }, family ? `${family} の全員` : 'メンバーを選ぶ'),
      pool.map((p) => el('option', { value: p.id, selected: p.id === player }, p.name)));
    plSel.addEventListener('change', () => setQuery({ player: plSel.value }));
    return el('div', { class: 'form-grid' },
      el('div', {}, el('label', { for: 'flt-family' }, '家族'), famSel),
      el('div', {}, el('label', { for: 'flt-player' }, 'メンバー'), plSel));
  };

  const render = () => {
    const state = store.state;
    setChildren(head, pageHeader(state, 'viewer'));
    const m = loadingOrMissing(state);
    if (m) { setChildren(body, m); return; }
    if (!game || game > state.event.gameCount) game = latestGame(store);

    const family = query.get('family');
    const player = query.get('player');
    let entries = gameEntries(store, game).filter((e) => e.lane !== null);
    if (family) entries = entries.filter((e) => e.family === family);
    if (player) entries = entries.filter((e) => e.playerId === player);

    let sheets;
    if (!gameStarted(state, game)) {
      sheets = el('p', { class: 'card note', 'data-testid': 'not-started' }, `ゲーム ${game} はまだ始まっていません。`);
    } else if (!entries.length) {
      sheets = el('p', { class: 'note' }, '表示するメンバーがいません。');
    } else {
      const groups = [];
      for (const l of [...lanesOf(state.event).map((x) => x.id)]) {
        const g = entries.filter((e) => e.lane === l);
        if (g.length) groups.push([l, g]);
      }
      sheets = groups.map(([l, g]) => {
        const done = g.filter((e) => nextRoll(e.rolls).done).length;
        return el('div', { 'data-lane': l },
          el('div', { class: 'lane-title' }, `${laneName(state.event, l)}（${done}/${g.length} 人 終了）`),
          scoreSheet(g, { caption: `${laneName(state.event, l)} のスコア表` }));
      });
    }

    setChildren(body,
      gameTabs(state.event.gameCount, game, (g) => { game = g; setQuery({ game: String(g) }); render(); }),
      filterBar(state),
      el('div', { class: 'split' },
        el('div', { 'data-testid': 'sheets' }, sheets, Array.isArray(sheets) && sheets.length ? markLegend() : null),
        el('div', { class: 'side' }, rankingView(store, game, { tab: rankTab, onTab: (t) => { rankTab = t; render(); } }))),
      el('p', { class: 'note' }, '投球を入力するときは、上の「入力する」を選んでください。'));
  };

  const unsub = store.subscribe(render);
  const unmount = () => unsub();
  unmount.onQuery = (q) => { query = q; const g = Number(q.get('game')); if (g) game = g; render(); };
  return unmount;
}
