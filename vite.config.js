import { defineConfig, loadEnv } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { findDeployProblems } from './scripts/deploy-check.js';

/**
 * 公開用のビルドの前に、接続の設定を確かめる（003 の research.md の R204）。
 * 画面のテストのビルド（--mode e2e）は Emulator につなぐので確かめない（R206）。
 */
function deployCheck() {
  return {
    name: 'deploy-check',
    apply: 'build',
    configResolved(config) {
      if (config.mode === 'e2e') return;
      const env = loadEnv(config.mode, config.envDir || config.root, 'VITE_');
      const problems = findDeployProblems(env, {
        deployProject: process.env.GCLOUD_PROJECT,
        devBuild: config.env.DEV === true,
      });
      if (problems.length === 0) return;
      throw new Error(
        [
          '公開用のビルドを止めました。',
          ...problems.map((p) => `- ${p}`),
          '手順: README の「自分の Firebase プロジェクトで動かす」',
        ].join('\n'),
      );
    },
  };
}

/**
 * ビルドしたファイルの一覧とバージョンを dist/sw.js に書き込む（research.md の R4）。
 * public/sw.js の `self.__PRECACHE__` と `self.__VERSION__` を置き換える。
 */
function serviceWorkerManifest() {
  let outDir = 'dist';
  let files = [];
  return {
    name: 'sw-manifest',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    generateBundle(_options, bundle) {
      files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html');
    },
    async writeBundle() {
      const swPath = join(outDir, 'sw.js');
      const source = await readFile(swPath, 'utf8');
      const precache = ['/', ...files.map((f) => `/${f}`)];
      const version = String(Date.now());
      const out = source
        .replace('self.__PRECACHE__', JSON.stringify(precache))
        .replace('self.__VERSION__', JSON.stringify(version));
      await writeFile(swPath, out);
    },
  };
}

export default defineConfig({
  build: {
    outDir: 'dist',
    target: 'es2022',
    // 依存ライブラリ（Firebase SDK は Apache-2.0 など）の著作権とライセンスの表示を、公開する成果物に残す（003 の FR-212）。
    // - comments.legal: @license などのコメントを、圧縮したあとの JavaScript にも残す
    // - license: 含めた依存のライセンスの全文を 1 つのファイルに出す。既定の .vite/ は firebase.json の ignore（**/.*）で
    //   公開されないので、直下に出す
    license: { fileName: 'third-party-licenses.md' },
    rolldownOptions: { output: { comments: { legal: true } } },
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  plugins: [deployCheck(), serviceWorkerManifest()],
});
