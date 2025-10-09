import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { GithubService } from '../github/github.service';
import { AIService } from '../ai/ai.service';
import {
  PullRequestService,
  ReviewCommentService,
  AIAnalysisLogService,
} from '../services';
import { AnalysisStatus } from '../entities';
import { ConfigService } from '@nestjs/config';

export interface ReviewJobData {
  pullRequestId: string;
  installationId: string;
  owner: string;
  repo: string;
  prNumber: number;
}

@Processor('pr-review', {
  concurrency: 3,
  limiter: {
    max: 10,
    duration: 60000, // 10 jobs per minute
  },
})
export class ReviewProcessor extends WorkerHost {
  private readonly logger = new Logger(ReviewProcessor.name);
  private readonly allowedExtensions = ['.js', '.ts', '.py', '.java', '.go'];

  constructor(
    private readonly githubService: GithubService,
    private readonly aiService: AIService,
    private readonly pullRequestService: PullRequestService,
    private readonly reviewCommentService: ReviewCommentService,
    private readonly aiAnalysisLogService: AIAnalysisLogService,
    private readonly configService: ConfigService,
  ) {
    super();
  }

  async process(job: Job<ReviewJobData>): Promise<void> {
    const { pullRequestId, installationId, owner, repo, prNumber } = job.data;

    this.logger.log(
      `Processing PR review job for ${owner}/${repo}#${prNumber}`,
    );

    const startTime = Date.now();
    let totalTokens = 0;

    try {
      // Fetch changed files from GitHub
      const files = await this.githubService.getPullRequestFiles(
        installationId,
        owner,
        repo,
        prNumber,
      );

      this.logger.log(`Found ${files.length} changed files`);

      // Filter files by extension and size
      const filesToReview = files.filter((file) => {
        const hasAllowedExt = this.allowedExtensions.some((ext) =>
          file.filename.endsWith(ext),
        );
        const hasMinChanges = file.changes >= 5;
        const hasPatch = !!file.patch;

        return hasAllowedExt && hasMinChanges && hasPatch;
      });

      this.logger.log(
        `Reviewing ${filesToReview.length} files (filtered from ${files.length})`,
      );

      if (filesToReview.length === 0) {
        await this.aiAnalysisLogService.create({
          pullRequestId,
          modelUsed: this.configService.get<string>('OPENAI_MODEL') || 'gpt-4-turbo',
          tokenUsage: 0,
          durationMs: Date.now() - startTime,
          status: AnalysisStatus.SUCCESS,
        });
        this.logger.log('No files to review, skipping');
        return;
      }

      // Analyze each file
      const allComments: any[] = [];
      let inputTokens = 0;
      let outputTokens = 0;

      for (const file of filesToReview) {
        try {
          const result = await this.aiService.analyzeCode(
            file.filename,
            file.patch || '',
          );

          if (result.comments.length > 0) {
            allComments.push(...result.comments);
          }

          // Track actual token usage from API
          inputTokens += result.inputTokens;
          outputTokens += result.outputTokens;
          totalTokens += result.totalTokens;

          // Add delay between AI calls to respect rate limits
          await this.delay(1000);
        } catch (error) {
          this.logger.error(
            `Failed to analyze ${file.filename}: ${error.message}`,
          );
        }
      }

      totalTokens = inputTokens + outputTokens;

      this.logger.log(`Generated ${allComments.length} comments from AI`);

      // Filter duplicate comments
      const uniqueComments =
        await this.reviewCommentService.filterDuplicates(
          pullRequestId,
          allComments,
        );

      this.logger.log(
        `${uniqueComments.length} unique comments (${allComments.length - uniqueComments.length} duplicates filtered)`,
      );

      // Prioritize and limit to top 10 most relevant comments
      const prioritizedComments = this.prioritizeComments(uniqueComments, 10);

      if (prioritizedComments.length < uniqueComments.length) {
        this.logger.log(
          `Limited to top ${prioritizedComments.length} most relevant comments (from ${uniqueComments.length})`,
        );
      }

      if (prioritizedComments.length > 0) {
        // Save comments to database
        await this.reviewCommentService.createMany(
          prioritizedComments.map((c) => ({
            pullRequestId,
            ...c,
          })),
        );

        // Post comments to GitHub
        await this.githubService.createReviewComment(
          installationId,
          owner,
          repo,
          prNumber,
          prioritizedComments.map((c) => ({
            path: c.filePath,
            line: c.lineNumber,
            body: `${this.getSeverityEmoji(c.severity)} ${c.comment}`,
          })),
        );

        this.logger.log(
          `Successfully posted ${prioritizedComments.length} comments to GitHub`,
        );
      }

      // Log the analysis
      await this.aiAnalysisLogService.create({
        pullRequestId,
        modelUsed: this.configService.get<string>('OPENAI_MODEL') || 'gpt-4-turbo',
        tokenUsage: totalTokens,
        durationMs: Date.now() - startTime,
        status: AnalysisStatus.SUCCESS,
      });

      this.logger.log(
        `PR review completed in ${Date.now() - startTime}ms with ${totalTokens} tokens (input: ${inputTokens}, output: ${outputTokens})`,
      );
    } catch (error) {
      this.logger.error(`PR review failed: ${error.message}`, error.stack);

      // Log the failure
      await this.aiAnalysisLogService.create({
        pullRequestId,
        modelUsed: this.configService.get<string>('OPENAI_MODEL') || 'gpt-4-turbo',
        tokenUsage: totalTokens,
        durationMs: Date.now() - startTime,
        status: AnalysisStatus.FAILED,
        errorMessage: error.message,
      });

      throw error;
    }
  }

  /**
   * Prioritize comments by relevance score and severity, limit to top N
   */
  private prioritizeComments(comments: any[], limit: number): any[] {
    // Sort by relevance score (descending), then by severity
    const sorted = [...comments].sort((a, b) => {
      // Primary sort: relevance score (higher is better)
      const scoreA = a.relevanceScore || 0;
      const scoreB = b.relevanceScore || 0;

      if (scoreA !== scoreB) {
        return scoreB - scoreA;
      }

      // Secondary sort: severity (critical > warning > info)
      const severityOrder = { critical: 3, warning: 2, info: 1 };
      const severityA = severityOrder[a.severity] || 0;
      const severityB = severityOrder[b.severity] || 0;

      return severityB - severityA;
    });

    // Return top N comments
    return sorted.slice(0, limit);
  }

  private getSeverityEmoji(severity: string): string {
    switch (severity) {
      case 'critical':
        return '🔴';
      case 'warning':
        return '⚠️';
      default:
        return 'ℹ️';
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
