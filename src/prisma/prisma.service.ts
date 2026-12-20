import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';
import { Env } from '../config/env.js';
import { countSql } from '../common/request-metrics.js';

@Injectable()
export class PrismaService extends PrismaClient {
  private readonly logger = new Logger('SQL');

  constructor(config: ConfigService<Env, true>) {
    const adapter = new PrismaPg({
      connectionString: config.get('DATABASE_URL', { infer: true }),
    });
    super({ adapter, log: [{ emit: 'event', level: 'query' }] });

    const logSql = config.get('LOG_SQL', { infer: true }) === '1';

    // ทุกครั้งที่ Prisma ยิง SQL: นับเข้า header x-sql-count และพิมพ์ออก terminal ถ้า LOG_SQL=1
    (this as unknown as PrismaClient<'query'>).$on('query', (e) => {
      countSql();
      if (logSql) this.logger.log(`${e.query} -- ${e.duration}ms`);
    });
  }
}
