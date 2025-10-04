import { Module } from '@nestjs/common';
import { WebhookController } from './webhook.controller';
import { GithubModule } from '../github/github.module';
import { ServicesModule } from '../services/services.module';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [GithubModule, ServicesModule, QueueModule],
  controllers: [WebhookController],
})
export class WebhookModule {}
