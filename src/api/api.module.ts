import { Module } from '@nestjs/common';
import { ReviewsController } from './reviews.controller';
import { LogsController } from './logs.controller';
import { AdminController } from './admin.controller';
import { ServicesModule } from '../services/services.module';

@Module({
  imports: [ServicesModule],
  controllers: [ReviewsController, LogsController, AdminController],
})
export class ApiModule {}
