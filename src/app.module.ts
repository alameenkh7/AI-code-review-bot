import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { validate } from './config/env.validation';
import { getDatabaseConfig } from './config/database.config';
import { QueueModule } from './queue/queue.module';
import { WebhookModule } from './webhook/webhook.module';
import { ApiModule } from './api/api.module';
import { GithubModule } from './github/github.module';
import { AIModule } from './ai/ai.module';
import { ServicesModule } from './services/services.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: getDatabaseConfig,
      inject: [ConfigService],
    }),
    QueueModule,
    WebhookModule,
    ApiModule,
    GithubModule,
    AIModule,
    ServicesModule,
  ],
})
export class AppModule {}
