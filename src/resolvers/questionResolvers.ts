import { prisma } from '../utils/prisma';
import { Context } from '../types/context';

export const questionResolvers = {
  Query: {
    question: async (_: any, { id }: { id: string }) => {
      return await prisma.question.findUnique({
        where: { id },
        include: {
          room: true,
          options: {
            orderBy: { order: 'asc' },
          },
        },
      });
    },
  },

  Mutation: {
    addQuestion: async (
      _: any,
      { roomId, input }: { roomId: string; input: any },
      context: Context
    ) => {
      if (!context.userId) {
        throw new Error('未授權');
      }

      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: { questions: true },
      });

      if (!room) {
        throw new Error('房間不存在');
      }

      if (room.creatorId !== context.userId) {
        throw new Error('只有房間創建者可以新增題目');
      }

      if (room.questions.length >= 10) {
        throw new Error('每個房間最多只能有 10 道題目');
      }

      const nextOrder = room.questions.length + 1;

      const question = await prisma.question.create({
        data: {
          title: input.title,
          content: input.content,
          type: input.type || 'MULTIPLE_CHOICE',
          timeLimit: input.timeLimit || 30,
          points: input.points || 100,
          order: nextOrder,
          roomId,
          options: {
            create: input.options.map((option: any, index: number) => ({
              content: option.content,
              isCorrect: option.isCorrect,
              order: option.order || index + 1,
            })),
          },
        },
        include: {
          room: true,
          options: {
            orderBy: { order: 'asc' },
          },
        },
      });

      return question;
    },
  },

  Question: {
    room: async (parent: any) => {
      return await prisma.room.findUnique({
        where: { id: parent.roomId },
      });
    },
    options: async (parent: any) => {
      return await prisma.option.findMany({
        where: { questionId: parent.id },
        orderBy: { order: 'asc' },
      });
    },
  },
};