import { describe, it, expect } from 'vitest';
import { decideStatusChange, normalizeName, skipMessage } from '../../.claude/skills/spec-loop/issue-status.mjs';

// 008 の contracts/issue-status-script.md の判定の表（D1〜D15）。入力の形は data-model.md の 1、結果は 3
const statuses = [
  { id: 's-backlog', name: 'Backlog', open: true },
  { id: 's-todo', name: 'Todo', open: true },
  { id: 's-progress', name: 'In progress', open: true },
  { id: 's-review', name: 'In review', open: true },
  { id: 's-done', name: 'Done', open: false },
  { id: 's-notplanned', name: 'Not planned', open: false },
  { id: 's-duplicate', name: 'Duplicate', open: false },
];

function snapshot({ status = 'Todo', open = true, canSet = true, list = statuses } = {}) {
  return { statuses: list, issue: { id: 'I_1', open, status, canSet } };
}

describe('normalizeName', () => {
  it('前後の空白を除き、小文字にする', () => {
    expect(normalizeName('  In Progress ')).toBe('in progress');
  });
  it('null や undefined は空の文字列にする', () => {
    expect(normalizeName(null)).toBe('');
    expect(normalizeName(undefined)).toBe('');
  });
});

describe('decideStatusChange', () => {
  it('D1: statuses が null なら unavailable', () => {
    expect(decideStatusChange(snapshot({ list: null }), 'In progress')).toEqual({
      action: 'skip', reason: 'unavailable', from: 'Todo',
    });
  });

  it('D2: statuses が空なら unavailable', () => {
    expect(decideStatusChange(snapshot({ list: [] }), 'In progress')).toMatchObject({
      action: 'skip', reason: 'unavailable',
    });
  });

  it('D3: Issue が閉じていれば closed', () => {
    expect(decideStatusChange(snapshot({ open: false, status: 'Done' }), 'In progress')).toEqual({
      action: 'skip', reason: 'closed', from: 'Done',
    });
  });

  it('D4: 変える権限が無ければ no-permission', () => {
    expect(decideStatusChange(snapshot({ canSet: false }), 'In progress')).toMatchObject({
      action: 'skip', reason: 'no-permission',
    });
  });

  it('D5: 目標の選択肢が無ければ no-option', () => {
    expect(decideStatusChange(snapshot(), 'Waiting')).toMatchObject({
      action: 'skip', reason: 'no-option',
    });
  });

  it('D6: 目標が閉じた Issue の選択肢にだけあるなら no-option（Done は付けない）', () => {
    expect(decideStatusChange(snapshot(), 'Done')).toMatchObject({
      action: 'skip', reason: 'no-option',
    });
  });

  it('D7: すでに目標の値なら already', () => {
    expect(decideStatusChange(snapshot({ status: 'In progress' }), 'In progress')).toEqual({
      action: 'skip', reason: 'already', from: 'In progress',
    });
  });

  it('D8: 目標より先に進んでいれば not-forward（後戻りさせない）', () => {
    expect(decideStatusChange(snapshot({ status: 'In review' }), 'In progress')).toEqual({
      action: 'skip', reason: 'not-forward', from: 'In review',
    });
  });

  it('D9: Todo から In progress へは変える', () => {
    expect(decideStatusChange(snapshot({ status: 'Todo' }), 'In progress')).toEqual({
      action: 'change', statusId: 's-progress', from: 'Todo', to: 'In progress',
    });
  });

  it('D10: 未設定なら変える', () => {
    expect(decideStatusChange(snapshot({ status: null }), 'In progress')).toEqual({
      action: 'change', statusId: 's-progress', from: null, to: 'In progress',
    });
  });

  it('D11: Backlog から In review へは変える', () => {
    expect(decideStatusChange(snapshot({ status: 'Backlog' }), 'In review')).toMatchObject({
      action: 'change', statusId: 's-review', to: 'In review',
    });
  });

  it('D12: In progress から In review へは変える', () => {
    expect(decideStatusChange(snapshot({ status: 'In progress' }), 'In review')).toMatchObject({
      action: 'change', statusId: 's-review', from: 'In progress', to: 'In review',
    });
  });

  it('D13: 名前の空白と大文字・小文字の違いは無視し、to は GitHub の名前にする', () => {
    expect(decideStatusChange(snapshot(), ' in Progress ')).toMatchObject({
      action: 'change', statusId: 's-progress', to: 'In progress',
    });
  });

  it('D14: 今の値が開いた選択肢に無い名前なら変える', () => {
    expect(decideStatusChange(snapshot({ status: 'Triage' }), 'In progress')).toMatchObject({
      action: 'change', statusId: 's-progress', from: 'Triage',
    });
  });

  it('D15: 理由が重なるときは表の上から当てはめる', () => {
    expect(
      decideStatusChange(snapshot({ list: null, open: false, canSet: false }), 'In progress'),
    ).toMatchObject({ action: 'skip', reason: 'unavailable' });
    expect(decideStatusChange(snapshot({ open: false, canSet: false }), 'Waiting')).toMatchObject({
      action: 'skip', reason: 'closed',
    });
  });
});

describe('skipMessage', () => {
  const reasons = ['unavailable', 'closed', 'no-permission', 'no-option', 'already', 'not-forward'];
  it.each(reasons)('%s: 日本語の空でない 1 文を返す', (reason) => {
    const message = skipMessage(reason, ' In progress ', 'In review');
    expect(message.length).toBeGreaterThan(0);
    expect(message).toMatch(/[ぁ-んァ-ン一-龠]/);
    expect(message).not.toMatch(/\n/);
  });
  it('目標の名前は前後の空白を除いて入れる', () => {
    expect(skipMessage('already', ' In progress ', 'In progress')).toBe('すでに「In progress」なので、変えなかった');
  });
});

describe('import', () => {
  it('テストから import しても、CLI の部分（gh の呼び出し）は動かない', () => {
    // 直接動かしたときだけ main が動き、exitCode を設定する
    expect(process.exitCode ?? 0).toBe(0);
  });
});
