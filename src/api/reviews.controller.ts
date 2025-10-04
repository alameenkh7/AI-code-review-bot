import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import {
  PullRequestService,
  ReviewCommentService,
  AIAnalysisLogService,
} from '../services';

@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly pullRequestService: PullRequestService,
    private readonly reviewCommentService: ReviewCommentService,
    private readonly aiAnalysisLogService: AIAnalysisLogService,
  ) {}

  @Get(':prId')
  async getReviewComments(@Param('prId') prId: string) {
    const pr = await this.pullRequestService.findById(prId);
    if (!pr) {
      throw new NotFoundException('Pull request not found');
    }

    const comments = await this.reviewCommentService.findByPullRequest(prId);

    return {
      pullRequest: {
        id: pr.id,
        number: pr.number,
        title: pr.title,
        author: pr.author,
        status: pr.status,
        createdAt: pr.createdAt,
      },
      comments: comments.map((c) => ({
        id: c.id,
        filePath: c.filePath,
        lineNumber: c.lineNumber,
        comment: c.comment,
        severity: c.severity,
        createdAt: c.createdAt,
      })),
      totalComments: comments.length,
    };
  }
}
