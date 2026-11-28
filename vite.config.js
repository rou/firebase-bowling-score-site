import { defineConfig } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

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
  build: { outDir: 'dist', target: 'es2022' },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  plugins: [serviceWorkerManifest()],
});
