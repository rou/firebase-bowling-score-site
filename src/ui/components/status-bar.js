// 状態の帯（FR-030、FR-036）。「オフライン」「送信待ち N 件」「同期済み」「編集期間は終わりました」を
// 文字と記号で出す（色だけに頼らない）。識別の失敗（005）も、ここに出す（contracts/ui-auth-error.md）。
import { el, setChildren } from '../dom.js';
import { authStatus } from '../../data/auth-status.js';
import { authErrorHint } from '../../data/auth-errors.js';
import { isExpired } from '../../data/selectors.js';
import { showFailedList } from '../../data/session.js';

/**
 * @param {HTMLElement} host
 * @param {any | null} session イベントを開いていないときは null
 */
export function mountStatusBar(host, session) {
  // 識別の失敗の文と、そのほかの表示を分けて持つ。識別の失敗の文は、状態が変わらない間は作り直さない
  // （送信待ちなどで描き直すたびに読み上げが繰り返されたり、「詳しく」の焦点が失われたりしないように。005 の T020）
  const rest = el('div', { class: 'st-rest' });
  const bar = el('div', { class: 'statusbar', 'data-testid': 'status' }, rest);
  setChildren(host, bar);

  /** @type {HTMLElement | null} */
  let authNode = null;
  let authKey = '';

  /** 識別の失敗の文（005 の FR-404・FR-405・FR-411） */
  const buildAuthPart = (s) => {
    const text = s.phase === 'config-error'
      ? '⚠ アプリの設定に問題があるため保存できません'
      : '⚠ 端末を識別できていないため保存できません';
    const code = (s.code ?? '不明').slice(0, 80);
    const details = el('details', { class: 'st-auth-details' },
      el('summary', {}, '詳しく'),
      el('p', { 'data-testid': 'auth-hint' }, authErrorHint(s.cause)),
      el('p', { class: 'st-auth-code' }, `エラーのコード: ${code}`));
    return el('div', { class: 'st-auth', 'data-status': 'auth-error', 'data-auth-phase': s.phase, role: 'alert' },
      el('span', { class: 'st-auth-msg' }, text),
      el('button', { type: 'button', class: 'btn', onclick: () => location.reload() }, '読み込み直す'),
      details);
  };

  const renderAuth = () => {
    const s = authStatus.get();
    const show = s.phase === 'config-error' || s.phase === 'unknown-error';
    const key = show ? `${s.phase}\n${s.code}` : '';
    if (key === authKey) return;
    authKey = key;
    const next = show ? buildAuthPart(s) : null;
    if (authNode && next) authNode.replaceWith(next);
    else if (authNode) authNode.remove();
    else if (next) bar.prepend(next);
    authNode = next;
  };

  const render = () => {
    renderAuth();
    const online = navigator.onLine;
    const parts = [];
    if (!online) parts.push(el('span', { class: 'st-off', 'data-status': 'offline' }, '⚠ オフライン'));
    if (session) {
      const st = session.store.state;
      const pending = session.outbox.pending().length;
      const failed = session.outbox.failed().length;
      if (isExpired(st.event)) parts.push(el('span', { class: 'st-expired', 'data-status': 'expired' }, '🔒 編集期間は終わりました'));
      if (pending > 0) parts.push(el('span', { class: 'st-warn', 'data-status': 'pending' }, `⏳ 送信待ち ${pending} 件`));
      else if (online && st.loaded.event && !st.fromCache) parts.push(el('span', { class: 'st-ok', 'data-status': 'synced' }, '✓ 同期済み'));
      if (failed > 0) {
        parts.push(el('button', { type: 'button', class: 'btn st-warn', 'data-status': 'failed', onclick: () => showFailedList(session) },
          `記録できなかった投球 ${failed} 件`));
      }
    }
    if (online && !session) parts.push(el('span', { class: 'st-ok' }, '✓ オンライン'));
    setChildren(rest, parts);
    bar.hidden = parts.length === 0 && !authNode;
  };

  const offs = [];
  window.addEventListener('online', render);
  window.addEventListener('offline', render);
  offs.push(() => { window.removeEventListener('online', render); window.removeEventListener('offline', render); });
  offs.push(authStatus.subscribe(render));
  if (session) {
    offs.push(session.store.subscribe(render));
    offs.push(session.outbox.subscribe(render));
  }
  render();
  return () => offs.forEach((f) => f());
}
