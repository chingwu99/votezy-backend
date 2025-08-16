import { prisma } from '../utils/prisma';
import { Context } from '../types/context';
import { AuthService } from '../services/authService';
import { 
  CreateUserInput, 
  CreateGuestUserInput, 
  RegisterInput, 
  LoginInput, 
  UpdateProfileInput,
  AuthResponse 
} from '../types/graphql';

export const userResolvers = {
  Query: {
    me: async (_: any, __: any, context: Context) => {
      if (!context.userId) {
        throw new Error('未授權');
      }
      return await prisma.user.findUnique({
        where: { id: context.userId },
      });
    },
  },

  Mutation: {
    createUser: async (_: any, { input }: { input: CreateUserInput }) => {
      return await prisma.user.create({
        data: {
          name: input.name,
          email: input.email,
          avatar: input.avatar,
        },
      });
    },

    createGuestUser: async (_: any, { input }: { input: CreateGuestUserInput }): Promise<AuthResponse> => {
      try {
        const { user, token } = await AuthService.createGuestUser(input.name);
        return {
          success: true,
          message: '訪客用戶創建成功',
          user,
          token,
        };
      } catch (error) {
        return {
          success: false,
          message: '創建訪客用戶失敗',
          user: null,
          token: null,
        };
      }
    },

    register: async (_: any, { input }: { input: RegisterInput }): Promise<AuthResponse> => {
      try {
        const { user, token } = await AuthService.registerWithEmail(
          input.name,
          input.email,
          input.password
        );
        return {
          success: true,
          message: '註冊成功',
          user,
          token,
        };
      } catch (error: any) {
        return {
          success: false,
          message: error.message || '註冊失敗',
          user: null,
          token: null,
        };
      }
    },

    login: async (_: any, { input }: { input: LoginInput }): Promise<AuthResponse> => {
      try {
        const result = await AuthService.loginWithEmail(input.email, input.password);
        if (result) {
          return {
            success: true,
            message: '登入成功',
            user: result.user,
            token: result.token,
          };
        } else {
          return {
            success: false,
            message: '電子郵件或密碼錯誤',
            user: null,
            token: null,
          };
        }
      } catch (error) {
        return {
          success: false,
          message: '登入失敗',
          user: null,
          token: null,
        };
      }
    },

    updateProfile: async (_: any, { input }: { input: UpdateProfileInput }, context: Context) => {
      if (!context.userId) {
        throw new Error('未授權');
      }
      return await AuthService.updateUserProfile(context.userId, input);
    },
  },

  User: {
    createdRooms: async (parent: any) => {
      return await prisma.room.findMany({
        where: { creatorId: parent.id },
      });
    },
    participations: async (parent: any) => {
      return await prisma.participant.findMany({
        where: { userId: parent.id },
      });
    },
  },
};