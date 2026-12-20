import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';

// TODO lab-e (1): ลงทะเบียน ThrottlerModule (package @nestjs/throttler ติดตั้งไว้แล้ว)
@Module({
  imports: [],
  controllers: [AuthController],
})
export class LabEModule {}
