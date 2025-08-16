import { prisma } from './prisma';

/**
 * Supabase 特定的資料庫工具函式
 */
export class SupabaseHelpers {
  /**
   * 檢查資料庫連接狀態
   */
  static async checkConnection(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log('✅ Supabase 資料庫連接成功');
      return true;
    } catch (error) {
      console.error('❌ Supabase 資料庫連接失敗:', error);
      return false;
    }
  }

  /**
   * 獲取資料庫資訊
   */
  static async getDatabaseInfo() {
    try {
      const result = await prisma.$queryRaw`
        SELECT 
          current_database() as database_name,
          current_user as user_name,
          version() as version,
          now() as current_time
      ` as any[];
      
      return result[0];
    } catch (error) {
      console.error('獲取資料庫資訊失敗:', error);
      throw error;
    }
  }

  /**
   * 檢查表格是否存在
   */
  static async checkTablesExist(): Promise<{ [key: string]: boolean }> {
    const tables = ['users', 'rooms', 'questions', 'options', 'participants', 'game_sessions', 'answers'];
    const results: { [key: string]: boolean } = {};

    for (const table of tables) {
      try {
        await prisma.$queryRaw`SELECT 1 FROM information_schema.tables WHERE table_name = ${table}`;
        results[table] = true;
      } catch {
        results[table] = false;
      }
    }

    return results;
  }

  /**
   * 執行健康檢查
   */
  static async healthCheck() {
    console.log('🏥 執行 Supabase 資料庫健康檢查...');
    
    const isConnected = await this.checkConnection();
    if (!isConnected) {
      throw new Error('資料庫連接失敗');
    }

    const dbInfo = await this.getDatabaseInfo();
    console.log('📊 資料庫資訊:', dbInfo);

    const tableStatus = await this.checkTablesExist();
    console.log('📋 表格狀態:', tableStatus);

    const missingTables = Object.entries(tableStatus)
      .filter(([_, exists]) => !exists)
      .map(([table]) => table);

    if (missingTables.length > 0) {
      console.warn('⚠️ 缺少表格:', missingTables);
      console.log('💡 請執行: npm run prisma:migrate');
    } else {
      console.log('✅ 所有表格都存在');
    }

    return {
      connected: isConnected,
      databaseInfo: dbInfo,
      tables: tableStatus,
      missingTables
    };
  }

  /**
   * 重設資料庫 (開發環境用)
   */
  static async resetDatabase() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('不能在生產環境重設資料庫');
    }

    console.log('🔄 重設資料庫...');
    
    try {
      // 刪除所有資料
      await prisma.answer.deleteMany();
      await prisma.participant.deleteMany();
      await prisma.gameSession.deleteMany();
      await prisma.option.deleteMany();
      await prisma.question.deleteMany();
      await prisma.room.deleteMany();
      await prisma.user.deleteMany();
      
      console.log('✅ 資料庫重設完成');
    } catch (error) {
      console.error('❌ 資料庫重設失敗:', error);
      throw error;
    }
  }
}