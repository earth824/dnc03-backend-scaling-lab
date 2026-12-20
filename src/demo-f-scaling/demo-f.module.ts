import { Module } from '@nestjs/common';
import { ScalingController } from './scaling.controller.js';

@Module({
  controllers: [ScalingController],
})
export class DemoFModule {}
