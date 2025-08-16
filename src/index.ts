import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { useServer } from 'graphql-ws/lib/use/ws';
import { makeExecutableSchema } from '@graphql-tools/schema';
import cors from 'cors';
import dotenv from 'dotenv';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express4';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { typeDefs } from './schemas/typeDefs';
import { resolvers } from './resolvers';
import { Context } from './types/context';
import { verifyToken } from './middleware/auth';
import { SupabaseHelpers } from './utils/supabase-helpers';

dotenv.config();

const PORT = process.env.PORT || 4000;

async function startServer() {
  // 檢查 Supabase 資料庫連接
  await SupabaseHelpers.healthCheck();
  
  const app = express();
  const httpServer = createServer(app);

  // 創建可執行的 schema
  const schema = makeExecutableSchema({ typeDefs, resolvers });

  // 創建 WebSocket 伺服器用於 GraphQL subscriptions
  const wsServer = new WebSocketServer({
    server: httpServer,
    path: '/graphql',
  });

  // 配置 GraphQL WebSocket 伺服器
  const serverCleanup = useServer({
    schema,
    context: async (ctx, msg, args) => {
      // 從 WebSocket 連接中獲取授權信息
      const authHeader = ctx.connectionParams?.authorization || ctx.connectionParams?.Authorization;
      let userId: string | undefined;

      if (authHeader) {
        const token = authHeader.toString().replace('Bearer ', '');
        const decoded = verifyToken(token);
        if (decoded) {
          userId = decoded.userId;
        }
      }

      if (!userId && ctx.connectionParams?.userId) {
        userId = ctx.connectionParams.userId as string;
      }

      return {
        userId,
      };
    },
  }, wsServer);

  app.use(cors());
  app.use(express.json());

  const server = new ApolloServer<Context>({
    schema,
    plugins: [
      ApolloServerPluginDrainHttpServer({ httpServer }),
      // 確保 WebSocket 伺服器正確關閉
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose();
            },
          };
        },
      },
    ],
  });

  await server.start();

  app.use('/graphql', expressMiddleware(server, {
    context: async ({ req }: { req: any }) => {
      const authHeader = req.headers.authorization;
      let userId: string | undefined;

      if (authHeader) {
        const token = authHeader.replace('Bearer ', '');
        const decoded = verifyToken(token);
        if (decoded) {
          userId = decoded.userId;
        }
      }

      if (!userId && req.headers.userid) {
        userId = req.headers.userid as string;
      }

      return {
        userId,
      };
    },
  }));

  httpServer.listen(PORT, () => {
    console.log(`🚀 服務器運行在 http://localhost:${PORT}`);
    console.log(`📊 GraphQL 端點: http://localhost:${PORT}/graphql`);
    console.log(`🔌 GraphQL Subscriptions: ws://localhost:${PORT}/graphql`);
  });
}

startServer().catch(error => {
  console.error('服務器啟動失敗:', error);
});