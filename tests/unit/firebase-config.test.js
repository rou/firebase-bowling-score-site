import { describe, it, expect } from 'vitest';
import {
  REQUIRED_ENV_KEYS,
  DEMO_PROJECT_ID,
  usesEmulator,
  firebaseConfigFrom,
} from '../../src/firebase-config.js';

const prodEnv = {
  VITE_FIREBASE_API_KEY: 'real-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'my-app.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'my-app',
  VITE_FIREBASE_APP_ID: '1:2:web:3',
};

describe('REQUIRED_ENV_KEYS', () => {
  it('接続の設定の 4 項目', () => {
    expect(REQUIRED_ENV_KEYS).toEqual([
      'VITE_FIREBASE_API_KEY',
      'VITE_FIREBASE_AUTH_DOMAIN',
      'VITE_FIREBASE_PROJECT_ID',
      'VITE_FIREBASE_APP_ID',
    ]);
  });
});

describe('usesEmulator', () => {
  it('DEV のときは true', () => {
    expect(usesEmulator({ DEV: true })).toBe(true);
  });
  it('VITE_USE_EMULATOR が 1 のときは true', () => {
    expect(usesEmulator({ DEV: false, VITE_USE_EMULATOR: '1' })).toBe(true);
  });
  it('それ以外は false', () => {
    expect(usesEmulator({ DEV: false })).toBe(false);
    expect(usesEmulator({ DEV: false, VITE_USE_EMULATOR: '0' })).toBe(false);
    expect(usesEmulator({})).toBe(false);
  });
});

describe('firebaseConfigFrom', () => {
  it('DEV のときは、env の値を使わずに demo の値を返す', () => {
    const config = firebaseConfigFrom({ DEV: true, ...prodEnv });
    expect(config.projectId).toBe(DEMO_PROJECT_ID);
    expect(config).toEqual({
      apiKey: 'demo-api-key',
      authDomain: 'demo-bowling.firebaseapp.com',
      projectId: 'demo-bowling',
      appId: 'demo-app-id',
    });
  });
  it('VITE_USE_EMULATOR が 1 のときも demo の値を返す', () => {
    const config = firebaseConfigFrom({ DEV: false, VITE_USE_EMULATOR: '1', ...prodEnv });
    expect(config.projectId).toBe('demo-bowling');
    expect(config.apiKey).toBe('demo-api-key');
  });
  it('本番では env の 4 項目をそのまま返す', () => {
    expect(firebaseConfigFrom({ DEV: false, ...prodEnv })).toEqual({
      apiKey: 'real-key',
      authDomain: 'my-app.firebaseapp.com',
      projectId: 'my-app',
      appId: '1:2:web:3',
    });
  });
});
