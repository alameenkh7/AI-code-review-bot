import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Repository,
  PullRequest,
  ReviewComment,
  AIAnalysisLog,
} from '../entities';
import { RepositoryService } from './repository.service';
import { PullRequestService } from './pull-request.service';
import { ReviewCommentService } from './review-comment.service';
import { AIAnalysisLogService } from './ai-analysis-log.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Repository,
      PullRequest,
      ReviewComment,
      AIAnalysisLog,
    ]),
  ],
  providers: [
    RepositoryService,
    PullRequestService,
    ReviewCommentService,
    AIAnalysisLogService,
  ],
  exports: [
    RepositoryService,
    PullRequestService,
    ReviewCommentService,
    AIAnalysisLogService,
  ],
})
export class ServicesModule {}
