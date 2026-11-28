// ランキング（FR-022〜026）。個人・家族別（ゲームごと）・家族別（通算）を切り替える。
import { el } from '../dom.js';
import { rankPlayers, rankFamilies, rankFamiliesOverall } from '../../score/ranking.js';
import { gameEntries } from '../../data/selectors.js';

const TABS = [
  ['players', '個人'],
  ['families', '家族別'],
  ['overall', '家族別（通算）'],
];

/**
 * @param {any} store event-store
 * @param {number} game
 * @param {{ tab: string, onTab: (tab: string) => void }} opts
 */
export function rankingView(store, game, { tab, onTab }) {
  const state = store.state;
  const gameCount = state.event?.gameCount ?? 0;
  const tabs = el('div', { class: 'seg', role: 'group', 'aria-label': 'ランキングの種類' },
    TABS.map(([k, label]) => el('button', { type: 'button', class: 'btn', 'aria-pressed': tab === k ? 'true' : 'false', 'data-rank-tab': k, onclick: () => onTab(k) }, label)));

  let title;
  let list;
  if (tab === 'players') {
    title = `ゲーム ${game} の個人`;
    const rows = rankPlayers(gameEntries(store, game));
    list = rows.map((r) => el('li', { class: r.rank === 1 ? 'top' : '', 'data-rank-player': r.playerId },
      el('span', { class: 'no' }, `${r.rank === 1 ? '★' : ''}${r.rank}位`),
      el('span', { class: 'who' }, r.name, el('small', {}, r.family)),
      el('span', { class: 'sc' }, String(r.total),
        el('small', {}, `${r.scratch}${r.handicap ? ` + ハンデ ${r.handicap}` : ''}`),
        r.inProgress ? el('span', { class: 'prog' }, '途中') : null)));
  } else {
    const rows = tab === 'families'
      ? rankFamilies(gameEntries(store, game))
      : rankFamiliesOverall(Array.from({ length: gameCount }, (_, i) => gameEntries(store, i + 1)));
    title = tab === 'families' ? `ゲーム ${game} の家族別（1 人あたりの平均）` : '家族別の通算（1 人 1 ゲームあたりの平均）';
    list = rows.map((r) => el('li', { class: r.rank === 1 ? 'top' : '', 'data-rank-family': r.family },
      el('span', { class: 'no' }, `${r.rank === 1 ? '★' : ''}${r.rank}位`),
      el('span', { class: 'who' }, r.family, el('small', {}, tab === 'families' ? `${r.members} 人` : `のべ ${r.members} 人・ゲーム`)),
      el('span', { class: 'sc' }, r.average.toFixed(1), r.inProgress ? el('span', { class: 'prog' }, '途中') : null)));
  }

  return el('section', { class: 'rank', 'aria-label': 'ランキング' },
    el('h2', {}, 'ランキング'),
    tabs,
    el('h3', {}, title),
    list.length ? el('ol', {}, list) : el('p', { class: 'note' }, 'まだスコアがありません。'),
    el('p', { class: 'note' }, '点数はハンデ込みです。'));
}
