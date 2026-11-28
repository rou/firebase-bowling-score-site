// 公開用のビルドの前に、接続の設定を確かめる（003 の research.md の R204、contracts/deploy-check.md）。
// ビルドのときだけ vite.config.js から使う。アプリには含めない。
import { REQUIRED_ENV_KEYS } from '../src/firebase-config.js';

const isBlank = (value) => value === undefined || value === null || String(value).trim() === '';

/**
 * @param {Record<string, string | undefined>} env  loadEnv で読んだ値
 * @param {{ deployProject?: string, devBuild?: boolean }} [options]
 *   deployProject: デプロイ先の ID（firebase deploy の predeploy では GCLOUD_PROJECT）
 *   devBuild: 開発用のビルドか（Vite の config.env.DEV。NODE_ENV=development で true になる）
 * @returns {string[]} 問題ごとの日本語の文。空なら問題なし
 */
export function findDeployProblems(env, { deployProject, devBuild = false } = {}) {
  const problems = [];

  // DEV が true のビルドでは、アプリが Emulator（127.0.0.1）につなぐ（src/firebase-config.js の usesEmulator）
  if (devBuild === true) {
    problems.push('開発用のビルドになっています（NODE_ENV=development）。NODE_ENV を外すか production にしてからビルドしてください。');
  }

  const missing = REQUIRED_ENV_KEYS.filter((key) => isBlank(env[key]));
  if (missing.length > 0) {
    problems.push(`接続の設定がありません: ${missing.join('、')}。.env.production.local に自分のプロジェクトの値を書いてください。`);
  }

  if (env.VITE_USE_EMULATOR === '1') {
    problems.push('開発用の環境につなぐ設定（VITE_USE_EMULATOR=1）が有効です。.env.local などから外してください。');
  }

  const projectId = isBlank(env.VITE_FIREBASE_PROJECT_ID) ? '' : String(env.VITE_FIREBASE_PROJECT_ID).trim();
  if (projectId.startsWith('demo-')) {
    problems.push(`VITE_FIREBASE_PROJECT_ID（${projectId}）は Emulator 専用の ID です。自分のプロジェクトの ID を書いてください。`);
  }

  if (!isBlank(deployProject) && projectId !== '' && deployProject !== projectId) {
    problems.push(
      `デプロイ先（${deployProject}）と接続の設定の VITE_FIREBASE_PROJECT_ID（${projectId}）が違います。` +
        '.env.production.local をデプロイ先のプロジェクトの値に直すか、npx firebase use で切り替えてください。',
    );
  }

  return problems;
}
