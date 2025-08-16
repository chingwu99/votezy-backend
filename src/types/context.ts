import { User } from '@prisma/client';

export interface Context {
  userId?: string;
  user?: User;
}