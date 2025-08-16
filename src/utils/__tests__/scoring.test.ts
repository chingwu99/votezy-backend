import { describe, it, expect } from 'vitest';
import { calculateScore } from '../scoring';

describe('Scoring', () => {
  describe('calculateScore', () => {
    it('答錯時應該返回 0 分', () => {
      const score = calculateScore(false, 5000, 30, 100);
      expect(score).toBe(0);
    });

    it('答對但用完全部時間應該獲得基礎分數', () => {
      const score = calculateScore(true, 30000, 30, 100);
      expect(score).toBe(50); // 50% 的基礎分數
    });

    it('答對且用時很少應該獲得接近滿分', () => {
      const score = calculateScore(true, 1000, 30, 100);
      expect(score).toBeCloseTo(98, 1); // 基礎分 50 + 速度獎勵約 48
    });

    it('答對且用時一半應該獲得適中分數', () => {
      const score = calculateScore(true, 15000, 30, 100);
      expect(score).toBeCloseTo(75); // 基礎分 50 + 速度獎勵 25
    });

    it('分數應該是整數', () => {
      const score = calculateScore(true, 12345, 30, 100);
      expect(Number.isInteger(score)).toBe(true);
    });
  });
});