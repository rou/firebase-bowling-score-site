import { describe, it, expect } from 'vitest';
import { findDeployProblems } from '../../scripts/deploy-check.js';

// 003 の contracts/deploy-check.md の表。対象の項目は data-model.md の「接続の設定（4 項目）」
const complete = {
  VITE_FIREBASE_API_KEY: 'AIza-example',
  VITE_FIREBASE_AUTH_DOMAIN: 'my-app.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'my-app',
  VITE_FIREBASE_APP_ID: '1:2:web:3',
};

describe('findDeployProblems', () => {
  it('4 項目がそろい、VITE_USE_EMULATOR が無ければ問題なし', () => {
    expect(findDeployProblems(complete)).toEqual([]);
    expect(findDeployProblems(complete, { deployProject: 'my-app' })).toEqual([]);
  });

  it('VITE_FIREBASE_APP_ID が無い', () => {
    const { VITE_FIREBASE_APP_ID, ...env } = complete;
    const problems = findDeployProblems(env);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('VITE_FIREBASE_APP_ID');
  });

  it('4 項目すべて無いときは、4 項目の名前をすべて挙げる', () => {
    const text = findDeployProblems({}).join('\n');
    for (const key of Object.keys(complete)) expect(text).toContain(key);
  });

  it('空白だけの値は、無いのと同じに扱う', () => {
    const problems = findDeployProblems({ ...complete, VITE_FIREBASE_API_KEY: '  ' });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('VITE_FIREBASE_API_KEY');
  });

  it('VITE_USE_EMULATOR が 1 なら、外すよう促す', () => {
    const problems = findDeployProblems({ ...complete, VITE_USE_EMULATOR: '1' });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('VITE_USE_EMULATOR');
  });

  it('VITE_FIREBASE_PROJECT_ID が demo- で始まるなら、Emulator 専用だと知らせる', () => {
    const problems = findDeployProblems({ ...complete, VITE_FIREBASE_PROJECT_ID: 'demo-bowling' });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('VITE_FIREBASE_PROJECT_ID');
    expect(problems[0]).toContain('demo-bowling');
  });

  it('デプロイ先と VITE_FIREBASE_PROJECT_ID が違う', () => {
    const problems = findDeployProblems({ ...complete, VITE_FIREBASE_PROJECT_ID: 'b' }, { deployProject: 'a' });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('a');
    expect(problems[0]).toContain('b');
    expect(problems[0]).toContain('VITE_FIREBASE_PROJECT_ID');
  });

  it('開発用のビルド（DEV が true）なら、NODE_ENV を外すよう促す', () => {
    const problems = findDeployProblems(complete, { devBuild: true });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('NODE_ENV');
    expect(findDeployProblems(complete, { devBuild: false })).toEqual([]);
  });

  it('複数の問題はすべて返す', () => {
    const problems = findDeployProblems(
      { VITE_USE_EMULATOR: '1', VITE_FIREBASE_PROJECT_ID: 'demo-x' },
      { deployProject: 'real' },
    );
    const text = problems.join('\n');
    expect(text).toContain('VITE_FIREBASE_API_KEY');
    expect(text).toContain('VITE_FIREBASE_AUTH_DOMAIN');
    expect(text).toContain('VITE_FIREBASE_APP_ID');
    expect(text).toContain('VITE_USE_EMULATOR');
    expect(text).toContain('demo-x');
    expect(text).toContain('real');
  });
});
