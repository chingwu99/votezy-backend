import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// 優化 Supabase 連接配置
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

// 防止在開發環境中產生多個 Prisma Client 實例
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// 優雅關閉連接
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});