import { userResolvers } from './userResolvers';
import { roomResolvers } from './roomResolvers';
import { questionResolvers } from './questionResolvers';
import { gameResolvers } from './gameResolvers';
import { scalarResolvers } from './scalarResolvers';

export const resolvers = {
  ...scalarResolvers,
  Query: {
    hello: () => 'Hello World from Votezy Backend!',
    ...userResolvers.Query,
    ...roomResolvers.Query,
    ...questionResolvers.Query,
    ...gameResolvers.Query,
  },
  Mutation: {
    ...userResolvers.Mutation,
    ...roomResolvers.Mutation,
    ...questionResolvers.Mutation,
    ...gameResolvers.Mutation,
  },
  Subscription: {
    ...roomResolvers.Subscription,
    ...gameResolvers.Subscription,
  },
  User: userResolvers.User,
  Room: roomResolvers.Room,
  Question: questionResolvers.Question,
  Participant: roomResolvers.Participant,
  GameSession: gameResolvers.GameSession,
};