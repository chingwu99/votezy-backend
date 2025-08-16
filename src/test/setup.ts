import { beforeAll, afterAll } from 'vitest';
import { prisma } from '../utils/prisma';

beforeAll(async () => {
  console.log('設置測試環境...');
});

afterAll(async () => {
  await prisma.$disconnect();
  console.log('清理測試環境...');
});