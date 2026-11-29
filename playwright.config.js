import { defineConfig, devices } from '@playwright/test';

// 画面のテスト（research.md の R17）。
// - iphone-se / ipad-portrait / ipad-landscape: 利用者が指定した 3 つの画面サイズ
// - w360 / w768: 憲章の品質ゲート（幅 360px と 768px）の確認。レイアウトのテストだけを動かす
const layoutSpecs = /(viewer-layout|a11y-theme|compact-header|mark-icons)\.spec\.js/;

// テスト用のアプリは、開発用（5173・4173）とは別のポートで起動し、Emulator 専用の demo の値を渡す。
// 環境変数は .env* のファイルより優先されるので、ファイルに本番の値があっても、テストの準備（fixtures.js の
// demo-bowling）と同じプロジェクトにつながる。ビルドも dist とは別の場所に出し、配信用の dist を上書きしない。
const testEnv = {
  VITE_USE_EMULATOR: '1',
  VITE_FIREBASE_API_KEY: 'demo-api-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'demo-bowling.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'demo-bowling',
  VITE_FIREBASE_APP_ID: 'demo-app-id',
};

export default defineConfig({
  testDir: 'tests/e2e',
  testIgnore: ['**/fixtures.js'],
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5174',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'iphone-se', use: { ...devices['iPhone SE'] } },
    { name: 'ipad-portrait', use: { ...devices['iPad (gen 7)'] } },
    { name: 'ipad-landscape', use: { ...devices['iPad (gen 7) landscape'] } },
    {
      name: 'w360',
      testMatch: layoutSpecs,
      use: { ...devices['Desktop Safari'], viewport: { width: 360, height: 740 }, hasTouch: true },
    },
    {
      name: 'w768',
      testMatch: layoutSpecs,
      use: { ...devices['Desktop Safari'], viewport: { width: 768, height: 1024 }, hasTouch: true },
    },
  ],
  // Emulator は package.json の test:e2e で firebase emulators:exec が起動・終了する
  webServer: [
    {
      command: 'npx vite --port 5174 --strictPort',
      url: 'http://127.0.0.1:5174',
      env: testEnv,
      reuseExistingServer: true,
    },
    {
      // Service Worker を確かめるための本番ビルド（T055）。Emulator につなぐテスト専用のビルドなので、
      // --mode e2e にして、公開用のビルドの確かめ（vite.config.js の deployCheck、003 の R206）から外す
      command: 'npx vite build --mode e2e --outDir dist-e2e --emptyOutDir && npx vite preview --outDir dist-e2e --port 4174 --strictPort',
      url: 'http://127.0.0.1:4174',
      env: testEnv,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
