// 画面の見出しとナビゲーション、読み込み中・見つからないときの表示。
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
      link('admin', '幹事'),
      link('share', '参加用 QR'),
    ),
  );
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

/** ゲームを切り替えるボタン */
export function gameTabs(gameCount, selected, onSelect) {
  const tabs = [];
  for (let g = 1; g <= gameCount; g++) {
    tabs.push(el('button', {
      type: 'button', class: 'btn', 'aria-pressed': g === selected ? 'true' : 'false',
      onclick: () => onSelect(g),
    }, `ゲーム ${g}`));
  }
  return el('div', { class: 'seg', role: 'group', 'aria-label': 'ゲーム' }, tabs);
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
