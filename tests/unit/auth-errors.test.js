// 識別の失敗を分ける（specs/005-auth-config-error/contracts/auth-status-module.md、research.md の R402）
import { describe, it, expect } from 'vitest';
import { classifyAuthError, authErrorHint } from '../../src/data/auth-errors.js';

describe('classifyAuthError', () => {
  it.each([
    ['auth/admin-restricted-operation', 'anonymous-disabled'],
    ['auth/operation-not-allowed', 'anonymous-disabled'],
    ['auth/configuration-not-found', 'auth-not-started'],
    ['auth/invalid-api-key', 'api-key'],
    ['auth/api-key-not-valid.-please-pass-a-valid-api-key.', 'api-key'],
    ['auth/api-key-expired.-please-renew-the-api-key.', 'api-key'],
    ['auth/requests-from-referer-https://example.web.app-are-blocked.', 'api-key-restricted'],
    ['auth/requests-to-this-api-identitytoolkit-method-google.cloud.identitytoolkit.v1.authenticationservice.signup-are-blocked.', 'api-key-restricted'],
    ['auth/api-key-service-blocked', 'api-key-restricted'],
    ['auth/identity-toolkit-api-has-not-been-used-in-project-123-before-or-it-is-disabled.', 'api-key-restricted'],
    ['auth/unauthorized-domain', 'domain'],
  ])('%s は設定の誤り（%s）', (code, cause) => {
    expect(classifyAuthError(code)).toEqual({ kind: 'config', cause });
  });

  it.each(['auth/network-request-failed', 'auth/too-many-requests', 'auth/timeout'])('%s は一時的な失敗', (code) => {
    expect(classifyAuthError(code)).toEqual({ kind: 'transient', cause: null });
  });

  it.each(['auth/internal-error', 'auth/something-unexpected', 'unavailable', '', undefined, null, 42])('%s は分からない失敗', (code) => {
    expect(classifyAuthError(code)).toEqual({ kind: 'unknown', cause: null });
  });
});

describe('authErrorHint', () => {
  const causes = ['anonymous-disabled', 'auth-not-started', 'api-key', 'api-key-restricted', 'domain', null];

  it.each(causes)('%s には日本語の手がかりがある', (cause) => {
    const hint = authErrorHint(cause);
    expect(typeof hint).toBe('string');
    expect(hint.length).toBeGreaterThan(10);
    expect(hint).toMatch(/[ぁ-んァ-ン]/);
  });

  it('cause ごとに違う文になる', () => {
    expect(new Set(causes.map(authErrorHint)).size).toBe(causes.length);
  });

  it('Authentication を始めていないときは「始める」を促す', () => {
    expect(authErrorHint('auth-not-started')).toContain('始める');
  });

  it('匿名ログインが無効なときは「匿名」を促す', () => {
    expect(authErrorHint('anonymous-disabled')).toContain('匿名');
  });

  it('api-key は 4 つの値が同じプロジェクトのものかを促す', () => {
    expect(authErrorHint('api-key')).toContain('VITE_FIREBASE_API_KEY');
    expect(authErrorHint('api-key')).toContain('同じプロジェクト');
  });
});
