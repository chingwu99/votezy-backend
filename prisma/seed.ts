import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 開始播種資料...');

  // 創建測試用戶
  const user1 = await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      name: '測試用戶 1',
      email: 'test@example.com',
      avatar: null,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      name: '測試用戶 2',
      email: 'test2@example.com',
    },
  });

  // 創建測試房間
  const room = await prisma.room.create({
    data: {
      code: 'TEST123',
      name: '測試投票房間',
      description: '這是一個測試用的投票房間',
      maxPlayers: 10,
      creatorId: user1.id,
    },
  });

  // 創建測試問題
  const question1 = await prisma.question.create({
    data: {
      title: '以下哪個是 JavaScript 框架？',
      content: '請選擇正確答案',
      type: 'MULTIPLE_CHOICE',
      timeLimit: 30,
      points: 100,
      order: 1,
      roomId: room.id,
      options: {
        create: [
          { content: 'React', isCorrect: true, order: 1 },
          { content: 'HTML', isCorrect: false, order: 2 },
          { content: 'CSS', isCorrect: false, order: 3 },
          { content: 'Python', isCorrect: false, order: 4 },
        ],
      },
    },
  });

  const question2 = await prisma.question.create({
    data: {
      title: 'TypeScript 是 JavaScript 的超集合嗎？',
      content: '判斷題',
      type: 'TRUE_FALSE',
      timeLimit: 15,
      points: 50,
      order: 2,
      roomId: room.id,
      options: {
        create: [
          { content: '是', isCorrect: true, order: 1 },
          { content: '否', isCorrect: false, order: 2 },
        ],
      },
    },
  });

  // 創建測試參與者
  await prisma.participant.create({
    data: {
      nickname: '玩家一',
      userId: user1.id,
      roomId: room.id,
      score: 0,
    },
  });

  await prisma.participant.create({
    data: {
      nickname: '玩家二',
      userId: user2.id,
      roomId: room.id,
      score: 0,
    },
  });

  console.log('✅ 資料播種完成');
  console.log(`👤 創建用戶: ${user1.name}, ${user2.name}`);
  console.log(`🏠 創建房間: ${room.name} (${room.code})`);
  console.log(`❓ 創建問題: ${question1.title}, ${question2.title}`);
}

main()
  .catch((e) => {
    console.error('播種資料時發生錯誤:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });