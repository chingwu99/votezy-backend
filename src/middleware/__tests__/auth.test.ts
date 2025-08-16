import { describe, it, expect, beforeEach } from 'vitest';
import { generateToken, verifyToken } from '../auth';

describe('Auth Middleware', () => {
  const testUserId = 'test-user-123';

  describe('generateToken', () => {
    it('應該生成 JWT token', () => {
      const token = generateToken(testUserId);
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    });

    it('生成的 token 應該可以被驗證', () => {
      const token = generateToken(testUserId);
      const decoded = verifyToken(token);
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe(testUserId);
    });
  });

  describe('verifyToken', () => {
    it('應該驗證有效的 token', () => {
      const token = generateToken(testUserId);
      const decoded = verifyToken(token);
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe(testUserId);
    });

    it('應該拒絕無效的 token', () => {
      const invalidToken = 'invalid.token.here';
      const decoded = verifyToken(invalidToken);
      expect(decoded).toBeNull();
    });

    it('應該拒絕空字符串', () => {
      const decoded = verifyToken('');
      expect(decoded).toBeNull();
    });
  });
});