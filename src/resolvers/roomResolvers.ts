import { prisma } from '../utils/prisma';
import { Context } from '../types/context';
import { generateRoomCode } from '../utils/helpers';
import { PubSub } from 'graphql-subscriptions';

const pubsub = new PubSub();

export const roomResolvers = {
  Query: {
    room: async (_: any, { id }: { id: string }) => {
      return await prisma.room.findUnique({
        where: { id },
        include: {
          creator: true,
          participants: {
            include: { user: true },
          },
          questions: {
            include: { options: true },
            orderBy: { order: 'asc' },
          },
          gameSessions: true,
        },
      });
    },

    roomByCode: async (_: any, { code }: { code: string }) => {
      return await prisma.room.findUnique({
        where: { code },
        include: {
          creator: true,
          participants: {
            include: { user: true },
          },
          questions: {
            include: { options: true },
            orderBy: { order: 'asc' },
          },
          gameSessions: true,
        },
      });
    },

    myRooms: async (_: any, __: any, context: Context) => {
      if (!context.userId) {
        throw new Error('未授權');
      }
      return await prisma.room.findMany({
        where: { creatorId: context.userId },
        include: {
          creator: true,
          participants: true,
          questions: true,
        },
      });
    },

    leaderboard: async (_: any, { roomId }: { roomId: string }) => {
      return await prisma.participant.findMany({
        where: { roomId },
        include: { user: true },
        orderBy: { score: 'desc' },
      });
    },
  },

  Mutation: {
    createRoom: async (_: any, { input }: { input: any }, context: Context) => {
      if (!context.userId) {
        throw new Error('未授權');
      }

      const room = await prisma.room.create({
        data: {
          name: input.name,
          description: input.description,
          maxPlayers: input.maxPlayers || 15,
          code: generateRoomCode(),
          creatorId: context.userId,
        },
        include: {
          creator: true,
          participants: true,
          questions: true,
        },
      });

      return room;
    },

    joinRoom: async (_: any, { input }: { input: any }, context: Context) => {
      if (!context.userId) {
        throw new Error('未授權');
      }

      const room = await prisma.room.findUnique({
        where: { code: input.roomCode },
        include: { participants: true },
      });

      if (!room) {
        return {
          success: false,
          message: '房間不存在',
          participant: null,
        };
      }

      if (room.status !== 'WAITING') {
        return {
          success: false,
          message: '遊戲已開始，無法加入',
          participant: null,
        };
      }

      if (room.participants.length >= room.maxPlayers) {
        return {
          success: false,
          message: '房間已滿',
          participant: null,
        };
      }

      const existingParticipant = await prisma.participant.findUnique({
        where: {
          userId_roomId: {
            userId: context.userId,
            roomId: room.id,
          },
        },
      });

      if (existingParticipant) {
        return {
          success: false,
          message: '您已在此房間中',
          participant: existingParticipant,
        };
      }

      const participant = await prisma.participant.create({
        data: {
          userId: context.userId,
          roomId: room.id,
          nickname: input.nickname,
        },
        include: { user: true, room: true },
      });

      pubsub.publish(`PARTICIPANT_JOINED_${room.id}`, {
        participantJoined: participant,
      });

      return {
        success: true,
        message: '成功加入房間',
        participant,
      };
    },

    leaveRoom: async (_: any, { roomId }: { roomId: string }, context: Context) => {
      if (!context.userId) {
        throw new Error('未授權');
      }

      const participant = await prisma.participant.findUnique({
        where: {
          userId_roomId: {
            userId: context.userId,
            roomId,
          },
        },
      });

      if (!participant) {
        throw new Error('您不在此房間中');
      }

      await prisma.participant.delete({
        where: { id: participant.id },
      });

      pubsub.publish(`PARTICIPANT_LEFT_${roomId}`, {
        participantLeft: context.userId,
      });

      return true;
    },
  },

  Subscription: {
    roomUpdated: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`ROOM_UPDATED_${roomId}`),
    },
    participantJoined: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`PARTICIPANT_JOINED_${roomId}`),
    },
    participantLeft: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`PARTICIPANT_LEFT_${roomId}`),
    },
    leaderboardUpdated: {
      subscribe: (_: any, { roomId }: { roomId: string }) =>
        (pubsub as any).asyncIterator(`LEADERBOARD_UPDATED_${roomId}`),
    },
  },

  Room: {
    creator: async (parent: any) => {
      return await prisma.user.findUnique({
        where: { id: parent.creatorId },
      });
    },
    participants: async (parent: any) => {
      return await prisma.participant.findMany({
        where: { roomId: parent.id },
        include: { user: true },
      });
    },
    questions: async (parent: any) => {
      return await prisma.question.findMany({
        where: { roomId: parent.id },
        include: { options: true },
        orderBy: { order: 'asc' },
      });
    },
    gameSession: async (parent: any) => {
      return await prisma.gameSession.findUnique({
        where: { roomId: parent.id },
      });
    },
  },

  Participant: {
    user: async (parent: any) => {
      return await prisma.user.findUnique({
        where: { id: parent.userId },
      });
    },
    room: async (parent: any) => {
      return await prisma.room.findUnique({
        where: { id: parent.roomId },
      });
    },
  },
};