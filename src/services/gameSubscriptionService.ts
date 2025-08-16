import { PubSub } from 'graphql-subscriptions';
import { prisma } from '../utils/prisma';

export class GameSubscriptionService {
  private pubsub: PubSub;
  private questionTimers: Map<string, NodeJS.Timeout> = new Map();

  constructor(pubsub: PubSub) {
    this.pubsub = pubsub;
  }

  // 開始題目計時器
  startQuestionTimer(roomId: string, questionId: string, timeLimit: number) {
    // 清除現有計時器
    this.clearQuestionTimer(roomId);

    const timeoutId = setTimeout(async () => {
      // 發送計時結束事件
      this.pubsub.publish(`QUESTION_TIMEOUT_${roomId}`, {
        questionTimeout: {
          questionId,
          message: '時間到！',
        },
      });

      // 2秒後顯示結果
      setTimeout(async () => {
        const results = await this.getQuestionResults(questionId);
        this.pubsub.publish(`QUESTION_RESULTS_${roomId}`, {
          questionResults: results,
        });
      }, 2000);
    }, timeLimit * 1000);

    this.questionTimers.set(roomId, timeoutId);
  }

  // 清除題目計時器
  clearQuestionTimer(roomId: string) {
    const existingTimer = this.questionTimers.get(roomId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      this.questionTimers.delete(roomId);
    }
  }

  // 獲取題目結果
  private async getQuestionResults(questionId: string) {
    const question = await prisma.question.findUnique({
      where: { id: questionId },
      include: {
        options: true,
        answers: {
          include: { user: true, option: true },
        },
      },
    });

    const correctOption = question?.options.find(opt => opt.isCorrect);
    
    return {
      questionId,
      results: question?.answers || [],
      correctOption,
    };
  }

  // 發送遊戲開始事件
  async publishGameStarted(roomId: string, gameSession: any, firstQuestion: any) {
    this.pubsub.publish(`GAME_STARTED_${roomId}`, {
      gameStarted: {
        gameSession,
        firstQuestion,
      },
    });

    // 開始第一題計時
    if (firstQuestion) {
      this.startQuestionTimer(roomId, firstQuestion.id, firstQuestion.timeLimit);
    }
  }

  // 發送遊戲結束事件
  async publishGameEnded(roomId: string) {
    const gameSession = await prisma.gameSession.findUnique({
      where: { roomId },
    });

    const finalLeaderboard = await prisma.participant.findMany({
      where: { roomId },
      include: { user: true },
      orderBy: { score: 'desc' },
    });

    this.pubsub.publish(`GAME_ENDED_${roomId}`, {
      gameEnded: {
        gameSession,
        finalLeaderboard,
        message: '遊戲結束！',
      },
    });

    // 清除計時器
    this.clearQuestionTimer(roomId);
  }

  // 發送答案接收確認
  publishAnswerReceived(roomId: string, userId: string) {
    this.pubsub.publish(`ANSWER_RECEIVED_${roomId}`, {
      answerReceived: {
        userId,
        answered: true,
      },
    });
  }

  // 清理所有計時器
  cleanup() {
    this.questionTimers.forEach(timer => clearTimeout(timer));
    this.questionTimers.clear();
  }
}