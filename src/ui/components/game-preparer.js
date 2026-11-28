// ゲームを開いたときの準備（ensureGameScores）を、いつ試みるか決める。幹事画面と入力画面で使う。
// specs/002-connection-wait-feedback/contracts/ui-feedback.md の「ゲームを開いたときの準備」、research.md の R109。
// - オフラインのあいだは試みない。警告も出さない
// - 通信で失敗したら、そのゲームの警告は 1 回だけ。描き直すたびにはやり直さず、online のときにやり直す
import { friendlyError, isConnectionError } from '../../data/admin-ops.js';

/**
 * @param {{
 *   prepare: (game: number) => Promise<unknown>,
 *   onRetry: () => void,
 *   warn: (message: string) => void,
 * }} opts
 */
export function createGamePreparer({ prepare, onRetry, warn }) {
  const done = new Set();
  const failed = new Set();
  const warned = new Set();
  let disposed = false;

  const onOnline = () => {
    if (!failed.size) return;
    failed.clear();
    onRetry();
  };
  window.addEventListener('online', onOnline);

  return {
    /** @param {number} game */
    ensure(game) {
      if (disposed || done.has(game) || failed.has(game) || !navigator.onLine) return;
      done.add(game);
      prepare(game).catch((err) => {
        if (disposed) return;
        if (isConnectionError(err)) {
          done.delete(game);
          failed.add(game);
          if (!warned.has(game)) { warned.add(game); warn(friendlyError(err)); }
          return;
        }
        warn(friendlyError(err));
      });
    },
    dispose() {
      disposed = true;
      window.removeEventListener('online', onOnline);
    },
  };
}
