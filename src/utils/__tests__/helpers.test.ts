import { describe, it, expect } from 'vitest';
import { generateRoomCode, generateRandomId } from '../helpers';

describe('Helpers', () => {
  describe('generateRoomCode', () => {
    it('應該生成 6 位數的房間代碼', () => {
      const code = generateRoomCode();
      expect(code).toHaveLength(6);
      expect(typeof code).toBe('string');
    });

    it('應該只包含大寫字母和數字', () => {
      const code = generateRoomCode();
      expect(code).toMatch(/^[A-Z0-9]+$/);
    });

    it('應該生成不同的代碼', () => {
      const code1 = generateRoomCode();
      const code2 = generateRoomCode();
      expect(code1).not.toBe(code2);
    });
  });

  describe('generateRandomId', () => {
    it('應該生成字符串', () => {
      const id = generateRandomId();
      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);
    });

    it('應該生成不同的 ID', () => {
      const id1 = generateRandomId();
      const id2 = generateRandomId();
      expect(id1).not.toBe(id2);
    });
  });
});