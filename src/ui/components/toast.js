// 画面の下に出す通知。閉じるまで残す。操作のボタンを 1 つ付けられる。
import { el } from '../dom.js';

/**
 * @param {string} message
 * @param {{ action?: { label: string, onClick: () => void }, kind?: 'info' | 'warn', key?: string }} [opts]
 * @returns {() => void} 閉じる関数
 */
export function showToast(message, opts = {}) {
  const host = document.getElementById('toasts');
  if (!host) return () => {};
  if (opts.key) host.querySelector(`[data-key="${CSS.escape(opts.key)}"]`)?.remove();
  const close = () => box.remove();
  const box = el('div', { class: `toast ${opts.kind === 'warn' ? 'toast-warn' : ''}`, role: 'status', 'data-key': opts.key || '' },
    el('span', { class: 'toast-msg' }, (opts.kind === 'warn' ? '⚠ ' : 'ℹ ') + message),
    opts.action
      ? el('button', { class: 'btn', type: 'button', onclick: () => { close(); opts.action.onClick(); } }, opts.action.label)
      : null,
    el('button', { class: 'btn btn-ghost', type: 'button', 'aria-label': '閉じる', onclick: close }, '閉じる'),
  );
  host.append(box);
  return close;
}
