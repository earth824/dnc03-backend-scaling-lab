import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { Env } from '../config/env.js';

// ใช้ได้เหมือน client ของ ioredis ทุกอย่าง: get, set, del, incr, expire ...
@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor(config: ConfigService<Env, true>) {
    super(config.get('REDIS_URL', { infer: true }));
  }

  onModuleDestroy() {
    this.disconnect();
  }
}
