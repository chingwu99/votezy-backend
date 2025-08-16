import { prisma } from '../utils/prisma';
import { Context } from '../types/context';
import { PubSub } from 'graphql-subscriptions';
import { calculateScore } from '../utils/scoring';
import { GameSubscriptionService } from '../services/gameSubscriptionService';

const pubsub = new PubSub();
const gameSubscriptionService = new GameSubscriptionService(pubsub);

export const gameResolvers = {
  Query: {},

  Mutation: {
    startGame: async (_: any, { roomId }: { roomId: string }, context: Context) => {
      if (!context.userId) {
        throw new Error('未授權');
      }

      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          questions: true,
          participants: true,
        },
      });

      if (!room) {
        throw new Error('房間不存在');
      }

      if (room.creatorId !== context.userId) {
        throw new Error('只有房間創建者可以開始遊戲');
      }

      if (room.questions.length === 0) {
        throw new Error('房間沒有題目');
      }

      if (room.participants.length === 0) {
        throw new Error('房間沒有參與者');
      }

      await prisma.room.update({
        where: { id: roomId },
        data: { status: 'PLAYING' },
      });

      const gameSession = await prisma.gameSession.create({
        data: {
          roomId,
          status: 'IN_PROGRESS',
          currentQuestion: 1,
          startedAt: new Date(),
        },
        include: { room: true },
      });

      // 使用新的服務來發送遊戲開始事件
      const firstQuestion = room.questions.find(q => q.order === 1);
      await gameSubscriptionService.publishGameStarted(roomId, gameSession, firstQuestion);

      pubsub.publish(`GAME_UPDATED_${roomId}`, {
        gameUpdated: gameSession,
      });

      return gameSession;
    },

    nextQuestion: async (_: any, { roomId }: { roomId: string }, context: Context) => {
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
        throw new Error('只有房間創建者可以進行下一題');
      }

      const gameSession = await prisma.gameSession.findUnique({
        where: { roomId },
      });

      if (!gameSession || gameSession.status !== 'IN_PROGRESS') {
        throw new Error('遊戲未進行中');
      }

      const currentQuestionNumber = gameSession.currentQuestion || 1;
      const nextQuestionNumber = currentQuestionNumber + 1;

      if (nextQuestionNumber > room.questions.length) {
        await prisma.gameSession.update({
          where: { id: gameSession.id },
          data: {
            status: 'FINISHED',
            endedAt: new Date(),
          },
        });

        await prisma.room.update({
          where: { id: roomId },
          data: { status: 'FINISHED' },
        });

        // 使用新服務發送遊戲結束事件
        await gameSubscriptionService.publishGameEnded(roomId);

        pubsub.publish(`GAME_UPDATED_${roomId}`, {
          gameUpdated: { ...gameSession, status: 'FINISHED', endedAt: new Date() },
        });

        return false;
      }

      await prisma.gameSession.update({
        where: { id: gameSession.id },
        data: { currentQuestion: nextQuestionNumber },
      });

      const nextQuestion = room.questions.find(q => q.order === nextQuestionNumber);
      if (nextQuestion) {
        pubsub.publish(`QUESTION_STARTED_${roomId}`, {
          questionStarted: nextQuestion,
        });

        // 開始新題目計時
        gameSubscriptionService.startQuestionTimer(roomId, nextQuestion.id, nextQuestion.timeLimit);
      }

      return true;
    },

    submitAnswer: async (
      _: any,
      { input }: { input: any },
      context: Context
    ) => {
      if (!context.userId) {
        throw new Error('未授權');
      }

      const question = await prisma.question.findUnique({
        where: { id: input.questionId },
        include: {
          room: true,
          options: true,
        },
      });

      if (!question) {
        throw new Error('題目不存在');
      }

      const option = await prisma.option.findUnique({
        where: { id: input.optionId },
      });

      if (!option || option.questionId !== input.questionId) {
        throw new Error('選項不存在');
      }

      const participant = await prisma.participant.findUnique({
        where: {
          userId_roomId: {
            userId: context.userId,
            roomId: question.roomId,
          },
        },
      });

      if (!participant) {
        throw new Error('您不在此房間中');
      }

      const existingAnswer = await prisma.answer.findUnique({
        where: {
          userId_questionId: {
            userId: context.userId,
            questionId: input.questionId,
          },
        },
      });

      if (existingAnswer) {
        throw new Error('您已經回答過此題目');
      }

      const points = calculateScore(
        option.isCorrect,
        input.timeSpent,
        question.timeLimit,
        question.points
      );

      const answer = await prisma.answer.create({
        data: {
          userId: context.userId,
          questionId: input.questionId,
          optionId: input.optionId,
          timeSpent: input.timeSpent,
          points,
        },
        include: {
          user: true,
          question: true,
          option: true,
        },
      });

      await prisma.participant.update({
        where: { id: participant.id },
        data: {
          score: {
            increment: points,
          },
        },
      });

      pubsub.publish(`ANSWER_SUBMITTED_${question.roomId}`, {
        answerSubmitted: answer,
      });

      // 發送答案接收確認
      gameSubscriptionService.publishAnswerReceived(question.roomId, context.userId);

      const updatedLeaderboard = await prisma.participant.findMany({
        where: { roomId: question.roomId },
        include: { user: true },
        orderBy: { score: 'desc' },
      });

      pubsub.publish(`LEADERBOARD_UPDATED_${question.roomId}`, {
        leaderboardUpdated: updatedLeaderboard,
      });

      return answer;
    },

    endGame: async (_: any, { roomId }: { roomId: string }, context: Context) => {
      if (!context.userId) {
        throw new Error('未授權');
      }

      const room = await prisma.room.findUnique({
        where: { id: roomId },
      });

      if (!room) {
        throw new Error('房間不存在');
      }

      if (room.creatorId !== context.userId) {
        throw new Error('只有房間創建者可以結束遊戲');
      }

      await prisma.gameSession.updateMany({
        where: { roomId },
        data: {
          status: 'FINISHED',
          endedAt: new Date(),
        },
      });

      await prisma.room.update({
        where: { id: roomId },
        data: { status: 'FINISHED' },
      });

      // 使用新服務發送遊戲結束事件
      await gameSubscriptionService.publishGameEnded(roomId);

      return true;
    },
  },

  Subscription: {
    gameUpdated: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`GAME_UPDATED_${roomId}`),
    },
    questionStarted: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`QUESTION_STARTED_${roomId}`),
    },
    questionTimeout: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`QUESTION_TIMEOUT_${roomId}`),
    },
    questionResults: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`QUESTION_RESULTS_${roomId}`),
    },
    answerSubmitted: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`ANSWER_SUBMITTED_${roomId}`),
    },
    answerReceived: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`ANSWER_RECEIVED_${roomId}`),
    },
    gameStarted: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`GAME_STARTED_${roomId}`),
    },
    gameEnded: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`GAME_ENDED_${roomId}`),
    },
  },

  GameSession: {
    room: async (parent: any) => {
      return await prisma.room.findUnique({
        where: { id: parent.roomId },
      });
    },
  },
};