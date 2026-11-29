// 状態の帯（FR-030、FR-036）。「オフライン」「送信待ち N 件」「同期済み」「編集期間は終わりました」を
// 文字と記号で出す（色だけに頼らない）。識別の失敗（005）も、ここに出す（contracts/ui-auth-error.md）。
import { el } from '../dom.js';
import { authStatus } from '../../data/auth-status.js';
import { authErrorHint } from '../../data/auth-errors.js';
import { isExpired } from '../../data/selectors.js';
import { showFailedList } from '../../data/session.js';

/**
 * @param {HTMLElement} host
 * @param {any | null} session イベントを開いていないときは null
 */
export function mountStatusBar(host, session) {
  const bar = el('div', { class: 'statusbar', 'data-testid': 'status' });
  host.replaceChildren(bar);

  // 描き直しても「詳しく」を閉じない
  let hintOpen = false;

  /** 識別の失敗の文（005 の FR-404・FR-405・FR-411）。出さないときは null */
  const authPart = () => {
    const s = authStatus.get();
    if (s.phase !== 'config-error' && s.phase !== 'unknown-error') return null;
    const text = s.phase === 'config-error'
      ? '⚠ アプリの設定に問題があるため保存できません'
      : '⚠ 端末を識別できていないため保存できません';
    const code = (s.code ?? '不明').slice(0, 80);
    const details = el('details', { class: 'st-auth-details', open: hintOpen },
      el('summary', {}, '詳しく'),
      el('p', { 'data-testid': 'auth-hint' }, authErrorHint(s.cause)),
      el('p', { class: 'st-auth-code' }, `エラーのコード: ${code}`));
    details.addEventListener('toggle', () => { hintOpen = details.open; });
    return el('div', { class: 'st-auth', 'data-status': 'auth-error', 'data-auth-phase': s.phase, role: 'alert' },
      el('span', { class: 'st-auth-msg' }, text),
      el('button', { type: 'button', class: 'btn', onclick: () => location.reload() }, '読み込み直す'),
      details);
  };

  const render = () => {
    const online = navigator.onLine;
    const parts = [];
    const auth = authPart();
    if (auth) parts.push(auth);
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
    bar.replaceChildren(...parts);
    bar.hidden = parts.length === 0;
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
