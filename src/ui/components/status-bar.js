// 状態の帯（FR-030、FR-036）。「オフライン」「送信待ち N 件」「同期済み」「編集期間は終わりました」を
// 文字と記号で出す（色だけに頼らない）。
import { el } from '../dom.js';
import { isExpired } from '../../data/selectors.js';
import { showFailedList } from '../../data/session.js';

/**
 * @param {HTMLElement} host
 * @param {any | null} session イベントを開いていないときは null
 */
export function mountStatusBar(host, session) {
  const bar = el('div', { class: 'statusbar', 'data-testid': 'status' });
  host.replaceChildren(bar);

  const render = () => {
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
    bar.replaceChildren(...parts);
    bar.hidden = parts.length === 0;
  };

  const offs = [];
  window.addEventListener('online', render);
  window.addEventListener('offline', render);
  offs.push(() => { window.removeEventListener('online', render); window.removeEventListener('offline', render); });
  if (session) {
    offs.push(session.store.subscribe(render));
    offs.push(session.outbox.subscribe(render));
  }
  render();
  return () => offs.forEach((f) => f());
}
