// 通信を待つ操作に上限をかける（specs/002-connection-wait-feedback/contracts/deadline-module.md）。
// Firebase と DOM に依存しない。上限は「待つのをやめる」だけで、元の処理は取り消さない（research.md の R102・R103）。

/** 幹事の操作で待つ時間の上限（spec の FR-103） */
export const CONNECTION_DEADLINE_MS = 10_000;

export class ConnectionTimeoutError extends Error {
  constructor() {
    super('通信できないため保存できませんでした。電波の良い場所でもう一度お試しください。');
    this.name = 'ConnectionTimeoutError';
    this.code = 'timeout';
  }
}

/**
 * @template T
 * @param {Promise<T>} promise
 * @param {number} [ms]
 * @returns {Promise<T>}
 */
export function withDeadline(promise, ms = CONNECTION_DEADLINE_MS) {
  // 期限のあとで失敗しても、未処理の拒否にしない
  promise.catch(() => {});
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new ConnectionTimeoutError()), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
