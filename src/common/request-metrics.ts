import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';

// ตัวนับของแต่ละ request · AsyncLocalStorage ทำให้โค้ดที่ทำงานต่อจาก request นี้
// (เช่น event query ของ Prisma) หาตัวนับของ request ตัวเองเจอ โดยไม่ต้องส่งต่อกันเอง
type Metrics = { sql: number };
const store = new AsyncLocalStorage<Metrics>();

export function countSql() {
  const metrics = store.getStore();
  if (metrics) metrics.sql++;
}

// ใส่ header 2 ตัวในทุก response:
//   x-response-time  เวลาที่ server ใช้ตอบ request นี้
//   x-sql-count      จำนวน SQL ที่ request นี้ยิงไปที่ DB
export function requestMetrics(req: Request, res: Response, next: NextFunction) {
  const metrics: Metrics = { sql: 0 };
  const start = process.hrtime.bigint();
  const writeHead = res.writeHead;

  res.writeHead = function (this: Response, ...args: unknown[]) {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    this.setHeader('x-response-time', `${ms.toFixed(1)}ms`);
    this.setHeader('x-sql-count', String(metrics.sql));
    return (writeHead as (...a: unknown[]) => Response).apply(this, args);
  } as Response['writeHead'];

  store.run(metrics, () => next());
}
