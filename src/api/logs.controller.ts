import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { PullRequestService, AIAnalysisLogService } from '../services';

@Controller('logs')
export class LogsController {
  constructor(
    private readonly pullRequestService: PullRequestService,
    private readonly aiAnalysisLogService: AIAnalysisLogService,
  ) {}

  @Get(':prId')
  async getAnalysisLogs(@Param('prId') prId: string) {
    const pr = await this.pullRequestService.findById(prId);
    if (!pr) {
      throw new NotFoundException('Pull request not found');
    }

    const logs = await this.aiAnalysisLogService.findByPullRequest(prId);

    return {
      pullRequest: {
        id: pr.id,
        number: pr.number,
        title: pr.title,
      },
      logs: logs.map((log) => ({
        id: log.id,
        modelUsed: log.modelUsed,
        tokenUsage: log.tokenUsage,
        durationMs: log.durationMs,
        status: log.status,
        errorMessage: log.errorMessage,
        createdAt: log.createdAt,
      })),
      totalLogs: logs.length,
    };
  }
}
