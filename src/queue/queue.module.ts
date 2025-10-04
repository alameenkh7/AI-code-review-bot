import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ReviewProcessor } from './review.processor';
import { GithubModule } from '../github/github.module';
import { AIModule } from '../ai/ai.module';
import { ServicesModule } from '../services/services.module';

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('REDIS_HOST'),
          port: configService.get<number>('REDIS_PORT'),
          password: configService.get<string>('REDIS_PASSWORD') || undefined,
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue({
      name: 'pr-review',
    }),
    GithubModule,
    AIModule,
    ServicesModule,
  ],
  providers: [ReviewProcessor],
  exports: [BullModule],
})
export class QueueModule {}
