import { describe, it, expect } from 'vitest';
import { shouldNotify } from '../../src/data/conflicts.js';

const base = {
  uid: 'me',
  lastWritten: [10, 7, 3],
  pendingHere: false,
  incoming: { rolls: [10, 7, 2], updatedBy: 'other', hasPendingWrites: false, fromCache: false },
};
const v = (over = {}, inc = {}) => shouldNotify({ ...base, ...over, incoming: { ...base.incoming, ...inc } });

describe('shouldNotify: 上書きの通知を出すか（research.md の R2、FR-031）', () => {
  it('ほかの端末が、自分の書いた投球を書き換えたら出す', () => {
    expect(v()).toBe(true);
  });
  it('updatedBy が自分なら出さない', () => {
    expect(v({}, { updatedBy: 'me' })).toBe(false);
  });
  it('自分の書いた rolls が先頭部分なら出さない（ほかの端末が続きを投げただけ）', () => {
    expect(v({}, { rolls: [10, 7, 3, 9] })).toBe(false);
    expect(v({}, { rolls: [10, 7, 3] })).toBe(false);
  });
  it('短くなった（取り消された）ときは出す', () => {
    expect(v({}, { rolls: [10, 7] })).toBe(true);
  });
  it('hasPendingWrites が true のときは判定しない', () => {
    expect(v({}, { hasPendingWrites: true })).toBe(false);
  });
  it('キャッシュからの値では判定しない', () => {
    expect(v({}, { fromCache: true })).toBe(false);
  });
  it('この端末がまだ書いていないドキュメントでは出さない', () => {
    expect(v({ lastWritten: null })).toBe(false);
  });
  it('この端末に送信待ちの操作があるときは出さない（このあと上書きする）', () => {
    expect(v({ pendingHere: true })).toBe(false);
  });
});
