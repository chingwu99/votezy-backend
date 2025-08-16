import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma';
import { generateToken } from '../middleware/auth';

export class AuthService {
  static async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, 12);
  }

  static async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return await bcrypt.compare(password, hashedPassword);
  }

  static async createGuestUser(name: string): Promise<{ user: any; token: string }> {
    const user = await prisma.user.create({
      data: {
        name,
        email: null,
      },
    });

    const token = generateToken(user.id);

    return { user, token };
  }

  static async loginWithEmail(email: string, password: string): Promise<{ user: any; token: string } | null> {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return null;
    }

    const token = generateToken(user.id);
    return { user, token };
  }

  static async registerWithEmail(name: string, email: string, password?: string): Promise<{ user: any; token: string }> {
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error('此電子郵件已被註冊');
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
      },
    });

    const token = generateToken(user.id);

    return { user, token };
  }

  static async updateUserProfile(userId: string, updates: {
    name?: string;
    avatar?: string;
  }): Promise<any> {
    return await prisma.user.update({
      where: { id: userId },
      data: updates,
    });
  }

  static async getUserById(userId: string): Promise<any | null> {
    return await prisma.user.findUnique({
      where: { id: userId },
    });
  }
}