// 画面の見出しとナビゲーション、フッター、読み込み中・見つからないときの表示。
import { el } from '../dom.js';
import { href } from '../../router.js';

/**
 * @param {any} state event-store の状態
 * @param {'viewer'|'input'|'admin'|'share'} current
 */
export function pageHeader(state, current) {
  const id = state.eventId;
  const link = (name, label) => el('a', {
    class: 'btn', href: href(name, { eventId: id }), 'aria-current': current === name ? 'page' : false,
    'aria-pressed': current === name ? 'true' : false,
  }, label);
  return el('header', { class: 'topbar' },
    el('div', {},
      el('h1', {}, state.event?.name ?? 'ボウリング スコア'),
      state.event ? el('div', {}, `${state.event.date} ・ ${state.event.gameCount} ゲーム`) : null,
    ),
    el('nav', { class: 'nav', 'aria-label': '画面の切り替え' },
      link('viewer', 'スコアを見る'),
      link('input', '入力する'),
    ),
  );
}

const FOOTER_PAGES = ['viewer', 'input', 'admin', 'share'];

/**
 * ページの最後のフッターの中身（007 の contracts/ui-header-footer.md の §2）。イベントの画面でなければ null。
 * ルートの情報だけで作るので、イベントの読み込みを待たない（007 の R601）。
 * @param {{ name: string, eventId?: string }} route
 * @returns {HTMLElement[] | null}
 */
export function pageFooter(route) {
  if (!FOOTER_PAGES.includes(route.name) || !route.eventId) return null;
  const link = (name, label) => {
    const current = route.name === name;
    return el('a', {
      class: 'footlink', href: href(name, { eventId: route.eventId }), 'aria-current': current ? 'page' : false,
    }, current ? el('span', { 'aria-hidden': 'true' }, '● ') : null, label);
  };
  return [
    el('nav', { 'aria-label': '幹事と共有' },
      link('admin', '幹事'),
      link('share', '参加用 QR')),
    // 閉じるまで残る通知にリンクが隠れないよう、下に余白を取る（007 の R609）
    el('p', { class: 'pagefoot-copy' }, '© 2026 rou'),
  ];
}

/** 読み込み中・見つからない・エラーのときの表示。表示できるなら null を返す */
export function loadingOrMissing(state) {
  if (state.error) {
    return el('div', { class: 'card' }, el('p', { class: 'error', role: 'alert' }, '読み込めませんでした。URL を確かめてください。'));
  }
  if (state.eventMissing) {
    return el('div', { class: 'card' },
      el('p', { class: 'error', role: 'alert' }, 'イベントが見つかりません。URL を確かめてください。'),
      el('p', {}, el('a', { href: '#/' }, '新しいイベントを作る')));
  }
  if (!state.event) return el('p', { class: 'note' }, '読み込み中…');
  return null;
}

/** ゲームを切り替えるボタン。見える文字は番号だけで、読み上げは「ゲーム n」（007 の R606） */
export function gameTabs(gameCount, selected, onSelect) {
  const tabs = [];
  for (let g = 1; g <= gameCount; g++) {
    tabs.push(el('button', {
      type: 'button', class: 'btn seg-num', 'aria-label': `ゲーム ${g}`, 'aria-pressed': g === selected ? 'true' : 'false',
      onclick: () => onSelect(g),
    }, String(g)));
  }
  return el('div', { class: 'seg', role: 'group', 'aria-label': 'ゲーム' },
    el('span', { class: 'seg-label', 'aria-hidden': 'true' }, 'ゲーム:'),
    tabs);
}

/**
 * 描き直しても、入力中の欄のフォーカス・文字・カーソル位置を残す（入力中の文字が消えないように）。
 * 欄は id で見つけ直すので、描き直す欄には id を付けておくこと。
 * @param {HTMLElement} root
 * @param {() => void} render
 */
export function deferWhileEditing(root, render) {
  const request = () => {
    const a = document.activeElement;
    const editing = a && a.id && root.contains(a) && ['INPUT', 'SELECT', 'TEXTAREA'].includes(a.tagName);
    const saved = editing
      ? { id: a.id, value: a.value, start: safe(() => a.selectionStart), end: safe(() => a.selectionEnd) }
      : null;
    render();
    if (!saved) return;
    const n = document.getElementById(saved.id);
    if (!n || !root.contains(n) || n.disabled) return;
    n.value = saved.value;
    n.focus({ preventScroll: true });
    if (saved.start !== null && saved.start !== undefined) safe(() => n.setSelectionRange(saved.start, saved.end));
  };
  return { request, dispose() {} };
}

function safe(fn) {
  try { return fn(); } catch { return null; }
}
