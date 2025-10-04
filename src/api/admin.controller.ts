import { Controller, Get, Param } from '@nestjs/common';
import {
  RepositoryService,
  PullRequestService,
  AIAnalysisLogService,
} from '../services';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly repositoryService: RepositoryService,
    private readonly pullRequestService: PullRequestService,
    private readonly aiAnalysisLogService: AIAnalysisLogService,
  ) {}

  @Get('repositories')
  async getRepositories() {
    const repositories = await this.repositoryService.findAll();

    return {
      repositories: repositories.map((repo) => ({
        id: repo.id,
        name: repo.name,
        githubRepoId: repo.githubRepoId,
        installationId: repo.installationId,
        createdAt: repo.createdAt,
      })),
      total: repositories.length,
    };
  }

  @Get('repositories/:repoId/pull-requests')
  async getRepositoryPullRequests(@Param('repoId') repoId: string) {
    const pullRequests =
      await this.pullRequestService.findAllByRepository(repoId);

    return {
      pullRequests: pullRequests.map((pr) => ({
        id: pr.id,
        number: pr.number,
        title: pr.title,
        author: pr.author,
        status: pr.status,
        createdAt: pr.createdAt,
      })),
      total: pullRequests.length,
    };
  }

  @Get('stats')
  async getStats() {
    const aiStats = await this.aiAnalysisLogService.getStats();
    const repositories = await this.repositoryService.findAll();

    // Calculate total PRs across all repositories
    let totalPRs = 0;
    for (const repo of repositories) {
      const prs = await this.pullRequestService.findAllByRepository(repo.id);
      totalPRs += prs.length;
    }

    return {
      repositories: {
        total: repositories.length,
      },
      pullRequests: {
        total: totalPRs,
      },
      aiAnalysis: {
        totalAnalyses: aiStats.totalAnalyses,
        successful: aiStats.successfulAnalyses,
        failed: aiStats.failedAnalyses,
        successRate:
          aiStats.totalAnalyses > 0
            ? Math.round(
                (aiStats.successfulAnalyses / aiStats.totalAnalyses) * 100,
              )
            : 0,
      },
      tokens: {
        totalUsed: aiStats.totalTokens,
        estimatedCost: this.estimateCost(aiStats.totalTokens),
      },
      performance: {
        avgDurationMs: aiStats.avgDuration,
      },
    };
  }

  private estimateCost(tokens: number): number {
    // Rough estimate for GPT-4 Turbo: $0.01 per 1K input tokens, $0.03 per 1K output tokens
    // Assuming 70% input, 30% output
    const inputTokens = tokens * 0.7;
    const outputTokens = tokens * 0.3;

    const inputCost = (inputTokens / 1000) * 0.01;
    const outputCost = (outputTokens / 1000) * 0.03;

    return Math.round((inputCost + outputCost) * 100) / 100; // Round to 2 decimals
  }
}
